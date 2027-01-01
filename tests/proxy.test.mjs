import test from "node:test";
import assert from "node:assert/strict";
import {createHmac,randomUUID,randomBytes,pbkdf2Sync} from "node:crypto";
import {execute,proxy,mediaGet,PUBLIC_ALIAS} from "../lib/workspace.js";
import {settings,SupabaseStore} from "../lib/supabase.js";
import {GET} from "../api/config.js";
const secret="unit-test-only-secret";
const hmac=(value,key=secret)=>createHmac("sha256",key).update(value).digest("base64url");
const salt=randomBytes(16).toString("base64url");
const proof=pbkdf2Sync("test-password","SkoolCo:v05:"+salt,600000,32,"sha256").toString("base64url");
const account=(username,name,role,websiteV2=false)=>({id:username,username,name,role,active:true,removed:false,salt,verify:hmac("password:"+username+":"+salt+":"+(websiteV2?hmac("website-v2",proof):proof)),epoch:1,websiteV2});
class MemoryStore{
 constructor(){this.data={initialized:true,version:0,records:{users:[account("palak","Palak","Admin",true),account("kshitij","Kshitij","Member"),account("samarth","Samarth","Member")]},properties:{SKOOL_REV:"1"},cache:{}};this.files=new Map();this.conflict=false}
 async snapshot(){return structuredClone(this.data)}
 async commit(p){if(this.conflict){this.conflict=false;return false}if(p.p_version!==this.data.version)return false;
  for(const {collection,id,value} of p.p_changes){const list=this.data.records[collection]??=[];const i=list.findIndex(x=>String(x.id)===id);if(value===null){if(i!==-1)list.splice(i,1)}else if(i===-1)list.push(structuredClone(value));else list[i]=structuredClone(value)}
  for(const {key,...v} of p.p_cache)this.data.cache[key]=v;this.data.properties=p.p_properties;this.data.version++;return true}
 async upload(id,b){this.files.set(id,Buffer.from(b))}
 async download(id){if(!this.files.has(id))throw Error("missing");return this.files.get(id)}
 async remove(id){this.files.delete(id)}
}
const req=(body,origin="https://skool-test.vercel.app")=>new Request("https://skool-test.vercel.app/api/workspace",{method:"POST",headers:{origin,"content-type":"application/json"},body:JSON.stringify(body)});
const run=(store,packet)=>execute(store,secret,packet);
async function login(store,username){const r=await run(store,{action:"login",username,proof});assert.equal(r.ok,true,r.error);return r.token}
const call=(store,token,packet)=>run(store,{...packet,token});
test("server configuration does not expose secrets; rejects public keys",async()=>{
 Object.assign(process.env,{SUPABASE_URL:"https://test-project.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"sb_secret_test",SKOOL_SECRET:secret});
 assert.equal(settings().secret,secret);
 const r=GET();assert.deepEqual(await r.json(),{url:PUBLIC_ALIAS,key:"",provider:"google",mode:"supabase"});
 assert.match(r.headers.get("cache-control"),/no-store/);
 assert.equal(settings({SUPABASE_URL:"https://test-project.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"sb_publishable_test",SKOOL_SECRET:secret}),null);
});
test("salt, PBKDF2 proof, legacy websiteV2 login, independent sessions and revocation",async()=>{
 const store=new MemoryStore();assert.equal((await run(store,{action:"salt",username:"palak"})).salt,salt);
 assert.equal((await run(store,{action:"login",username:"palak",proof:"x".repeat(43)})).ok,false);
 const admin=await login(store,"palak"),a=await login(store,"kshitij"),b=await login(store,"kshitij");
 assert.notEqual(a,b);assert.equal((await call(store,a,{action:"logout"})).ok,true);
 assert.equal((await call(store,a,{action:"sync"})).code,"unauthorized");
 assert.equal((await call(store,b,{action:"sync",clientVersion:8,featureVersion:10,delta:2})).ok,true);
 assert.equal((await call(store,admin,{action:"account",op:"suspend",username:"kshitij"})).ok,true);
 assert.equal((await call(store,b,{action:"sync"})).code,"unauthorized");
});
test("task assignment, checklist, attendance, restricted invoices and incremental sync",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 const id=randomUUID(),row={id,title:"Design Reel",description:"Make a reel",assignees:["Kshitij"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:"Test"};
 store.conflict=true;
 assert.equal((await call(store,a,{action:"mutate",table:"tasks",method:"POST",row})).ok,true);
 assert.equal(store.data.records.tasks.length,1);
 const item=randomUUID(),check={action:"taskAction",op:"checklist",id,item,version:0,command:"add",text:"Review edit"};
 assert.equal((await call(store,b,check)).ok,true);
 assert.equal((await call(store,b,check)).code,"conflict");
 assert.equal((await call(store,b,{...check,version:1,command:"toggle",done:true})).ok,true);
 let s=await call(store,b,{action:"sync",featureVersion:10,clientVersion:8,delta:2});
 assert.equal(s.tasks[0].id,id);assert.ok(s.snapshot);
 const entry=await call(store,b,{action:"campus",op:"in"});assert.equal(entry.ok,true);
 const invoice=randomUUID(),inv={action:"campus",op:"save",id:invoice,date:"2026-12-23",client:"Test",number:"A1",paise:250000,status:"Pending",version:""};
 assert.equal((await call(store,b,inv)).code,"forbidden");assert.equal((await call(store,a,inv)).ok,true);
 const delta=await call(store,b,{action:"sync",featureVersion:10,clientVersion:8,delta:2,snapshot:s.snapshot,revision:s.revision});
 assert.equal(delta.ok,true);assert.equal(delta.delta,true);assert.equal(delta.changes.campus.attendanceMonth.count,1);assert.deepEqual(delta.changes.campus.invoices,[]);
 const aFull=await call(store,a,{action:"sync",featureVersion:10,clientVersion:8});assert.equal(aFull.campus.invoices[0].number,"A1");
});
test("private chat, receipts, media upload/download, and shared links remain authorized",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth");
 const media=randomUUID(),msg=randomUUID(),bytes=Buffer.from("private attachment");
 assert.equal((await call(store,b,{action:"media",op:"begin",id:media,name:"file.txt",mime:"application/octet-stream",size:bytes.length})).ok,true);
 assert.equal((await call(store,b,{action:"media",op:"chunk",id:media,index:0,data:bytes.toString("base64")})).ok,true);
 assert.equal((await call(store,b,{action:"media",op:"finish",id:media})).ok,true);
 assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:msg,recipient:"Palak",body:"private",attachment_id:media}})).ok,true);
 assert.equal((await call(store,c,{action:"media",op:"get",id:media,index:0})).code,"forbidden");
 const result=await call(store,a,{action:"media",op:"get",id:media,index:0});assert.equal(result.data,bytes.toString("base64"));
 assert.equal((await call(store,c,{action:"messageSearch",query:"private"})).messages.length,0);
 assert.equal((await call(store,a,{action:"receipt",op:"seen",ids:[msg]})).ok,true);
 assert.ok(store.data.records.messages[0].seen_by.includes("Palak"));
});
test("scheduled message becomes visible after its due time without double-send",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),id=randomUUID();
 store.data.records.scheduled=[{id,owner:"palak",recipient:"Team",body:"scheduled",at:"2023-01-01T00:00:00.000Z"}];
 assert.equal((await run(store,{action:"salt",username:"palak"})).ok,true);
 await call(store,a,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal(store.data.records.messages.filter(m=>m.id===id).length,1);assert.equal(store.data.records.scheduled.length,0);
});
test("HTTP boundary rejects foreign origin, missing settings, bootstrap, bad action, large request",async()=>{
 const store=new MemoryStore(),config={secret},opts={store,config};
 assert.equal((await proxy(req({action:"sync"},"https://attacker.example"),opts)).status,403);
 assert.equal((await proxy(req({action:"bootstrap"}),opts)).status,403);
 assert.equal((await proxy(req({}),opts)).status,400);
 assert.equal((await proxy(req({action:"sync",token:"a".repeat(160001)}),opts)).status,413);
 assert.equal((await proxy(req({action:"salt",username:"palak"}),{store:null,config:null})).status,503);
 assert.equal((await (await proxy(req({action:"salt",username:"palak"}),opts)).json()).salt,salt);
});
test("Supabase REST adapter uses only server API and correct RPC payload",async()=>{
 let calls=[];const store=new SupabaseStore({url:"https://xyz.supabase.co",key:"sb_secret_test",secret},async(url,opts)=>{calls.push([url,opts]);return Response.json({initialized:true})});
 assert.equal((await store.snapshot()).initialized,true);assert.match(calls[0][0],/\/rest\/v1\/rpc\/campus_snapshot_v1$/);
 assert.equal(calls[0][1].headers.apikey,"sb_secret_test");assert.equal(calls[0][1].headers.Authorization,undefined);
});

