'use strict';
// Browser adapter. The server, not the browser, chooses the endpoint.
const responsiveQuery=matchMedia('(max-width: 760px)');
document.documentElement.classList.toggle('mobile-edition',responsiveQuery.matches);
let configPromise=fetch('/api/config',{cache:'no-store'}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||'Workspace server unavailable');return data});
window.nativeWorkspaceConfig=async()=>JSON.stringify(await configPromise);
window.nativeGoogleRequest=async(url,packet)=>{
 const config=await configPromise;if(url!==config.url)throw Error('The website administrator has configured a different workspace endpoint.');
 const response=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:packet});
 return await response.text();
};
// The server owns the persistent HttpOnly cookie. Migrate old tab sessions once.
window.nativeSaveSession=async()=>{sessionStorage.removeItem('skool-web-session')};
window.nativeLoadSession=async()=>{
 const config=await configPromise;let legacy;
 try{legacy=JSON.parse(sessionStorage.getItem('skool-web-session')||'null')}catch{}
 const response=await fetch('/api/workspace',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restoreSession',withSync:true,...(legacy?.token?{token:legacy.token}:{})})});
 const result=await response.json();
 if(!result.ok){if(result.code==='unauthorized')sessionStorage.removeItem('skool-web-session');return ''}
 sessionStorage.removeItem('skool-web-session');
 return JSON.stringify({provider:'google',url:config.url,key:'',username:result.username,name:result.name,role:result.role,token:result.token,expires:result.expires,anonymous:false,initialSync:result.initialSync});
};
window.nativeForeground=async()=>!document.hidden;
window.nativeTheme=async mode=>{document.documentElement.style.colorScheme=mode};
window.nativeCopy=async text=>navigator.clipboard.writeText(text);
window.nativeOpen=async url=>{if(/^https?:\/\//i.test(url))window.open(url,'_blank','noopener,noreferrer')};
window.nativeDownload=async(name,b64)=>{const a=document.createElement('a'),bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes]));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return name};
window.nativeEnableNotifications=async()=>typeof Notification!=='undefined'&&await Notification.requestPermission()==='granted';
const activeMessageNotifications=new Map();
window.nativeDismissNotification=id=>{const n=activeMessageNotifications.get(id);if(n){activeMessageNotifications.delete(id);n.close()}};
window.nativeNotify=async(title,body,route)=>{if(typeof Notification==='undefined'||Notification.permission!=='granted')return;let id;try{id=JSON.parse(route).messageId}catch{}if(id)window.nativeDismissNotification(id);const n=new Notification(title,{body,icon:'logo.png',...(id?{tag:'campus-message-'+id}:{})});if(id){activeMessageNotifications.set(id,n);n.onclose=()=>{if(activeMessageNotifications.get(id)===n)activeMessageNotifications.delete(id)}}n.onclick=()=>{window.focus();try{window.skoolOpenNotification?.(route)}catch{}n.close()}};
configPromise.then(c=>{document.documentElement.dataset.workspaceMode=c.mode}).catch(e=>{const el=document.createElement('div');el.className='host-config-error';el.textContent=e.message;el.setAttribute('role','alert');document.body.append(el);});
