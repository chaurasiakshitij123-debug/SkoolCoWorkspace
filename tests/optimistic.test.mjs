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
 assert.match(source,/function canManage\(t\)\{return !!t&&!!me\(\)\}/);
});