test("admin-only permanent conversation deletion erases both peers' history and exclusive media",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth"),id=randomUUID(),own=randomUUID(),media=randomUUID(),other=randomUUID();
 const write=(token,row)=>call(store,token,{action:"mutate",table:"messages",method:"POST",row});
 const sync=token=>call(store,token,{action:"sync",clientVersion:8,featureVersion:10,delta:2});
 const bytes=Buffer.from("private attachment");
 for(const packet of [{op:"begin",id:media,name:"file.txt",mime:"application/octet-stream",size:bytes.length},{op:"chunk",id:media,index:0,data:bytes.toString("base64")},{op:"finish",id:media}])assert.equal((await call(store,a,{action:"media",...packet})).ok,true);
 assert.equal((await write(a,{id,recipient:"Kshitij",body:"old private message",attachment_id:media})).ok,true);
 assert.equal((await write(b,{id:own,recipient:"Palak",body:"old reply"})).ok,true);
 assert.equal((await write(c,{id:other,recipient:"Kshitij",body:"unrelated private"})).ok,true);
 const original=await sync(b);
 assert.equal((await call(store,b,{action:"deleteConversation",scope:"everyone",channel:"Palak"})).code,"forbidden");
 assert.equal((await call(store,b,{action:"deleteConversation",scope:"personal",channel:"Palak"})).code,"forbidden");
 assert.equal((await call(store,a,{action:"deleteConversation",scope:"everyone",channel:"Kshitij"})).ok,true);
 assert.deepEqual((await sync(b)).messages.map(x=>x.id),[other]);
 assert.equal((await sync(a)).messages.length,0);
 const delta=await call(store,b,{action:"sync",clientVersion:8,featureVersion:10,delta:2,revision:original.revision,snapshot:original.snapshot});
 assert.equal(delta.messagePatch.remove.length,2);
 assert.equal(store.files.size,0);
 const fresh=randomUUID();assert.equal((await write(a,{id:fresh,recipient:"Kshitij",body:"fresh"})).ok,true);
 assert.ok((await sync(b)).messages.some(m=>m.id===fresh));
});
test("admin group deletion erases group history, scheduled sends and only unshared media",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),group="group:"+randomUUID();
 const groupTask=randomUUID(),media=randomUUID(),shared=randomUUID(),msg=randomUUID(),forwarded=randomUUID(),privateMsg=randomUUID(),bytes=Buffer.from("group attachment");
 assert.equal((await call(store,a,{action:"group",op:"create",id:group,name:"Client group",description:"",members:["Kshitij"]})).ok,true);
 const upload=async id=>{for(const data of [{op:"begin",id,name:"file.txt",mime:"application/octet-stream",size:bytes.length},{op:"chunk",id,index:0,data:bytes.toString("base64")},{op:"finish",id}])assert.equal((await call(store,b,{action:"media",...data})).ok,true)};
 const send=(token,row)=>call(store,token,{action:"mutate",table:"messages",method:"POST",row});
 await upload(media);await upload(shared);
 assert.equal((await send(b,{id:msg,recipient:group,body:"only group",attachment_id:media})).ok,true);
 assert.equal((await send(b,{id:privateMsg,recipient:group,body:"shared asset",attachment_id:shared})).ok,true);
 assert.equal((await send(a,{id:forwarded,recipient:"Team",body:"shared asset",forward_id:privateMsg})).ok,true);
 const exclusiveChunk=store.data.records.media.find(x=>x.id===media).chunks[0],sharedChunk=store.data.records.media.find(x=>x.id===shared).chunks[0];
 const row={id:groupTask,title:"Group task",description:"",assignees:[],groupId:group,status:"To do",kind:"Task",priority:"This week",link:"",due:null};
 assert.equal((await call(store,a,{action:"mutate",table:"tasks",method:"POST",row})).ok,true);
 assert.equal((await call(store,b,{action:"schedule",op:"save",id:randomUUID(),recipient:group,body:"future",at:new Date(Date.now()+3600000).toISOString()})).ok,true);
 assert.equal((await call(store,b,{action:"deleteConversation",scope:"group",channel:group})).code,"forbidden");
 assert.equal((await call(store,a,{action:"deleteConversation",scope:"group",channel:group})).ok,true);
 assert.equal(store.data.records.groups.length,0);assert.equal(store.data.records.scheduled.length,0);assert.deepEqual(store.data.records.messages.map(x=>x.id),[forwarded]);
 assert.equal(store.files.has(exclusiveChunk),false);assert.equal(store.files.has(sharedChunk),true);
 assert.equal((await call(store,a,{action:"media",op:"get",id:shared,index:0})).data,bytes.toString("base64"));
 const task=store.data.records.tasks.find(x=>x.id===groupTask);assert.equal(task.groupId,"");assert.deepEqual(task.assignees,["Palak","Kshitij"]);
 assert.equal((await send(b,{id:randomUUID(),recipient:group,body:"late send"})).ok,false);
});
test("team attendance is admin-only; shifts are idempotent and monthly history supports cross-midnight",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),id=randomUUID(),month=new Date(Date.now()+19800000).toISOString().slice(0,7);
 const clock=(op,id)=>call(store,b,{action:"campus",op,id});
 const inResult=await clock("in",id);assert.equal(inResult.ok,true);assert.equal(inResult.campus.shifts[0].id,id);assert.equal(inResult.campus.teamAttendance,undefined);
 assert.equal((await clock("in",id)).ok,true);assert.equal(store.data.records.attendance.length,1);
 assert.equal((await clock("in",randomUUID())).code,"conflict");
 const admin=await call(store,a,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal(admin.campus.teamAttendance.people.find(x=>x.username==="kshitij").open.start,inResult.campus.shifts[0].start);
 assert.equal((await call(store,b,{action:"attendanceMonth",user:"palak",month})).code,"forbidden");
 assert.equal((await call(store,b,{action:"attendanceMonth",user:"kshitij",month})).shifts.length,1);
 assert.equal((await clock("out",id)).ok,true);assert.equal((await clock("out",id)).ok,true);assert.equal(store.data.records.attendance.length,1);
 const after=await call(store,a,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal(after.campus.teamAttendance.people.find(x=>x.username==="kshitij").open,null);
 store.data.records.attendance.push({id:randomUUID(),user:"kshitij",start:"2023-08-31T17:00:00.000Z",end:"2023-08-31T20:00:00.000Z"});
 assert.equal((await call(store,a,{action:"attendanceMonth",user:"kshitij",month:"2023-09"})).shifts.length,1);
 const member=await call(store,b,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal(member.campus.teamAttendance,undefined);assert.equal(member.campus.invoices.length,0);
 assert.equal((await call(store,b,{action:"mutate",table:"tasks",method:"POST",row:{id:randomUUID()}})).ok,false);
});

test("member task management, admin privacy and admin-only decisions",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth");
 const id=randomUUID(),item=randomUUID(),row={id,title:"Member-created task",description:"For other teammates",assignees:["Samarth"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:"Test"};
 const mutate=(token,method,id,row)=>call(store,token,{action:"mutate",table:"tasks",method,id,row});
 const action=(token,packet)=>call(store,token,{action:"taskAction",id,...packet});
 assert.equal((await mutate(b,"POST",id,row)).ok,true);
 assert.equal((await mutate(c,"PATCH",id,{title:"Edited",assignees:["Kshitij"]})).ok,true);
 assert.equal((await action(c,{op:"deadline",previous:null,due:"2027-01-05"})).ok,true);
 assert.equal((await action(c,{op:"checklist",command:"add",item,version:0,text:"Check design"})).ok,true);
 assert.equal((await action(b,{op:"checklist",command:"toggle",item,version:1,done:true})).ok,true);
 assert.equal((await mutate(b,"PATCH",id,{status:"Done"})).code,"forbidden");
 assert.equal((await action(b,{op:"submit",event_id:randomUUID(),comment:"Ready"})).ok,true);
 for(const op of ["approve","reject","changes"])assert.equal((await action(c,{op,event_id:randomUUID()})).code,"forbidden");
 assert.equal((await action(a,{op:"approve",event_id:randomUUID()})).ok,true);
 assert.equal(store.data.records.tasks[0].approval.decided_by,"Palak");
 assert.equal((await call(store,b,{action:"query",op:"create",id:randomUUID(),task_id:id,body:"Done?"})).ok,true);
 const adminTask=randomUUID();
 assert.equal((await mutate(a,"POST",adminTask,{...row,id:adminTask,assignees:["Palak","Samarth"]})).ok,true);
 assert.equal((await mutate(c,"PATCH",adminTask,{title:"Access denied"})).code,"forbidden");
 assert.equal((await mutate(c,"DELETE",adminTask,null)).code,"forbidden");
 assert.equal((await mutate(c,"PATCH",id,{assignees:["Palak"]})).code,"forbidden");
 assert.equal((await call(store,c,{action:"taskAction",op:"focus",id:adminTask,active:true})).ok,true);
 assert.equal((await mutate(c,"PATCH",adminTask,{status:"In progress"})).ok,true);
 assert.equal((await call(store,c,{action:"taskAction",op:"transfer",id:adminTask,assignees:["Samarth"]})).code,"forbidden");
 assert.equal((await call(store,b,{action:"taskAction",op:"focus",id:adminTask,active:true})).code,"forbidden");
 assert.equal((await call(store,c,{action:"query",op:"create",id:randomUUID(),task_id:adminTask,body:"Shared task question"})).ok,true);
 assert.equal((await call(store,b,{action:"mutate",table:"task_comments",method:"POST",row:{id:randomUUID(),task_id:adminTask,body:"Private?"}})).ok,false);
 assert.equal((await call(store,a,{action:"mutate",table:"task_comments",method:"POST",row:{id:randomUUID(),task_id:adminTask,body:"Admin note"}})).ok,true);
 const sync=token=>call(store,token,{action:"sync",clientVersion:8,featureVersion:10});
 const privateTask=randomUUID();
 assert.equal((await mutate(a,"POST",privateTask,{...row,id:privateTask,assignees:["Palak"]})).ok,true);
 const member=await sync(c),other=await sync(b),admin=await sync(a);
 assert.deepEqual(new Set(member.tasks.map(t=>t.id)),new Set([id,adminTask]));
 assert.deepEqual(other.tasks.map(t=>t.id),[id]);assert.ok(!other.comments.some(x=>x.task_id===adminTask));assert.equal(admin.tasks.length,3);
 assert.equal((await mutate(b,"DELETE",id,null)).ok,true);
 assert.equal((await call(store,b,{action:"query",op:"create",id:randomUUID(),task_id:id,body:"Deleted?"})).code,"forbidden");
});
test("batched chunk upload preserves bytes and conversation media is authorized",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth"),id=randomUUID();
 const bytes=Buffer.alloc(384*1024*2+9,42),parts=[0,1,2].map(index=>({index,data:bytes.subarray(index*384*1024,(index+1)*384*1024).toString("base64")}));
 const media=p=>call(store,b,{action:"media",id,...p});
 assert.equal((await media({op:"begin",name:"original.bin",mime:"application/octet-stream",size:bytes.length})).ok,true);
 assert.equal((await media({op:"chunkBatch",parts})).ok,true);
 assert.equal((await media({op:"chunkBatch",parts})).ok,true);
 assert.equal(store.files.size,3);
 assert.equal((await media({op:"finish"})).ok,true);
 assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:randomUUID(),recipient:"Palak",body:"file",attachment_id:id}})).ok,true);
 const list=await call(store,a,{action:"conversationMedia",channel:"Kshitij"});
 assert.deepEqual(list.files.map(x=>x.name),["original.bin"]);
 assert.equal((await call(store,c,{action:"conversationMedia",channel:"Kshitij"})).files.length,0);
 const download=await call(store,a,{action:"media",op:"getBatch",id,index:0,count:3});
 assert.ok(Buffer.concat(download.data.map(x=>Buffer.from(x,"base64"))).equals(bytes));
});

