// All data requests are server-to-server. No API key is returned to the browser.
export const BUCKET="campus-private-media-v1";
export function settings(env=process.env){
 const url=String(env.SUPABASE_URL||env.NEXT_PUBLIC_SUPABASE_URL||env.VITE_SUPABASE_URL||"").replace(/\/$/,"");
 const key=env.SUPABASE_SERVICE_ROLE_KEY||env.SUPABASE_SECRET_KEY||"";
 const secret=env.SKOOL_SECRET||"";
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!key||!secret)return null;
 // Reject a publishable/anon key instead of giving ambiguous permissions errors.
 if(!key.startsWith("sb_secret_")){try{if(JSON.parse(Buffer.from(key.split(".")[1],"base64url")).role!=="service_role")return null}catch{return null}}
 return {url,key,secret};
}
export class SupabaseStore{
 constructor(config,fetcher=fetch){this.config=config;this.fetcher=fetcher}
 async request(path,options={}){
  const {url,key}=this.config;
  const headers={apikey:key,...(key.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+key}),...options.headers};
  const r=await this.fetcher(url+path,{...options,headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
  if(!r.ok){const e=Error("Supabase request failed ("+r.status+")");e.status=r.status;throw e}
  return r;
 }
 async rpc(fn,data={}){
  const r=await this.request("/rest/v1/rpc/"+fn,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(data)});
  return r.json();
 }
 snapshot(){return this.rpc("campus_snapshot_v1")}
 async metaVersion(){const rows=await (await this.request("/rest/v1/campus_meta_v1?id=eq.1&select=version,initialized")).json();return rows?.[0]?.initialized===true?rows[0].version:null}
 commit(payload){return this.rpc("campus_commit_v1",payload)}
 path(id){if(typeof id!=="string"||!/^[-_a-zA-Z0-9]{1,200}$/.test(id))throw Error("Invalid storage object ID");return "/storage/v1/object/"+BUCKET+"/chunks/"+id}
 async upload(id,bytes,{upsert=false}={}){await this.request(this.path(id),{method:"POST",headers:{"content-type":"application/octet-stream","x-upsert":String(upsert)},body:bytes})}
 async download(id){const r=await this.request(this.path(id));return Buffer.from(await r.arrayBuffer())}
 async remove(id){this.path(id);await this.request("/storage/v1/object/"+BUCKET,{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({prefixes:["chunks/"+id]})})}
 async removeMany(ids){
  for(let i=0;i<ids.length;i+=100){
   const batch=ids.slice(i,i+100);for(const id of batch)this.path(id);
   await this.request("/storage/v1/object/"+BUCKET,{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({prefixes:batch.map(id=>"chunks/"+id)})});
  }
 }
 async ensureBucket(){
  let bucket;try{bucket=await (await this.request("/storage/v1/bucket/"+BUCKET)).json()}catch(e){if(e.status!==404&&e.status!==400)throw e}
  if(bucket){if(bucket.public!==false)throw Error("Campus media bucket must be private");return}
  await this.request("/storage/v1/bucket",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:BUCKET,name:BUCKET,public:false})});
 }
}
