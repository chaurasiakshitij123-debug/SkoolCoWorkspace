import {configuredEndpoint,json} from '../lib/workspace.js';
export async function GET(){
 try{
 const r=await fetch(configuredEndpoint(),{signal:AbortSignal.timeout(15000),cache:'no-store'});
 const result=await r.json();
 if(result.release==='direct-v2'&&result.teamUpdate===2&&result.campusVersion===2)return json({ready:true,message:'Campus connected. Open the homepage to sign in.'});
 }catch{}
 return json({ready:false,message:'Check the original Google web app URL and deploy the latest Code.gs as a new version. Check access permissions.'},503)
}