test("active admins can change roles, last admin stays active, revoked sessions cannot restore",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 assert.equal((await call(store,b,{action:"account",op:"promote",username:"kshitij"})).code,"forbidden");
 assert.equal((await call(store,a,{action:"account",op:"demote",username:"palak"})).code,"forbidden");
 assert.equal((await call(store,a,{action:"account",op:"promote",username:"kshitij"})).ok,true);
 assert.equal((await call(store,b,{action:"restoreSession"})).code,"unauthorized");
 const c=await login(store,"kshitij");
 assert.equal((await call(store,c,{action:"restoreSession"})).role,"Admin");
 assert.equal((await call(store,c,{action:"account",op:"demote",username:"palak"})).ok,true);
 assert.equal((await call(store,a,{action:"sync"})).code,"unauthorized");
 assert.equal((await call(store,c,{action:"account",op:"demote",username:"kshitij"})).code,"forbidden");
 const member=await login(store,"palak");
 assert.equal((await call(store,member,{action:"restoreSession"})).role,"Member");
 const id=randomUUID(),row={id,title:"Private",description:"",assignees:["Kshitij"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:""};
 assert.equal((await call(store,c,{action:"mutate",table:"tasks",method:"POST",row})).ok,true);
 assert.equal((await call(store,member,{action:"sync",clientVersion:8,featureVersion:10})).tasks.length,0);
});
test("pinboard preferences are synchronized and only affect own profile",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 assert.equal((await call(store,b,{action:"pinColor",color:"red"})).ok,false);
 assert.equal((await call(store,b,{action:"pinColor",color:"#aa55ff",username:"palak"})).pinColor,"#AA55FF");
 let s=await call(store,a,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal(s.profiles.find(x=>x.name==="Kshitij").pinColor,"#AA55FF");
 assert.equal(s.profiles.find(x=>x.name==="Palak").pinColor,"");
 assert.equal((await call(store,b,{action:"pinColor",color:""})).ok,true);
});
test("persistent secure cookie restores server sessions and clears on logout",async()=>{
 const store=new MemoryStore(),opts={store,config:{secret}};
 const loginRes=await proxy(req({action:"login",username:"kshitij",proof}),opts);
 const original=await loginRes.json(),cookie=loginRes.headers.get("set-cookie");
 assert.ok(original.ok);assert.match(cookie,/HttpOnly; Secure; SameSite=Strict; Max-Age=\d+/);
 const cookieRequest=(packet,origin="https://skool-test.vercel.app")=>new Request("https://skool-test.vercel.app/api/workspace",{method:"POST",headers:{origin,"content-type":"application/json",cookie:cookie.split(";")[0]},body:JSON.stringify(packet)});
 assert.equal((await proxy(cookieRequest({action:"restoreSession"},"https://attacker.example"),opts)).status,403);
 const restored=await (await proxy(cookieRequest({action:"restoreSession"}),opts)).json();
 assert.equal(restored.token,original.token);assert.equal(restored.expires,original.expires);
 assert.equal((await (await proxy(cookieRequest({action:"sync"}),opts)).json()).code,"unauthorized");
 const logout=await proxy(cookieRequest({action:"logout",token:original.token}),opts);
 assert.match(logout.headers.get("set-cookie"),/Max-Age=0/);
 const expired=await proxy(cookieRequest({action:"restoreSession"}),opts);
 assert.equal((await expired.json()).code,"unauthorized");assert.match(expired.headers.get("set-cookie"),/Max-Age=0/);
});

