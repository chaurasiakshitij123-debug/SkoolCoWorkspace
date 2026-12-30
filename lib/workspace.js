import {randomUUID,createHmac,timingSafeEqual} from "node:crypto";
import {settings,SupabaseStore} from "./supabase.js";
import {runEngine} from "./engine.js";
export const PUBLIC_ALIAS="https://script.google.com/macros/s/VERCEL_WORKSPACE_ENDPOINT/exec"; // legacy browser protocol identifier, not an actual outbound endpoint
const headers={"content-type":"application/json; charset=utf-8","cache-control":"no-store, private","x-content-type-options":"nosniff"};
export function json(data,status=200){return new Response(JSON.stringify(data),{status,headers})}
export function failure(error,status=400,code="invalid"){return json({ok:false,error,code},status)}
export function unconfigured(){return failure("Administrator: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY), and the original SKOOL_SECRET in Vercel.",503,"setup")}
function allowedOrigin(request){try{const origin=request.headers.get("origin");return !!origin&&new URL(origin).origin===new URL(request.url).origin}catch{return false}}
async function limitedText(request,limit){
 let size=0;const chunks=[];if(!request.body)return "";
 const reader=request.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw Error("LARGE")}chunks.push(Buffer.from(value))}return Buffer.concat(chunks).toString("utf8")}finally{reader.releaseLock()}
}
// Short-lived, authenticated revision probes avoid reading private collections on
// every idle poll. A database version change always falls back to full authorization.
const syncTicketTTL=4000;
function syncTicketMAC(secret,packet,version,expiry,revision,apiVersion){
 return createHmac("sha256",secret).update(JSON.stringify(["campus-sync-probe-v1",packet.token,version,expiry,revision,apiVersion,packet.channel||"",packet.attendanceDay||"",packet.clientVersion,packet.featureVersion])).digest("base64url");
}
function makeSyncTicket(secret,packet,version,result){
 if(!Number.isSafeInteger(version)||!result.revision||!Number.isInteger(result.apiVersion)||!packet.token)return "";
 const expiry=Date.now()+syncTicketTTL;
 return [version,expiry,result.apiVersion,syncTicketMAC(secret,packet,version,expiry,result.revision,result.apiVersion)].join(".");
}
async function checkSyncTicket(store,secret,packet){
 if(packet.action!=="sync"||typeof store.metaVersion!=="function"||typeof packet.revision!=="string"||typeof packet.token!=="string"||!/^[a-f0-9]{64}$/.test(packet.token)||typeof packet.syncTicket!=="string")return null;
 const match=/^(\d{1,16})\.(\d{13})\.(\d{1,2})\.([A-Za-z0-9_-]{43})$/.exec(packet.syncTicket);
 if(!match)return null;
 const version=Number(match[1]),expiry=Number(match[2]),apiVersion=Number(match[3]),now=Date.now();
 if(!Number.isSafeInteger(version)||expiry<=now||expiry>now+syncTicketTTL)return null;
 const expected=Buffer.from(syncTicketMAC(secret,packet,version,expiry,packet.revision,apiVersion)),actual=Buffer.from(match[4]);
 if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
 // The version increments for every committed record/cache change, including
 // session revocation, typing, presence and incoming messages.
 try{if(await store.metaVersion()!==version)return null}catch{return null}
 if(Date.now()>=expiry)return null;
 return {ok:true,unchanged:true,probe:true,revision:packet.revision,apiVersion,syncTicket:packet.syncTicket};
}
export async function execute(store,secret,packet,options={}){
 const probe=await checkSyncTicket(store,secret,packet);if(probe)return probe;
 // Stage each chunk just once per request. A lost CAS only retries metadata
 // against the latest authorized snapshot, not another slow storage upload.
 const mediaWrite=packet.action==="media"&&["begin","chunk","chunkBatch","finish","abort"].includes(packet.op);
 const staged=new Set(),slots=new Map();let ambiguous=false,committed=new Set();
 const mediaObjectId=i=>{if(!slots.has(i))slots.set(i,randomUUID());return slots.get(i)};
 try{
  for(let attempt=0;attempt<(mediaWrite?10:5);attempt++){
   const snapshot=await store.snapshot();
   if(!snapshot?.initialized)return {ok:false,error:"Campus data has not been imported into Supabase.",code:"setup"};
   const {result,ctx}=runEngine(snapshot,secret,packet,{...options,mediaObjectId});
   if(ctx.dirty){
    const newUploads=ctx.uploads.filter(item=>!staged.has(item.id));
    // Wait for every storage operation before handling an error or committing.
    const writes=await Promise.allSettled(newUploads.map(async item=>{staged.add(item.id);await store.upload(item.id,item.bytes)}));
    const rejected=writes.find(x=>x.status==="rejected");if(rejected)throw rejected.reason;
    ambiguous=true;const ok=await store.commit(ctx.commitPayload(snapshot.version));ambiguous=false;
    if(!ok){
     await new Promise(r=>setTimeout(r,20+Math.random()*80+Math.min(120,attempt*15)));continue;
    }
    committed=new Set(ctx.uploads.map(x=>x.id));
    // Deletions happen only after their authorized record changes commit.
    if(ctx.deletes.length){if(typeof store.removeMany==="function")await Promise.allSettled([store.removeMany(ctx.deletes)]);else for(let i=0;i<ctx.deletes.length;i+=8)await Promise.allSettled(ctx.deletes.slice(i,i+8).map(id=>store.remove(id)));}
   }
   if(result.ok&&result.driveRead_){
    const data=(await Promise.all(result.driveRead_.map(id=>store.download(id)))).map(b=>b.toString("base64"));
    return {ok:true,index:result.index,total:result.total,data:result.batch?data:data[0],...(result.attachment?{attachment:result.attachment}:{})};
   }
   if(packet.action==="sync"&&result.ok&&typeof store.metaVersion==="function"){const syncTicket=makeSyncTicket(secret,packet,snapshot.version+(ctx.dirty?1:0),result);if(syncTicket)return {...result,syncTicket}}
   return result;
  }
  return {ok:false,error:"Workspace busy. Try again shortly.",code:"busy"};
 }finally{
  // Never delete an object that an ambiguous commit may have referenced.
  if(!ambiguous)await Promise.allSettled([...staged].filter(id=>!committed.has(id)).map(id=>store.remove(id)));
 }
}
const sessionCookie="__Host-skool-session";
function readSessionCookie(request){const value=(request.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(sessionCookie+"="))?.slice(sessionCookie.length+1);return /^[a-f0-9]{64}$/.test(value||"")?value:""}
function sessionHeader(token="",expires=0){return sessionCookie+"="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+Math.max(0,Math.floor((expires-Date.now())/1000))}
export async function proxy(request,{config=settings(),store=config?new SupabaseStore(config):null}={}){
 if(request.method!=="POST")return failure("Method not allowed",405);
 if(!allowedOrigin(request))return failure("Same-origin requests only",403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get("content-type")||""))return failure("JSON body required",415);
 if(!config||!store)return unconfigured();
 let raw,packet;
 try{raw=await limitedText(request,3000000);packet=JSON.parse(raw);if(!packet||typeof packet.action!=="string")throw Error("INVALID")}catch(e){return failure(e.message==="LARGE"?"Request too large":"Invalid request",e.message==="LARGE"?413:400)}
 if(raw.length>160000&&!(packet.action==="media"&&["chunk","chunkBatch"].includes(packet.op)))return failure("Request too large",413);
 if(packet.action==="media"&&packet.op==="manifest")return failure("Attachment access denied.",403,"forbidden");
 if(packet.action==="bootstrap")return failure("Initialize the backend privately before using the website.",403,"setup");
 try{
 const cookie=readSessionCookie(request);
 if(packet.action==="restoreSession")packet.token=cookie||packet.token;
 const result=await execute(store,config.secret,packet);const raw=JSON.stringify(result);
 const responseHeaders=new Headers(headers);
 if(result.ok&&["login","activateWebsite","restoreSession"].includes(packet.action))responseHeaders.set("set-cookie",sessionHeader(result.token,result.expires));
 if((packet.action==="logout"&&cookie===packet.token&&(result.ok||result.code==="unauthorized"))||(packet.action==="restoreSession"&&result.code==="unauthorized"))responseHeaders.set("set-cookie",sessionHeader());
 if(Buffer.byteLength(raw)>4000000)return failure("Workspace response too large. Ask the admin to review data volume.",413,"network");
 return new Response(raw,{status:200,headers:responseHeaders});
 }catch(e){if(e.message?.startsWith("MEDIA:"))return failure(e.message.slice(6),200,"media");return failure("Workspace request failed. Check Supabase configuration or try again.",502,"network")}
}

