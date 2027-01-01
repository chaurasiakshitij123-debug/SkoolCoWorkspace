import {createHmac, randomUUID} from "node:crypto";
import {WorkspaceContext} from "./state.js";

// Auth and business rules ported from the supplied 1,009-line Apps Script.
// Each request gets isolated state; no shared mutable request context.
export function runEngine(snapshot,secret,packet,{scheduledOnly=false,mediaManifest=false,mediaObjectId=null}={}){
 const ctx=new WorkspaceContext(snapshot,secret);
 const propertyAdapter={getProperty:k=>ctx.properties[k]??null,setProperty:(k,v)=>ctx.setProperty(k,String(v)),deleteProperty:k=>ctx.setProperty(k,null)};
 const Utilities={
  getUuid:randomUUID,
  computeHmacSha256Signature:(value,key)=>createHmac("sha256",String(key)).update(String(value),"utf8").digest(),
  base64EncodeWebSafe:b=>Buffer.from(b).toString("base64url"),
  base64Decode:s=>Buffer.from(s,"base64"),
  newBlob:b=>Buffer.from(b)
 };
 const CacheService={getScriptCache:()=>ctx.cache};
 const ss={getSheetByName:t=>ctx.hasTable(t)?true:null,insertSheet:()=>{throw Error("Unknown workspace collection")}};
const TABLES = ["users","tasks","comments","messages","sessions","queries","media","calendar","groups","stars","calendar_rules","annotations","brands","scheduled","video_feedback"];
const PROP = () => propertyAdapter;
const requestProperties=null;
const uid = () => Utilities.getUuid().toLowerCase();
const secretToken = () => uid().replace(/-/g,"")+uid().replace(/-/g,"");
const b64 = bytes => Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g,"");
function protect(s){const secret=requestProperties?requestProperties.SKOOL_SECRET:PROP().getProperty("SKOOL_SECRET");if(!secret)throw new Error("Workspace not initialized");return b64(Utilities.computeHmacSha256Signature(String(s),secret))}
function same(a,b){a=String(a||"");b=String(b||"");let diff=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)diff|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return diff===0}




function activateWebsiteAccount_(ss,r){
 const key=r.username;
 if(!['kshitij','palak'].includes(key)||!validToken(r.code)||!proofOK(r.proof,r.salt))return fail('Check your username and setup code.');
 const p=PROP(),k='SETUP_'+key.toUpperCase();
 if(!throttle('setup',30,300)||!(Number(p.getProperty(k+'_UNTIL'))>Date.now())||!same(r.code,p.getProperty(k)))return fail('Invalid, expired or already used setup code.');
 const users=records(ss,'users'),name=key==='kshitij'?'Kshitij':'Palak';
 const matches=users.filter(u=>String(u.username).trim().toLowerCase()===key||String(u.id)===key||String(u.name).trim().toLowerCase()===key);
 let u=matches[0];
 if(matches.length!==1||u.username!==key||!u.active||u.removed||u.role!==(key==='palak'?'Admin':'Member')||users.filter(x=>x.id===u.id).length!==1)return fail('Existing account missing, inactive or conflicting.');
 u.epoch=Number(u.epoch||0)+1;
 if(!Number.isSafeInteger(u.epoch))return fail('Invalid account version.');
 delete u.websiteV2;u.salt=r.salt;u.verify=digestProof(key,r.salt,r.proof);
 put(ss,'users',u);p.deleteProperty(k);p.deleteProperty(k+'_UNTIL');bump();
 return newSession(ss,u)
}
function fail(msg,code="invalid"){return {ok:false,error:msg,code}}

function records(ss,t){return ctx.records(t)}
function put(ss,t,obj){ctx.put(t,obj)}