test("login and cookie restore can include the authenticated workspace in one snapshot",async()=>{
 const store=new MemoryStore(),admin=await login(store,"palak");
 const row={id:randomUUID(),title:"Public",description:"",assignees:["Kshitij"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:""};
 const privateRow={...row,id:randomUUID(),title:"Private",assignees:["Palak"]};
 for(const task of [row,privateRow])assert.equal((await call(store,admin,{action:"mutate",table:"tasks",method:"POST",row:task})).ok,true);
 const opts={store,config:{secret}};let snapshots=0;const oldSnapshot=store.snapshot.bind(store);store.snapshot=async()=>{snapshots++;return oldSnapshot()};
 const bad=await run(store,{action:"login",username:"kshitij",proof:"x".repeat(43),withSync:true});assert.equal(bad.ok,false);assert.equal(bad.initialSync,undefined);
 snapshots=0;
 const response=await proxy(req({action:"login",username:"kshitij",proof,withSync:true}),opts);
 const result=await response.json();assert.ok(result.ok);assert.equal(snapshots,1);assert.deepEqual(result.initialSync.tasks.map(t=>t.id),[row.id]);assert.ok(result.initialSync.snapshot);
 const cookie=response.headers.get("set-cookie").split(";")[0];
 const restore=new Request("https://skool-test.vercel.app/api/workspace",{method:"POST",headers:{origin:"https://skool-test.vercel.app","content-type":"application/json",cookie},body:JSON.stringify({action:"restoreSession",withSync:true})});
 snapshots=0;const restored=await(await proxy(restore,opts)).json();assert.equal(snapshots,1);assert.deepEqual(restored.initialSync.tasks.map(t=>t.id),[row.id]);
});
test("query tasks track new, approved and deleted tasks across team members",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth");
 const row={id:randomUUID(),title:"Teammate task",description:"",assignees:["Kshitij"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:""};
 const sync=()=>call(store,c,{action:"sync",clientVersion:8,featureVersion:10});
 assert.equal((await sync()).tasks.length,0);
 assert.ok((await call(store,b,{action:"mutate",table:"tasks",method:"POST",row})).ok);
 assert.equal((await sync()).tasks[0].id,row.id);
 assert.ok((await call(store,a,{action:"mutate",table:"tasks",method:"PATCH",id:row.id,row:{status:"Done"}})).ok);
 assert.equal((await sync()).tasks[0].status,"Done");
 assert.ok((await call(store,c,{action:"query",op:"create",id:randomUUID(),task_id:row.id,body:"Question about approved task"})).ok);
 assert.ok((await call(store,b,{action:"mutate",table:"tasks",method:"DELETE",id:row.id})).ok);
 assert.equal((await sync()).tasks.length,0);
 assert.equal((await call(store,c,{action:"query",op:"create",id:randomUUID(),task_id:row.id,body:"Deleted"})).code,"forbidden")
});

test("sending clears typing in the same commit and retries do not duplicate messages",async()=>{
 const store=new MemoryStore(),b=await login(store,"kshitij"),a=await login(store,"palak");
 assert.ok((await call(store,b,{action:"typing",channel:"Palak",active:true})).ok);
 let s=await call(store,a,{action:"sync",channel:"Kshitij",clientVersion:8,featureVersion:10});assert.ok(s.typing.includes("Kshitij"));
 const row={id:randomUUID(),recipient:"Palak",body:"Fast test"};
 const packet={action:"mutate",table:"messages",method:"POST",row};
 assert.ok((await call(store,b,packet)).ok);
 s=await call(store,a,{action:"sync",channel:"Kshitij",clientVersion:8,featureVersion:10});assert.ok(!s.typing.includes("Kshitij"));assert.ok(s.messages.some(m=>m.id===row.id));
 assert.ok((await call(store,b,packet)).ok);assert.equal(store.data.records.messages.filter(m=>m.id===row.id).length,1);
});

test("calendar, query and campus writes return authorized committed data without another read",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 const task={id:randomUUID(),title:"Query target",description:"",assignees:["Kshitij"],status:"To do",kind:"Task",priority:"This week",link:"",due:null,brand:""};
 assert.ok((await call(store,b,{action:"mutate",table:"tasks",method:"POST",row:task})).ok);
 const query=await call(store,b,{action:"query",op:"create",id:randomUUID(),task_id:task.id,body:"Test"});assert.equal(query.query.body,"Test");
 const event=await call(store,a,{action:"calendar",op:"create",id:randomUUID(),kind:"holiday",title:"Holiday",start:"2026-12-25",end:"2026-12-25"});assert.equal(event.entry.title,"Holiday");
 const birthday=await call(store,b,{action:"campus",op:"birthday",day:"03-25"});assert.ok(birthday.campus.birthdays.some(x=>x.name==="Kshitij"));assert.deepEqual(birthday.campus.invoices,[]);
});

