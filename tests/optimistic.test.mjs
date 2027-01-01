import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const source=fs.readFileSync(new URL("../public/app.js",import.meta.url),"utf8");
const slice=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
const helpers=slice("function putLocalTask(","async function mutate(");
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const fixture=()=>{
 const ctx={tasks:[{id:"t",title:"Original",assignees:["Admin"],status:"To do"}],messages:[{id:"m",created_at:"2026-12-23T00:00:00Z",body:"hello",reactions:[]}],groups:[],comments:[{task_id:"t",body:"note"}],stars:new Set(),replyTo:"",cloud:{provider:"google"},fastLocks:new Map(),fastEpoch:0,activeWrites:0,started:false,me:()=>"Member",now:()=>"2026-12-23T00:00:00Z",scheduleSendSync:()=>{},googleCall:null};
 vm.createContext(ctx);vm.runInContext(helpers,ctx);return ctx;
};
test("task optimistic update is visible before acknowledgement, canonical response wins",async()=>{
 const c=fixture(),d=deferred();c.googleCall=()=>d.promise;
 const p=c.fastTaskMutation("PATCH",{title:"Fast"},"t");
 assert.equal(c.tasks[0].title,"Fast");assert.equal(c.activeWrites,1);assert.equal(c.fastEpoch,1);
 d.resolve({ok:true,task:{id:"t",title:"Canonical",assignees:["Admin"],status:"In progress"}});
 await p;assert.equal(c.tasks[0].title,"Canonical");assert.equal(c.activeWrites,0);assert.equal(c.fastLocks.size,0)
});
test("task delete and creation are immediate, rejected delete restores row and comments",async()=>{
 const c=fixture(),d=deferred();c.googleCall=()=>d.promise;
 const p=c.fastTaskMutation("DELETE",null,"t");assert.equal(c.tasks.length,0);assert.equal(c.comments.length,1);
 d.reject(Error("Rejected"));await assert.rejects(p,/Rejected/);assert.equal(c.tasks[0].title,"Original");assert.equal(c.comments.length,1);
 const second=deferred();c.googleCall=()=>second.promise;
 const q=c.fastTaskMutation("POST",{id:"new",title:"New",assignees:["Member"]},"new");
 assert.equal(c.tasks[0].id,"new");second.resolve({ok:true,task:{id:"new",title:"New",assignees:["Member"]}});await q;
});
test("same record saves cannot overlap, different records can save concurrently",async()=>{
 const c=fixture(),d=deferred(),e=deferred();c.googleCall=p=>p.id==="t"?d.promise:e.promise;
 const p=c.fastTaskMutation("PATCH",{title:"One"},"t");
 await assert.rejects(c.fastTaskMutation("PATCH",{title:"Two"},"t"),/still saving/);
 const q=c.fastTaskMutation("POST",{id:"other",title:"Other",assignees:[]},"other");
 assert.equal(c.activeWrites,2);assert.equal(c.tasks.length,2);
 d.resolve({ok:true});e.resolve({ok:true});await Promise.all([p,q]);assert.equal(c.activeWrites,0)
});
test("message delete and reactions appear immediately and roll back on error",async()=>{
 const c=fixture(),d=deferred();c.googleCall=()=>d.promise;
 const p=c.fastMessageAction({action:"reaction",id:"m",emoji:"👍",active:true});assert.equal(c.messages[0].reactions[0].emoji,"👍");d.resolve({ok:true});await p;
 const e=deferred();c.googleCall=()=>e.promise;const q=c.fastMessageAction({action:"deleteForMe",id:"m"});assert.equal(c.messages.length,0);e.reject(Error("Offline"));await assert.rejects(q,/Offline/);assert.equal(c.messages[0].body,"hello");
 const f=deferred();c.googleCall=()=>f.promise;const a=c.fastMessageAction({action:"chatAction",op:"delete",id:"m"});assert.equal(c.messages[0].deleted,true);assert.equal(c.messages[0].body,"");f.resolve({ok:true});await a;
});
test("optimistic checklist increments version, records completion and keeps original intact",()=>{
 const c=fixture();vm.runInContext(slice("function optimisticChecklist(","let checklistBusy"),c);
 const t={checklist:[{id:"i",text:"test",done:false}]};
 const list=c.optimisticChecklist(t,{command:"toggle",item:"i",done:true});
 assert.equal(list[0].done,true);assert.equal(list[0].doneBy,"Member");assert.equal(t.checklist[0].done,false);
});
test("optimistic epoch protects in-flight sync and history, task controls are not admin-only",()=>{
 assert.match(source,/cloud!==current\|\|epoch!==fastEpoch/);
 assert.match(source,/cloud!==session\|\|epoch!==fastEpoch/);
 assert.match(source,/function canManage\(t\)\{return !!t&&!!me\(\)&&/);
});

test("rapid checklist check and uncheck both render before first acknowledgement",async()=>{
 const c=fixture(),d=deferred(),e=deferred(),sent=[];
 c.tasks[0].checklist=[{id:"i",text:"review",done:false}];c.tasks[0].checklistVersion=0;
 c.refreshChecklist=()=>{};c.refreshQueryTasks=()=>{};c.toast=()=>{};
 c.googleCall=p=>{sent.push(p);return sent.length===1?d.promise:e.promise};
 vm.runInContext(slice("function optimisticChecklist(","async function sendChecklist("),c);
 c.queueChecklist(c.tasks[0],{command:"toggle",item:"i",done:true});
 assert.equal(c.tasks[0].checklist[0].done,true);
 c.queueChecklist(c.tasks[0],{command:"toggle",item:"i",done:false});
 assert.equal(c.tasks[0].checklist[0].done,false);assert.equal(sent.length,1);
 d.resolve({task:{...c.tasks[0],checklist:[{id:"i",text:"review",done:true}],checklistVersion:1}});
 await new Promise(r=>setImmediate(r));assert.equal(sent.length,2);assert.equal(sent[1].version,1);assert.equal(c.tasks[0].checklist[0].done,false);
 e.resolve({task:{...c.tasks[0],checklistVersion:2}});await new Promise(r=>setImmediate(r));assert.equal(c.activeWrites,0);assert.equal(c.tasks[0].checklist[0].done,false);
});
test("ZIP supports one or one hundred original files, including duplicate filenames",async()=>{
 const c=fixture();Object.assign(c,{TextEncoder,Blob});vm.runInContext(slice("function crc32(","async function downloadBatch("),c);
 for(const count of [1,100]){
  const zip=c.zipStored(Array.from({length:count},(_,i)=>({name:"image.png",data:new Uint8Array([i,2,3])})));
  const bytes=new Uint8Array(await zip.arrayBuffer()),view=new DataView(bytes.buffer);
  assert.equal(view.getUint32(0,true),0x04034b50);
  assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);
  assert.equal(view.getUint16(bytes.length-12,true),count);
 }
});

test("admin pinboard is absent for members on both Home and Work",()=>{
 const c=fixture();
 Object.assign(c,{employees:[{name:"Palak",role:"Admin"},{name:"Member",role:"Member"},{name:"Other",role:"Member"}],page:"Home",isAdmin:()=>false,icon:()=>"",mobileNotes:(_action,people)=>people.map(p=>p.name).join(","),boardSummary:()=>""});
 vm.runInContext(slice("function taskPeople(","function taskStatuses("),c);
 vm.runInContext(slice("function boards(","function mobileNotes("),c);
 assert.ok(!c.boards().includes("Palak"));
 assert.ok(!c.boards("work-member").includes("Palak"));
 assert.ok(c.boards().includes("Other"));
 c.isAdmin=()=>true;
 assert.ok(c.boards().includes("Palak"));
});

test("ten pin colors, valid custom colors and contrast on bright and dark paper",()=>{
 const c=vm.createContext({});
 vm.runInContext(slice("const pinPalette=","function pinColorForm("),c);
 assert.equal(vm.runInContext("pinPalette.length",c),10);
 assert.equal(c.pinAppearance({pinColor:"#ffffff"}).ink,"#000000");
 assert.equal(c.pinAppearance({pinColor:"#000000"}).ink,"#FFFFFF");
 assert.equal(c.pinAppearance({pinColor:"bad",paper:"#A5DED5"}).paper,"#A5DED5");
 assert.equal(c.pinAppearance({pinColor:"#123456"}).paper,"#123456");
});