function erase(ss,t,id){ctx.erase(t,id)}
function bump(){ctx.setProperty("SKOOL_REV",String(Number(ctx.properties.SKOOL_REV||"0")+1))}
function usernameOK(v){return typeof v==="string"&&/^[a-z0-9][a-z0-9._-]{2,31}$/.test(v)}
function nameOK(v){return typeof v==="string"&&/^[\p{L}][\p{L}\p{M} .'-]{1,44}$/u.test(v)&&v.trim()===v&&!["team","palak"].includes(v.toLowerCase())}
function proofOK(p,s){return typeof p==="string"&&/^[A-Za-z0-9_-]{43}$/.test(p)&&typeof s==="string"&&/^[A-Za-z0-9_-]{22}$/.test(s)}
function validToken(t){return typeof t==="string"&&/^[a-f0-9]{64}$/.test(t)}
function digestProof(u,s,p){return protect("password:"+u+":"+s+":"+p)}
function throttle(key,max,seconds){let cache=CacheService.getScriptCache(),k="lim_"+protect(key).slice(0,32),v=Number(cache.get(k)||"0");if(v>=max)return false;cache.put(k,String(v+1),seconds);return true}
function newSession(ss,u){
 const token=secretToken(),expires=Date.now()+14*86400000;
 // Remove stale sessions during login, retaining no expired credentials.
 const sessions=records(ss,"sessions");
 for(const item of sessions){if(item.expires<Date.now()||item.user===u.username&&item.epoch!==u.epoch)erase(ss,"sessions",item.id)}
 put(ss,"sessions",{id:protect("session:"+token),user:u.username,epoch:u.epoch,expires});
 return {ok:true,token,expires,name:u.name,username:u.username,role:u.role}
}
function authorized(ss,token){
 if(!validToken(token))return null;let hashed=protect("session:"+token),s=records(ss,"sessions").find(x=>same(x.id,hashed)&&x.expires>Date.now());
 if(!s)return null;let u=records(ss,"users").find(x=>x.username===s.user&&x.active&&!x.removed&&x.epoch===s.epoch);
 return u?{u,s}:null
}
function publicCustomStatus(u,time=Date.now()){
 const s=u.customStatus;
 if(!u.active||u.removed||!s||typeof s.text!=="string"||typeof s.emoji!=="string"||(!s.text&&!s.emoji)||s.expiresAt!==null&&(!Number.isFinite(s.expiresAt)||s.expiresAt<=time))return null;
 return {text:s.text,emoji:s.emoji,expiresAt:s.expiresAt};
}
function customStatusAction(ss,u,r){
 if(r.op==="clear"){delete u.customStatus;put(ss,"users",u);bump();return {ok:true,customStatus:null}}
 if(r.op!=="set"||typeof r.text!=="string"||typeof r.emoji!=="string")return fail("Invalid status");
 const text=r.text.trim(),emoji=r.emoji.trim(),time=Date.now();
 if(!text&&!emoji||text.length>120||/[\u0000-\u001f\u007f]/.test(text)||emoji.length>64||emoji&&([...new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(emoji)].length!==1||!(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(emoji))))return fail("Enter a status up to 120 characters and, optionally, one emoji.");
 let expiresAt;
 if(r.duration==="never")expiresAt=null;
 else if(r.duration==="hour")expiresAt=time+3600000;
 else if(r.duration==="four-hours")expiresAt=time+14400000;
 else if(r.duration==="today")expiresAt=(Math.floor((time+19800000)/86400000)+1)*86400000-19800000;
 else if(r.duration==="keep"){const old=publicCustomStatus(u,time);if(!old)return fail("Choose a new expiry for your status");expiresAt=old.expiresAt}
 else return fail("Choose when to clear your status.");
 u.customStatus={text,emoji,expiresAt};put(ss,"users",u);bump();return {ok:true,customStatus:u.customStatus};
}
function approvalDeadlineReminders(ss,u){
 if(u.role!=="Admin")return fail("Admin access required.","forbidden");
 const time=Date.now(),today=istDate(time),cache=CacheService.getScriptCache(),interval=90*60*1000,reminders=[];
 let nextAt=time+interval;
 for(const t of records(ss,"tasks")){
  if(t.status==="Done"||t.approval?.status!=="Pending"||!t.due||t.due>today)continue;
  const key="approval_due_"+protect(JSON.stringify([u.username,t.id,t.approval.event_id||t.approval.at,t.due]));
  const next=Number(cache.get(key)||0);
  if(next>time){nextAt=Math.min(nextAt,next);continue}
  cache.put(key,String(time+interval),5400);
  reminders.push({id:t.id,title:t.title,by:t.approval.by,due:t.due,event:t.approval.event_id||t.approval.at});
 }
 return {ok:true,reminders,nextAt};
}
function validPhotoCrop(c){return !!c&&[c.x,c.y,c.w,c.h].every(Number.isFinite)&&c.x>=0&&c.y>=0&&c.w>0&&c.h>0&&c.x+c.w<=1.0000001&&c.y+c.h<=1.0000001&&c.w>=.0001&&c.h>=.0001}
function publicUser(u,admin){return {name:u.name,role:u.role,owner:false,photo:u.photo||"",...(u.active&&!u.removed&&u.photoAsset?{photoAsset:u.photoAsset,...(validPhotoCrop(u.photoCrop)?{photoCrop:u.photoCrop}:{})}:{}),pinColor:/^#[0-9a-f]{6}$/i.test(u.pinColor||"")?u.pinColor:"",active:!!u.active,removed:!!u.removed,customStatus:publicCustomStatus(u),...(admin?{username:u.username,removedAt:u.removedAt||0}:{})}}
function dispatch(ss,r){
 const action=r.action;
 if(action==="salt"){
  if(!usernameOK(r.username))return fail("Invalid username");
  if(!throttle("salt",300,60))return fail("Too many requests. Try again later.","busy");
  const u=records(ss,"users").find(x=>x.username===r.username);
  return {ok:true,salt:u?u.salt:protect("unknown:"+r.username).slice(0,22)};
 }
 if(action==="activateWebsite")return activateWebsiteAccount_(ss,r);
 if(action==="login"){
  if(!usernameOK(r.username)||typeof r.proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(r.proof))return fail("Incorrect username or password.","denied");
  let u=records(ss,"users").find(x=>x.username===r.username),key=u?u.username:"unknown";
  if(!throttle("login-all",150,300)||!throttle("login:"+key,12,300))return fail("Too many login attempts. Wait five minutes.","busy");
  let calculated=digestProof(r.username,u?u.salt:protect("unknown:"+r.username).slice(0,22),u&&u.websiteV2?b64(Utilities.computeHmacSha256Signature("website-v2",r.proof)):r.proof);
  if(!same(calculated,u?u.verify:protect("dummy"))||!u||!u.active||u.removed)return fail("Incorrect username or password, or account is disabled.","denied");
  return newSession(ss,u)
 }
 let a=authorized(ss,r.token);if(!a)return fail("Session expired or account access was revoked.","unauthorized");let u=a.u,admin=u.role==="Admin";
 if(action==="restoreSession")return {ok:true,token:r.token,expires:a.s.expires,name:u.name,username:u.username,role:u.role};
 if(action==="customStatus")return customStatusAction(ss,u,r);
 if(action==="approvalDeadlineReminders")return approvalDeadlineReminders(ss,u);
 if(action==="pinColor"){if(typeof r.color!=="string"||r.color!==""&&!/^#[0-9a-f]{6}$/i.test(r.color))return fail("Invalid pinboard color.");u.pinColor=r.color.toUpperCase();put(ss,"users",u);bump();return {ok:true,pinColor:u.pinColor}}
 if(action==="campus")return campusWrite_(ss,u,r);
 if(action==="attendanceMonth")return attendanceMonth_(ss,u,r);
 if(action==="deleteConversation")return deleteConversation_(ss,u,r);
 if(action==="conversationPin"){
  ensureV08(ss);
  const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
  if(typeof r.channel!=="string"||typeof r.active!=="boolean"||!chatDestination(ss,u,r.channel,names))return fail("Conversation unavailable.","forbidden");
  let pins=(Array.isArray(u.pinnedChats)?u.pinnedChats:[]).filter(n=>n!==r.channel&&chatDestination(ss,u,n,names));
  if(r.active)pins.unshift(r.channel);
  u.pinnedChats=[...new Set(pins)];put(ss,"users",u);bump();return {ok:true,pinnedChats:u.pinnedChats}
 }
 if(!admin&&(action==="clearChat"||action==="hideChat"&&r.hidden!==false))return fail("Admins only","forbidden");
 if(["brand","schedule","receipt","videoFeedback"].includes(action))return v10Action(ss,u,r);
 if(action==="backgroundEvents"){
  ensureV08(ss);const now=new Date().toISOString(),since=typeof r.since==="string"&&Number.isFinite(Date.parse(r.since))?r.since:now;
  const groups=records(ss,"groups"),msg=records(ss,"messages").filter(m=>!m.deleted&&m.sender!==u.name&&Date.parse(m.created_at)>Date.parse(since)&&chatVisible(u,m,groups));
  const work=records(ss,"tasks").filter(t=>Date.parse(t.created_at)>Date.parse(since)&&t.created_by!==u.name&&taskVisible_(ss,u,t)&&campusTask_(t,groups).assignees.includes(u.name));
  return {ok:true,cursor:now,messages:msg.length,tasks:work.length};
 }
 if(action==="taskAction")return taskActionV09(ss,u,r);
 if(action==="annotation")return annotationActionV09(ss,u,r);
 if(action==="reaction")return reactionActionV09(ss,u,r);
 if(action==="group"||action==="chatAction"||action==="typing")return chatActionV08(ss,u,r);
 if(action==="calendarRule")return calendarRuleAction(ss,u,r);
 if(action==="media")return mediaAction(ss,u,r);
 if(action==="calendar")return calendarAction(ss,u,r);
 if(action==="logout"){erase(ss,"sessions",a.s.id);return {ok:true}}
 if(action==="leaveGroup"){
  const g=records(ss,"groups").find(x=>x.id===r.id);
  if(!g||!g.members.includes(u.name))return fail("You are not a member of this group.","forbidden");
  g.members=g.members.filter(n=>n!==u.name);
  if(g.admin===u.name)g.admin=records(ss,"users").find(x=>x.active&&!x.removed&&x.role==="Admin"&&g.members.includes(x.name))?.name||"";
  put(ss,"groups",g);
  for(const job of records(ss,"scheduled").filter(x=>x.owner===u.username&&x.recipient===r.id))erase(ss,"scheduled",job.id);
  u.hiddenChats=(u.hiddenChats||[]).filter(x=>x.channel!==r.id);u.pinnedChats=(u.pinnedChats||[]).filter(n=>n!==r.id);
  put(ss,"users",u);bump();return {ok:true}
 }
 if(action==="clearChat"||action==="deleteForMe"){
  const groups=records(ss,"groups"),all=records(ss,"messages");
  let item;
  if(action==="clearChat"){
   const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
   if(typeof r.channel!=="string"||!chatDestination(ss,u,r.channel,names))return fail("Conversation unavailable.","forbidden");
   const show=personalView_(ss,u);
   const latest=all.filter(m=>chatVisible(u,m,groups)&&channelOf(u,m)===r.channel&&show(m)).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
   if(!latest)return {ok:true};
   if(latest.id!==r.last)return fail("New messages arrived. Review them and try again.");
   item={channel:r.channel,cutoff:latest.created_at};
  }else{
   if(!all.some(m=>m.id===r.id&&chatVisible(u,m,groups)))return fail("Message unavailable.","forbidden");
   item={message:r.id};
  }
  if(!ss.getSheetByName("website_chat_views")){
   const sh=ss.insertSheet("website_chat_views");sh.appendRow(["id","json"]);sh.setFrozenRows(1);
  }
  put(ss,"website_chat_views",{id:protect(JSON.stringify([u.username,action,item.channel||item.message])),user:u.username,...item});
  bump();return {ok:true}
 }
 if(action==="hideChat"){
  const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
  if(typeof r.channel!=="string"||!chatDestination(ss,u,r.channel,names))return fail("Chat unavailable.","forbidden");
  const hidden=(u.hiddenChats||[]).filter(h=>h.channel!==r.channel);
  if(r.hidden===true){
   const groups=records(ss,"groups");
   const show=personalView_(ss,u);const last=records(ss,"messages").filter(m=>show(m)&&chatVisible(u,m,groups)&&channelOf(u,m)===r.channel).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
   if((last?.id||"")!==(r.last||""))return fail("Chat changed. Refresh before hiding.");
   hidden.push({channel:r.channel,last:last?.id||""});
  }
  u.hiddenChats=hidden;put(ss,"users",u);bump();return {ok:true}
 }
 if(action==="conversationMedia"){
  const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name),groups=records(ss,"groups");
  if(!chatDestination(ss,u,r.channel,names))return fail("Conversation unavailable","forbidden");
  const files=[...new Map(records(ss,"messages").filter(m=>!m.deleted&&channelOf(u,m)===r.channel&&chatVisible(u,m,groups)).flatMap(messageAttachments).map(a=>[a.id,{id:a.id,name:a.name,size:a.size,mime:a.mime}])).values()].sort((a,b)=>a.id.localeCompare(b.id));
  const next=files.filter(a=>!r.after||a.id>r.after).slice(0,100);
  return {ok:true,files:next,after:next.length===100?next.at(-1).id:null};
 }
 if(action==="messageSearch"){
  ensureV08(ss);const groups=records(ss,"groups"),show=personalView_(ss,u);
  const visible=records(ss,"messages").filter(m=>!m.deleted&&show(m)&&chatVisible(u,m,groups));
  if(r.id){if(!idOK(r.id))return fail("Invalid message");const m=visible.find(x=>x.id===r.id);return m?{ok:true,messages:[m]}:fail("Message unavailable","forbidden")}
  if(typeof r.query!=="string"||r.query.length>240)return fail("Search query too long");
  const query=r.query.trim().toLowerCase(),stars=r.starred?new Set(records(ss,"stars").filter(x=>x.user===u.username).map(x=>x.message)):null;
  const result=visible.filter(m=>{
   const ch=channelOf(u,m);
   if(r.channel&&ch!==r.channel||stars&&!stars.has(m.id))return false;
   const name=groups.find(g=>g.id===ch)?.name||ch;
   return [m.body,m.sender,name,...messageAttachments(m).map(a=>a.name)].join(" ").toLowerCase().includes(query)
  }).sort(messageNewest_).slice(0,100);
  // Search results don't need media previews.
  return {ok:true,messages:result.map(m=>({...m,attachment:m.attachment?{...m.attachment,preview:""}:undefined,attachments:m.attachments?.map(a=>({...a,preview:""}))}))};
 }
 if(action==="history"){
  ensureV08(ss);
  const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
  if(typeof r.channel!=="string"||!chatDestination(ss,u,r.channel,names))return fail("Conversation unavailable","forbidden");
  const groups=records(ss,"groups"),show=personalView_(ss,u),stars=records(ss,"stars").filter(x=>x.user===u.username).map(x=>x.message);
  const all=records(ss,"messages").filter(m=>show(m)&&chatVisible(u,m,groups)).sort(messageNewest_);
  const window=chatWindow_(all,u,r.historyIDs,stars);
  const rows=all.filter(m=>channelOf(u,m)===r.channel&&!window.ids.has(m.id)).slice(0,60);
  return {ok:true,messages:rows,remaining:Math.max(0,(window.older[r.channel]||0)-rows.length)};
 }
 if(action==="sync"){
  let cachedRev="122:"+(requestProperties?requestProperties.SKOOL_REV:PROP().getProperty("SKOOL_REV"));
  if(r.revision!==cachedRev||!r.revision){ensureQueries(ss);ensureCalendar(ss);ensureV08(ss);ensureV10(ss)}
  let rev="122:"+(requestProperties?requestProperties.SKOOL_REV:PROP().getProperty("SKOOL_REV"));const v8=Number(r.clientVersion)>=8,v9=Number(r.clientVersion)>=9||Number(r.featureVersion)>=9,v10=Number(r.featureVersion)>=10,typing=v8?typingFor(ss,u,r.channel):[],presence=v9?presenceV09(ss,u):{};if(r.revision===rev&&(!r.attendanceDay||r.attendanceDay===istDate(Date.now())))return {ok:true,unchanged:true,revision:rev,apiVersion:v10?10:v9?9:8,typing,...(v9?{presence}:{})};
  let users=records(ss,"users"),p=users.filter(x=>x.removed?admin&&Number(x.removedAt)+600000>Date.now():admin||x.active).map(x=>publicUser(x,admin));
  let t=records(ss,"tasks").sort((a,b)=>b.created_at.localeCompare(a.created_at)),c=records(ss,"comments").sort((a,b)=>a.created_at.localeCompare(b.created_at));
  const groups=records(ss,"groups"),allowedGroups=groups.filter(g=>g.members.includes(u.name));
  const show=personalView_(ss,u);let m=records(ss,"messages").filter(x=>show(x)&&chatVisible(u,x,groups)&&(v8||!isGroupID(x.recipient)&&!x.deleted&&x.recipient!==x.sender)).sort((a,b)=>b.created_at.localeCompare(a.created_at));
  const latest=new Map();
  for(const item of m){const ch=channelOf(u,item);if(!latest.has(ch))latest.set(ch,item.id)}
  const deletedChats=records(ss,"website_chat_views").filter(x=>x.user===u.username&&x.permanent&&x.channel&&!latest.has(x.channel)).map(x=>x.channel);
  const hiddenChats=(u.hiddenChats||[]).filter(h=>!deletedChats.includes(h.channel)&&(latest.get(h.channel)||"")===h.last&&(!isGroupID(h.channel)||allowedGroups.some(g=>g.id===h.channel))).map(h=>h.channel);
  t=t.filter(x=>taskVisible_(ss,u,x)).map(x=>campusTask_(x,groups));
 const allowedTasks=new Set(t.map(x=>x.id));c=c.filter(x=>allowedTasks.has(x.task_id));
 m=m.map(x=>x.pinUntil&&x.pinUntil<=Date.now()?{...x,pinned:false}:x);
 const shared=new Map();
 for(const msg of m)if(msg.task_id&&!msg.deleted&&isGroupID(msg.recipient)&&!shared.has(msg.task_id))shared.set(msg.task_id,allowedGroups.find(g=>g.id===msg.recipient)?.name);
 t=t.map(x=>shared.has(x.id)?{...x,sharedGroup:shared.get(x.id)}:x);
 const allowedMessageIDs=new Set(m.map(x=>x.id));const userStars=v8?records(ss,"stars").filter(x=>x.user===u.username&&allowedMessageIDs.has(x.message)).map(x=>x.message):[];
  let older={};
  if(r.delta===2){m.sort(messageNewest_);const window=chatWindow_(m,u,r.historyIDs,userStars);m=m.filter(x=>window.ids.has(x.id));older=window.older}
  else{const pins=m.slice(1000).filter(x=>!x.deleted&&(x.pinned||x.sender!==u.name&&!(x.seen_by||[]).includes(u.name)));m=m.slice(0,1000).concat(pins)}
  let q=records(ss,"queries").filter(x=>queryVisible_(ss,u,x)).sort((a,b)=>b.updated_at.localeCompare(a.updated_at));
  const result={ok:true,apiVersion:v10?10:v9?9:8,revision:rev,hiddenChats,deletedChats,older,campus:campusRead_(ss,u),profiles:p,tasks:t,comments:c,messages:m,queries:q,calendar:calendarVisible(ss,u),mobile:u.mobile||"",...(v8?{groups:allowedGroups,stars:userStars,calendarRules:records(ss,"calendar_rules"),typing}:{}),...(v9?{presence}:{}),...(v10?{brands:records(ss,"brands"),scheduled:records(ss,"scheduled").filter(x=>x.owner===u.username)}:{})};
  return r.delta===2?incrementalSync_(r,u,result):result
 }
 if(action==="photo"){
  if(typeof r.photo!=="string"||r.photo.length>46000||(r.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo)))return fail("Invalid image");
  if(r.photoCrop!=null&&(!r.photoAsset||!validPhotoCrop(r.photoCrop)))return fail("Invalid profile crop");
  const old=u.photoAsset;
  if(r.photoAsset!==undefined&&r.photoAsset!==null){
   if(!r.photo||!idOK(r.photoAsset))return fail("Invalid profile picture");
   const m=records(ss,"media").find(x=>x.id===r.photoAsset);
   if(!m||m.owner!==u.username||!m.ready||!["image/jpeg","image/png","image/webp"].includes(m.mime)||m.size>12*1024*1024||m.bound&&(m.bound.kind!=="users"||m.bound.ref!==u.id))return fail("Profile image unavailable","forbidden");
   const {preview,...asset}=claimMedia(ss,u,m.id,"users",u.id);u.photoAsset=asset;
  }else delete u.photoAsset;
  if(u.photoAsset&&r.photoCrop){const {x,y,w,h}=r.photoCrop;u.photoCrop={x,y,w,h}}else delete u.photoCrop;
  u.photo=r.photo;put(ss,"users",u);
  if(old&&old.id!==u.photoAsset?.id){const m=records(ss,"media").find(x=>x.id===old.id&&x.bound?.kind==="users"&&x.bound.ref===u.id&&x.owner===u.username);if(m)trashMedia(ss,m)}
  bump();return {ok:true,photoAsset:u.photoAsset||null}
 }
 if(action==="account"){
  if(!admin)return fail("Admin access required.","forbidden");
  let op=r.op,username=String(r.username||""),users=records(ss,"users");
  if(!usernameOK(username)||["admin","team"].includes(username)||op==="create"&&username==="palak")return fail("Invalid employee username.");
  if(op==="create"){
   let name=String(r.name||"").trim();
   if(!nameOK(name)||!proofOK(r.proof,r.salt)||users.some(x=>x.username===username||x.name.toLowerCase()===name.toLowerCase()))return fail("Invalid or already reserved employee name or username.");
   put(ss,"users",{id:username,username,name,role:"Member",active:true,removed:false,photo:"",mobile:"",salt:r.salt,verify:digestProof(username,r.salt,r.proof),epoch:1});
  }else{
   let target=users.find(x=>x.username===username&&!x.removed);if(!target)return fail("Employee account not found.");
   const changingRole=op==="promote"||op==="demote";
   if(!changingRole&&(target.username==="palak"||target.role==="Admin"))return fail("Demote administrators before managing account access. The original Palak account is protected.","forbidden");
   if(target.active&&target.role==="Admin"&&["demote","suspend","remove"].includes(op)&&!users.some(x=>x!==target&&x.active&&!x.removed&&x.role==="Admin"))return fail("Keep at least one active administrator.","forbidden");
   if(changingRole){
    if(!target.active)return fail("Restore access before changing roles.");
    const role=op==="promote"?"Admin":"Member";
    if(target.role===role)return {ok:true};
    target.role=role;target.epoch=Number(target.epoch||0)+1;
   }
   else
   if(op==="reset"){if(!proofOK(r.proof,r.salt))return fail("Invalid password proof.");delete target.websiteV2;target.salt=r.salt;target.verify=digestProof(username,r.salt,r.proof);target.epoch++}
   else if(op==="suspend"){target.active=false;target.epoch++}
   else if(op==="resume"){target.active=true;target.epoch++}
   else if(op==="remove"){target.active=false;target.removed=true;target.removedAt=Date.now();target.epoch++}
   else return fail("Unknown account action");put(ss,"users",target)
  }
  bump();return {ok:true}
 }
 if(action==="query")return queryAction(ss,u,r);
 if(action==="mutate")return mutate(ss,u,r);
 return fail("Unknown operation");
}
const PRIORITIES=["This week","Within 5 days","Within 3 days","Next 48 hours","Due today"];
const STATUS=["To do","In progress","Review","Changes","Done"];
const idOK=x=>typeof x==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
function taskHasAdmin_(ss,t){
 const names=campusTask_(t,records(ss,"groups")).assignees||[];
 return records(ss,"users").some(p=>p.role==="Admin"&&names.includes(p.name));
}
function taskVisible_(ss,u,t){
 if(!t)return false;
 if(u.role==="Admin")return true;
 const names=campusTask_(t,records(ss,"groups")).assignees||[];
 return names.includes(u.name)||!taskHasAdmin_(ss,t);
}
function queryVisible_(ss,u,q){const t=records(ss,"tasks").find(t=>t.id===q.task_id);return u.role==="Admin"||q.author===u.name&&(!t||taskVisible_(ss,u,t))}
function mutate(ss,u,r){
 let t=r.table,m=r.method,p=r.row||{},id=r.id||p.id,admin=u.role==="Admin",time=new Date().toISOString(),users=records(ss,"users").filter(x=>x.active&&!x.removed),names=users.map(x=>x.name);
 if(!idOK(id)||!["POST","PATCH","DELETE"].includes(m))return fail("Invalid item");
 if(t==="tasks"){
  // Every authenticated active workspace member can manage team tasks.
  let old=records(ss,"tasks").find(x=>x.id===id);
  if(old&&!taskVisible_(ss,u,old))return fail("Task unavailable","forbidden");
  if(!admin&&old&&taskHasAdmin_(ss,old)&&(m!=="PATCH"||Object.keys(p).some(k=>!["status","link","due"].includes(k))))return fail("Only admins can change shared admin task details or assignments.","forbidden");
  if(m==="DELETE"){if(!old)return fail("Task not found");erase(ss,"tasks",id);for(let c of records(ss,"comments").filter(x=>x.task_id===id))erase(ss,"comments",c.id);bump();return {ok:true}}
  if(m==="POST"&&old||m==="PATCH"&&!old)return fail("Task already exists or is missing");
  let row=m==="POST"?{id,created_at:time,created_by:u.name}:Object.assign({},old);
  let fields=["title","description","assignees","status","kind","priority","link","due","brand","references","links"];
  for(const k of fields)if(Object.prototype.hasOwnProperty.call(p,k))row[k]=p[k];
  for(const key of ["references","links"]){if(row[key]!==undefined&&(!Array.isArray(row[key])||row[key].length>64||row[key].some(x=>typeof x!=="string"||x.length>1000||!/^https?:\/\/[^\s]+$/i.test(x))||JSON.stringify(row[key]).length>14000))return fail("Invalid "+key);}
  if(m==="POST"||p.groupId!==undefined){
   row.groupId=p.groupId||"";
   if(row.groupId&&row.groupId!==old?.groupId&&!records(ss,"groups").some(g=>g.id===row.groupId&&g.members.includes(u.name)))return fail("Choose a group you belong to");
   if(Array.isArray(row.assignees))row.assignees=[...new Set(row.assignees)];
  }
  if(row.brand===undefined)row.brand="";
  if(typeof row.brand!=="string"||row.brand.length>80)return fail("Invalid brand");
  row.brand=row.brand.trim().replace(/\s+/g," ");
  if(typeof row.title!=="string"||!row.title.trim()||row.title.length>140||typeof row.description!=="string"||row.description.length>6000||!Array.isArray(row.assignees)||(!row.assignees.length&&!row.groupId)||row.assignees.length>25||row.assignees.some(x=>typeof x!=="string")||!STATUS.includes(row.status)||!PRIORITIES.includes(row.priority)||!["Task","Issue"].includes(row.kind)||typeof row.link!=="string"||row.link.length>3000||(row.link&&!/^https?:\/\//i.test(row.link))||(row.due!==null&&!(typeof row.due==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(row.due))))return fail("Invalid task fields");
  if((m==="POST"||JSON.stringify(row.assignees)!==JSON.stringify(old.assignees))&&row.assignees.some(x=>!names.includes(x)))return fail("Choose active team members");
  if(!taskVisible_(ss,u,row)||!admin&&taskHasAdmin_(ss,row)&&!(old&&taskHasAdmin_(ss,old)))return fail("Admin tasks are private.","forbidden");
  if(!admin&&row.status==="Done"&&old?.status!=="Done")return fail("Only admins can approve tasks.","forbidden");
  if(m==="PATCH"){
   if(row.status==="Done"&&old.status!=="Done"&&(old.checklist||[]).some(item=>!item.done))return fail("Finish every checklist item before approval.");
   if(JSON.stringify(row.assignees)!==JSON.stringify(old.assignees))appendTaskHistory(row,u,"Transferred to "+row.assignees.join(", "));
   if(old.approval?.status==="Pending"&&row.status!==old.status)return fail("Use the approval decision buttons.","forbidden");
   if(row.status==="Done"&&old.status!=="Done"){row.approval={...(old.approval||{}),status:"Approved",by:old.approval?.by||u.name,decided_by:u.name,decided_at:time,event_id:Utilities.getUuid()};appendTaskHistory(row,u,"Approved");}
   if(row.due!==old.due){if(row.due!==null&&!dateOK(row.due))return fail("Choose a valid deadline");recordDeadline_(row,old.due,u)}
   if(row.status!==old.status&&row.status!=="Review"&&old.approval?.status!=="Pending"&&row.status!=="Done")delete row.approval;
  }
  if(m==="POST"&&row.status==="Done")row.approval={status:"Approved",by:u.name,decided_by:u.name,decided_at:time};
  if(p.attachment_id)row.attachment=claimMedia(ss,u,p.attachment_id,"tasks",id);
  if(m==="POST")appendTaskHistory(row,u,"Created task");
  else {
   if(row.status!==old.status&&row.status!=="Done")appendTaskHistory(row,u,"Changed status to "+row.status);
   if(["title","description","brand","link","references","links","kind","priority","groupId","attachment"].some(k=>JSON.stringify(row[k])!==JSON.stringify(old[k])))appendTaskHistory(row,u,"Edited task details");
  }
  row.completedAt=row.status==="Done"?(old?.status==="Done"?old.completedAt||old.approval?.decided_at||time:time):null;put(ss,"tasks",row);bump();return {ok:true,task:campusTask_(row,records(ss,"groups"))}
 }
 if(m!=="POST")return fail("Only new comments and messages may be added.");
 if(t==="task_comments"){
  if(!idOK(p.task_id)||!records(ss,"tasks").some(x=>x.id===p.task_id&&taskVisible_(ss,u,x))||typeof p.body!=="string"||(!p.body.trim()&&!p.attachment_id)||p.body.length>3000||records(ss,"comments").some(x=>x.id===id))return fail("Invalid comment");
  put(ss,"comments",{id,task_id:p.task_id,author:u.name,body:p.body,created_at:time,...(p.attachment_id?{attachment:claimMedia(ss,u,p.attachment_id,"comments",id)}:{})});bump();return {ok:true}
 }
 if(t==="messages"){
  ensureV08(ss);
  if(typeof p.body!=="string"||(!p.body.trim()&&!p.attachment_id&&!p.attachment_ids?.length&&!p.forward_id&&!p.task_id)||p.body.length>4000||!chatDestination(ss,u,p.recipient,names))return fail("Invalid recipient or message");
  const ids=p.attachment_ids===undefined?(p.attachment_id?[p.attachment_id]:[]):p.attachment_ids;
  if(!Array.isArray(ids)||ids.length>8||ids.some(a=>!idOK(a))||new Set(ids).size!==ids.length||p.attachment_id&&p.attachment_ids!==undefined||p.forward_id&&ids.length)return fail("Invalid attachment collection");
  let feedback=null;
  if(p.feedback!==undefined){
   if(!p.reply_id||p.forward_id||p.task_id||ids.length)return fail("Feedback must reply to original media");
   const src=records(ss,"messages").find(x=>x.id===p.reply_id&&!x.deleted&&chatVisible(u,x,records(ss,"groups"))&&channelOf(u,x)===p.recipient);
   const asset=src&&messageAttachments(src).find(a=>a.id===p.feedback?.attachment_id);
   if(!asset||!personalView_(ss,u)(src)||! /^(image|video)\//.test(asset.mime))return fail("Original media unavailable","forbidden");
   const raw=p.feedback?.marks;
   if(!Array.isArray(raw)||!raw.length||raw.length>20)return fail("Add 1–20 feedback marks");
   const marks=[];
   for(const m of raw){
    if(!m||!["arrow","circle","rectangle","draw","note"].includes(m.kind)||typeof m.color!=="string"||!/^#[0-9a-f]{6}$/i.test(m.color)||typeof m.comment!=="string"||m.comment.length>500||!Array.isArray(m.points)||m.points.length<(m.kind==="note"?1:2)||m.points.length>80||m.points.some(pt=>!Array.isArray(pt)||pt.length!==2||pt.some(n=>typeof n!=="number"||!Number.isFinite(n)||n<0||n>1))||typeof m.seconds!=="number"||!Number.isFinite(m.seconds)||m.seconds<0||m.seconds>86400||(!asset.mime.startsWith("video/")&&m.seconds!==0)||(m.kind==="note"&&!m.comment.trim()))return fail("Invalid annotation");
    marks.push({kind:m.kind,color:m.color.toLowerCase(),points:m.points.map(pt=>pt.map(n=>Math.round(n*10000)/10000)),seconds:Math.round(m.seconds*100)/100,comment:m.comment.trim()});
   }
   const {id:assetId,name,mime,size,chunkSize}=asset;
   feedback={attachment_id:assetId,attachment:{id:assetId,name,mime,size,...(chunkSize?{chunkSize}:{})},marks};
   if(JSON.stringify(feedback).length>35000)return fail("Feedback is too large; send fewer annotations");
  }
  const prior=records(ss,"messages").find(x=>x.id===id);
  if(prior){if(prior.sender===u.name&&prior.recipient===p.recipient&&!prior.deleted&&chatVisible(u,prior,records(ss,"groups"))&&((!p.forward_id&&prior.body===p.body&&JSON.stringify(messageAttachments(prior).map(a=>a.id))===JSON.stringify(ids)&&(prior.task_id||"")===(p.task_id||"")&&(prior.reply_id||"")===(p.reply_id||"")&&JSON.stringify(prior.feedback||null)===JSON.stringify(feedback))||(p.forward_id&&prior.forward_id===p.forward_id)))return {ok:true,message:prior};return fail("Message ID already used");}
  // Preserve strict ordering even if deletion and a new send share the same millisecond.
  const relevant=new Map(users.map(person=>[person.username,channelOf(person,{sender:u.name,recipient:p.recipient})]));
  let messageTime=time;
  for(const view of records(ss,"website_chat_views")){
   if(view.channel&&view.cutoff>=messageTime&&relevant.get(view.user)===view.channel&&Number.isFinite(Date.parse(view.cutoff)))messageTime=new Date(Date.parse(view.cutoff)+1).toISOString();
  }
  const message={id,sender:u.name,recipient:p.recipient,body:p.body,created_at:messageTime};
  if(feedback)message.feedback=feedback;
  if(p.task_id){const task=records(ss,"tasks").find(t=>t.id===p.task_id);if(!taskVisible_(ss,u,task))return fail("Task not found","forbidden");message.task_id=task.id;message.body=p.body||task.title;}
  
  if(p.reply_id){
   const source=records(ss,"messages").find(x=>x.id===p.reply_id&&chatVisible(u,x,records(ss,"groups"))&&!x.deleted);
   if(!source||channelOf(u,source)!==p.recipient)return fail("Reply is not in this conversation");
   message.reply_id=source.id;
  }
  if(p.forward_id){
   const src=records(ss,"messages").find(x=>x.id===p.forward_id&&!x.deleted);
   if(!src||!chatVisible(u,src,records(ss,"groups"))||p.attachment_id)return fail("Forward source unavailable","forbidden");
   message.body=src.body;message.forward_id=src.id;message.forwarded=true;
   if(src.attachment)message.attachment=src.attachment;if(src.attachments)message.attachments=src.attachments;if(src.task_id)message.task_id=src.task_id;
  }else if(ids.length){
   ensureMedia(ss);const uploads=records(ss,"media"),chosen=ids.map(a=>uploads.find(x=>x.id===a));
   if(chosen.some(x=>!x||x.owner!==u.username||!x.ready||x.bound&&(x.bound.kind!=="messages"||x.bound.ref!==id)))return fail("Attachment is not available or belongs to another user.","forbidden");
   if(chosen.reduce((n,x)=>n+x.size,0)>MAX_MEDIA_SIZE)return fail("A collection may contain up to 1 GB.");
   const attachments=ids.map(a=>claimMedia(ss,u,a,"messages",id));
   if(attachments.length===1)message.attachment=attachments[0];
   else{message.attachments=attachments.map(a=>({...a,preview:a.preview?.length<=4500?a.preview:""}));message.attachment=message.attachments[0];}
  }
  put(ss,"messages",message);
  // Close the sender's typing indicator in the same commit, avoiding a competing request.
  CacheService.getScriptCache().put(typingKey(u.name,p.recipient),"0",8);
  bump();return {ok:true,message}
 }
 return fail("Invalid table");
}


// Lazily add the queries tab inside the existing private spreadsheet.
// No reinitialization, new spreadsheet, credential changes, or destructive migration.
function ensureQueries(ss){
 let sh=ss.getSheetByName("queries");
 if(!sh){sh=ss.insertSheet("queries");sh.appendRow(["id","json"]);sh.setFrozenRows(1)}
}
function queryAction(ss,u,r){
 ensureQueries(ss);
 const admin=u.role==="Admin",time=new Date().toISOString(),op=r.op;
 if(!idOK(r.id))return fail("Invalid query");
 let q=records(ss,"queries").find(x=>x.id===r.id);
 const body=typeof r.body==="string"?r.body.trim():"";
 if(op==="create"){
  if(q||!idOK(r.task_id)||(!body&&!r.attachment_id)||body.length>2000)return fail("Choose a task and enter a question (up to 2,000 characters).");
  let task=records(ss,"tasks").find(x=>x.id===r.task_id);
  if(!taskVisible_(ss,u,task))return fail("Choose an available team task.","forbidden");
  q={id:r.id,task_id:task.id,task_title:task.title,brand:task.brand||"",author:u.name,body,status:"Pending",created_at:time,updated_at:time,events:[],...(r.attachment_id?{attachment:claimMedia(ss,u,r.attachment_id,"queries",r.id)}:{})};
 }else{
  if(!q||!queryVisible_(ss,u,q))return fail("Query not found or access denied.","forbidden");
  if(q.events.length>=30)return fail("This query has reached its conversation limit. Start a new query.");
  if(op==="reply"){
   if(q.status==="Resolved")return fail("This query is resolved. Ask an admin to reopen it.");
   if((!body&&!r.attachment_id)||body.length>1200)return fail("Enter a reply (up to 1,200 characters).");
   q.events.push({id:uid(),author:u.name,body,kind:"reply",created_at:time,...(r.attachment_id?{attachment:claimMedia(ss,u,r.attachment_id,"queries",r.id)}:{})});
  }else if(op==="resolve"||op==="reopen"){
   if(!admin)return fail("Only admins may resolve or reopen queries.","forbidden");
   const status=op==="resolve"?"Resolved":"Pending";
   if(status===q.status)return {ok:true,query:q};
   q.status=status;q.events.push({id:uid(),author:u.name,kind:op,created_at:time});
  }else return fail("Unknown query operation");
  q.updated_at=time;
 }
 if(JSON.stringify(q).length>48000)return fail("Conversation is full. Start a new query.");
 put(ss,"queries",q);bump();return {ok:true,query:q}
}

// Media stays private in the script owner's Drive; no public sharing or Drive URLs.
// Each chunk is kept as a separate private blob to avoid large browser-bridge messages.
const MEDIA_CHUNK=384*1024,LARGE_MEDIA_CHUNK=2*1024*1024,MAX_MEDIA_SIZE=1024*1024*1024;
const mediaStep=m=>m.chunkSize||MEDIA_CHUNK;
const MEDIA_TYPES=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","video/quicktime","audio/webm","audio/mp4","audio/ogg","application/octet-stream"];
function ensureMedia(ss){let sh=ss.getSheetByName("media");if(!sh){sh=ss.insertSheet("media");sh.appendRow(["id","json"]);sh.setFrozenRows(1)}}
function mediaFolder(){return {createFile(blob,id=uid()){ctx.uploads.push({id,bytes:blob});return {getId:()=>id}}}}

// Run manually from the current script editor, not through the web API.

function mediaPublic(m){return {id:m.id,name:m.name,mime:m.mime,size:m.size,...(m.chunkSize?{chunkSize:m.chunkSize}:{}),...(m.preview?{preview:m.preview}:{})}}
function claimMedia(ss,u,id,kind,ref){
 ensureMedia(ss);let m=records(ss,"media").find(x=>x.id===id);
 if(!m||m.owner!==u.username||!m.ready||m.profileUpload&&kind!=="users"||(m.bound&&(m.bound.kind!==kind||m.bound.ref!==ref)))throw Error("MEDIA:Attachment is not available or belongs to a different upload.");
 m.bound={kind,ref};put(ss,"media",m);return mediaPublic(m);
}
function canReadMedia(ss,u,m){
 if(!m.bound||!m.ready)return false;
 if(m.bound.kind==="messages"){ensureV08(ss);const groups=records(ss,"groups");return records(ss,"messages").some(x=>!x.deleted&&messageAttachments(x).some(a=>a.id===m.id)&&chatVisible(u,x,groups));}
 const {kind,ref}=m.bound,row=records(ss,kind).find(x=>x.id===ref);
 if(!row)return false;
 if(kind==="users")return !!row.active&&!row.removed&&row.photoAsset?.id===m.id;
 if(kind==="brands")return (row.logos||[]).some(a=>a.id===m.id)||(row.fields||[]).some(f=>f.asset?.id===m.id);
 const included=row.attachment?.id===m.id||(kind==="queries"&&(row.events||[]).some(e=>e.attachment?.id===m.id));
 if(!included)return false;
 if(kind==="messages")return row.recipient==="Team"||row.sender===u.name||row.recipient===u.name;
 if(kind==="queries")return queryVisible_(ss,u,row);
 if(kind==="tasks")return taskVisible_(ss,u,row);
 if(kind==="comments")return taskVisible_(ss,u,records(ss,"tasks").find(t=>t.id===row.task_id));
 return false;
}
function mediaShape(bytes,mime){
 if(mime==="application/octet-stream")return true;
 const b=i=>(bytes[i]||0)&255, a=(start,n)=>Array.from({length:n},(_,i)=>String.fromCharCode(b(start+i))).join("");
 if(mime==="image/jpeg")return b(0)===255&&b(1)===216&&b(2)===255;
 if(mime==="image/png")return b(0)===137&&a(1,3)==="PNG";
 if(mime==="image/gif")return a(0,4)==="GIF8";
 if(mime==="image/webp")return a(0,4)==="RIFF"&&a(8,4)==="WEBP";
 if(mime==="audio/ogg")return a(0,4)==="OggS";
 if(mime==="video/webm"||mime==="audio/webm")return b(0)===26&&b(1)===69&&b(2)===223&&b(3)===163;
 return a(4,4)==="ftyp"||a(4,4)==="moov"||a(4,4)==="mdat"||a(4,4)==="wide";
}
function trashMedia(ss,m){for(const id of m.chunks||[])if(id)ctx.deletes.push(id);erase(ss,"media",m.id)}

function mediaAction(ss,u,r){
 ensureMedia(ss);const op=r.op;if(!idOK(r.id))return fail("Invalid attachment");
 let rows=records(ss,"media"),m=rows.find(x=>x.id===r.id);
 if(op==="begin"){
  const name=typeof r.name==="string"?r.name.trim().replace(/[\/\\\x00-\x1f]/g,"_").slice(0,160):"",mime=r.mime,size=r.size;
  if(!name||!MEDIA_TYPES.includes(mime)||!Number.isSafeInteger(size)||size<=0||size>MAX_MEDIA_SIZE)return fail("Choose a supported file up to 1 GB.");
  const profileUpload=r.profileUpload===true;
  if(profileUpload&&(!["image/jpeg","image/png","image/webp"].includes(mime)||size>12*1024*1024))return fail("Choose a JPG, PNG or WebP under 12 MB.");
  if(m){
   if(m.owner!==u.username||m.bound||m.name!==name||m.mime!==mime||m.size!==size)return fail("Attachment already exists","forbidden");
   return {ok:true,chunkSize:mediaStep(m),missing:m.chunks.flatMap((id,i)=>id?[]:[i]),...(m.ready?{attachment:mediaPublic(m)}:{})};
  }
  mediaFolder(); 
  let own=rows.filter(x=>x.owner===u.username&&!x.bound);
  for(const old of own.filter(x=>Date.now()-(x.updated||x.created)>86400000))trashMedia(ss,old);
  if(own.filter(x=>Date.now()-(x.updated||x.created)<=86400000&&!!x.profileUpload===profileUpload).length>=(profileUpload?2:8))return fail("Too many unfinished attachments. Try again later.");
  const preview=typeof r.preview==="string"&&r.preview.length<=12000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(r.preview)?r.preview:"";
  const chunkSize=profileUpload&&size>3*MEDIA_CHUNK||size>12*1024*1024||mime==="application/octet-stream"&&size>3*MEDIA_CHUNK?LARGE_MEDIA_CHUNK:MEDIA_CHUNK;
  m={id:r.id,owner:u.username,name,mime,size,preview,...(profileUpload?{profileUpload:true}:{}),chunkSize,chunks:Array(Math.ceil(size/chunkSize)).fill(null),ready:false,created:Date.now()};
  put(ss,"media",m);return {ok:true,chunkSize,missing:m.chunks.map((_,i)=>i)};
 }
 if(!m)return fail("Attachment not found");
 if(op==="manifest"){
  // Internal GET path only. Never disclose storage object IDs through the public POST API.
  if(!mediaManifest||!canReadMedia(ss,u,m))return fail("Attachment access denied.","forbidden");
  return {ok:true,attachment:mediaPublic(m),chunkSize:mediaStep(m),chunks:m.chunks};
 }
 if(op==="getBatch"){
  if(!canReadMedia(ss,u,m))return fail("Attachment access denied.","forbidden");
  const index=r.index,count=r.count;
  if(!Number.isInteger(index)||index<0||index>=m.chunks.length||!Number.isInteger(count)||count<1||count>4)return fail("Invalid media batch");
  return {ok:true,driveRead_:m.chunks.slice(index,index+Math.min(count,mediaStep(m)>MEDIA_CHUNK?1:4)),index,total:m.chunks.length,batch:true};
 }
 if(op==="get"){
  if(!canReadMedia(ss,u,m))return fail("Attachment access denied.","forbidden");
  const index=r.index;if(!Number.isInteger(index)||index<0||index>=m.chunks.length)return fail("Invalid media chunk");
  return {ok:true,driveRead_:[m.chunks[index]],index,total:m.chunks.length,attachment:mediaPublic(m)};
 }
 if(m.owner!==u.username||m.bound)return fail("Attachment access denied.","forbidden");
 if(op==="abort"){trashMedia(ss,m);return {ok:true}}
 if(op==="chunk"||op==="chunkBatch"){
  const incoming=op==="chunk"?[{index:r.index,data:r.data}]:r.parts;
  if(m.ready||!Array.isArray(incoming)||!incoming.length||incoming.length>(mediaStep(m)>MEDIA_CHUNK?1:3)||new Set(incoming.map(x=>x?.index)).size!==incoming.length)return fail("Invalid media chunk batch");
  const decoded=[];
  for(const part of incoming){
   const i=part?.index,data=part?.data;
   if(!Number.isInteger(i)||i<0||i>=m.chunks.length||typeof data!=="string"||data.length>4*Math.ceil(mediaStep(m)/3)||!/^[A-Za-z0-9+/]*={0,2}$/.test(data))return fail("Invalid media chunk");
   const bytes=Utilities.base64Decode(data),expected=Math.min(mediaStep(m),m.size-i*mediaStep(m));
   if(bytes.length!==expected||i===0&&!mediaShape(bytes,m.mime))return fail("Invalid or unsupported file contents.");
   decoded.push({i,bytes});
  }
  for(const {i,bytes} of decoded)if(!m.chunks[i]){
   const file=mediaFolder().createFile(Utilities.newBlob(bytes,"application/octet-stream",m.id+"-"+i+".part"),mediaObjectId?mediaObjectId(i):uid());m.chunks[i]=file.getId();
  }
  if(ctx.uploads.length){m.updated=Date.now();put(ss,"media",m)}return {ok:true};
 }
 if(op==="finish"){
  if(m.chunks.some(x=>!x))return fail("Upload incomplete");if(!m.ready){m.ready=true;put(ss,"media",m)}return {ok:true,attachment:mediaPublic(m)}
 }
 return fail("Unknown media operation");
}

// V0.7 calendar: private reasons, server-authoritative leave decisions.
function ensureCalendar(ss){
 if(!ss.getSheetByName("calendar")){const sh=ss.insertSheet("calendar");sh.appendRow(["id","json"]);sh.setFrozenRows(1)}
}
function dateOK(d){
 if(typeof d!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;
 const t=new Date(d+"T00:00:00Z");return !isNaN(t.getTime())&&t.toISOString().slice(0,10)===d&&d>="2020-01-01"&&d<="2100-12-31";
}
function calendarVisible(ss,u){
 ensureCalendar(ss);
 return records(ss,"calendar").filter(x=>x.kind!=="leave"||u.role==="Admin"||x.author===u.name||x.status==="Approved")
  .map(x=>x.kind==="leave"&&u.role!=="Admin"&&x.author!==u.name?{id:x.id,kind:x.kind,author:x.author,start:x.start,end:x.end,status:x.status,updated_at:x.updated_at}:x)
  .sort((a,b)=>a.start.localeCompare(b.start));
}
function calendarAction(ss,u,r){
 ensureCalendar(ss);if(!idOK(r.id))return fail("Invalid calendar entry");
 const rows=records(ss,"calendar"),old=rows.find(x=>x.id===r.id),admin=u.role==="Admin",time=new Date().toISOString();
 if(r.op==="create"){
  if(old)return fail("Entry already exists");
  const kind=r.kind,start=r.start,end=r.end,title=typeof r.title==="string"?r.title.trim():"",reason=typeof r.reason==="string"?r.reason.trim():"";
  if(!["leave","holiday","closure","trip","meeting","event"].includes(kind)||!dateOK(start)||!dateOK(end)||end<start||new Date(end)-new Date(start)>366*86400000||title.length>100||reason.length>500)return fail("Invalid calendar details");
  if(kind==="leave")return fail("Leave requests are disabled");if(kind!=="event"&&!admin)return fail("Only admins can add office closures and holidays.","forbidden");
  if(kind!=="leave"&&!title)return fail("Enter a holiday or closure name.");
  const row={id:r.id,kind,start,end,title:kind==="leave"?"Leave":title,reason,author:u.name,status:kind==="leave"?"Pending":"Approved",created_at:time,updated_at:time,updated_by:u.name};
  if(kind==="event"){
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)||!records(ss,"users").some(x=>x.active&&!x.removed&&x.name===r.assigned))return fail("Choose time and assignee");
   row.time=r.time;row.assigned=r.assigned;
  }else if(kind==="meeting"&&r.time!=null&&r.time!==""){
   if(typeof r.time!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))return fail("Choose a valid meeting time");
   row.time=r.time;
  }
  put(ss,"calendar",row);bump();return {ok:true,entry:row};
 }
 if(!old)return fail("Calendar entry not found");
 if(r.op==="approve"||r.op==="reject"){
  if(!admin||old.kind!=="leave"||old.status!=="Pending")return fail("Only admins can decide pending leave.","forbidden");
  old.status=r.op==="approve"?"Approved":"Rejected";
 }else if(r.op==="cancel"){
  if(old.kind!=="leave"||(!admin&&old.author!==u.name)||!["Pending","Approved"].includes(old.status))return fail("Only the requester or an admin may cancel active leave.","forbidden");
  old.status="Cancelled";
 }else if(r.op==="delete"){
  if(!admin||old.kind==="leave")return fail("Only admins can remove office events.","forbidden");
  erase(ss,"calendar",old.id);bump();return {ok:true};
 }else return fail("Unknown calendar operation");
 old.updated_at=time;old.updated_by=u.name;put(ss,"calendar",old);bump();return {ok:true,entry:old};
}

// V0.8 additive upgrade; never reinitialize the live workspace.
function ensureV08(ss){
 for(const name of ["groups","stars","calendar_rules"]){if(!ss.getSheetByName(name)){const sh=ss.insertSheet(name);sh.appendRow(["id","json"]);sh.setFrozenRows(1)}}
}

function isGroupID(id){return typeof id==="string"&&id.startsWith("group:")&&idOK(id.slice(6))}
const personalViews=new Map();
function personalView_(ss,u){
 if(personalViews.has(u.username))return personalViews.get(u.username);
 const rows=records(ss,"website_chat_views").filter(x=>x.user===u.username);
 const ids=new Set(rows.filter(x=>x.message).map(x=>x.message));
 const until=new Map();
 for(const x of rows)if(x.channel&&x.cutoff&&x.cutoff>(until.get(x.channel)||""))until.set(x.channel,x.cutoff);
 const show=m=>!ids.has(m.id)&&m.created_at>(until.get(channelOf(u,m))||"");
 personalViews.set(u.username,show);return show;
}
function chatVisible(u,m,groups){
 const member=isGroupID(m.recipient)?groups.some(g=>g.id===m.recipient&&g.members.includes(u.name)):m.recipient==="Team"||m.sender===u.name||m.recipient===u.name;
 return member&&personalView_(ss,u)(m)&&(!m.task_id||!records(ss,"tasks").some(t=>t.id===m.task_id&&!taskVisible_(ss,u,t)));
}
function removeMessageAssets_(ss,ids){
 const live=records(ss,"messages").filter(m=>!m.deleted);
 const used=new Set(live.flatMap(m=>messageAttachments(m).map(a=>a.id)));
 const candidates=new Set(ids);
 for(const media of records(ss,"media")){
  if(media.bound?.kind!=="messages"||!candidates.has(media.id)||used.has(media.id))continue;
  for(const a of records(ss,"annotations").filter(x=>x.attachment_id===media.id))erase(ss,"annotations",a.id);
  for(const f of records(ss,"video_feedback").filter(x=>x.media===media.id))erase(ss,"video_feedback",f.id);
  trashMedia(ss,media);
 }
}
function deleteConversation_(ss,u,r){
 if(u.role!=="Admin")return fail("Only admins may delete chats.","forbidden");
 const name=r.channel;
 const groups=records(ss,"groups"),users=records(ss,"users"),group=groups.find(g=>g.id===name);
 if(typeof name!=="string"||!chatDestination(ss,u,name,users.filter(x=>x.active&&!x.removed).map(x=>x.name)))return fail("Conversation unavailable","forbidden");
 if(r.scope==="group"){
  if(!group||u.role!=="Admin"||!group.members.includes(u.name))return fail("Only a workspace admin in this group can permanently delete it.","forbidden");
  const removed=records(ss,"messages").filter(m=>m.recipient===name),ids=new Set(removed.map(m=>m.id));
  const media=removed.flatMap(m=>messageAttachments(m).map(a=>a.id));
  for(const m of removed)erase(ss,"messages",m.id);
  for(const item of records(ss,"stars"))if(ids.has(item.message))erase(ss,"stars",item.id);
  for(const item of records(ss,"website_chat_views"))if(item.channel===name||ids.has(item.message))erase(ss,"website_chat_views",item.id);
  for(const item of records(ss,"scheduled"))if(item.recipient===name)erase(ss,"scheduled",item.id);
  // Tasks survive group deletion, with their current effective assignees retained.
  for(const t of records(ss,"tasks").filter(t=>t.groupId===name)){
   const assignees=[...new Set([...(t.assignees||[]),...(group.members||[])])];put(ss,"tasks",{...t,groupId:"",assignees});
  }
  for(const p of users){
   const pinned=(p.pinnedChats||[]).filter(n=>n!==name),hidden=(p.hiddenChats||[]).filter(h=>h.channel!==name);
   if(pinned.length!==(p.pinnedChats||[]).length||hidden.length!==(p.hiddenChats||[]).length)put(ss,"users",{...p,pinnedChats:pinned,hiddenChats:hidden});
  }
  erase(ss,"groups",name);removeMessageAssets_(ss,media);bump();return {ok:true,scope:"group",channel:name};
 }
 if(r.scope!=="everyone"||group)return fail("Invalid delete scope");
 const matches=m=>name==="Team"?m.recipient==="Team":(m.sender===u.name&&m.recipient===name)||(m.sender===name&&m.recipient===u.name);
 const all=records(ss,"messages").filter(matches),ids=new Set(all.map(m=>m.id));
 for(const m of all)erase(ss,"messages",m.id);
 for(const item of records(ss,"stars"))if(ids.has(item.message))erase(ss,"stars",item.id);
 const peer=users.find(p=>p.name===name);
 for(const item of records(ss,"scheduled"))if(name==="Team"?item.recipient==="Team":(item.owner===u.username&&item.recipient===name)||(item.owner===peer?.username&&item.recipient===u.name))erase(ss,"scheduled",item.id);
 for(const item of records(ss,"website_chat_views"))if(ids.has(item.message))erase(ss,"website_chat_views",item.id);
 for(const p of users){
  const channel=name==="Team"?"Team":p.username===u.username?name:p.username===peer?.username?u.name:null;
  if(!channel)continue;
  put(ss,"users",{...p,pinnedChats:(p.pinnedChats||[]).filter(n=>n!==channel),hiddenChats:(p.hiddenChats||[]).filter(h=>h.channel!==channel)});
 }
 removeMessageAssets_(ss,all.flatMap(messageAttachments).map(a=>a.id));bump();return {ok:true,scope:"everyone",channel:name};
}
function channelOf(u,m){return m.recipient==="Team"||isGroupID(m.recipient)?m.recipient:m.sender===u.name?m.recipient:m.sender}
function chatDestination(ss,u,id,names){
 if(isGroupID(id))return records(ss,"groups").some(g=>g.id===id&&g.members.includes(u.name));
 return id==="Team"||names.includes(id);
}
function typingKey(u,channel){return "typing_"+protect(channel+":"+u).slice(0,42)}
function typingFor(ss,u,channel){
 if(typeof channel!=="string"||!channel)return [];
 const users=records(ss,"users").filter(x=>x.active&&!x.removed),names=users.map(x=>x.name);
 if(!chatDestination(ss,u,channel,names))return [];
 const c=CacheService.getScriptCache(),group=isGroupID(channel)?records(ss,"groups").find(g=>g.id===channel):null;
 const peers=group?group.members:channel==="Team"?names:channel===u.name?[]:[channel];
 const valid=peers.filter(n=>n!==u.name&&names.includes(n)),keys=valid.map(n=>typingKey(n,group||channel==="Team"?channel:u.name));if(!keys.length)return [];const values=typeof c.getAll==="function"?c.getAll(keys):Object.fromEntries(keys.map(k=>[k,c.get(k)]));return valid.filter((n,i)=>values[keys[i]]==="1");
}
function chatActionV08(ss,u,r){
 ensureV08(ss);const users=records(ss,"users").filter(x=>x.active&&!x.removed),names=users.map(x=>x.name),groups=records(ss,"groups"),op=r.op;
 if(r.action==="typing"){
  if(!chatDestination(ss,u,r.channel,names))return fail("Conversation unavailable","forbidden");
  CacheService.getScriptCache().put(typingKey(u.name,r.channel),r.active?"1":"0",8);return {ok:true};
 }
 if(r.action==="group"){
  if(op==="photo"){
   const g=groups.find(x=>x.id===r.id&&x.admin===u.name&&x.members.includes(u.name));
   if(!g||typeof r.photo!=="string"||r.photo.length>36000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo))return fail("Group admin and valid image required");
   g.photo=r.photo;put(ss,"groups",g);bump();return {ok:true}
  }
  if(u.role!=="Admin")return fail("Only admins can create groups or edit membership.","forbidden");
  if(!isGroupID(r.id))return fail("Invalid group ID");
  const old=groups.find(g=>g.id===r.id);
  if(op==="create"&&old||op!=="create"&&!old)return fail("Group unavailable");
  if(old&&(!old.members.includes(u.name)||old.admin!==u.name&&old.admin))return fail("Only the group admin may manage this group","forbidden");
  if(op!=="create"&&op!=="update")return fail("Unknown group action");
  const name=typeof r.name==="string"?r.name.trim():"",description=typeof r.description==="string"?r.description.trim():"",photo=r.photo||"";
  const slug=v=>v.trim().toLowerCase().replace(/[^\p{L}\p{N}_.-]+/gu,"-").replace(/^-+|-+$/g,"").replace(/\.+$/,"");
  if(!slug(name)||groups.some(x=>x.id!==r.id&&slug(x.name)===slug(name)))return fail("Choose a different group name.");
  if(!name||name.length>80||description.length>300||typeof photo!=="string"||photo.length>36000||(photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo))||!Array.isArray(r.members)||r.members.length>25||r.members.some(n=>!names.includes(n)))return fail("Invalid group details");
  const row={id:r.id,name,description,photo,members:[...new Set([u.name,...r.members])],admin:u.name,created_at:old?.created_at||new Date().toISOString()};
  put(ss,"groups",row);bump();return {ok:true,group:row};
 }
 if(!idOK(r.id))return fail("Invalid message");
 const m=records(ss,"messages").find(x=>x.id===r.id);
 if(!m||!chatVisible(u,m,groups)||m.deleted)return fail("Message not accessible","forbidden");
 if(op==="star"){
  const id=protect("star:"+u.username+":"+m.id);
  if(r.active)put(ss,"stars",{id,user:u.username,message:m.id});else erase(ss,"stars",id);
 }else if(op==="pin"){
  if(r.active&&!["week","month","year","forever"].includes(r.duration))return fail("Select pin duration");
  m.pinUntil=null;
  if(r.active&&r.duration!=="forever"){
   const d=new Date(),day=d.getUTCDate();
   if(r.duration==="week")d.setUTCDate(day+7);
   else{d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+(r.duration==="year"?12:1));const next=new Date(+d);next.setUTCMonth(next.getUTCMonth()+1,0);d.setUTCDate(Math.min(day,next.getUTCDate()))}
   m.pinUntil=+d;
  }
  m.pinned=!!r.active;put(ss,"messages",m);
 }else if(op==="edit"||op==="delete"){
  if(m.sender!==u.name)return fail("Only the sender may edit or delete","forbidden");
  if(op==="delete"){const assets=messageAttachments(m).map(a=>a.id);m.body="";delete m.attachment;delete m.attachments;delete m.reactions;delete m.task_id;delete m.feedback;m.deleted=true;m.pinned=false;put(ss,"messages",m);removeMessageAssets_(ss,assets);}
  else{if(typeof r.body!=="string"||r.body.length>4000||(!r.body.trim()&&!messageAttachments(m).length&&!m.task_id))return fail("Enter a message");m.body=r.body;m.edited_at=new Date().toISOString();}
  put(ss,"messages",m);
 }else return fail("Unknown message action");
 bump();return {ok:true};
}
function calendarRuleAction(ss,u,r){
 ensureV08(ss);
 if(u.role!=="Admin"||!idOK(r.id))return fail("Admin access required","forbidden");
 if(r.op==="delete"){erase(ss,"calendar_rules",r.id);bump();return {ok:true};}
 if(r.op!=="create")return fail("Unknown calendar rule action");
 const name=typeof r.name==="string"?r.name.trim():"",mode=r.mode;
 if(!name||name.length>100||!["weekly","first-third","second-fourth","alternate","exception"].includes(mode)||!dateOK(r.start)||!(r.end===null||dateOK(r.end)&&r.end>=r.start)||!Number.isInteger(r.weekday)||r.weekday<0||r.weekday>6)return fail("Invalid recurring holiday rule");
 if(mode==="exception"&&r.start!==r.end)return fail("Choose one working-day exception");
 put(ss,"calendar_rules",{id:r.id,name,mode,weekday:r.weekday,start:r.start,end:r.end,author:u.name});bump();return {ok:true};
}

// V0.9: additive, permission-checked task workflow and creative review.
function ensureV09(ss){ensureV08(ss);if(!ss.getSheetByName("annotations")){const sh=ss.insertSheet("annotations");sh.appendRow(["id","json"]);sh.setFrozenRows(1)}}

function messageAttachments(m){return Array.isArray(m.attachments)&&m.attachments.length?m.attachments:m.attachment?[m.attachment]:[]}
function appendTaskHistory(t,u,action){
 t.history=[...(t.history||[]),{by:u.name,action,at:new Date().toISOString()}].slice(-20);
}
function taskActionV09(ss,u,r){
 const t=records(ss,"tasks").find(x=>x.id===r.id),op=r.op;
 if(!taskVisible_(ss,u,t))return fail("Task not found","forbidden");
 if(["approve","reject","changes"].includes(op)&&u.role!=="Admin")return fail("Only admins can decide approvals.","forbidden");
 const time=new Date().toISOString(),comment=typeof r.comment==="string"?r.comment.trim():"",link=typeof r.link==="string"?r.link.trim():"";
 if(comment.length>2000||link.length>3000||(link&&!/^https?:\/\//i.test(link)))return fail("Invalid task submission");
 if(op==="checklist")return checklistAction_(ss,u,t,r);
 if(op==="deadline"){
  if(r.due!==null&&!dateOK(r.due))return fail("Choose a valid deadline");
  if((t.due||null)!==(r.previous||null))return fail("The deadline changed. Refresh and try again.","conflict");
  if((t.due||null)!==r.due){const previous=t.due;t.due=r.due;recordDeadline_(t,previous,u);put(ss,"tasks",t);bump()}
  return {ok:true,task:campusTask_(t,records(ss,"groups"))};
 }
 if(op==="withdraw"){
  if(t.approval?.status!=="Pending")return fail("No pending request to withdraw.","forbidden");
  if(r.expected!== (t.approval.event_id||t.approval.at))return fail("Approval changed. Refresh and try again.","conflict");
  t.status=t.approval.previousStatus||"In progress";
  t.approval={...t.approval,status:"Withdrawn",decided_by:u.name,decided_at:time,event_id:Utilities.getUuid()};appendTaskHistory(t,u,"Withdrew approval request");
 }else if(op==="submit"||["approve","reject","changes"].includes(op)){
  if(op==="approve"&&(t.checklist||[]).some(item=>!item.done))return fail("Finish every checklist item before approving.");
  if(!idOK(r.event_id))return fail("Invalid approval event");
  if(t.approval?.event_id===r.event_id)return {ok:true,task:campusTask_(t,records(ss,"groups"))};
  if(records(ss,"comments").some(c=>c.id===r.event_id))return fail("Approval event already used");
  if(op==="submit"){
   if(t.status==="Done")return fail("Reopen the task first.");
   if(t.approval?.status==="Pending")return fail("Already awaiting approval.");
   const c={id:r.event_id,task_id:t.id,author:u.name,body:"Submitted for approval"+(comment?" — "+comment:""),created_at:time};
   if(r.attachment_id)c.attachment=claimMedia(ss,u,r.attachment_id,"comments",c.id);
   put(ss,"comments",c);if(link)t.link=link;const previousStatus=t.status;t.status="Review";
   t.approval={status:"Pending",by:u.name,at:time,event_id:r.event_id,previousStatus};
   appendTaskHistory(t,u,"Submitted for approval");
  }else{
   if(t.approval?.status!=="Pending")return fail("No pending approval to decide.","forbidden");
   const status=op==="approve"?"Approved":op==="reject"?"Rejected":"Changes requested";
   if(op!=="approve"&&comment){
    const list=t.checklist||[],lines=comment.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    if(list.length+lines.length>50||lines.some(x=>x.length>500)||JSON.stringify([...list,...lines]).length>19500)return fail("Use fewer, shorter checklist items (up to 50).");
    t.checklist=[...list,...lines.map(text=>({id:Utilities.getUuid(),text,done:false,by:u.name,at:time}))];
    t.checklistVersion=(t.checklistVersion||0)+1;
   }
   put(ss,"comments",{id:r.event_id,task_id:t.id,author:u.name,body:status+(comment?" — "+comment:""),created_at:time});
   t.approval={...t.approval,status,decided_by:u.name,decided_at:time,event_id:r.event_id};t.status=op==="approve"?"Done":"Changes";appendTaskHistory(t,u,status);
   
  }
 }else if(op==="focus"){
  if(t.status==="Done")return fail("This task is completed.");
  t.focus=!!r.active;appendTaskHistory(t,u,t.focus?"Marked work on this first":"Removed first priority");
 }else if(op==="transfer"){
  if(t.approval?.status==="Pending")return fail("Decide the pending approval before transfer.");
  const names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
  if(!Array.isArray(r.assignees)||!r.assignees.length||r.assignees.length>25||r.assignees.some(n=>!names.includes(n)))return fail("Choose active employees.");
  if(u.role!=="Admin"&&(taskHasAdmin_(ss,t)||taskHasAdmin_(ss,{...t,groupId:"",assignees:r.assignees})))return fail("Admin tasks are private.","forbidden");
  t.groupId="";t.assignees=[...new Set(r.assignees)];appendTaskHistory(t,u,"Transferred to "+t.assignees.join(", "));
 }else return fail("Unknown task action");
 t.completedAt=t.status==="Done"?t.completedAt||time:null;put(ss,"tasks",t);bump();return {ok:true,task:campusTask_(t,records(ss,"groups"))};
}
const REACTIONS=["👍","❤️","🔥","😂","✅","👀","🎉","🙏","😮","😢"];
function reactionActionV09(ss,u,r){
 ensureV08(ss);const m=records(ss,"messages").find(x=>x.id===r.id&&!x.deleted);
 if(!m||!chatVisible(u,m,records(ss,"groups")))return fail("Message not accessible","forbidden");
 if(!REACTIONS.includes(r.emoji))return fail("Unsupported reaction");
 const reactions=(m.reactions||[]).filter(x=>x.by!==u.name);
 if(r.active!==false)reactions.push({by:u.name,emoji:r.emoji});
 if(reactions.length>200)return fail("Reaction limit reached");
 m.reactions=reactions;put(ss,"messages",m);bump();return {ok:true};
}
function presenceV09(ss,u){
 const users=records(ss,"users").filter(x=>x.active&&!x.removed),c=CacheService.getScriptCache();
 const key=n=>"presence_"+protect(n).slice(0,42);c.put(key(u.name),"1",90);
 const keys=users.map(x=>key(x.name)),values=typeof c.getAll==="function"?c.getAll(keys):Object.fromEntries(keys.map(k=>[k,c.get(k)]));
 const day=new Date(Date.now()+19800000).toISOString().slice(0,10),leave=new Set(records(ss,"calendar").filter(x=>x.kind==="leave"&&x.status==="Approved"&&x.start<=day&&x.end>=day).map(x=>x.author));
 return Object.fromEntries(users.map((x,i)=>[x.name,leave.has(x.name)?"On leave":values[keys[i]]==="1"?"Available":"Offline"]));
}
function annotationActionV09(ss,u,r){
 ensureV09(ss);ensureMedia(ss);const a=records(ss,"media").find(x=>x.id===r.attachment_id);
 if(!a||!a.mime.startsWith("image/")||!canReadMedia(ss,u,a))return fail("Image is not accessible","forbidden");
 const allAnnotations=records(ss,"annotations"),rows=allAnnotations.filter(x=>x.attachment_id===a.id);
 if(r.op==="list")return {ok:true,annotations:rows};
 if(r.op==="delete"){
  const old=rows.find(x=>x.id===r.id);if(!old||old.author!==u.name&&u.role!=="Admin")return fail("Cannot remove this annotation","forbidden");
  erase(ss,"annotations",old.id);bump();return {ok:true};
 }
 if(r.op!=="create"||!idOK(r.id)||allAnnotations.some(x=>x.id===r.id)||rows.length>=200)return fail("Invalid annotation or image annotation limit reached");
 const kind=r.kind,points=r.points,comment=typeof r.comment==="string"?r.comment.trim():"";
 if(!["arrow","circle","highlight","draw","note"].includes(kind)||!Array.isArray(points)||points.length<1||points.length>80||points.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)||v<0||v>1))||comment.length>500)return fail("Invalid annotation");
 if(kind==="note"&&!comment)return fail("Enter a comment");
 const obj={id:r.id,attachment_id:a.id,kind,points,comment,author:u.name,created_at:new Date().toISOString()};
 put(ss,"annotations",obj);bump();return {ok:true,annotation:obj};
}

// V1.0 additive tables. Existing records, credentials and deployment remain intact.
function ensureV10(ss){for(const name of ["brands","scheduled","video_feedback"]){if(!ss.getSheetByName(name)){const sh=ss.insertSheet(name);sh.appendRow(["id","json"]);sh.setFrozenRows(1)}}}

function v10Action(ss,u,r){
 ensureV10(ss);
 const admin=u.role==="Admin", time=new Date().toISOString(), names=records(ss,"users").filter(x=>x.active&&!x.removed).map(x=>x.name);
 if(r.action==="brand"){
  if(!idOK(r.id))return fail("Invalid brand ID");
  let old=records(ss,"brands").find(x=>x.id===r.id);
  if(old&&!admin&&old.owner!==u.username)return fail("Only the creator or admin can edit","forbidden");
  if(r.op==="delete"){if(!old)return fail("Brand not found");erase(ss,"brands",r.id);bump();return {ok:true}}
  if(r.op!=="save")return fail("Invalid brand action");
  const name=typeof r.name==="string"?r.name.trim():"",colors=r.colors,ids=r.logo_ids||[];
  if(!name||name.length>100||!Array.isArray(colors)||colors.length>40||colors.some(c=>typeof c!=="string"||!/^#[0-9a-f]{6}$/i.test(c))||!Array.isArray(ids)||ids.length>4||ids.some(x=>!idOK(x))||new Set(ids).size!==ids.length)return fail("Invalid brand details");
  if(r.remove_ids!==undefined&&!Array.isArray(r.remove_ids))return fail("Invalid logo removal");ensureMedia(ss);const media=records(ss,"media"),keep=(old?.logos||[]).filter(a=>!(r.remove_ids||[]).includes(a.id));
  if(keep.length+ids.length>4||ids.some(id=>!media.some(m=>m.id===id&&m.owner===u.username&&m.ready&&!m.bound&&m.mime.startsWith("image/"))))return fail("Invalid logo upload");
  const guide={},fields=[],uploads=[];
  for(const key of ["description","style","typography","transitions","music"]){
   const v=r.guide?.[key]||"";if(typeof v!=="string"||v.length>2500)return fail("Check guidelines");guide[key]=v;
  }
  if(!Array.isArray(r.fields)||r.fields.length>40||JSON.stringify(r.fields).length>22000)return fail("Reduce custom fields");
  for(const f of r.fields){
   if(!f||typeof f.title!=="string"||!f.title.trim()||f.title.length>100||!["Text","Link","Image","Video","Audio","PDF","Document","File"].includes(f.type))return fail("Check custom field");
   const field={title:f.title.trim(),type:f.type};
   if(["Text","Link"].includes(f.type)){
    if(typeof f.value!=="string"||!f.value.trim()||f.type==="Link"&&!/^https?:\/\/[^\s]+$/i.test(f.value))return fail("Enter a value or valid link");
    field.value=f.value;
   }else{
    const saved=old?.fields?.find(x=>x.asset&&x.asset.id===f.id);
    const a=media.find(x=>x.id===f.id&&x.ready&&!x.bound&&x.owner===u.username);
    if(!saved&&(!a||ids.includes(f.id)||uploads.includes(f.id)))return fail("Invalid field file");
    field.asset=saved?saved.asset:{...mediaPublic(a),preview:""};if(!saved)uploads.push(f.id);
   }
   fields.push(field);
  }
  if(JSON.stringify({guide,fields}).length>44000)return fail("Brand record too large");
  for(const id of uploads)claimMedia(ss,u,id,"brands",r.id);
  const logos=keep.concat(ids.map(id=>claimMedia(ss,u,id,"brands",r.id))).map(a=>({...a,preview:""}));
  put(ss,"brands",{id:r.id,name,colors,logos,guide,fields,owner:old?.owner||u.username,updated_at:time});bump();return {ok:true};
 }
 if(r.action==="schedule"){
  if(!idOK(r.id))return fail("Invalid scheduled message");
  const old=records(ss,"scheduled").find(x=>x.id===r.id);
  if(old&&old.owner!==u.username)return fail("Not your message","forbidden");
  if(r.op==="cancel"){if(!old)return fail("Message not scheduled");erase(ss,"scheduled",r.id);bump();return {ok:true}}
  if(r.op!=="save"||typeof r.body!=="string"||!r.body.trim()||r.body.length>4000||!chatDestination(ss,u,r.recipient,names)||!Number.isFinite(Date.parse(r.at))||Date.parse(r.at)<=Date.now())return fail("Choose a valid future time and message");
  if(records(ss,"messages").some(m=>m.id===r.id))return fail("Message already sent");
  put(ss,"scheduled",{id:r.id,owner:u.username,recipient:r.recipient,body:r.body,at:new Date(r.at).toISOString()});bump();return {ok:true};
 }
 if(r.action==="receipt"){
  const valid=ids=>Array.isArray(ids)&&ids.length<=100&&ids.every(idOK);
  let seen=[],delivered=[];
  if(r.op==="combined"){if(!valid(r.seen)||!valid(r.delivered))return fail("Invalid receipt");seen=r.seen;delivered=r.delivered}
  else if(["seen","delivered"].includes(r.op)&&valid(r.ids)){if(r.op==="seen")seen=r.ids;else delivered=r.ids}
  else return fail("Invalid receipt");
  const seenSet=new Set(seen),deliveredSet=new Set([...seen,...delivered]),groups=records(ss,"groups"),all=records(ss,"messages");
  const updates=[];
  for(const m of all.filter(x=>deliveredSet.has(x.id)&&!x.deleted&&x.sender!==u.name&&chatVisible(u,x,groups))){
   let dirty=false;const seenBy=m.seen_by||[],deliveredTo=m.delivered_to||[];
   if(!deliveredTo.includes(u.name)){m.delivered_to=deliveredTo.concat(u.name);dirty=true}
   if(seenSet.has(m.id)&&!seenBy.includes(u.name)){m.seen_by=seenBy.concat(u.name);dirty=true}
   if(dirty)updates.push(m)
  }
  if(updates.length){updateMessageRows_(ss,updates);bump()}return {ok:true}
 }
 if(r.action==="videoFeedback"){
  ensureMedia(ss);let media=records(ss,"media").find(x=>x.id===r.media);
  if(!media||!media.mime.startsWith("video/")||!canReadMedia(ss,u,media))return fail("Video access denied","forbidden");
  let list=records(ss,"video_feedback").filter(x=>x.media===r.media);
  if(r.op==="list")return {ok:true,rows:list};
  if(!idOK(r.id))return fail("Invalid feedback ID");
  if(r.op==="add"){
   if(records(ss,"video_feedback").some(x=>x.id===r.id)||typeof r.body!=="string"||!r.body.trim()||r.body.length>1000||!Number.isFinite(r.seconds)||r.seconds<0||r.seconds>86400)return fail("Invalid feedback");
   put(ss,"video_feedback",{id:r.id,media:r.media,author:u.name,seconds:r.seconds,body:r.body,resolved:false,at:time});bump();return {ok:true}
  }
  const old=list.find(x=>x.id===r.id);if(!old||(!admin&&old.author!==u.name))return fail("Not permitted","forbidden");
  if(r.op==="resolve"){old.resolved=!!r.resolved;put(ss,"video_feedback",old);bump();return {ok:true}}
 }
 return fail("Unknown action");
}
function sendScheduledV10(){ const users=records(ss,"users").filter(u=>u.active&&!u.removed);
 for(const x of records(ss,"scheduled").filter(x=>Date.parse(x.at)<=Date.now()).slice(0,50)){
  const u=users.find(u=>u.username===x.owner);
  if(!u||!chatDestination(ss,u,x.recipient,users.map(u=>u.name))){x.error="Sender or conversation unavailable";if(!x.failed){x.failed=true;put(ss,"scheduled",x);bump()}continue}
  if(!records(ss,"messages").some(m=>m.id===x.id)){const result=mutate(ss,u,{table:"messages",method:"POST",row:{id:x.id,recipient:x.recipient,body:x.body}});if(!result.ok)continue}
  erase(ss,"scheduled",x.id);bump();
 }

}
// END OF CHAT UPDATE

function campusTask_(t,groups){
 const group=t.groupId&&groups.find(g=>g.id===t.groupId);
 return group?{...t,groupName:group.name,direct:t.assignees,assignees:[...new Set([...t.assignees,...group.members])]}:t
}
function campusSheet_(ss,name){
 if(!ss.getSheetByName(name))ss.insertSheet(name).appendRow(["id","json"]);
 return records(ss,name)
}
const istDate=t=>new Date((typeof t==="number"?t:Date.parse(t))+19800000).toISOString().slice(0,10);
function validMonth_(month){return typeof month==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&month>="2000-01"&&month<=istDate(Date.now()).slice(0,7)}
function overlapsMonth_(x,month){
 const start=Date.parse(month+"-01T00:00:00+05:30"),next=new Date(month+"-01T12:00:00Z");next.setUTCMonth(next.getUTCMonth()+1);
 const end=Date.parse(next.toISOString().slice(0,10)+"T00:00:00+05:30");
 return typeof x.start==="string"&&Number.isFinite(Date.parse(x.start))&&Date.parse(x.start)<end&&(!x.end||Date.parse(x.end)>start);
}
function attendanceRows_(ss,name,month){
 return records(ss,"attendance").filter(x=>x.user===name&&overlapsMonth_(x,month)).sort((a,b)=>a.start.localeCompare(b.start)).map(x=>({id:x.id,start:x.start,end:x.end||""}));
}
function attendanceMonth_(ss,u,r){
 if(u.role!=="Admin"&&r.user!==u.username)return fail("Admin required","forbidden");
 if(!validMonth_(r.month))return fail("Invalid attendance month");
 const p=records(ss,"users").find(x=>x.username===r.user&&!x.removed);
 if(!p)return fail("Employee unavailable");
 return {ok:true,user:p.username,month:r.month,shifts:attendanceRows_(ss,p.username,r.month)};
}
function campusRead_(ss,u){
 const active=records(ss,"users").filter(x=>x.active&&!x.removed),today=istDate(Date.now()),istMonth=today.slice(0,7);
 const allShifts=campusSheet_(ss,"attendance").filter(x=>typeof x.start==="string"&&Number.isFinite(Date.parse(x.start)));
 const ownShifts=allShifts.filter(x=>x.user===u.username).sort((a,b)=>b.start.localeCompare(a.start));
 const monthly=ownShifts.filter(x=>istDate(x.start).startsWith(istMonth));
 // Always include an active shift, even when it started yesterday or in a prior month.
 const open=ownShifts.find(x=>!x.end),recent=ownShifts.slice(0,31);
 if(open&&!recent.some(x=>x.id===open.id))recent.unshift(open);
 return {
  attendanceDay:today,attendanceMonth:{month:istMonth,count:monthly.length,closedMs:monthly.filter(x=>x.end).reduce((n,x)=>n+Math.max(0,Date.parse(x.end)-Date.parse(x.start)),0),openStart:monthly.find(x=>!x.end)?.start||""},
  ...(u.role==="Admin"?{teamAttendance:{today,month:istMonth,people:active.map(p=>{
   const shifts=allShifts.filter(x=>x.user===p.username),current=shifts.filter(x=>overlapsMonth_(x,istMonth)).sort((a,b)=>a.start.localeCompare(b.start));
   return {username:p.username,name:p.name,shifts:current.map(x=>({id:x.id,start:x.start,end:x.end||""})),open:shifts.find(x=>!x.end)?{start:shifts.find(x=>!x.end).start}:null};
  })}}:{}),
  invoices:u.role==="Admin"?campusSheet_(ss,"invoices"):[],
  shifts:recent,
  birthdays:active.filter(x=>x.birthday).map(x=>({name:x.name,day:x.birthday})),
  pinnedChats:(u.pinnedChats||[]).filter(n=>chatDestination(ss,u,n,active.map(x=>x.name)))
 }
}
function campusWrite_(ss,u,r){
 const now=new Date().toISOString();
 if(r.op==="birthday"){
  if(r.day!==""&&(!/^\d\d-\d\d$/.test(r.day)||!dateOK("2024-"+r.day)))return fail("Invalid birthday");
  u.birthday=r.day;put(ss,"users",u);
 }else if(r.op==="in"||r.op==="out"){
  const own=campusSheet_(ss,"attendance").filter(x=>x.user===u.username),open=own.find(x=>!x.end);
  if(r.op==="in"&&!open){
   if(r.id&&idOK(r.id)){
    const prior=own.find(x=>x.id===r.id);if(prior)return {ok:true,campus:campusRead_(ss,u)};
    if(records(ss,"attendance").some(x=>x.id===r.id))return fail("Shift ID unavailable");
   }
   put(ss,"attendance",{id:idOK(r.id)?r.id:Utilities.getUuid(),user:u.username,start:now});
  }else if(r.op==="out"&&open&&open.id===r.id)put(ss,"attendance",{...open,end:now});
  else if(r.op==="in"&&open&&r.id===open.id||r.op==="out"&&own.some(x=>x.id===r.id&&x.end))return {ok:true,campus:campusRead_(ss,u)};
  else return fail("Clock status changed. Refresh and try again.","conflict");
  bump();return {ok:true,campus:campusRead_(ss,u)};
 }else{
  if(u.role!=="Admin"||!idOK(r.id))return fail("Admin required","forbidden");
  const rows=campusSheet_(ss,"invoices"),old=rows.find(x=>x.id===r.id);
  if((old?.updated||"")!==r.version)return fail("Invoice changed. Refresh before editing.");
  if(r.op==="delete"&&old)erase(ss,"invoices",old.id);
  else if(r.op==="save"){
   if(!dateOK(r.date)||typeof r.client!=="string"||!r.client.trim()||r.client.length>120||typeof r.number!=="string"||!r.number.trim()||r.number.length>48||!Number.isSafeInteger(r.paise)||r.paise<=0||!["Pending","Cleared"].includes(r.status))return fail("Check invoice details");
   if(rows.some(x=>x.id!==r.id&&x.number.toLowerCase()===r.number.trim().toLowerCase()))return fail("Invoice number already exists");
   put(ss,"invoices",{id:r.id,date:r.date,number:r.number.trim(),client:r.client.trim(),paise:r.paise,status:r.status,updated:now});
  }else return fail("Invalid invoice action");
 }
 bump();return {ok:true,campus:campusRead_(ss,u)}
}

// Deadline history is stored with the task so it survives reloads.
function recordDeadline_(task,previous,u){
 task.deadlineBy=u.name;task.deadlineAt=new Date().toISOString();
 appendTaskHistory(task,u,"Deadline changed from "+(previous||"No deadline")+" to "+(task.due||"No deadline"));
}

// Content fingerprints select a smaller response. Authorization and visibility are
// always recomputed by dispatch before this code runs. No data or tokens enter cache.
function syncFingerprint_(value){
 const str=JSON.stringify(value);
 let a=2166136261,b=5381;
 for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^c,1597334677)}
 return str.length.toString(36)+":"+ (a>>>0).toString(36)+":"+(b>>>0).toString(36)
}
function incrementalSync_(r,u,result){
 const cache=CacheService.getScriptCache(),prefix="delta2_"+protect("snapshot:"+u.username+":"+r.token).slice(0,42)+"_";
 const fixed=["ok","apiVersion","revision","typing","presence"];
 const fields={},rows={};
 let old=null;
 if(idOK(r.snapshot))try{old=JSON.parse(cache.get(prefix+r.snapshot)||"null")}catch{}
 for(const [key,value] of Object.entries(result)){
  if(fixed.includes(key))continue;
  if(key==="messages")continue;
  fields[key]=syncFingerprint_(value)
 }
 for(const m of result.messages)rows[m.id]=syncFingerprint_(m);
 const snapshot=Utilities.getUuid(),meta=JSON.stringify({fields,rows});
 // CacheService has limited capacity and may evict entries at any time.
 // If it cannot retain this metadata, send full snapshots safely.
 try{if(meta.length>90000)return result;cache.put(prefix+snapshot,meta,600)}catch{return result}
 if(!old||!old.fields||!old.rows)return {...result,snapshot};
 const changes={};
 for(const [key,fingerprint] of Object.entries(fields))if(old.fields[key]!==fingerprint)changes[key]=result[key];
 const upsert=result.messages.filter(m=>old.rows[m.id]!==rows[m.id]);
 const remove=Object.keys(old.rows).filter(id=>!Object.prototype.hasOwnProperty.call(rows,id));
 const reply={ok:true,apiVersion:result.apiVersion,revision:result.revision,typing:result.typing,presence:result.presence,snapshot,base:r.snapshot,delta:true,changes};
 if(upsert.length||remove.length)reply.messagePatch={upsert,remove};
 return reply
}

function messageNewest_(a,b){return b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id)}
function chatWindow_(rows,u,extra,starred){
 const allowedExtra=Array.isArray(extra)?extra.slice(0,1800).filter(idOK):[];
 const ids=new Set(allowedExtra),starSet=new Set(starred),counts=Object.create(null),older=Object.create(null);
 for(let i=0;i<rows.length;i++){
  const m=rows[i],ch=channelOf(u,m);counts[ch]=(counts[ch]||0)+1;
  if(i<220||counts[ch]<=40||!m.deleted&&(m.pinned&&(!m.pinUntil||m.pinUntil>Date.now())||starSet.has(m.id)||m.sender!==u.name&&!(m.seen_by||[]).includes(u.name)))ids.add(m.id);
  if(!ids.has(m.id))older[ch]=(older[ch]||0)+1
 }
 return {ids,older}
}

function updateMessageRows_(ss,updates){for(const m of updates)put(ss,"messages",m)}

// Update 3: checklist state is stored in the existing task record.
// Compare versions under the existing script lock to prevent cross-device overwrites.
function checklistAction_(ss,u,t,r){
 const version=t.checklistVersion||0;
 if(r.version!==version)return fail("Checklist changed on another device. Refresh and try again.","conflict");
 if(t.status==="Done")return fail("Reopen the approved task before editing its checklist.");
 const list=(t.checklist||[]).map(x=>({...x})),index=list.findIndex(x=>x.id===r.item);
 const command=r.command,at=new Date().toISOString();
 if(command==="add"){
  if(!idOK(r.item)||index>=0||typeof r.text!=="string"||!r.text.trim()||r.text.trim().length>500||list.length>=50)return fail("Enter a checklist item (up to 500 characters, 50 items).");
  list.push({id:r.item,text:r.text.trim(),done:false,by:u.name,at});
 }else{
  if(index<0)return fail("Checklist item no longer exists.","conflict");
  if(command==="toggle"){
   if(typeof r.done!=="boolean")return fail("Invalid completion flag.");
   list[index]={...list[index],done:r.done,doneBy:r.done?u.name:"",doneAt:r.done?at:""};
  }else if(command==="edit"){
   if(typeof r.text!=="string"||!r.text.trim()||r.text.trim().length>500)return fail("Enter a checklist item under 500 characters.");
   list[index]={...list[index],text:r.text.trim(),done:false,doneBy:"",doneAt:""};
  }else if(command==="delete")list.splice(index,1);
  else if(command==="up"||command==="down"){
   const target=index+(command==="up"?-1:1);
   if(target>=0&&target<list.length)[list[index],list[target]]=[list[target],list[index]];
  }else return fail("Unknown checklist action.");
 }
 if(JSON.stringify(list).length>19500||JSON.stringify({...t,checklist:list}).length>48500)return fail("Checklist is too large for this task.");
 t.checklist=list;t.checklistVersion=version+1;
 put(ss,"tasks",t);bump();
 return {ok:true,task:campusTask_(t,records(ss,"groups"))};
}

 // Run due jobs on any request so scheduling continues when the team is active.
 sendScheduledV10();
 let result=scheduledOnly?{ok:true}:dispatch(ss,packet);
 // Send the authorized initial snapshot with the login/restore response, avoiding a second database snapshot and HTTP request.
 if(!scheduledOnly&&packet.withSync===true&&result.ok&&["login","restoreSession","activateWebsite"].includes(packet.action)){
  const initialSync=dispatch(ss,{action:"sync",token:result.token,clientVersion:8,featureVersion:10,delta:2,historyIDs:[]});
  if(initialSync.ok&&Buffer.byteLength(JSON.stringify(initialSync))<3800000)result={...result,initialSync};
 }
 return {result,ctx};
}