test("1 GiB attachment metadata fits the record limit; partial upload is resumable and private",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),id=randomUUID(),size=1024*1024*1024,chunk=2*1024*1024;
 const media=(p,token=b)=>call(store,token,{action:"media",id,...p});
 const begin={op:"begin",name:"reel.mp4",mime:"video/mp4",size};
 const start=await media(begin);assert.equal(start.ok,true);assert.equal(start.chunkSize,chunk);assert.equal(start.missing.length,512);
 assert.equal((await media(begin,a)).code,"forbidden");
 const bytes=Buffer.alloc(chunk);bytes.write("ftyp",4);
 const part={op:"chunkBatch",parts:[{index:0,data:bytes.toString("base64")}]};
 const result=await proxy(req({action:"media",id,token:b,...part}),{store,config:{secret}});
 assert.equal(result.status,200);assert.equal((await result.json()).ok,true);
 assert.equal((await media(begin)).missing.length,511);
 assert.equal((await media(part)).ok,true);assert.equal(store.files.size,1);
 assert.equal((await media({op:"finish"})).ok,false);
 assert.equal((await media({...begin,size:size+1})).ok,false);
 const metadata=store.data.records.media[0];assert.ok(JSON.stringify({...metadata,chunks:Array.from({length:512},()=>randomUUID())}).length<49500);
 assert.equal((await media({op:"manifest"})).code,"forbidden");
 assert.equal((await media({op:"abort"})).ok,true);assert.equal(store.files.size,0);
 assert.equal((await media({...begin,size:size+1})).ok,false);
});
test("large file upload and authorized range download across chunks preserve original bytes",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth"),id=randomUUID();
 const size=13*1024*1024+23,chunk=2*1024*1024,bytes=Buffer.alloc(size,43);bytes.write("ftyp",4);
 const media=p=>call(store,b,{action:"media",id,...p});
 const start=await media({op:"begin",name:"clip.mp4",mime:"video/mp4",size});assert.equal(start.chunkSize,chunk);
 for(let i=0;i<start.missing.length;i++)assert.equal((await media({op:"chunkBatch",parts:[{index:i,data:bytes.subarray(i*chunk,(i+1)*chunk).toString("base64")}]})).ok,true);
 const done=await media({op:"finish"});assert.equal(done.attachment.size,size);
 assert.equal((await media({op:"begin",name:"clip.mp4",mime:"video/mp4",size})).attachment.size,size);
 assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:randomUUID(),recipient:"Palak",body:"Large video",attachment_id:id}})).ok,true);
 const request=(token,range)=>new Request("https://skool-test.vercel.app/api/workspace?media="+id,{headers:{...(token?{cookie:"__Host-skool-session="+token}:{}),...(range?{range}:{})}});
 const opts={store,config:{secret}};
 assert.equal((await mediaGet(request("", "bytes=0-1"),opts)).status,401);
 assert.equal((await mediaGet(request(c,"bytes=0-1"),opts)).status,403);
 assert.equal((await mediaGet(request(a,"bytes="+size+"-"),opts)).status,416);
 let response=await mediaGet(request(a,"bytes="+(chunk-10)+"-"+(chunk+9)),opts);
 assert.equal(response.status,206);assert.equal(response.headers.get("content-range"),"bytes "+(chunk-10)+"-"+(chunk+9)+"/"+size);
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes.subarray(chunk-10,chunk+10));
 response=await mediaGet(request(a,"bytes=0-"),opts);assert.equal((await response.arrayBuffer()).byteLength,chunk);
 response=await mediaGet(request(a),opts);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
 assert.equal((await proxy(req({action:"media",op:"manifest",id,token:a}),opts)).status,403);
});
test("complete 1 GiB upload protocol can commit and attach every part without a 1 GiB server buffer",async()=>{
 const store=new MemoryStore(),b=await login(store,"kshitij"),id=randomUUID(),chunk=2*1024*1024,size=1024*1024*1024;
 // Simulated storage retains only object lengths; the actual engine validates every 2 MiB body.
 store.upload=async(key,bytes)=>{assert.equal(bytes.length,chunk);store.files.set(key,bytes.length)};
 const media=p=>call(store,b,{action:"media",id,...p});
 const start=await media({op:"begin",name:"large.bin",mime:"application/octet-stream",size});
 const data=Buffer.alloc(chunk,97).toString("base64");
 for(const index of start.missing){const r=await media({op:"chunkBatch",parts:[{index,data}]});assert.equal(r.ok,true,r.error)}
 const finish=await media({op:"finish"});assert.equal(finish.ok,true,finish.error);assert.equal(finish.attachment.size,size);assert.equal(store.files.size,512);
 assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:randomUUID(),recipient:"Palak",body:"Large attachment",attachment_id:id}})).ok,true);
});