test("chat headers render for both roles and role controls are admin-only",()=>{
 const c=vm.createContext({cloudProfiles:[{name:"Other",role:"Member",username:"other",active:true},{name:"Admin",role:"Admin",username:"admin",active:true}],cloud:{username:"admin"},chatWith:"Team",me:()=>"Admin",groupFor:()=>null,channelAvatar:()=>"",channelName:n=>n,esc:s=>String(s),icon:()=>"",typingNames:[],member:()=>({role:"Member"}),supportsV06:()=>true,supportsV08:()=>true,supportsV09:()=>true,isAdmin:()=>false});
 vm.runInContext(slice("function activeCustomStatus(","function statusEmojiValid("),c);
 vm.runInContext(slice("function chatHeaderStatus(","function webChatSlug("),c);
 for(const chat of ["Team","Other","Admin"]){c.chatWith=chat;assert.ok(c.chatHeader().includes("Chat options"));assert.ok(!c.chatHeader().includes("chat-role-button"))}
 c.isAdmin=()=>true;c.chatWith="Other";assert.ok(c.chatHeader().includes("Make admin"));
 c.chatWith="Admin";assert.ok(!c.chatHeader().includes("chat-role-button"));
 assert.doesNotMatch(source,/\bisOwner\b/);
});

test("query selector uses all permitted tasks instead of only active tasks",()=>{
 const c=fixture();
 Object.assign(c,{taskOrder:xs=>xs,canUpdate:t=>!t.private,esc:String,statusLabel:s=>s==="Done"?"Approved":s});
 vm.runInContext(slice("function queryTasks(","function refreshQueryTasks("),c);
 c.tasks=[{id:"active",title:"Active",status:"To do"},{id:"done",title:"Finished",status:"Done"},{id:"private",title:"Private",status:"Done",private:true}];
 assert.deepEqual(Array.from(c.queryTasks(),t=>t.id),["active","done"]);
 assert.match(c.queryTaskOptions(c.queryTasks()),/Finished · Approved/);
 c.tasks.push({id:"new",title:"New task",status:"Review"});
 c.tasks=c.tasks.filter(t=>t.id!=="active");
 assert.deepEqual(Array.from(c.queryTasks(),t=>t.id),["done","new"]);
 assert.doesNotMatch(c.queryTaskOptions(c.queryTasks()),/Private|value="active"/);
});
test("dashboard tiles include task identity, date, status and progress whilst preserving click action",()=>{
 const c=vm.createContext({taskOrder:xs=>xs,esc:String,icon:()=>"",taskFocusLabel:()=>"",formatDate:x=>x,priorityTag:()=>"<span>Task completed</span>",status:()=>"<progress value=100></progress>"});
 vm.runInContext(slice("function taskTiles(","function listTasks("),c);
 const html=c.taskTiles([{id:"123",title:"Finished reel",assignees:["Member"],status:"Done",due:"2026-12-23"}]);
 for(const part of ["dashboard-task-grid","dashboard-task-tile",'data-act="task"','data-val="123"',"Finished reel","Member","2026-12-23","progress"])assert.ok(html.includes(part));
 assert.match(c.taskTiles([]),/No tasks here yet/);
});

test("sending one click starts transport and appends message before server acknowledgement; coalesces redraw",async()=>{
 const d=deferred(),frames=[],nodes=[],sent=[],toasts=[];let paints=0,syncs=0;
 const pane={querySelectorAll:()=>nodes,querySelector:()=>null,append:el=>nodes.push(el),scrollTop:0,scrollHeight:200};
 const c=vm.createContext({
  cloud:{provider:"google"},page:"Chat",started:true,chatWith:"Team",renderedChannel:"Team",hiddenChats:new Set(),pendingDeletes:new Set(),outbox:new Map(),messages:[],
  $:()=>pane,document:{createElement:()=>{const template={content:{}};Object.defineProperty(template,"innerHTML",{set(v){template.content.firstElementChild={dataset:{messageId:v}}}});return template}},
  messageChannel:r=>r.recipient,messageNode:r=>r.id,messageSignature:r=>r.delivery,requestAnimationFrame:fn=>frames.push(fn),refreshChat:()=>paints++,scheduleSendSync:()=>syncs++,googleCall:p=>{sent.push(p);return d.promise},toast:s=>toasts.push(s)
 });
 vm.runInContext(slice("let chatPaintFrame=","function profileHead("),c);
 c.queueMessage({id:"one",recipient:"Team",sender:"Member",body:"Hello"});
 assert.equal(sent.length,1);assert.equal(nodes.length,1);assert.equal(nodes[0]._signature,"sending");assert.equal(paints,0);assert.equal(frames.length,1);
 frames.shift()();assert.equal(paints,0);frames.shift()();assert.equal(paints,1);
 d.resolve({ok:true,message:{id:"one",recipient:"Team",sender:"Member",body:"Hello"}});
 await new Promise(r=>setImmediate(r));assert.equal(c.outbox.get("one").status,"sent");assert.equal(syncs,1);
 const failed=deferred();c.googleCall=()=>failed.promise;c.queueMessage({id:"two",recipient:"Team",sender:"Member",body:"Retry me"});assert.equal(nodes.length,2);
 failed.reject(Error("Offline"));await new Promise(r=>setImmediate(r));assert.equal(c.outbox.get("two").status,"failed");assert.match(toasts.at(-1),/Retry/);
});

test("notification polling prioritizes visible pages and skips overlapping requests",()=>{
 let calls=0;const c=vm.createContext({started:true,cloud:{provider:"google"},cloudHealthy:true,document:{hidden:false},state:{prefs:{notifications:true}},page:"Home",syncing:false,historyLoading:false,activeWrites:0,lastSyncAttempt:0,pull:()=>calls++});
 vm.runInContext(slice("function workspacePollInterval(","let refreshing=null;"),c);
 assert.equal(c.workspacePollInterval(false,true,true,"Chat","google"),500);
 assert.equal(c.workspacePollInterval(false,true,true,"Home","google"),750);
 assert.equal(c.workspacePollInterval(true,true,true,"Home","google"),1000);
 assert.equal(c.workspacePollInterval(true,true,false,"Home","google"),45000);
 c.workspacePollTick();assert.equal(calls,1);c.activeWrites=1;c.workspacePollTick();assert.equal(calls,1);c.activeWrites=0;c.syncing=true;c.workspacePollTick();assert.equal(calls,1);
});
test("confirmed query result updates locally without waiting on a second sync",async()=>{
 let calls=0,pulls=0,scheduled=0;
 const c=vm.createContext({cloud:{provider:"google"},fastEpoch:0,activeWrites:0,syncing:false,queries:[],googleCall:async()=>{calls++;return {ok:true,query:{id:"q",updated_at:"2026-12-24T00:00:00Z"}}},supportsV06:()=>true,pull:async()=>pulls++,scheduleSendSync:()=>scheduled++});
 vm.runInContext(slice("async function writeAndReconcile(","const dateKey="),c);
 await c.sendQuery({op:"create",id:"q"});assert.equal(calls,1);assert.equal(pulls,0);assert.equal(scheduled,1);assert.equal(c.queries[0].id,"q");assert.equal(c.activeWrites,0);
});

