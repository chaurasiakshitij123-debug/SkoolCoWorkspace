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
window.nativeSaveSession=async value=>{if(value)sessionStorage.setItem('skool-web-session',value);else sessionStorage.removeItem('skool-web-session')};
window.nativeLoadSession=async()=>sessionStorage.getItem('skool-web-session')||'';
window.nativeForeground=async()=>!document.hidden;
window.nativeTheme=async mode=>{document.documentElement.style.colorScheme=mode};
window.nativeCopy=async text=>navigator.clipboard.writeText(text);
window.nativeOpen=async url=>{if(/^https?:\/\//i.test(url))window.open(url,'_blank','noopener,noreferrer')};
window.nativeDownload=async(name,b64)=>{const a=document.createElement('a'),bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes]));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);return name};
window.nativeEnableNotifications=async()=>typeof Notification!=='undefined'&&await Notification.requestPermission()==='granted';
window.nativeNotify=async(title,body,route)=>{if(typeof Notification==='undefined'||Notification.permission!=='granted')return;const n=new Notification(title,{body,icon:'logo.png'});n.onclick=()=>{window.focus();try{window.skoolNotificationOpen?.(route)}catch{}n.close()}};
configPromise.then(c=>{document.documentElement.dataset.workspaceMode=c.mode}).catch(e=>{const el=document.createElement('div');el.className='host-config-error';el.textContent=e.message;el.setAttribute('role','alert');document.body.append(el);});