test("document chunks survive repeated workspace conflicts without another storage upload",async()=>{
 const store=new MemoryStore(),b=await login(store,"kshitij"),a=await login(store,"palak"),id=randomUUID(),bytes=Buffer.alloc(1500000,47);
 const media=p=>call(store,b,{action:"media",id,...p});
 const start=await media({op:"begin",name:"client-document.pdf",mime:"application/octet-stream",size:bytes.length});
 assert.equal(start.chunkSize,2*1024*1024);
 let writes=0,conflicts=6;
 const upload=store.upload.bind(store),commit=store.commit.bind(store);
 store.upload=async(key,data)=>{writes++;await upload(key,data)};
 store.commit=async p=>{if(p.p_changes.some(x=>x.collection==="media")&&conflicts>0){conflicts--;store.data.version++;return false}return commit(p)};
 const chunk={op:"chunkBatch",parts:[{index:0,data:bytes.toString("base64")}]};
 const result=await media(chunk);assert.equal(result.ok,true,result.error);
 assert.equal(conflicts,0);assert.equal(writes,1);assert.equal(store.files.size,1);
 assert.equal((await media(chunk)).ok,true);assert.equal(writes,1);
 assert.equal((await media({op:"finish"})).ok,true);
 assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:randomUUID(),recipient:"Palak",body:"Document",attachment_id:id}})).ok,true);
 const response=await mediaGet(new Request("https://skool-test.vercel.app/api/workspace?media="+id+"&download=1",{headers:{cookie:"__Host-skool-session="+a}}),{store,config:{secret}});
 assert.equal(response.status,200);assert.deepEqual(Buffer.from(await response.arrayBuffer()),bytes);
});
test("staged upload is cleaned up if another request wins the same chunk",async()=>{
 const store=new MemoryStore(),b=await login(store,"kshitij"),id=randomUUID(),bytes=Buffer.from("PDF bytes");
 const media=p=>call(store,b,{action:"media",id,...p});
 await media({op:"begin",name:"work.pdf",mime:"application/octet-stream",size:bytes.length});
 const commit=store.commit.bind(store),winner=randomUUID();let conflict=true;
 store.commit=async p=>{
  if(conflict&&p.p_changes.some(x=>x.collection==="media")){conflict=false;store.files.set(winner,bytes);store.data.records.media[0].chunks[0]=winner;store.data.version++;return false}
  return commit(p);
 };
 assert.equal((await media({op:"chunk",index:0,data:bytes.toString("base64")})).ok,true);
 assert.deepEqual([...store.files.keys()],[winner]);assert.equal(store.data.records.media[0].chunks[0],winner);
});
test("an uncertain commit never deletes a potentially committed document",async()=>{
 const store=new MemoryStore(),b=await login(store,"kshitij"),id=randomUUID(),bytes=Buffer.from("document");
 const media=p=>call(store,b,{action:"media",id,...p});await media({op:"begin",name:"file.docx",mime:"application/octet-stream",size:bytes.length});
 const commit=store.commit.bind(store);
 store.commit=async p=>{await commit(p);throw Error("connection lost after commit")};
 await assert.rejects(media({op:"chunk",index:0,data:bytes.toString("base64")}),/connection lost/);
 assert.equal(store.files.size,1);assert.ok(store.files.has(store.data.records.media[0].chunks[0]));
 store.commit=commit;assert.equal((await media({op:"finish"})).ok,true);
});
test("calendar events and meetings store exact time in 24-hour format",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 const base={action:"calendar",op:"create",start:"2026-12-29",end:"2026-12-29",title:"Review"};
 const event=await call(store,b,{...base,id:randomUUID(),kind:"event",assigned:"Kshitij",time:"00:05"});assert.equal(event.entry.time,"00:05");
 const meeting=await call(store,a,{...base,id:randomUUID(),kind:"meeting",time:"13:47"});assert.equal(meeting.entry.time,"13:47");
 const invalid=await call(store,a,{...base,id:randomUUID(),kind:"meeting",time:"25:00"});assert.equal(invalid.ok,false);
});
test("image and timestamped video feedback is private, idempotent and preserves the original upload",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),c=await login(store,"samarth");
 const send=(token,row)=>call(store,token,{action:"mutate",table:"messages",method:"POST",row});
 for(const [mime,name,bytes,seconds] of [["image/png","design.png",Buffer.from([137,80,78,71,1,2,3,4]),0],["video/mp4","reel.mp4",Buffer.from("0000ftyp0000"),12.34]]){
  const media=randomUUID(),msg=randomUUID();
  assert.equal((await call(store,b,{action:"media",op:"begin",id:media,name,mime,size:bytes.length})).ok,true);
  assert.equal((await call(store,b,{action:"media",op:"chunk",id:media,index:0,data:bytes.toString("base64")})).ok,true);
  assert.equal((await call(store,b,{action:"media",op:"finish",id:media})).ok,true);
  assert.equal((await send(b,{id:msg,recipient:"Palak",body:"Review",attachment_id:media})).ok,true);
  const mark={kind:"rectangle",color:"#2dd4bf",points:[[.1,.2],[.7,.8]],seconds,comment:"Move this"};
  const row={id:randomUUID(),recipient:"Kshitij",body:"Feedback on "+name,reply_id:msg,feedback:{attachment_id:media,marks:[mark],attachment:{name:"forged"}}};
  assert.equal((await send(c,{...row,id:randomUUID()})).code,"forbidden");
  assert.equal((await send(a,{...row,id:randomUUID(),recipient:"Samarth"})).code,"forbidden");
  assert.equal((await send(a,{...row,id:randomUUID(),feedback:{attachment_id:media,marks:[{...mark,points:[[2,0],[0,0]]}]}})).ok,false);
  const result=await send(a,row);assert.equal(result.ok,true,result.error);assert.equal(result.message.feedback.attachment.name,name);assert.deepEqual(result.message.feedback.marks,[mark]);
  assert.equal((await send(a,row)).ok,true);assert.equal(store.data.records.messages.filter(m=>m.id===row.id).length,1);
  assert.equal((await send(a,{...row,feedback:{attachment_id:media,marks:[{...mark,comment:"Different"}]}})).ok,false);
  const sync=await call(store,b,{action:"sync",clientVersion:8,featureVersion:10});assert.deepEqual(sync.messages.find(m=>m.id===row.id).feedback.marks,[mark]);
  const stranger=await call(store,c,{action:"sync",clientVersion:8,featureVersion:10});assert.equal(stranger.messages.some(m=>m.id===row.id),false);
  assert.equal((await call(store,b,{action:"media",op:"get",id:media,index:0})).data,bytes.toString("base64"));
  assert.equal((await call(store,c,{action:"media",op:"get",id:media,index:0})).code,"forbidden");
 }
});
test("lightweight sync probes skip full snapshots only for authenticated unchanged revisions",async()=>{
 const store=new MemoryStore();let snapshots=0,probes=0;const original=store.snapshot.bind(store);store.snapshot=async()=>{snapshots++;return original()};store.metaVersion=async()=>{probes++;return store.data.version};
 const a=await login(store,"palak"),b=await login(store,"kshitij");
 const packet={action:"sync",clientVersion:8,featureVersion:10,delta:2,channel:"Kshitij"};
 const first=await call(store,a,packet);assert.equal(first.ok,true);assert.ok(first.syncTicket);
 const previous=snapshots,follow={...packet,revision:first.revision,snapshot:first.snapshot,syncTicket:first.syncTicket};
 const fast=await call(store,a,follow);assert.equal(fast.probe,true);assert.equal(snapshots,previous);assert.equal(probes,1);
 // A different account cannot reuse the first account's ticket.
 const wrong=await call(store,b,follow);assert.equal(wrong.probe,undefined);assert.ok(snapshots>previous);
 const fresh=await call(store,a,packet),next={...packet,revision:fresh.revision,snapshot:fresh.snapshot,syncTicket:fresh.syncTicket};
 const msg=randomUUID();assert.equal((await call(store,b,{action:"mutate",table:"messages",method:"POST",row:{id:msg,recipient:"Palak",body:"Instant test"}})).ok,true);
 const changed=await call(store,a,next);assert.notEqual(changed.probe,true);assert.ok((changed.messagePatch?.upsert||changed.messages).some(m=>m.id===msg));
 assert.equal((await call(store,a,{action:"receipt",op:"combined",seen:[msg],delivered:[]})).ok,true);
 const sender=await call(store,b,{...packet,channel:"Palak"});assert.ok(sender.messages.find(x=>x.id===msg).seen_by.includes("Palak"));
 // Revocation increments the version, forcing fresh authorization.
 const prior={...packet,channel:"Palak",revision:sender.revision,snapshot:sender.snapshot,syncTicket:sender.syncTicket};
 assert.equal((await call(store,a,{action:"account",op:"suspend",username:"kshitij"})).ok,true);
 const denied=await call(store,b,prior);assert.equal(denied.code,"unauthorized");
});
test("revision probe reads only version and initialized from the existing server-only table",async()=>{
 let request;const store=new SupabaseStore({url:"https://xyz.supabase.co",key:"sb_secret_test",secret},async(url,opts)=>{request={url,opts};return Response.json([{version:42,initialized:true}])});
 assert.equal(await store.metaVersion(),42);assert.match(request.url,/\/rest\/v1\/campus_meta_v1\?id=eq\.1&select=version,initialized$/);assert.equal(request.opts.headers.apikey,"sb_secret_test");
});