test("composer sends on Enter, keeps Shift+Enter and IME text intact",()=>{
 let sends=0,prevented=0;
 const c=vm.createContext({});
 vm.runInContext(slice("function composerKeydown(","document.addEventListener(\"keydown\",composerKeydown)"),c);
 const target={matches:()=>true,form:{requestSubmit:()=>sends++}};
 const event={target,key:"Enter",preventDefault:()=>prevented++};
 c.composerKeydown({...event,shiftKey:true});c.composerKeydown({...event,isComposing:true});
 assert.equal(sends,0);assert.equal(prevented,0);
 c.composerKeydown(event);assert.equal(sends,1);assert.equal(prevented,1);
 c.composerKeydown({...event,repeat:true});assert.equal(sends,1);
 assert.match(source,/<textarea name="body" rows="1"/);
});
test("cloud warnings require a sustained failure and are rate limited",()=>{
 let now=1000000,toasts=0;
 const c=vm.createContext({Date:{now:()=>now},cloudHealthy:true,started:false,activeModal:false,toast:()=>toasts++,console:{debug(){}}});
 vm.runInContext(slice("let syncFailureCount=","const fastLocks="),c);
 c.syncFailed(Error());now+=8000;c.syncSucceeded();c.syncFailed(Error());assert.equal(toasts,0);
 now+=8000;c.syncFailed(Error());now+=8000;c.syncFailed(Error());assert.equal(toasts,1);
 c.syncSucceeded();now+=1000;c.syncFailed(Error());now+=8000;c.syncFailed(Error());now+=8000;c.syncFailed(Error());assert.equal(toasts,1);
 now+=120000;c.syncFailed(Error());assert.equal(toasts,2);
});
test("assigned members can work on a shared admin task without managing it",()=>{
 const c=vm.createContext({me:()=>"Member",isAdmin:()=>false,member:n=>({role:n==="Admin"?"Admin":"Member"})});
 vm.runInContext(slice("function canManage(","function taskDetail("),c);
 assert.equal(c.canUpdate({assignees:["Admin","Member"]}),true);
 assert.equal(c.canManage({assignees:["Admin","Member"]}),false);
 assert.equal(c.canUpdate({assignees:["Admin"]}),false);
});
test("visible images replace thumbnail with original bytes even if thumbnail is already shown",async()=>{
 let callback,observed=0,loaded=0;
 const img={getAttribute:()=>"data:image/jpeg;base64,old"};
 const label={textContent:""};
 const tile={dataset:{mediaId:"one"},isConnected:true,querySelector:s=>s===".inline-media-status"?label:s.includes("img")?img:null};
 const cache=new Map();
 const c=vm.createContext({document:{hidden:false,querySelectorAll:()=>[tile]},IntersectionObserver:class{constructor(cb){callback=cb}observe(){observed++}unobserve(){}disconnect(){}},autoMediaObserver:null,autoMediaBusy:false,mediaLoading:false,LARGE_PREVIEW:32*1024*1024,cloud:{},mediaCache:cache,findAttachment:()=>({id:"one",mime:"image/png",name:"photo.png"}),loadMediaBlob:async()=>{loaded++;cache.set("one",{url:"blob:original"})},setTimeout(){}});
 vm.runInContext(slice("function observeChatMedia(","async function playInline("),c);
 c.observeChatMedia();assert.equal(observed,1);
 callback([{target:tile,isIntersecting:true}]);
 await new Promise(r=>setImmediate(r));
 assert.equal(loaded,1);assert.equal(img.src,"blob:original");assert.equal(tile.dataset.originalReady,"yes");
 c.observeChatMedia();assert.equal(observed,1);
});
test("large upload retries only missing chunks and reports committed progress",async()=>{
 const calls=[],progress=[],size=5*1024*1024,step=2*1024*1024;
 const c=vm.createContext({Uint8Array,Math,Set,Array,Error,makeMediaThumb:async()=>"",bytes64:b=>String(b.length)});
 vm.runInContext(slice("async function uploadFileParts(","function abortBatchUploads("),c);
 const f={name:"clip.mp4",size,slice:(start,end)=>({arrayBuffer:async()=>new ArrayBuffer(end-start)})};
 await c.uploadFileParts(f,"video/mp4","id",async p=>{
  calls.push(p);
  if(p.op==="begin")return {chunkSize:step,missing:[1,2]};
  if(p.op==="finish")return {attachment:{id:"id",size}};
  return {ok:true};
 },()=>{},n=>progress.push(n));
 assert.deepEqual(calls.filter(x=>x.op==="chunkBatch").map(x=>x.parts[0].index),[1,2]);
 assert.equal(progress[0],step);assert.equal(progress.at(-1),size);
});
test("streamed ZIP emits valid descriptors and central directory without buffering complete files",async()=>{
 const pieces=[],c=vm.createContext({TextEncoder,Uint32Array,Uint8Array,DataView,Set,Math,Error});
 vm.runInContext(slice("const crcTable=","function zipStored("),c);
 vm.runInContext(slice("async function streamZIP(","async function saveLargeZIP("),c);
 const files=[{name:"clip.mp4",size:3},{name:"clip.mp4",size:2}],content=[[1,2,3],[4,5]];
 await c.streamZIP(files,{write:async bytes=>pieces.push(Buffer.from(bytes))},async function*(f){const bytes=content[files.indexOf(f)];for(const b of bytes)yield new Uint8Array([b])});
 const zip=Buffer.concat(pieces),end=zip.length-22,offset=zip.readUInt32LE(end+16);
 assert.equal(zip.readUInt32LE(end),0x06054b50);assert.equal(zip.readUInt16LE(end+10),2);
 assert.equal(zip.readUInt32LE(offset),0x02014b50);assert.equal(zip.readUInt16LE(offset+8),0x808);
 assert.equal(zip.readUInt32LE(offset+16),0x55bc801d);assert.equal(zip.readUInt32LE(offset+24),3);
 assert.ok(zip.includes(Buffer.from("1-clip.mp4")));
});