// Authenticated, same-origin binary media with bounded range reads. Never send server keys or storage IDs.
export async function mediaGet(request,{config=settings(),store=config?new SupabaseStore(config):null}={}){
 if(request.method!=="GET")return failure("Method not allowed",405);
 if(!config||!store)return unconfigured();
 if(request.headers.get("sec-fetch-site")==="cross-site")return failure("Same-origin requests only",403);
 const url=new URL(request.url),id=url.searchParams.get("media"),token=readSessionCookie(request);
 if(!token)return failure("Sign in to download attachments",401,"unauthorized");
 try{
  const manifest=await execute(store,config.secret,{action:"media",op:"manifest",id,token},{mediaManifest:true});
  if(!manifest.ok)return failure("Attachment unavailable",manifest.code==="unauthorized"?401:403,manifest.code);
  const {attachment:a,chunkSize,chunks}=manifest,total=a.size;
  if(!Number.isSafeInteger(total)||total<=0||!Number.isSafeInteger(chunkSize)||chunkSize<=0||chunkSize>2*1024*1024||!Array.isArray(chunks)||chunks.length!==Math.ceil(total/chunkSize)||chunks.some(x=>!x))return failure("Invalid attachment",502);
  const h=new Headers({"cache-control":"private, no-store","accept-ranges":"bytes","content-type":a.mime,"x-content-type-options":"nosniff","cross-origin-resource-policy":"same-origin","content-security-policy":"default-src 'none'; sandbox"});
  const display=url.searchParams.get("download")==="1"||a.mime==="application/octet-stream"?"attachment":"inline";
  h.set("content-disposition",display+"; filename*=UTF-8''"+encodeURIComponent(a.name).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16)));
  const range=request.headers.get("range");let start=0,end=total-1;
  if(range){
   const match=/^bytes=(\d*)-(\d*)$/.exec(range);
   if(!match||!match[1]&&!match[2])return new Response(null,{status:416,headers:{"content-range":"bytes */"+total}});
   if(!match[1]){const count=Number(match[2]);start=Math.max(0,total-count)}else{start=Number(match[1]);if(match[2])end=Math.min(end,Number(match[2]))}
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=total||end<start)return new Response(null,{status:416,headers:{"content-range":"bytes */"+total}});
   // Keep responses below Vercel's function limit, even for open-ended player requests.
   end=Math.min(end,start+2*1024*1024-1);
   const parts=[];for(let i=Math.floor(start/chunkSize);i<=Math.floor(end/chunkSize);i++){
    const bytes=await store.download(chunks[i]);if(bytes.length!==Math.min(chunkSize,total-i*chunkSize))throw Error("Incomplete attachment");
    parts.push(bytes.subarray(Math.max(0,start-i*chunkSize),Math.min(bytes.length,end-i*chunkSize+1)));
   }
   h.set("content-range",`bytes ${start}-${end}/${total}`);h.set("content-length",String(end-start+1));
   return new Response(Buffer.concat(parts),{status:206,headers:h});
  }
  // Full-body clients can stream through the function; large desktop saves below use small ranges instead.
  let index=0;h.set("content-length",String(total));
  const body=new ReadableStream({async pull(controller){
   if(index>=chunks.length){controller.close();return}
   try{const i=index++,bytes=await store.download(chunks[i]);if(bytes.length!==Math.min(chunkSize,total-i*chunkSize))throw Error("Incomplete attachment");controller.enqueue(bytes)}catch(e){controller.error(e)}
  }});
  return new Response(body,{headers:h});
 }catch{return failure("Could not read attachment. Please retry.",502,"network")}
}