test("custom statuses belong to their authenticated author, sync to teammates, expire and clear",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij");
 const sync=token=>call(store,token,{action:"sync",featureVersion:10,clientVersion:8});
 const set=(data)=>call(store,b,{action:"customStatus",op:"set",text:"Working on a reel",emoji:"👩🏽‍💻",duration:"hour",...data});
 const t=Date.now(),result=await set({username:"palak"});assert.equal(result.ok,true,result.error);
 assert.ok(result.customStatus.expiresAt>=t+3600000&&result.customStatus.expiresAt<=Date.now()+3600000);
 for(const token of [a,b]){
  const profiles=(await sync(token)).profiles;
  assert.deepEqual(profiles.find(p=>p.name==="Kshitij").customStatus,result.customStatus);
  assert.equal(profiles.find(p=>p.name==="Palak").customStatus,null);
 }
 for(const invalid of [{text:"x".repeat(121)},{text:"line\nbreak"},{text:"",emoji:""},{emoji:"abc"},{emoji:"😀😀"},{duration:"forever"}]){
  assert.equal((await set(invalid)).ok,false);
 }
 const keep=await set({text:"Editing",duration:"keep"});assert.equal(keep.customStatus.expiresAt,result.customStatus.expiresAt);
 const today=await set({duration:"today"});assert.equal((today.customStatus.expiresAt+19800000)%86400000,0);
 const permanent=await set({duration:"never",emoji:"",text:"Available"});assert.equal(permanent.customStatus.expiresAt,null);
 assert.equal((await run(store,{action:"customStatus",op:"clear"})).code,"unauthorized");
 store.data.records.users.find(u=>u.username==="kshitij").customStatus.expiresAt=Date.now()-1;
 assert.equal((await sync(a)).profiles.find(p=>p.name==="Kshitij").customStatus,null);
 assert.equal((await set({duration:"keep"})).ok,false);
 assert.equal((await call(store,b,{action:"customStatus",op:"clear"})).customStatus,null);
 assert.equal((await sync(a)).profiles.find(p=>p.name==="Kshitij").customStatus,null);
 assert.equal(store.data.records.users.find(u=>u.username==="kshitij").customStatus,undefined);
});

test("original profile photo is private to authenticated members, preserves bytes and replaces cleanly",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),b=await login(store,"kshitij"),id=randomUUID();
 const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jXSsAAAAASUVORK5CYII=","base64"),photo="data:image/jpeg;base64,/9j/";
 const upload=packet=>call(store,b,{action:"media",id,...packet});
 assert.equal((await upload({op:"begin",name:"original.png",mime:"image/png",size:png.length})).ok,true);
 assert.equal((await upload({op:"chunk",index:0,data:png.toString("base64")})).ok,true);
 assert.equal((await upload({op:"finish"})).ok,true);
 assert.equal((await call(store,a,{action:"photo",photo,photoAsset:id})).code,"forbidden");
 assert.equal((await call(store,a,{action:"media",op:"get",id,index:0})).code,"forbidden");
 const crop={x:.25,y:.125,w:.5,h:.75};
 for(const bad of [{x:-1,y:0,w:1,h:1},{x:.8,y:0,w:.5,h:1},{x:0,y:0,w:0,h:1},{x:"0",y:0,w:1,h:1}]){
  assert.equal((await call(store,b,{action:"photo",photo,photoAsset:id,photoCrop:bad})).ok,false);
 }
 const result=await call(store,b,{action:"photo",photo,photoAsset:id,photoCrop:crop});assert.equal(result.ok,true,result.error);assert.equal(result.photoAsset.id,id);
 const sync=await call(store,a,{action:"sync",featureVersion:10,clientVersion:8});
 assert.equal(sync.profiles.find(p=>p.name==="Kshitij").photoAsset.id,id);
 assert.deepEqual(sync.profiles.find(p=>p.name==="Kshitij").photoCrop,crop);
 const url="https://skool-test.vercel.app/api/workspace?media="+id;
 const options={store,config:{secret}};
 assert.equal((await mediaGet(new Request(url),options)).status,401);
 const res=await mediaGet(new Request(url,{headers:{cookie:"__Host-skool-session="+a}}),options);
 assert.equal(res.status,200);assert.equal(res.headers.get("content-type"),"image/png");assert.deepEqual(Buffer.from(await res.arrayBuffer()),png);
 const clear=await call(store,b,{action:"photo",photo:"",photoAsset:null});assert.equal(clear.ok,true);
 assert.equal(store.files.size,0);assert.equal(store.data.records.users.find(p=>p.name==="Kshitij").photoCrop,undefined);
 assert.equal((await mediaGet(new Request(url,{headers:{cookie:"__Host-skool-session="+a}}),options)).status,403);
});