test("approval notifications are private to requester and reviewers, not coassignees",()=>{
 const seen=new Map(),notices=[];let name="Creator",admin=false;
 const c=vm.createContext({cloud:{username:"creator"},me:()=>name,isAdmin:()=>admin,supportsV09:()=>true,localStorage:{getItem:k=>seen.get(k),setItem:(k,v)=>seen.set(k,v)},notify:(...x)=>notices.push(x),toast:()=>{},state:{prefs:{notifications:true}}});
 vm.runInContext(slice("function approvalChanged(","function taskWorkflowHTML("),c);
 const pending={id:"task",title:"Review",created_by:"Creator",assignees:["Creator","Colleague"],approval:{status:"Pending",by:"Creator",event_id:"submit"}};
 const decided={...pending,status:"Done",approval:{...pending.approval,status:"Approved",decided_by:"Reviewer",event_id:"approve"}};
 c.approvalNotifications([], [pending]);c.approvalNotifications([], [pending]);
 assert.deepEqual(notices.map(x=>x[0]),["Approval request sent"]);
 assert.equal(c.approvalChanged(pending.approval,decided.approval),true);
 c.approvalNotifications([pending],[decided]);assert.equal(notices.at(-1)[0],"Work approved");
 name="Colleague";c.cloud.username="colleague";c.approvalNotifications([], [pending]);c.approvalNotifications([pending],[decided]);assert.equal(notices.length,2);
 name="Reviewer";c.cloud.username="reviewer";admin=true;c.approvalNotifications([], [pending]);c.approvalNotifications([pending],[decided]);assert.equal(notices.length,3);assert.equal(notices.at(-1)[0],"New approval request");
});
test("birthdays are annual, valid month/day only and notified once per account per IST day",()=>{
 const notices=[],seen=new Set();const c=vm.createContext({campus:{birthdays:[{name:"Teammate",day:"02-29"},{name:"Former",day:"02-28"}]},employees:[{name:"Teammate"}],cloud:{username:"viewer"},supportsV10:()=>true,state:{prefs:{notifications:true}},me:()=>"Viewer",onceNotice:k=>{if(seen.has(k))return false;seen.add(k);return true},notify:(...x)=>notices.push(x),started:false,activeModal:false,istDay:()=>"2027-02-28",esc:x=>x});
 vm.runInContext(slice("function birthdayDate(","function invoicePage("),c);
 assert.equal(c.birthdayDate("02-29",2027),"2027-02-28");assert.equal(c.birthdayDate("02-29",2028),"2028-02-29");assert.equal(c.birthdayDate("04-31",2027),"");assert.equal(c.birthdayDate("1999-03-25",2027),"");
 c.checkBirthdays();c.checkBirthdays();assert.equal(notices.length,1);assert.match(notices[0][1],/Teammate/);assert.equal(notices[0][2].date,"2027-02-28");assert.match(c.birthdayBadge("Teammate"),/🎂/);
 c.checkBirthdays("2028-02-29");assert.equal(notices.length,2);
});
test("links use native safe anchors, no async popup bridge",()=>{
 const c=vm.createContext({URL,esc:x=>String(x).replace(/&/g,"&amp;").replace(/"/g,"&quot;"),webChatTarget:()=>""});
 vm.runInContext(slice("function externalURL(","function messageText("),c);
 assert.match(c.externalLinkHTML("https://example.com/?x=1&y=2","link","Open"),/href="https:\/\/example.com\/\?x=1&amp;y=2" target="_blank" rel="noopener noreferrer"/);
 assert.equal(c.externalLinkHTML("javascript:alert(1)","link","Invalid"),"Invalid");
});
test("uncached file download requests original bytes in the initial click without loading blob",async()=>{
 let clicked=false,called=false;const link={click(){clicked=true},remove(){}};
 const c=vm.createContext({findAttachment:()=>({id:"asset",name:"original.png",size:123}),mediaCache:new Map(),LARGE_PREVIEW:32*1024*1024,mediaURL:(a,d)=>"/api/workspace?media="+a.id+(d?"&download=1":""),document:{createElement:()=>link,body:{append(){}}},toast:()=>{},saveLargeMedia:()=>{called=true}});
 vm.runInContext(slice("async function downloadMedia(","function recurringFor("),c);
 const result=c.downloadMedia("asset");assert.ok(clicked);assert.equal(link.href,"/api/workspace?media=asset&download=1");assert.equal(link.download,"original.png");assert.equal(called,false);await result;
});

test("clock picker maps AM/PM, noon, midnight and arbitrary minutes without changing stored format",()=>{
 const c=vm.createContext({});
 vm.runInContext(slice("function clockParts(","function enhanceCampusControls("),c);
 assert.equal(c.clock24(12,0,"AM"),"00:00");assert.equal(c.clock24(12,0,"PM"),"12:00");
 assert.equal(c.clock24(1,47,"PM"),"13:47");assert.equal(c.clock24(0,0,"PM"),"");assert.equal(c.clock24(7,60,"AM"),"");
 assert.equal(c.formatClock12("00:05"),"12:05 AM");assert.equal(c.formatClock12("23:59"),"11:59 PM");
 assert.equal(c.controlLabel({type:"time",value:"13:47"}),"1:47 PM");
 const html=c.clockPickerHTML("13:47");assert.match(html,/data-clock-period="PM" aria-pressed="true"/);assert.match(html,/data-clock-hour="1" aria-pressed="true"/);assert.match(html,/data-clock-minute="47" aria-pressed="true"/);
});
test("busy upload automatically retries while suppressing overlapping local polling",async()=>{
 const waits=[],session={url:"workspace",token:"test"};let calls=0;
 const c=vm.createContext({cloud:session,activeWrites:0,googleRequest:async()=>{calls++;assert.equal(c.activeWrites,1);if(calls<6)throw Object.assign(Error("busy"),{code:"busy"});return {ok:true}},setTimeout:(fn,ms)=>{waits.push(ms);fn()}});
 vm.runInContext(slice("async function capturedMedia(","function renderBatchProgress("),c);
 assert.equal((await c.capturedMedia(session,{op:"chunk",id:"test"})).ok,true);assert.equal(calls,6);assert.equal(waits.length,5);assert.equal(c.activeWrites,0);
});

test("clock wheel clicks, scrolling and exact-minute apply preserve 24-hour values",()=>{
 const readout={textContent:""},wheels=["hour","minute","period"].map(wheel=>({dataset:{wheel},scrollTop:0,children:[]}));
 const pop={innerHTML:"",querySelector:s=>s===".clock-picker-readout"?readout:null,querySelectorAll:s=>s==="[data-wheel]"?wheels:[]};
 let committed=null;
 const c=vm.createContext({pop,icon:()=>"",addDays:()=>"2026-12-29",toast:()=>{},commit:v=>{committed=v}});
 vm.runInContext(slice("function clockParts(","function enhanceCampusControls("),c);
 vm.runInContext("let campusPicker={pop,el:{type:'time',required:true},year:2026,month:11,time:'13:47'};function commitCampusControl(v){commit(v)}",c);
 vm.runInContext(slice("function renderCampusCalendar(","if(typeof MutationObserver"),c);
 c.renderCampusCalendar();assert.equal(wheels[1].scrollTop,47*42);
 const click=dataset=>pop.onclick({target:{closest:()=>({dataset,hasAttribute:n=>Object.keys(dataset).some(k=>n==="data-"+k.replace(/[A-Z]/g,x=>"-"+x.toLowerCase()))})}});
 click({clockHour:"12"});click({clockPeriod:"AM"});click({clockMinute:"55"});
 assert.equal(readout.textContent,"12:55 AM");assert.equal(wheels[1].scrollTop,55*42);
 wheels[1].scrollTop=59*42;wheels[1].onscroll();assert.equal(readout.textContent,"12:59 AM");
 click({cal:"apply"});assert.equal(committed,"00:59");
});
test("read messages remove only their specific notifications and desktop popups",()=>{
 const removed=[],closed=[],notes=[{id:"n1",route:{type:"chat",messageId:"m1"}},{id:"n2",route:{type:"chat",messageId:"m2"}},{id:"n3",route:{type:"task",id:"m1"}}];
 const c=vm.createContext({notifications:notes,cloud:{},toastBox:{children:["m1","m2"].map(id=>({dataset:{messageId:id},remove:()=>removed.push(id)}))},window:{nativeDismissNotification:id=>closed.push(id)},refreshNotificationBadge:()=>{},$:()=>null,updateHTML:()=>{}});
 vm.runInContext(slice("function pruneReadMessageNotifications(","\n"),c);
 c.pruneReadMessageNotifications(["m1"]);assert.deepEqual([...c.notifications].map(n=>n.id),["n2","n3"]);assert.deepEqual(removed,["m1"]);assert.deepEqual(closed,["m1"]);
});
test("annotation rendering uses safe colors, rectangle and video timestamps",()=>{
 const c=vm.createContext({});vm.runInContext(slice("function annotationSVG(","function redrawAnnotations("),c);vm.runInContext(slice("function feedbackTime(","async function openMediaFeedback("),c);
 assert.match(c.annotationSVG({kind:"rectangle",points:[[.1,.2],[.5,.6]],color:"#2dd4bf"}),/<rect[^>]*stroke="#2dd4bf"/);
 assert.match(c.annotationSVG({kind:"note",points:[[.5,.5]],color:'" onclick="bad'}),/fill="#ff783f"/);
 assert.equal(c.feedbackTime(125.3),"2:05");
});
test("emoji catalog is complete for Unicode 15.1 and supports categories, search and variants",()=>{
 const data=JSON.parse(fs.readFileSync(new URL("../public/emoji-data.json",import.meta.url),"utf8"));
 assert.equal(data.version,"15.1");assert.equal(Object.values(data.groups).flat().length,3782);
 const c=vm.createContext({reactionEmoji:[],document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}}});
 vm.runInContext(slice("const composerEmoji=","function messageMediaHTML("),c);
 assert.ok(c.emojiRows(data.groups,"Flags","","base",[]).some(x=>x[0]==="🇮🇳"));
 assert.ok(c.emojiRows(data.groups,"People & Body","thumbs up","all",[]).some(x=>x[0]==="👍🏽"));
 assert.ok(c.emojiRows(data.groups,"People & Body","","🏽",[]).some(x=>x[0]==="👍🏽"));
 assert.ok(!c.emojiRows(data.groups,"People & Body","","base",[]).some(x=>x[0]==="👍🏽"));
 assert.ok(c.emojiRows(data.groups,"Smileys & Emotion","shaking face","base",[]).some(x=>x[0]==="🫨"));
});
test("multiple emoji insertions preserve picker and caret",()=>{
 const panel={hidden:false},field={value:"Hi ",selectionStart:3,selectionEnd:3,focus(){},setSelectionRange(a,b){this.selectionStart=a;this.selectionEnd=b},dispatchEvent(){this.events=(this.events||0)+1}};
 const c=vm.createContext({reactionEmoji:[],document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},$:s=>s.includes("textarea")?field:panel,Event:class{}});
 vm.runInContext(slice("const composerEmoji=","function messageMediaHTML("),c);
 c.insertEmoji("😀");c.insertEmoji("👍🏽");assert.equal(field.value,"Hi 😀👍🏽");assert.equal(panel.hidden,false);assert.equal(field.events,2);assert.equal(field.selectionStart,field.value.length);
 assert.deepEqual([...c.recentEmojis()],["👍🏽","😀"]);
});
test("server-confirmed outbox message immediately shows a sent tick",()=>{
 const c=vm.createContext({supportsV10:()=>true,me:()=>"Member",esc:x=>x});
 vm.runInContext(slice("function receiptHTML(","function linkPreviewHTML("),c);
 const m={sender:"Member",delivery:"sent"};
 assert.match(c.receiptHTML(m),/✓<\/span>/);assert.equal(c.receiptHTML({...m,delivery:"sending"}),"");
 assert.match(c.receiptHTML({...m,delivery:undefined,delivered_to:["Other"]}),/✓✓/);
 assert.match(c.receiptHTML({...m,delivery:undefined,seen_by:["Other"]}),/receipt seen/);
});
test("delivery acknowledgements run during unrelated writes and are not postponed by polling",async()=>{
 const tasks=[],requests=[],session={provider:"google"};
 const c=vm.createContext({supportsV10:()=>true,visibleMessages:()=>new Set(["seen"]),page:"Chat",isMobile:false,mobileChatOpen:true,chatWith:"Team",messageChannel:()=>"Team",messages:[{id:"seen",sender:"Other"},{id:"delivered",sender:"Other"}],me:()=>"Member",pruneReadMessageNotifications(){},badgeRefresh(){},updateHTML(){},contactHTML:()=>"",$:()=>null,receiptRunning:false,receiptTimer:null,cloud:session,started:true,activeWrites:1,googleCall:async p=>{requests.push(p);return {ok:true}},refreshChat(){},setTimeout:fn=>{tasks.push(fn);return tasks.length}});
 vm.runInContext(slice("const receiptPending=new Set();","function receiptHTML("),c);
 c.queueReceipts();c.queueReceipts();assert.equal(tasks.length,1);await tasks.shift()();assert.equal(requests.length,1);
 assert.deepEqual([...requests[0].seen],["seen"]);assert.deepEqual([...requests[0].delivered],["delivered"]);
 assert.deepEqual([...c.messages[0].seen_by],["Member"]);assert.deepEqual([...c.messages[1].delivered_to],["Member"]);
});

