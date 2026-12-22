export const TABLES=Object.freeze(["users","tasks","comments","messages","sessions","queries","media","calendar","groups","stars","calendar_rules","annotations","brands","scheduled","video_feedback","attendance","invoices","website_chat_views"]);
export const clone=x=>structuredClone(x);
const key=(table,id)=>JSON.stringify([table,id]);
export class WorkspaceContext{
 constructor(snapshot,secret){
  this.tables=new Map(TABLES.map(t=>[t,new Map((snapshot.records?.[t]||[]).map(row=>[String(row.id),clone(row)]))]));
  this.properties={SKOOL_REV:"1",...snapshot.properties,SKOOL_SECRET:secret};
  this.changes=new Map();this.cacheChanges=new Map();this.propertiesChanged=false;this.uploads=[];this.deletes=[];
  const cache=new Map(Object.entries(snapshot.cache||{}));
  const get=k=>{const v=cache.get(k);return v&&v.expires>Date.now()?v.value:null};
  this.cache={get,getAll:keys=>Object.fromEntries(keys.map(k=>[k,get(k)]).filter(([,v])=>v!==null)),put:(k,v,seconds)=>{
   const entry={key:k,value:String(v),expires:Date.now()+Math.max(1,Number(seconds))*1000};
   // Presence is refreshed frequently; avoid a database write every poll.
   const old=cache.get(k); if(k.startsWith("presence_")&&old?.value===entry.value&&old.expires>Date.now()+60000)return;
   cache.set(k,entry);this.cacheChanges.set(k,entry);
  }};
 }
 hasTable(t){return this.tables.has(t)}
 records(t){if(!this.hasTable(t))throw Error("Unknown collection");return Array.from(this.tables.get(t).values(),clone)}
 put(t,obj){
  if(!this.hasTable(t)||!obj||typeof obj!=="object"||!obj.id)throw Error("Invalid workspace record");
  const raw=JSON.stringify(obj);if(raw.length>49500)throw Error("Record too large");
  const id=String(obj.id),value=JSON.parse(raw);
  this.tables.get(t).set(id,value);this.changes.set(key(t,id),{collection:t,id,value});
 }
 erase(t,id){if(!this.hasTable(t))throw Error("Unknown collection");id=String(id);if(this.tables.get(t).delete(id))this.changes.set(key(t,id),{collection:t,id,value:null})}
 setProperty(k,v){if(k==="SKOOL_SECRET")throw Error("Secret is immutable");if(v===null)delete this.properties[k];else this.properties[k]=String(v);this.propertiesChanged=true}
 get dirty(){return this.changes.size>0||this.cacheChanges.size>0||this.propertiesChanged}
 commitPayload(version){
  const {SKOOL_SECRET,...properties}=this.properties;
  return {p_version:version,p_changes:[...this.changes.values()],p_cache:[...this.cacheChanges.values()],p_properties:properties,p_initialize:false};
 }
}