test("deadline approval reminders are admin-only, shared by sessions and stop when decided",async()=>{
 const store=new MemoryStore(),a=await login(store,"palak"),a2=await login(store,"palak"),b=await login(store,"kshitij");
 const date=Date.now(),today=new Date(date+19800000).toISOString().slice(0,10),future=new Date(date+19800000+86400000).toISOString().slice(0,10),past=new Date(date+19800000-86400000).toISOString().slice(0,10);
 const task=(due,status="Review",approval="Pending")=>({id:randomUUID(),title:"Reel",status,due,approval:{status:approval,by:"Kshitij",event_id:randomUUID()}});
 const t=task(today),over=task(past),upcoming=task(future),approved=task(today,"Done","Approved"),unsubmitted=task(today,"In progress","Withdrawn");
 store.data.records.tasks=[t,over,upcoming,approved,unsubmitted];
 const poll=token=>call(store,token,{action:"approvalDeadlineReminders"});
 assert.equal((await poll(b)).code,"forbidden");
 const first=await poll(a);assert.deepEqual(first.reminders.map(r=>r.id).sort(),[t.id,over.id].sort());
 assert.ok(first.nextAt>=date+90*60000&&first.nextAt<=Date.now()+90*60000);
 assert.deepEqual((await poll(a2)).reminders,[]);
 // Simulate 90 minutes elapsed; one task has been approved in the meantime.
 for(const [key,v] of Object.entries(store.data.cache))if(key.startsWith("approval_due_"))v.expires=Date.now()-1;
 store.data.records.tasks.find(r=>r.id===t.id).approval.status="Approved";
 assert.deepEqual((await poll(a2)).reminders.map(r=>r.id),[over.id]);
 assert.deepEqual((await poll(a)).reminders,[]);
});

test("QoL profile uploads reserve capacity separate from abandoned chat files and use larger chunks without reducing image quality",async()=>{
 const store=new MemoryStore(),member=await login(store,"kshitij"),admin=await login(store,"palak");
 for(let i=0;i<8;i++)assert.equal((await call(store,member,{action:"media",op:"begin",id:randomUUID(),name:"draft.zip",mime:"application/octet-stream",size:10})).ok,true);
 const blocked=await call(store,member,{action:"media",op:"begin",id:randomUUID(),name:"another.zip",mime:"application/octet-stream",size:10});assert.equal(blocked.ok,false);
 const id=randomUUID(),size=3*384*1024+10,bytes=Buffer.alloc(size);Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);
 const upload=p=>call(store,member,{action:"media",id,...p});
 const begin=await upload({op:"begin",name:"hd.png",mime:"image/png",size,profileUpload:true});assert.equal(begin.ok,true,begin.error);assert.equal(begin.chunkSize,2*1024*1024);
 const part=await upload({op:"chunkBatch",parts:[{index:0,data:bytes.toString("base64")}]});assert.equal(part.ok,true,part.error);
 assert.equal((await upload({op:"finish"})).ok,true);
 const result=await call(store,member,{action:"photo",photo:"data:image/jpeg;base64,/9j/",photoAsset:id,photoCrop:{x:0,y:0,w:1,h:1}});assert.equal(result.ok,true,result.error);assert.equal(result.photoAsset.size,size);
 const media=await mediaGet(new Request("https://skool-test.vercel.app/api/workspace?media="+id,{headers:{cookie:"__Host-skool-session="+admin}}),{store,config:{secret}});
 assert.equal(media.status,200);assert.deepEqual(Buffer.from(await media.arrayBuffer()),bytes);
});
test("QoL sync retains month-old active and pending tasks for other authorized team members",async()=>{
 const store=new MemoryStore(),member=await login(store,"kshitij"),other=await login(store,"samarth"),admin=await login(store,"palak");
 const ids=[];
 for(const status of ["To do","In progress","Review","Changes"]){const id=randomUUID();ids.push(id);
  const r=await call(store,member,{action:"mutate",table:"tasks",method:"POST",row:{id,title:"Old "+status,description:"",kind:"Task",priority:"This week",brand:"",assignees:["Kshitij"],status,link:"",due:"2026-01-01"}});
  assert.equal(r.ok,true,r.error);const t=store.data.records.tasks.find(t=>t.id===id);t.created_at="2025-01-01T00:00:00.000Z";if(status==="Review")t.approval={status:"Pending",by:"Kshitij",at:t.created_at};
 }
 const sync={action:"sync",clientVersion:8,featureVersion:10};
 for(const token of [member,other,admin]){const r=await call(store,token,sync);assert.equal(r.ok,true);for(const id of ids)assert.ok(r.tasks.some(t=>t.id===id))}
});

test("member can transfer someone else's regular team task to themselves and back, while pending approval and admin privacy remain protected",async()=>{
 const store=new MemoryStore(),admin=await login(store,"palak"),member=await login(store,"kshitij"),other=await login(store,"samarth");
 const id=randomUUID(),row={id,title:"Other teammate task",description:"",kind:"Task",priority:"This week",brand:"",assignees:["Samarth"],status:"In progress",link:"",due:"2027-01-05"};
 assert.equal((await call(store,other,{action:"mutate",table:"tasks",method:"POST",row})).ok,true);
 const transfer=(token,name,task=id)=>call(store,token,{action:"taskAction",op:"transfer",id:task,assignees:[name]});
 assert.equal((await transfer(member,"Kshitij")).ok,true);
 for(const token of [member,other,admin]){
  const s=await call(store,token,{action:"sync",clientVersion:8,featureVersion:10});assert.deepEqual(s.tasks.find(t=>t.id===id).assignees,["Kshitij"]);
 }
 assert.equal((await transfer(member,"Samarth")).ok,true);
 assert.equal((await transfer(admin,"Kshitij")).ok,true);
 assert.equal((await transfer(admin,"Samarth")).ok,true);
 assert.equal((await transfer(member,"Palak")).code,"forbidden");
 assert.equal((await call(store,other,{action:"taskAction",op:"submit",id,event_id:randomUUID()})).ok,true);
 assert.equal((await transfer(member,"Kshitij")).ok,false);
 const privateId=randomUUID();
 assert.equal((await call(store,admin,{action:"mutate",table:"tasks",method:"POST",row:{...row,id:privateId,assignees:["Palak"]}})).ok,true);
 assert.equal((await transfer(member,"Kshitij",privateId)).code,"forbidden");
});