test("profile status editor allows custom content only and safely renders teammates' active statuses",()=>{
 const photo="data:image/jpeg;base64,YQ==",person={name:"Member",role:"Member",photo,color:"#345678",customStatus:{text:"<hello>",emoji:"👩🏽‍💻",expiresAt:null}};
 const c=vm.createContext({document:{addEventListener(){}},me:()=>"Member",member:()=>person,cloud:{},presenceOf:()=>"Online",safePhoto:p=>p===photo?p:"",esc:s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),icon:()=>"",avatar:()=>"<span>avatar</span>"});
 vm.runInContext(slice("function activeCustomStatus(","let removalTimer;"),c);
 assert.equal(c.activeCustomStatus(person,100),person.customStatus);
 assert.equal(c.activeCustomStatus({...person,customStatus:{...person.customStatus,expiresAt:100}},100),null);
 assert.equal(c.statusEmojiValid("👩🏽‍💻"),true);assert.equal(c.statusEmojiValid("😀😀"),false);assert.equal(c.statusEmojiValid("a"),false);
 assert.equal(c.customStatusExpiry("hour",null,100),3600100);assert.equal(c.customStatusExpiry("four-hours",null,100),14400100);assert.equal(c.customStatusExpiry("never",null,100),null);
 assert.match(c.profileCardHTML(person),/&lt;hello&gt;/);assert.match(c.profileCardHTML(person),/data-member-action="photo"/);assert.match(c.profileCardHTML(person),/data-member-action="edit-status"/);
 const other={...person,name:"Someone else"};assert.doesNotMatch(c.profileCardHTML(other),/data-member-action="edit-status"/);
 assert.match(c.profilePhotoHTML(other),/data:image\/jpeg;base64,YQ==/);assert.doesNotMatch(c.profilePhotoHTML({...other,photo:"javascript:bad"}),/javascript:/);
 assert.match(c.statusEditorHTML(person),/name="text"/);assert.match(c.statusEditorHTML(person),/name="emoji"/);assert.match(c.statusEditorHTML(person),/Until I clear it/);
});

test("enlarged profile picture uses authorized original media URL rather than low-resolution thumbnail",()=>{
 const photo="data:image/jpeg;base64,YQ==",asset={id:"ab123456-0000-1111-2222-123456789abc",mime:"image/png"};
 const c=vm.createContext({document:{addEventListener(){}},safePhoto:s=>s===photo?s:"",esc:String,icon:()=>"",mediaURL:a=>"/api/workspace?media="+a.id});
 vm.runInContext(slice("function activeCustomStatus(","let removalTimer;"),c);
 const html=c.profilePhotoHTML({name:"Member",photo,photoAsset:asset});
 assert.match(html,/src="\/api\/workspace\?media=ab123456-0000-1111-2222-123456789abc"/);assert.doesNotMatch(html,/legacy-profile-photo/);
 assert.match(c.profilePhotoHTML({name:"Member",photo}),/legacy-profile-photo/);
});
test("large visible images request the original without a lossy thumbnail or huge JS buffer",async()=>{
 let callback;const img={},label={textContent:""},tile={dataset:{mediaId:"large"},isConnected:true,querySelector:s=>s===".inline-media-status"?label:s.includes("img")?img:null};
 const c=vm.createContext({document:{hidden:false,querySelectorAll:()=>[tile]},IntersectionObserver:class{constructor(cb){callback=cb}observe(){}unobserve(){}disconnect(){}},autoMediaObserver:null,autoMediaBusy:false,mediaLoading:false,LARGE_PREVIEW:32*1024*1024,cloud:{},mediaCache:new Map(),findAttachment:()=>({id:"large",mime:"image/png",size:40*1024*1024,name:"large.png"}),mediaURL:a=>"/api/workspace?media="+a.id,loadMediaBlob:()=>{throw Error("must not buffer large image")},setTimeout(){}});
 vm.runInContext(slice("function observeChatMedia(","async function playInline("),c);c.observeChatMedia();callback([{target:tile,isIntersecting:true}]);
 await new Promise(r=>setImmediate(r));assert.equal(img.src,"/api/workspace?media=large");assert.equal(tile.dataset.originalReady,"loading");
 img.onload();assert.equal(tile.dataset.originalReady,"yes");
});


