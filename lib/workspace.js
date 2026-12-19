const ENDPOINT_PATTERN=/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{12,250}\/exec$/;
export const PUBLIC_ALIAS='https://script.google.com/macros/s/VERCEL_WORKSPACE_ENDPOINT/exec';
const DEFAULT_GOOGLE_URL='https://script.google.com/macros/s/AKfycbyuayJ-vRNZ6YtyzNfBG8QIkzX9vj9kRtld0dfi-slwWHwxCNiqjEwEj4NrYQW6gddCDw/exec';
export const configuredEndpoint=()=>{const value=(DEFAULT_GOOGLE_URL).trim();return ENDPOINT_PATTERN.test(value)&&!value.includes('YOUR_DEPLOYMENT_ID')?value:null};
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store, private','x-content-type-options':'nosniff'};
export function json(data,status=200){return new Response(JSON.stringify(data),{status,headers})}
export function failure(error,status=400,code='invalid'){return json({ok:false,error,code},status)}
export function unconfigured(){return failure('Website administrator must set SKOOL_GOOGLE_URL in Vercel Environment Variables and redeploy.',503,'setup')}
function allowedOrigin(request){try{const origin=request.headers.get('origin');if(!origin)return false;const a=new URL(origin),b=new URL(request.url);return a.origin===b.origin||(a.protocol==='https:'&&a.host===request.headers.get('host')&&a.host===b.host)}catch{return false}}
async function limitedText(response,limit){let size=0;const chunks=[];if(!response.body)return '';const reader=response.body.getReader();try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error('LARGE')}chunks.push(Buffer.from(value))}return Buffer.concat(chunks).toString('utf8')}finally{reader.releaseLock()}}
export async function proxy(request,fetcher=fetch){
 if(request.method!=='POST')return failure('Method not allowed',405);
 if(!allowedOrigin(request))return failure('Same-origin requests only',403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return failure('JSON body required',415);
 const endpoint=configuredEndpoint();if(!endpoint)return unconfigured();
 let raw,packet;try{raw=await limitedText(request,800000);packet=JSON.parse(raw);if(!packet||typeof packet.action!=='string')return failure('Invalid request')}catch(e){return failure(e.message==='LARGE'?'Request too large':'Invalid request',e.message==='LARGE'?413:400)}
 // No bootstrap on the hosted website. The office workspace is already initialized.
 if(packet.action==='bootstrap')return failure('Initialize the backend privately in Apps Script before using the website.',403,'setup');
 try{
   const signal=AbortSignal.timeout(52000);
   let upstream=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8','Accept':'application/json'},body:raw,redirect:'manual',signal});
   // Google Content Service returns its JSON at a single-use Googleusercontent URL.
   // Never forward the login/session packet to an arbitrary redirect destination.
   if([301,302,303].includes(upstream.status)){
      const location=upstream.headers.get('location');if(!location)return failure('Google returned an unexpected redirect.',502,'network');
      const target=new URL(location,endpoint);
      if(target.protocol!=='https:'||target.hostname!=='script.googleusercontent.com'||target.port||target.username||target.password)return failure('Google deployment requires access review. Check its web app permissions.',502,'setup');
      upstream=await fetcher(target.href,{method:'GET',headers:{Accept:'application/json'},redirect:'error',signal});
   }
   if(!upstream.ok)return failure('Google workspace unavailable. Check the deployment and permissions.',502,'network');
   const responseText=await limitedText(upstream,4000000);
   const result=JSON.parse(responseText);
   if(!result||typeof result.ok!=='boolean')return failure('The URL points to a different backend. Deploy the restored Code.gs and verify SKOOL_GOOGLE_URL.',502,'network');
   return new Response(responseText,{status:200,headers});
 }catch(e){return failure(e.message==='LARGE'?'Workspace response too large for hosted relay. Ask the admin to review data volume.':'Google workspace request failed or timed out. Try again.',e.message==='LARGE'?413:502,'network')}
}
