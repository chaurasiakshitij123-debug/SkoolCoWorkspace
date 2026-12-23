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
export async function execute(store,secret,packet,options={}){
 for(let attempt=0;attempt<5;attempt++){
  const snapshot=await store.snapshot();
  if(!snapshot?.initialized)return {ok:false,error:"Campus data has not been imported into Supabase.",code:"setup"};
  const {result,ctx}=runEngine(snapshot,secret,packet,options);
  if(ctx.dirty){
   const uploaded=[];
   try{
    await Promise.all(ctx.uploads.map(async item=>{await store.upload(item.id,item.bytes);uploaded.push(item.id)}))
    const ok=await store.commit(ctx.commitPayload(snapshot.version));
    if(!ok){
     // CAS lost: these fresh random object IDs cannot belong to another request.
     await Promise.allSettled(uploaded.map(id=>store.remove(id)));
     await new Promise(r=>setTimeout(r,20+Math.random()*80));continue;
    }
   }catch(e){
    // An ambiguous commit may already have succeeded. Do not delete its files.
    throw e;
   }
   // Delete only after record changes have committed; failures can leave harmless private orphans.
   await Promise.allSettled(ctx.deletes.map(id=>store.remove(id)));
  }
  if(result.ok&&result.driveRead_){
   const data=(await Promise.all(result.driveRead_.map(id=>store.download(id)))).map(b=>b.toString("base64"));
   return {ok:true,index:result.index,total:result.total,data:result.batch?data:data[0],...(result.attachment?{attachment:result.attachment}:{})};
  }
  return result;
 }
 return {ok:false,error:"Workspace busy. Try again shortly.",code:"busy"};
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
 try{raw=await limitedText(request,1700000);packet=JSON.parse(raw);if(!packet||typeof packet.action!=="string")throw Error("INVALID")}catch(e){return failure(e.message==="LARGE"?"Request too large":"Invalid request",e.message==="LARGE"?413:400)}
 if(raw.length>160000&&!(packet.action==="media"&&["chunk","chunkBatch"].includes(packet.op)))return failure("Request too large",413);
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