test("profile crop geometry is a movable square in source pixels, bounded at every zoom",()=>{
 const c=vm.createContext({});vm.runInContext(slice("function photoCropGeometry(","function drawProfileCrop("),c);
 for(const [W,H] of [[1200,800],[600,1600],[1000,1000]])for(const z of [1,2,4])for(const [x,y] of [[.5,.5],[-2,3],[3,-2]]){
  const r=c.photoCropGeometry(W,H,z,x,y);
  assert.ok(r.x>=0&&r.y>=0&&r.x+r.w<=1+1e-9&&r.y+r.h<=1+1e-9);
  assert.ok(Math.abs(r.w*W-r.h*H)<1e-7);
  assert.ok(Math.abs(r.w*W-Math.min(W,H)/z)<1e-7);
 }
 assert.throws(()=>c.photoCropGeometry(0,100));
});
test("enlarged cropped picture renders the selected region from the unmodified original",()=>{
 const photo="data:image/jpeg;base64,YQ==",asset={id:"ab123456-0000-1111-2222-123456789abc",mime:"image/png"};
 const c=vm.createContext({document:{addEventListener(){}},safePhoto:s=>s===photo?s:"",esc:String,icon:()=>"",mediaURL:a=>"/api/workspace?media="+a.id});
 vm.runInContext(slice("function activeCustomStatus(","let removalTimer;"),c);
 const person={name:"Member",photo,photoAsset:asset};
 const cropped=c.profilePhotoHTML({...person,photoCrop:{x:.25,y:.25,w:.5,h:.5}});
 assert.match(cropped,/member-photo-frame/);assert.match(cropped,/width:200%;height:200%;left:-50%;top:-50%/);
 assert.match(cropped,/src="\/api\/workspace\?media=/);
 assert.doesNotMatch(c.profilePhotoHTML({...person,photoCrop:{x:"0",y:0,w:1,h:1}}),/member-photo-frame/);
});

test("layout 02 displays only the current direct conversation custom status, respecting expiry and typing",()=>{
 const people={Member:{role:"Member",customStatus:{emoji:"⚡",text:"Editing <reel>",expiresAt:200}},Admin:{role:"Admin"}};
 const c=vm.createContext({member:n=>people[n]||{},me:()=>"Member",cloudProfiles:[],chatWith:"Member",groupFor:()=>null,typingNames:[],channelName:()=>"You",channelAvatar:()=>"",esc:s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),icon:()=>"",supportsV06:()=>true,supportsV08:()=>true,supportsV09:()=>true,isAdmin:()=>false});
 vm.runInContext(slice("function activeCustomStatus(","function statusEmojiValid("),c);
 vm.runInContext(slice("function chatHeaderStatus(","function webChatSlug("),c);
 assert.equal(c.chatHeaderStatus("Member",null,[],100).text,"⚡ Editing <reel>");
 assert.equal(c.chatHeaderStatus("Member",null,[],200).text,"Private saved messages");
 assert.equal(c.chatHeaderStatus("Member",null,["Member"],100).text,"Member typing…");
 assert.equal(c.chatHeaderStatus("Team",null,[],100).text,"Team conversation");
 assert.equal(c.chatHeaderStatus("group:x",{members:["a","b"]},[],100).text,"2 members");
 assert.equal(c.chatHeaderStatus("Admin",null,[],100).custom,false);
 people.Member.customStatus.expiresAt=null;
 assert.match(c.chatHeader(),/chat-custom-status" id="chat-typing" title="⚡ Editing &lt;reel&gt;">⚡ Editing &lt;reel&gt;/);
 people.Member.customStatus=null;assert.doesNotMatch(c.chatHeader(),/chat-custom-status/);
});
test("status selector sets or clears a single emoji without inserting in chat or changing status text",()=>{
 const panel={hidden:false},trigger={textContent:"🙂",setAttribute(){},focus(){}},field={value:""},text={value:"Working"};
 const form={elements:{emoji:field,text},querySelector:s=>s.includes("picker")?panel:trigger};
 const c=vm.createContext({reactionEmoji:[],document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}}});
 vm.runInContext(slice("function statusEmojiValid(","function customStatusExpiry("),c);
 vm.runInContext(slice("const composerEmoji=","function messageMediaHTML("),c);
 assert.equal(c.chooseStatusEmoji(form,"👩🏽‍💻"),true);assert.equal(field.value,"👩🏽‍💻");assert.equal(trigger.textContent,"👩🏽‍💻");assert.equal(panel.hidden,true);
 assert.equal(c.chooseStatusEmoji(form,"😀😀"),false);assert.equal(field.value,"👩🏽‍💻");
 assert.equal(c.chooseStatusEmoji(form,""),true);assert.equal(field.value,"");assert.equal(trigger.textContent,"🙂");assert.equal(text.value,"Working");
});
test("chat and status emoji pickers share one catalog request",async()=>{
 let calls=0;const c=vm.createContext({reactionEmoji:[],document:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>{calls++;return {ok:true,json:async()=>({groups:{"Smileys & Emotion":[["😀","grinning face"]]}})}}});
 vm.runInContext(slice("const composerEmoji=","function messageMediaHTML("),c);
 const [a,b]=await Promise.all([c.ensureEmojiData(),c.ensureEmojiData()]);assert.equal(calls,1);assert.equal(a,b);assert.equal(await c.ensureEmojiData(),a);assert.equal(calls,1);
});

test("QoL message actions ignore deleted and unsent messages; Up selects only newest own editable message",()=>{
 const c=vm.createContext({me:()=>"Member",supportsV08:()=>true,supportsV09:()=>true,esc:String,icon:String,channels:()=>["Team","Other"],queueMessage:r=>sent.push(r),uid:()=>"new",now:()=>"now"});
 const sent=[];vm.runInContext(slice("function qolMessageAvailable(","function clipboardFiles("),c);
 c.messages=[{id:"old",sender:"Member",body:"old"},{id:"other",sender:"Other",body:"other"},{id:"newest",sender:"Member",body:"new"},{id:"deleted",sender:"Member",body:"deleted",deleted:true},{id:"sending",sender:"Member",body:"sending",delivery:"sending"}];
 assert.equal(c.lastEditableMessage(c.messages,"Member").id,"newest");
 assert.equal(c.quickMessageHTML(c.messages[3]),"");assert.match(c.quickMessageHTML(c.messages[2]),/message-forward/);
 c.forwardMessageTo("newest","Other");assert.equal(sent[0].forward_id,"newest");assert.equal(sent[0].recipient,"Other");
 assert.throws(()=>c.forwardMessageTo("deleted","Other"));assert.throws(()=>c.forwardMessageTo("newest","Unknown"));assert.equal(sent.length,1);
});
test("QoL clipboard supports file lists and clipboard item fallback; attachment rename preserves original bytes",async()=>{
 const c=vm.createContext({File,employees:[{name:"Member"},{name:"Other"},{name:"Admin"}],me:()=>"Member",groupFor:n=>n==="group:one"?{members:["Member","Other"]}:null});
 vm.runInContext(slice("function clipboardFiles(","function duplicateDraft("),c);
 const file=new File(["original"],"example.zip",{type:"application/zip",lastModified:123});
 assert.equal(c.clipboardFiles({files:[file],items:[{kind:"file",getAsFile:()=>file}]}).length,1);
 assert.equal(c.clipboardFiles({items:[{kind:"string"},{kind:"file",getAsFile:()=>file}]}).length,1);
 const renamed=c.attachmentRename(file,"new name");assert.equal(renamed.name,"new name.zip");assert.equal(await renamed.text(),"original");assert.equal(renamed.type,file.type);assert.equal(renamed.lastModified,123);
 assert.throws(()=>c.attachmentRename(file," "));
 assert.deepEqual(Array.from(c.mentionNames("Team","")),["Other","Admin"]);
 assert.deepEqual(Array.from(c.mentionNames("group:one","")),["Other"]);
 assert.deepEqual(Array.from(c.mentionNames("Team","oth")),["Other"]);
});
test("QoL duplicate resets workflow and never copies approvals, checklist history or attachments",()=>{
 const c=vm.createContext({me:()=>"Member",groupFor:()=>null,taskPeople:()=>[{name:"Member"},{name:"Other"}]});
 vm.runInContext(slice("function duplicateDraft(","function duplicateTask("),c);
 const result=c.duplicateDraft({id:"old",title:"Reel",kind:"Issue",priority:"Today",assignees:["Member","Admin"],status:"Done",approval:{status:"Approved"},checklist:[1],attachment:{id:"private"},history:[1]});
 assert.equal(result.title,"Copy of Reel");assert.equal(result.status,"To do");assert.equal(result.kind,"Issue");assert.deepEqual(Array.from(result.direct),["Member"]);assert.equal(result.id,undefined);assert.equal(result.approval,undefined);assert.equal(result.attachment,undefined);assert.equal(result.checklist,undefined);
});
test("QoL active, overdue and pending tasks survive three-day cutoff; completed history is not deleted",()=>{
 const c=vm.createContext({});vm.runInContext(slice("function completed(t)","function groupChoice("),c);
 const date=new Date(Date.now()-30*86400000).toISOString();
 for(const status of ["To do","In progress","Review","Changes"])assert.equal(c.recentTask({status,created_at:date,due:date.slice(0,10)}),true);
 assert.equal(c.recentTask({status:"Done",created_at:date,approval:{status:"Pending"}}),true);
 assert.equal(c.recentTask({status:"Done",completedAt:date}),false);
 assert.equal(c.recentTask({status:"Done",completedAt:new Date().toISOString()}),true);
 assert.match(source,/open\.map\(t=>/);assert.match(source,/\.qol-note-scroll|qol-note-scroll/);
});
test("QoL birthday burst is per account per day and respects reduced motion",()=>{
 const keys=new Set(),nodes=[];const element=()=>({children:[],setAttribute(){},style:{setProperty(){}},append(x){this.children.push(x)},remove(){}});
 const c=vm.createContext({campus:{birthdays:[{name:"Member",day:"03-25"}]},me:()=>"Member",cloud:{username:"member"},birthdayDate:()=> "2027-03-25",onceNotice:k=>{if(keys.has(k))return false;keys.add(k);return true},window:{matchMedia:()=>({matches:false})},document:{createElement:element,body:{append:x=>nodes.push(x)}},setTimeout(){}});
 vm.runInContext(source.slice(source.indexOf("function birthdayConfetti(today)")),c);
 c.birthdayConfetti("2027-03-25");c.birthdayConfetti("2027-03-25");assert.equal(nodes.length,1);assert.equal(nodes[0].children.length,60);
 c.birthdayConfetti("2027-03-26");assert.equal(nodes.length,1);
 keys.clear();c.window.matchMedia=()=>({matches:true});c.birthdayConfetti("2027-03-25");assert.equal(nodes.length,1);
});
test("QoL drag transfer uses existing permission checked action and rejects pending approval",()=>{
 const c=vm.createContext({canManage:t=>!!t&&t.allowed,taskIsActive:t=>t.status!=="Done"});vm.runInContext(slice("function taskDragAllowed(","let qolDrag="),c);
 assert.equal(c.taskDragAllowed({allowed:true,status:"In progress"}),true);
 assert.equal(c.taskDragAllowed({allowed:false,status:"In progress"}),false);
 assert.equal(c.taskDragAllowed({allowed:true,status:"Review",approval:{status:"Pending"}}),false);
 assert.match(source,/op:"transfer",id:t.id,assignees:\[name\]/);assert.match(source,/a\.closest\("\.sideuser,\.topactions"\)/);
});

test("QoL keyboard shortcuts do not intercept typing, IME, or modified keys",()=>{
 const callbacks=[];let edited=null,refreshed=0,played=0;
 const target={value:"",matches:()=>true,closest:()=>null};
 const c=vm.createContext({document:{addEventListener:(type,cb)=>callbacks.push(cb)},started:true,photoCropDialog:null,$:()=>null,qolDrag:null,activeModal:null,page:"Chat",replyTo:"",supportsV08:()=>true,thread:()=>[{id:"last",sender:"Member",body:"test"}],chatWith:"Team",me:()=>"Member",lastEditableMessage:list=>list[0],messageEdit:id=>{edited=id},refreshChat:()=>refreshed++,focusComposer(){},visibleShortcutVideo:()=>({paused:true,play:()=>{played++;return Promise.resolve()}})});
 const pos=source.indexOf('document.addEventListener("keydown",e=>{\n if(!started||e.defaultPrevented||e.isComposing');
 vm.runInContext(source.slice(pos,source.indexOf("function installImageZoom",pos)),c);
 const key=(key,extra={})=>{const event={target,key,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){},...extra};callbacks[0](event);return event};
 assert.equal(key("ArrowUp",{isComposing:true}).defaultPrevented,undefined);assert.equal(edited,null);
 target.value="draft";key("ArrowUp");assert.equal(edited,null);
 target.value="";assert.equal(key("ArrowUp").defaultPrevented,true);assert.equal(edited,"last");
 c.replyTo="m";assert.equal(key("Escape").defaultPrevented,true);assert.equal(c.replyTo,"");assert.equal(refreshed,1);
 key(" ",{code:"Space"});assert.equal(played,0);
 key(" ",{code:"Space",target:{matches:()=>false,closest:()=>null}});assert.equal(played,1);
 key("ArrowUp",{ctrlKey:true});assert.equal(edited,"last");
});

test("pointer morph drag reassigns another teammate's task to self, independent of source DOM and native drag",async()=>{
 const events={},calls=[],errors=[],session={},task={id:"t",title:"Teammate reel",assignees:["Other"],status:"In progress"};
 const cl=()=>{const set=new Set();return {add(...n){n.forEach(x=>set.add(x))},remove(...n){n.forEach(x=>set.delete(x))},contains:n=>set.has(n)}};
 const node=(dataset={})=>({dataset,style:{},classList:cl(),isConnected:true,children:[],append(n){this.children.push(n)},remove(){this.isConnected=false},setAttribute(){},removeAttribute(){},querySelectorAll:()=>[],getBoundingClientRect:()=>({left:10,top:20,width:200,height:50})});
 const source=node({qolTask:"t"}),replacement=node({qolTask:"t"}),target=node({qolAssignee:"Member"});
 source.closest=selector=>selector.includes("data-qol-task")?source:null;target.closest=()=>target;const clone=node();source.cloneNode=()=>clone;
 const body=node();body.setPointerCapture=()=>{};body.hasPointerCapture=()=>false;
 const add=(type,fn)=>{(events[type]??=[]).push(fn)};
 const ctx=vm.createContext({started:true,tasks:[task],cloud:session,page:"Home",me:()=>"Member",taskPeople:()=>[{name:"Member"},{name:"Other"}],taskDragAllowed:t=>!!t&&t.status!=="Done"&&t.approval?.status!=="Pending",Date,Math,esc:String,avatar:()=>"",icon:()=>"",toast:e=>errors.push(e),render:()=>{},v08Call:async packet=>{calls.push(packet)},setTimeout:()=>0,window:{addEventListener:add,getSelection:()=>({removeAllRanges(){}})},document:{body,addEventListener:add,querySelectorAll:s=>s.includes("data-qol-task")?[replacement]:s.includes("qol-task-drag-source")?[source,replacement]:[],elementFromPoint:()=>target,createElement:()=>node()}});
 vm.runInContext(slice("let qolDrag=null,qolDropPanel=null,","document.addEventListener(\"dblclick\""),ctx);
 const pointer=(type,extra={})=>{const evt={target:source,button:0,buttons:1,pointerId:1,pointerType:"mouse",isPrimary:true,clientX:10,clientY:20,preventDefault(){},stopImmediatePropagation(){},...extra};for(const fn of events[type]||[])fn(evt)};
 pointer("pointerdown");pointer("pointermove",{clientX:12,clientY:21});pointer("pointerup");assert.equal(calls.length,0,"ordinary click must not transfer");
 pointer("pointerdown");assert.ok(vm.runInContext("qolTaskPress",ctx),"press");source.isConnected=false;pointer("pointermove",{clientX:100,clientY:100});assert.ok(vm.runInContext("qolDrag",ctx),"drag");
 assert.ok(replacement.classList.contains("qol-task-drag-source"),"new DOM card keeps faded placeholder");
 const ghost=vm.runInContext("qolDragGhost",ctx);
 assert.equal(ghost.children[0].children[0],clone,"ghost starts with cloned source markup");
 assert.match(ghost.children[1].innerHTML,/pathLength="1"/);
 assert.ok(ghost.classList.contains("qol-ghost-square"));assert.equal(ghost.style.left,"100px");
 pointer("lostpointercapture",{target:source});assert.ok(vm.runInContext("qolDrag",ctx),"ignores lost capture from old card");
 pointer("pointerup",{target:body,clientX:100,clientY:100});
 assert.equal(replacement.classList.contains("qol-task-drag-source"),false,"drop clears placeholder");
 await new Promise(r=>setImmediate(r));assert.equal(calls.length,1,JSON.stringify(errors));assert.equal(calls[0].id,"t");assert.equal(calls[0].op,"transfer");assert.deepEqual(Array.from(calls[0].assignees),["Member"]);
 pointer("pointerdown");pointer("pointermove",{clientX:100,clientY:100});pointer("pointercancel");assert.equal(calls.length,1,"cancel is not a transfer");
});
test("circular magnifier geometry centers the exact image region for contain, cover, and fill",()=>{
 const ctx=vm.createContext({});vm.runInContext(slice("function magnifierGeometry(","function closeQolLens("),ctx);
 const rect={left:10,top:20,width:200,height:200,right:210,bottom:220};
 let g=ctx.magnifierGeometry(rect,400,200,"contain",110,120,2.5);
 assert.equal(g.width,500);assert.equal(g.height,250);assert.equal(g.offsetX,250);assert.equal(g.offsetY,125);
 assert.equal(ctx.magnifierGeometry(rect,400,200,"contain",110,30,2.5),null);
 g=ctx.magnifierGeometry(rect,400,200,"cover",110,120,2);assert.equal(g.width,800);assert.equal(g.height,400);assert.equal(g.offsetX,400);
 g=ctx.magnifierGeometry(rect,400,200,"fill",10,20,2);assert.equal(g.offsetX,0);assert.equal(g.offsetY,0);
 assert.doesNotMatch(source,/marker\.dataset\.qolZoom/);
});

test("theme geometry override uses a shared profile header, and task/status and brand spacing are scoped",()=>{
 const css=fs.readFileSync(new URL("../public/campus3.css",import.meta.url),"utf8");
 const patch=css.slice(css.indexOf("/* Campus 1.0.26"));
 assert.match(patch,/:root\[data-theme\] \.profile-head\{padding:17px;[^}]*margin-bottom:12px/);
 assert.match(patch,/@media\(max-width:760px\)\{\s*:root\[data-theme\] \.profile-head\{padding:12px\}/);
 assert.match(patch,/:root\[data-theme\] \.photo-picker\{background:var\(--cp-control\);[^}]*color:var\(--ink\)/);
 assert.match(patch,/#overlay \.task-detail-state\{margin:12px 0 14px;gap:10px 12px/);
 assert.match(patch,/#v10-brand-form>\.media-progress\{display:block;[^}]*margin:10px 0 0/);
});
test("brand uploads announce start, actual progress and completion without changing upload behavior",async()=>{
 const updates=[],progress={set textContent(v){updates.push(v)}},session={},file={name:"logo.png",size:100};
 const form={id:"v10-brand-form",querySelector:s=>s===".media-progress"?progress:null};
 const c=vm.createContext({supportsV06:()=>true,mediaLoading:false,cancelUpload:false,validateMedia:()=>"image/png",formMedia:new Map(),uploadResume:new Map(),cloud:session,uid:()=>"upload-id",capturedMedia:async()=>{},uploadFileParts:async(f,m,id,send,check,report)=>{check();report(0);report(50);report(100);return {id}},cacheMedia(){},Blob});
 vm.runInContext(slice("async function uploadMedia(","function attachmentHTML("),c);
 assert.equal(await c.uploadMedia(form,file),"upload-id");
 assert.deepEqual(updates,["Preparing upload…","Starting upload…","Uploading 50%","Uploading 100%","Uploaded"]);
 assert.equal(c.mediaLoading,false);
 assert.match(source,/class="media-progress" role="status" aria-live="polite"/);
 assert.match(source,/progress\.textContent="Saving brand…"/);
});

test("clock-out notification schedules within 7–7:10 PM IST and skips first/third Saturdays and Sundays",()=>{
 const c=vm.createContext({});
 vm.runInContext(slice("function clockOutNoticePlan(","function checkBirthdays("),c);
 const time=(day,h="19:00:00")=>Date.parse(day+"T"+h+"+05:30");
 for(const day of ["2027-01-02","2027-01-03","2027-01-16","2027-01-17"])assert.equal(c.clockOutNoticePlan(time(day)),null);
 const plans=[];
 for(const day of ["2027-01-01","2027-01-04","2027-01-05","2027-01-09","2027-01-23","2027-01-30"]){
  const p=c.clockOutNoticePlan(time(day));assert.equal(p.day,day);assert.ok(p.at>=time(day)&&p.at<=time(day,"19:10:00"));
  assert.equal(p.until,time(day,"19:11:00"));assert.equal(c.clockOutNoticePlan(time(day,"19:05:00")).at,p.at);plans.push(p);
 }
 assert.equal(new Set(plans.map(p=>p.message)).size,2);
 assert.ok(new Set(plans.map(p=>p.at-time(p.day))).size>1);
});
test("clock-out notification only fires for active signed-in shifts once per browser account per workday",()=>{
 const notices=[],keys=new Set();
 const c=vm.createContext({started:true,cloudHealthy:true,cloud:{username:"member",url:"test"},state:{prefs:{notifications:true}},supportsV10:()=>true,clockPending:null,campus:{shifts:[{start:"2027-01-01T10:00:00+05:30",end:""}]},me:()=>"Member",onceNotice:k=>{if(keys.has(k))return false;keys.add(k);return true},notify:(...a)=>notices.push(a)});
 vm.runInContext(slice("function clockOutNoticePlan(","function checkBirthdays("),c);
 const p=c.clockOutNoticePlan(Date.parse("2027-01-01T19:00:00+05:30"));
 c.checkClockOutNotice(p.at-1);c.checkClockOutNotice(p.until);assert.equal(notices.length,0);
 for(const date of ["2027-01-02","2027-01-03","2027-01-16"])c.checkClockOutNotice(Date.parse(date+"T19:10:00+05:30"));
 assert.equal(notices.length,0);
 c.started=false;c.checkClockOutNotice(p.at);c.started=true;
 c.cloudHealthy=false;c.checkClockOutNotice(p.at);c.cloudHealthy=true;
 c.state.prefs.notifications=false;c.checkClockOutNotice(p.at);c.state.prefs.notifications=true;
 c.clockPending={shift:{end:"pending"}};c.checkClockOutNotice(p.at);c.clockPending=null;
 c.campus.shifts[0].end="closed";c.checkClockOutNotice(p.at);c.campus.shifts[0].end="";
 assert.equal(notices.length,0);
 c.checkClockOutNotice(p.at);c.checkClockOutNotice(p.at+1000);
 assert.equal(notices.length,1);assert.equal(notices[0][1],p.message);assert.equal(notices[0][0],"Campus by Skool Co.");assert.equal(notices[0].length,2);
 c.cloud.username="other";c.checkClockOutNotice(p.at+1000);assert.equal(notices.length,2);
 const next=c.clockOutNoticePlan(Date.parse("2027-01-04T19:00:00+05:30"));c.checkClockOutNotice(next.at);assert.equal(notices.length,3);
 assert.match(source,/checkClockOutNotice\(\);\s*if\(memberProfileView\)/);
 assert.doesNotMatch(source,/route\.type==="clock-out"/);
});


test("drag uses the actual role permissions for administrators and members, including completed team tasks",()=>{
 const c=vm.createContext({employees:[{name:"Member",role:"Member"},{name:"Other",role:"Member"},{name:"Admin",role:"Admin"}],me:()=>"Member",isAdmin:()=>false,member:n=>({role:n==="Admin"?"Admin":"Member"})});
 vm.runInContext(slice("function taskPeople(","function taskDetail("),c);
 vm.runInContext(slice("function taskDragAllowed(","let qolDrag="),c);
 const regular={status:"In progress",assignees:["Other"]};
 assert.equal(c.taskDragAllowed(regular),true);
 assert.equal(c.taskDragAllowed({...regular,status:"Done"}),true);
 assert.equal(c.taskDragAllowed({...regular,assignees:["Admin"]}),false);
 assert.equal(c.taskDragAllowed({...regular,approval:{status:"Pending"}}),false);
 assert.deepEqual(Array.from(c.taskPeople(),p=>p.name),["Member","Other"]);
 c.isAdmin=()=>true;c.me=()=>"Admin";
 assert.equal(c.taskDragAllowed(regular),true);
 assert.equal(c.taskDragAllowed({...regular,assignees:["Admin"]}),true);
 assert.deepEqual(Array.from(c.taskPeople(),p=>p.name),["Member","Other","Admin"]);
});

test("drag morph retains the actual card, fades the original and draws SVG paths",()=>{
 const css=fs.readFileSync(new URL("../public/campus3.css",import.meta.url),"utf8");
 assert.match(css,/\.qol-task-drag-source\{opacity:\.18!important/);
 assert.match(css,/\.qol-task-ghost\.qol-ghost-square\{width:56px!important;height:56px!important/);
 assert.match(css,/stroke-dasharray:1;stroke-dashoffset:1/);
 assert.match(css,/@keyframes qol-trim-path\{to\{stroke-dashoffset:0\}\}/);
 assert.match(source,/applyPrefs\(\);refreshTaskDragSource\(\)/);
 assert.match(source,/refreshNote\(\); \/\/ The optimistic reassignment/);
});
