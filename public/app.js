"use strict";
let historyIDs=new Set(),remoteOlder={},historyLoading=false;
let deletedChats=new Set(),pendingDeletes=new Set(),attendancePerson="",attendanceMonth="",attendanceDay="",attendanceCache=new Map(),attendanceLoading=new Map(),clockPending=null;
let campus={},boardTab=0,invoiceMonth="",invoiceFilter="All",syncSnapshot="",syncBaseline=null,lastFullSync=0,receiptTimer=0,receiptRunning=false,activeWrites=0;
"use strict";
const $=s=>document.querySelector(s), app=$("#app"), overlay=$("#overlay"), toastBox=$("#toasts");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>crypto.randomUUID(), now=()=>new Date().toISOString(), today=()=>new Date().toISOString().slice(0,10);
const iconPaths={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',work:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 9v12"/>',chat:'<path d="M20 15a4 4 0 0 1-4 4H9l-5 3v-5a4 4 0 0 1-1-3V8a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4z"/><path d="M8 11h.1M12 11h.1M16 11h.1"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10 21h4"/>',plus:'<path d="M12 5v14M5 12h14"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',check:'<path d="m5 12 4 4L19 6"/>',circle:'<circle cx="12" cy="12" r="9"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>',arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',left:'<path d="M19 12H5m6-6-6 6 6 6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',link:'<path d="m10 13 4-4m-5 8-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m3-1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3-1 3-3 1-3 3 2 2-2 2 3 3 3 1 1 3h4l1-3 3-1 3-3-2-2 2-2-3-3-3-1-1-3z"/>',send:'<path d="m3 3 19 9-19 9 4-9zm4 9h15"/>',logout:'<path d="M9 4H4v16h5m5-4 4-4-4-4m-6 4h10"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',people:'<circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 4 4v2"/>',alert:'<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',cloud:'<path d="M6 19a5 5 0 1 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8z"/>'};
iconPaths.calendar='<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2m-8 3h2"/>';iconPaths.paperclip='<path d="m21 11-8 8a6 6 0 0 1-8-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8"/>';iconPaths.play='<path d="m8 5 12 7-12 7z"/>';
iconPaths.sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2m16 0h2M4.9 4.9l1.5 1.5m11.2 11.2 1.5 1.5m0-14.2-1.5 1.5M6.4 17.6l-1.5 1.5"/>';
iconPaths.moon='<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1 9 9 0 1 0 20.9 13.3Z"/>';
iconPaths.smileWeb='<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M8 9h.01M16 9h.01"/>';iconPaths.micWeb='<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>';iconPaths.clockWeb='<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>';
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(iconPaths[n]||iconPaths.circle)+'</svg>';
const palette=[
 {color:"#49afa7",paper:"#a5ded5",shade:"#87c6ba",pin:"#2c8e88"},
 {color:"#e0a0a8",paper:"#f0c4c4",shade:"#dca8b1",pin:"#bd6675"},
 {color:"#a1b8df",paper:"#b9d7ec",shade:"#98bcdc",pin:"#638eaf"},
 {color:"#c3a7e0",paper:"#d7bde9",shade:"#bd9bd5",pin:"#9e68bc"},
 {color:"#e9c37e",paper:"#f7e3a6",shade:"#e5cc79",pin:"#d49e4d"},
 {color:"#a4ca9b",paper:"#d1e7b2",shade:"#b5d28e",pin:"#77a261"},
 {color:"#f0ae83",paper:"#f4ceac",shade:"#e9af8d",pin:"#c88457"}
];
const ownerName="Palak";
const normalizeName=v=>String(v??"").trim().replace(/\s+/g," ");
const validName=v=>/^[\p{L}][\p{L}\p{M} .'-]{1,44}$/u.test(v)&&v.toLowerCase()!=="team";
const themeFor=n=>palette[n===ownerName?0:1+([...n.toLowerCase()].reduce((a,c)=>a+c.codePointAt(0),0)%(palette.length-1))];
const makeMember=(n,photo="")=>({name:n,role:n===ownerName?"Admin":"Member",...themeFor(n),photo});
const statusLabel=s=>s==="Done"?"Approved":s;
const statuses=["To do","In progress","Review","Changes","Done"], statusColors=["#a1a7ad","#d4ad64","#91a6d7","#e2a278","#83c6a8"];
const priorities=[{name:"This week",days:7,color:"#76c6a3"},{name:"Within 5 days",days:5,color:"#8bb4f2"},{name:"Within 3 days",days:3,color:"#e8ca68"},{name:"Next 48 hours",days:2,color:"#f3a370"},{name:"Due today",days:0,color:"#ee8590"}];
const priorityOf=t=>priorities.find(p=>p.name===t.priority)||priorities[t.priority==="Urgent"?4:0];
const priorityTag=t=>{if(t.status==="Done")return '<span class="priority-tag" style="--priority:#69c8b7"><i></i>Task completed</span>';if(!t.due)return '<span class="sub">No deadline</span>';const n=Math.round((Date.parse(t.due)-Date.parse(addDays(0)))/86400000);return '<span class="priority-tag" style="--priority:'+(n<=0?"#e36b6b":n<=3?"#d9a65c":"#49b4ad")+'"><i></i>'+esc(n<0?"Overdue":n===0?"Due today":n===1?"Tomorrow":n+" days left")+' · '+formatDate(t.due)+'</span>'};
const addDays=n=>{let d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const clean=()=>({version:3,me:ownerName,prefs:{motion:true,particles:true,notifications:true,theme:"dark",performance:false,desktopEffects:false},cloud:{url:"",key:"",provider:"",download:""},roster:[],profiles:{},accounts:[],invites:[],onboarded:false,tasks:[],comments:[],messages:[],notifications:[]});
let pendingNotificationRoute=null;let mobileChatOpen=false,mobileWorkOpen=false;let state=clean(), cloud=null, page="Home", profileTab="My info", workTab="All tasks", workSearch="", chatWith="Team", selectedPerson=null, lastPull=0, timer=null, syncing=false, cloudHealthy=false, notifications=[], seenIDs=new Set(), activeModal=null, started=false, lastRenderedPage="";
let cloudProfiles=[],embeddedWorkspace=null,googleRevision=null,refreshAfterModal=false;
let loginMode="employee",forceWorkspaceField=false,loginBusy=false;
let queries=[],apiVersion=5,mediaPreviewURL="",mediaLoading=false,formMedia=new WeakMap(),queryFilter="Pending";
let groups=[],stars=new Set(),calendarRules=[],typingNames=[],chatInfo=false,infoTab="Overview",infoSearch="",replyTo="",chatSearch="",typingLast=0,typingTimer=null;
const supportsV08=()=>apiVersion>=8&&cloud?.provider==="google";
let calendarEntries=[],calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1),calendarDay=addDays(0);
const outbox=new Map(),mediaCache=new Map(),mediaRequests=new Map();let autoMediaObserver=null;
const supportsV07=()=>apiVersion>=7&&cloud?.provider==="google";
const isMobile=document.documentElement.classList.contains("mobile-edition");
const supportsV06=()=>apiVersion>=6&&cloud?.provider==="google";

const adminConfirmInterval=7*24*60*60*1000;let entranceTimer=0;let employees=[], tasks=[],comments=[],messages=[], workMember="All team", workPriority="All priorities", joinPhoto="", inviteText="", ownMobile="", renderedChannel="", renderedProfileTab="", renderedIdentity="";
const member=name=>employees.find(p=>p.name===name)||makeMember(name);
const me=()=>cloud?.name||state.me, isAdmin=()=>cloud?cloud.role==="Admin":employees.some(p=>p.name===me()&&p.role==="Admin"), tag=(n)=>'<span class="tag" style="--tag:'+esc(member(n).color)+'">'+esc(n)+'</span>';
const safePhoto=x=>typeof x==="string"&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)&&x.length<=48000?x:"";
const avatar=(n,sz="",interactive=true)=>{let photo=safePhoto(member(n).photo),clickable=interactive&&employees.some(p=>p.name===n);return '<span class="av '+sz+'"'+(clickable?' data-member-profile="'+esc(n)+'" role="button" tabindex="0" aria-label="View profile of '+esc(n)+'"':"")+' style="--tag:'+esc(member(n).color)+'">'+(photo?'<img src="'+photo+'" alt="">':esc(n==="Team"?"S":n[0]?.toUpperCase()||"?"))+presenceDot(n)+birthdayBadge(n)+'</span>'};
const personLabel=n=>n==="Team"?"Office group":n;
const taskPercent=t=>({ "To do":0,"In progress":20,"Review":40,"Changes":70,"Done":100 }[t.status]||0);
const meanProgress=all=>all.length?Math.round(all.reduce((sum,t)=>sum+taskPercent(t),0)/all.length):0;
const status=t=>'<span class="task-state"><span class="status" data-s="'+esc(t.status)+'">'+esc(statusLabel(t.status))+' · '+taskPercent(t)+'%</span><progress class="task-percent" aria-label="Task progress" max="100" value="'+taskPercent(t)+'"></progress></span>';
const formatDate=d=>d?new Date(d.length===10?d+"T12:00:00":d).toLocaleDateString("en-IN",{day:"numeric",month:"short"}):"No deadline";
const formatTime=d=>new Date(d).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
function toast(t,opt={}){let n=typeof t==="object"?t:{title:"Campus by Skool Co.",body:String(t),...opt};const el=document.createElement("article");el.className="toast branded-toast";if(n.route?.type==="chat"&&n.route.messageId)el.dataset.messageId=n.route.messageId;el.innerHTML='<div class="toast-mark">'+(n.sender&&n.sender!=="Team"?avatar(n.sender):'<img src="logo.png" alt="Campus by Skool Co.">')+'</div><div class="toast-content"><div class="toast-app">SKOOL CO. WORKSPACE</div><strong>'+esc(n.title)+'</strong><p>'+esc(n.body)+'</p>'+(n.route?'<small>Open '+(n.route.type==="chat"?"conversation":n.route.type==="task"?"task":n.route.type==="query"?"query":"notifications")+' '+icon("arrow")+'</small>':'')+'</div><button class="toast-dismiss" aria-label="Dismiss notification">'+icon("close")+'</button><div class="toast-time"></div>';
 if(n.route){el.classList.add("actionable");el.tabIndex=0;el.setAttribute("role","button");el.addEventListener("click",e=>{if(!e.target.closest(".toast-dismiss")){openRoute(n.route);el.remove()}});el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openRoute(n.route);el.remove()}})}
 el.querySelector(".toast-dismiss").addEventListener("click",e=>{e.stopPropagation();el.remove()});
 toastBox.append(el);while(toastBox.children.length>4)toastBox.firstElementChild.remove();setTimeout(()=>{if(el.isConnected){el.classList.add("toast-out");setTimeout(()=>el.remove(),250)}},5500)
}
function save(){const json=JSON.stringify(state);if(window.nativeSave)return window.nativeSave(json).catch(e=>toast("Could not save: "+e));else localStorage.setItem("skool-workspace-v3",json)}
const themeMode=()=>state.prefs.theme==="light"?"light":"dark";
function themeToggle(){const light=themeMode()==="light",label=light?"Switch to dark mode":"Switch to light mode";return '<button type="button" class="icon-btn theme-toggle" data-act="theme-toggle" aria-label="'+label+'" title="'+label+'">'+icon(light?"moon":"sun")+'</button>'}
function themeOptions(){return '<div class="theme-setting"><div><b>Appearance</b><small class="sub">Choose your workspace theme.</small></div><div class="theme-options" role="group" aria-label="Appearance">'+["light","dark"].map(mode=>'<button type="button" class="theme-option" data-act="theme-set" data-val="'+mode+'" aria-pressed="'+(themeMode()===mode)+'">'+icon(mode==="light"?"sun":"moon")+' '+(mode==="light"?"Light":"Dark")+'</button>').join("")+'</div></div>'}
function applyPrefs(){document.body.classList.toggle("desktop-optimized",!isMobile&&!state.prefs.desktopEffects);document.body.classList.toggle("motion-off",!state.prefs.motion);document.body.classList.toggle("performance-mode",!!state.prefs.performance);document.body.classList.toggle("hide-particles",!state.prefs.particles);const mode=themeMode(),changed=document.documentElement.dataset.theme!==mode;document.documentElement.dataset.theme=mode;document.querySelectorAll(".theme-toggle").forEach(b=>{const label=mode==="light"?"Switch to dark mode":"Switch to light mode";b.setAttribute("aria-label",label);b.title=label;if(b.dataset.mode!==mode){b.innerHTML=icon(mode==="light"?"moon":"sun");b.dataset.mode=mode}});document.querySelectorAll(".theme-option").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.val===mode)));if(changed)try{window.nativeTheme?.(mode)}catch{}}
function setTheme(mode){if(!["light","dark"].includes(mode))return;state.prefs.theme=mode;applyPrefs();save()}

function localData(){chatIndexSource=null;employees=state.roster.filter(n=>!state.accounts.some(a=>a.name===n&&!a.active)).map(n=>({...makeMember(n,state.profiles[n]?.photo||""),pinColor:state.profiles[n]?.pinColor||"",customStatus:state.profiles[n]?.customStatus||null}));tasks=state.tasks;comments=state.comments;messages=state.messages;notifications=state.notifications.filter(n=>n.recipient===state.me)}
function startLocal(name=state.me){closePhotoCrop(false);closeMemberProfile(false);if(!state.roster.includes(name)||state.accounts.some(a=>a.name===name&&!a.active))throw Error("That local account is not active.");clearInterval(timer);cloud=null;cloudHealthy=false;state.me=name;state.onboarded=true;save();localData();started=true;selectedPerson=null;page="Home";profileTab="My info";workTab="All tasks";workMember="All team";chatWith="Team";closeModal();render()}
function modeLabel(){return cloud?(cloudHealthy?(cloud.provider==="google"?(document.documentElement.dataset.workspaceMode==="local"?"Local workspace · connected":"Campus workspace · connected"):"Cloud connected"):"Cloud · reconnecting"):"Local workspace · this PC"}
function newID(){return uid()}
function openRoute(route){if(!route)return;if(!started){if(route.type==="chat"||route.type==="calendar"||route.type==="task"||route.type==="query")pendingNotificationRoute=route;return}closeModal();if(route.type==="chat"){page="Chat";mobileChatOpen=true;chatWith=route.channel||"Team";if(route.messageId){jumpMessage(route.messageId).then(()=>queueReceipts()).catch(()=>{render();queueReceipts()})}else{render();queueReceipts()}}else if(route.type==="task"){page="Work";render();if(tasks.some(t=>t.id===route.id))taskDetail(route.id);else toast("Task is no longer available")}else if(route.type==="query"){page="Home";render();queryDetail(route.id)}else if(route.type==="calendar"){page="Calendar";let entry=calendarEntries.find(x=>x.id===route.id);if(entry||route.date){calendarDay=entry?.start||route.date;calendarMonth=new Date(calendarDay+"T12:00:00");calendarMonth.setDate(1)}render()}else if(route.type==="notifications"){showNotifications()}}
window.skoolNotificationReply=(route,body)=>{try{const r=typeof route==="string"?JSON.parse(route):route;if(started&&supportsV08()&&r.type==="chat"&&channels().includes(r.channel)&&typeof body==="string"&&body.trim()&&body.length<=4000){queueMessage({id:uid(),sender:me(),recipient:r.channel,body:body.trim(),created_at:now()});openRoute(r)}}catch{}};
window.skoolOpenNotification=route=>{try{openRoute(typeof route==="string"?JSON.parse(route):route)}catch{}};
function notify(title,body,route={type:"notifications"},sender=""){let n={id:uid(),title,body,route,sender,created_at:now(),recipient:me()};if(!cloud){state.notifications.unshift(n);localData();save()}else notifications.unshift(n);refreshNotificationBadge();const rows=$("#notification-rows");if(rows)updateHTML(rows,notificationRowsHTML());if(state.prefs.notifications){deliverNotification(n)}}
function refreshNotificationBadge(){
 const button=$('.topactions [data-act="notifications"]');if(!button)return;
 let badge=button.querySelector(".badge-count");if(!notifications.length){badge?.remove();return}
 if(!badge){badge=document.createElement("span");badge.className="badge-count";badge.style.cssText="position:absolute;right:-5px;top:-5px";button.append(badge)}
 badge.textContent=String(Math.min(99,notifications.length));
}
function queueLocal(title,body,route,sender,recipients){for(let recipient of new Set(recipients)){if(recipient===me()||!state.roster.includes(recipient))continue;state.notifications.unshift({id:uid(),title,body,route,sender,recipient,created_at:now()})}}
function updateHTML(el,html){if(el&&el._lastHTML!==html){el.innerHTML=html;el._lastHTML=html}}
function focusComposer(){
 if(page!=="Chat"||activeModal||!started)return;
 const input=$("#chat-form textarea[name=body]");
 if(input&&input.getClientRects().length&&!input.disabled)input.focus({preventScroll:true})
}
function render(){
 const enteringConversation=page==="Chat"&&(lastRenderedPage!=="Chat"||renderedChannel!==chatWith);
 if(!started)return;if(["Invoices","Attendance"].includes(page)&&!isAdmin())page="Home";document.body.classList.toggle("chat-open",page==="Chat"&&mobileChatOpen);document.body.classList.toggle("chat-page",page==="Chat");const focusSearch=document.activeElement?.id==="work-search", searchCursor=focusSearch?document.activeElement.selectionStart:0;
 if(!$(".shell")||renderedIdentity!==me()){
  app.innerHTML='<div class="shell"><aside class="sidebar"><div class="brand"><img src="logo.png" alt="Campus by Skool Co."><div><b>Campus by Skool Co.</b><small>Team workspace</small></div></div><nav class="nav">'+["Home","Work","Chat","Calendar",...(isAdmin()?["Attendance","Invoices"]:[]),"Profile"].map(n=>'<button data-act="page" data-val="'+n+'">'+icon(n==="Invoices"?"file":n==="Attendance"?"clock":n.toLowerCase())+'<span>'+n+'</span></button>').join("")+'</nav><div class="sidebottom"><div class="connection"></div><button class="sideuser" data-act="page" data-val="Profile"></button></div></aside><main class="main"><header class="topbar"><div class="crumb"></div><div class="topactions"></div></header><div class="page"></div></main></div>';renderedIdentity=me();lastRenderedPage="";
 }
 $(".nav").querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.val===page));
 updateHTML($(".connection"),'<i class="dot '+(cloud&&cloudHealthy?"online":"")+'"></i><span>'+modeLabel()+'</span>');
 updateHTML($(".sideuser"),avatar(me())+'<div><strong>'+esc(me())+'</strong><small>'+esc(member(me()).role)+'</small></div>');
 updateHTML($(".crumb"),isMobile?'<img src="logo.png" alt="Campus by Skool Co."><div><b>Campus by Skool Co.</b><small>'+esc(modeLabel())+'</small></div>':'Workspace / '+esc(page));
 updateHTML($(".topactions"),themeToggle()+'<button class="icon-btn" data-act="global-search" title="Search workspace (Ctrl/Cmd+K)">'+icon("search")+'</button><button class="icon-btn" data-act="notifications" aria-label="Notifications">'+icon("bell")+(notifications.length?'<span class="badge-count" style="position:absolute;right:-5px;top:-5px">'+Math.min(99,notifications.length)+'</span>':"")+'</button><button class="icon-btn" data-act="profile-settings" aria-label="Preferences">'+icon("settings")+'</button>'+avatar(me()));
 let container=$(".page");const entering=lastRenderedPage!==page;
 if(entering){container.className="page page-enter";container.innerHTML=page==="Home"?home():page==="Work"?work():page==="Chat"?chat():page==="Calendar"?calendarPage():page==="Invoices"?invoicePage():page==="Attendance"?attendancePage():profile();container._lastHTML=container.innerHTML;$(".main").scrollTop=0;renderedChannel=chatWith;renderedProfileTab=profileTab;clearTimeout(entranceTimer);entranceTimer=setTimeout(()=>container.classList.remove("page-enter"),2350)}
 else {
  if(page==="Chat")refreshChat();
  else if(page==="Profile")refreshProfile();
  else if(page==="Calendar")updateHTML(container,calendarPage());
  else if(page==="Home")updateHTML(container,home());else if(page==="Invoices")updateHTML(container,invoicePage());else if(page==="Attendance")updateHTML(container,attendancePage());
  else {updateHTML(container,work())}
 }
 badgeRefresh();lastRenderedPage=page;if(page==="Chat"&&entering){initChatSignatures();let m=$(".chat-messages");if(m)m.scrollTop=m.scrollHeight;observeChatMedia()}
 if(focusSearch&&$("#work-search")){$("#work-search").focus();$("#work-search").setSelectionRange(searchCursor,searchCursor)}applyPrefs();refreshTaskDragSource();if(enteringConversation)focusComposer()
}
function welcome(){started=false;lastRenderedPage="";renderedIdentity="";app.innerHTML='<main class="welcome-screen"><div class="onboard-shell"><aside class="onboard-art"><img src="logo.png" alt="Campus by Skool Co."><h1>Work together.<br><strong>Stay connected.</strong></h1><p>Tasks, team conversations and progress in one workspace.</p><div class="onboard-notes"><span>Plan the day</span><span>Review work</span><span>Get it approved</span></div><small>Campus by Skool Co. · Team Workspace</small></aside><section class="onboard-content"><h2>Hello, superhuman!</h2><p class="muted">Sign in with the username and password given by your admin, or set up your local workspace.</p><button class="button primary wide" data-act="member-login">'+icon("people")+' Employee sign in '+icon("arrow")+'</button><button class="button wide" data-act="existing">'+icon("profile")+' Sign in to existing account</button><button class="button wide" data-act="demo">Open local workspace '+icon("arrow")+'</button><p class="footer-text">Campus by Skool Co. · v1.0.6</p></section></div></main>';applyPrefs()}
function joinPage(mode="invite"){
 started=false;joinPhoto="";
 const existing=mode==="existing",admin=mode==="admin"||existing;
 app.innerHTML=`<main class="welcome-screen"><div class="onboard-shell"><aside class="onboard-art"><img src="logo.png" alt="Campus by Skool Co."><h1>Make yourself<br><strong>at home.</strong></h1><p>Tasks, team conversations and progress in one workspace.</p><small>Campus by Skool Co. · Team Workspace</small></aside><section class="onboard-content">
 <div class="onboarding-modes" role="group" aria-label="Setup type">
 <button type="button" class="chip ${mode==='admin'?'active':''}" data-act="admin-page">Admin setup</button>
 <button type="button" class="chip" data-act="member-login">Employee sign in</button></div>
 <h2>${existing?'Sign in to your workspace':admin?'Set up your workspace':'Join your team'}</h2>
 <p class="muted">${existing?'Enter your name, mobile number and admin code to open the local workspace.':admin?'Create Palak’s local admin account using the setup code.':'Enter the private invitation from your workspace admin.'}</p>
 <form id="join-form" data-mode="${mode}">
 ${existing?'':'<label class="photo-picker"><span id="join-avatar" class="av big">+</span><span><b>Add profile photo</b><small>Optional · JPG, PNG or WebP</small></span><input id="join-photo" type="file" accept="image/jpeg,image/png,image/webp"></label>'}
 <div class="field"><label for="join-name">Full name</label><input id="join-name" name="name" required maxlength="45" autocomplete="name" placeholder="Your name" value="${admin?'Palak':''}"></div>
 <div class="field"><label for="join-mobile">Mobile number</label><input id="join-mobile" type="tel" name="mobile" required maxlength="20" autocomplete="tel" placeholder="+91 …" value="${admin?esc(state.profiles[ownerName]?.mobile||''):''}"></div>
 <div class="field"><label for="join-code">${admin?'Admin code':'Invitation code'}</label>
 ${admin?'<input id="join-code" name="invite" required inputmode="numeric" autocomplete="off" placeholder="Enter your 5-digit admin code">':'<textarea id="join-code" name="invite" required placeholder="Paste your private invitation code"></textarea>'}</div>
 <p id="join-error" class="error" role="alert"></p><button class="button primary wide" type="submit">${existing?'Sign in':admin?'Create / open workspace':'Join workspace'} ${icon('arrow')}</button></form>
 <div class="row onboard-alt">${state.roster.length?'<button class="button small" data-act="demo">Open saved local workspace</button>':''}${existing?'':'<button class="button small" data-act="existing">Sign in to existing account</button>'}</div>
 <p class="footer-text">Campus by Skool Co. · v1.0.3</p></section></div></main>`
}

const pinPalette=[["Mint","#A5DED5"],["Rose","#F0C4C4"],["Sky","#B9D7EC"],["Lavender","#D7BDE9"],["Yellow","#F7E3A6"],["Sage","#D1E7B2"],["Peach","#F4CEAC"],["Coral","#F2A8A1"],["Slate","#B9C3D0"],["Cream","#F0E6D2"]];
const validPinColor=c=>typeof c==="string"&&/^#[0-9a-f]{6}$/i.test(c);
function pinAppearance(p){
 if(!validPinColor(p.pinColor))return {...p,ink:"#263033"};
 const paper=p.pinColor.toUpperCase(),rgb=paper.slice(1).match(/../g).map(x=>parseInt(x,16));
 const luminance=rgb.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
 const ink=luminance>.179?"#000000":"#FFFFFF";
 return {paper,shade:paper,pin:paper,ink};
}
function pinColorForm(){
 const p=member(me()),color=validPinColor(p.pinColor)?p.pinColor:"";
 modal(titlebar("My pinboard color")+'<form id="pin-color-form"><div class="pin-swatches">'+pinPalette.map(([name,hex])=>'<button type="button" class="pin-swatch" data-act="pin-swatch" data-val="'+hex+'" style="--swatch:'+hex+'" aria-label="'+name+'" title="'+name+'"><span>'+name+'</span></button>').join("")+'</div><div class="field"><label for="pin-hex">Custom color (HEX)</label><div class="row"><input id="pin-picker" type="color" aria-label="Choose custom pin color" value="'+(color||p.paper)+'"><input id="pin-hex" name="hex" maxlength="7" pattern="#[0-9A-Fa-f]{6}" placeholder="Default color" value="'+color+'"></div></div><div class="actions"><button type="button" class="button" data-act="pin-swatch" data-val="">Reset to default</button><button class="button primary">Save color</button></div></form>',true);setPinSelection(color);
}
function setPinSelection(color){
 const hex=$("#pin-hex"),picker=$("#pin-picker");if(!hex||!picker)return;
 hex.value=color;picker.value=validPinColor(color)?color:member(me()).paper;
 document.querySelectorAll(".pin-swatch").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.val.toUpperCase()===color.toUpperCase())));
}
document.addEventListener("input",e=>{if(e.target.id==="pin-picker")setPinSelection(e.target.value.toUpperCase());if(e.target.id==="pin-hex"&&validPinColor(e.target.value))setPinSelection(e.target.value.toUpperCase())});
async function savePinColor(color){
 if(color&&!validPinColor(color))throw Error("Use a six-digit HEX color.");
 color=color.toUpperCase();const name=me(),session=cloud;
 if(cloud){const result=await googleCall({action:"pinColor",color});if(cloud!==session)return;color=result.pinColor}
 else{state.profiles[name]={...state.profiles[name],pinColor:color};await save()}
 const p=employees.find(x=>x.name===name);if(p)p.pinColor=color;
 closeModal();render();toast("Pinboard color saved");if(cloud)scheduleSendSync();
}
function boards(action="person-note"){
 const people=taskPeople(),mine=people.filter(p=>p.name===me()),team=people.filter(p=>p.name!==me());
 const btn=(id,label,i)=>'<button class="button '+(id==="new-task"?"primary":"")+'" data-act="'+id+'">'+icon(i)+' '+label+'</button>';
 let actions='<div class="row wrap">'+(isAdmin()?btn("invite","Invite teammate","people"):"")+btn("pin-color","Pin color","edit")+btn("new-task","New task","plus")+'</div>';
 return '<div class="section-head between wrap"><h2>My pinboard</h2>'+actions+'</div><div class="notes">'+mobileNotes(action,mine)+(page==='Home'?boardSummary():'')+'</div><div class="section-head"><h2>Team pinboard</h2><div class="sub">Open a note to see assigned work and daily progress.</div></div><div class="notes">'+mobileNotes(action,team)+'</div>'+(!team.length?'<div class="blank">No other employee pinboards yet.</div>':"")
}
function mobileNotes(action,people){return people.filter(p=>isAdmin()||p.role!=="Admin").map((p,i)=>{let all=tasks.filter(t=>assigned(t,p.name)&&(page!=="Home"||recentTask(t))),open=taskOrder(all.filter(taskIsActive)),done=all.length-open.length,appearance=pinAppearance(p);return '<div class="paper-wrap" style="--i:'+i+';--enter:'+([-150,120,0,170,-130][i%5])+'px;--spin:'+([-14,12,-10,8][i%4])+'deg;--paper:'+esc(appearance.paper)+';--paper2:'+esc(appearance.shade)+';--pin:'+esc(appearance.pin)+';--note-ink:'+appearance.ink+';--rot:'+([-2,1.7,-1.5,2,1.5,-2.2,.7][i%7])+'deg"><div class="note-float"><div class="note-lift"><button class="note" data-qol-assignee="'+esc(p.name)+'" data-act="'+action+'" data-val="'+esc(p.name)+'"><div class="note-person">'+avatar(p.name,'mini')+'<div><b>'+esc(p.name)+'</b><small>'+esc(p.role)+'</small></div></div><div class="note-summary"><div><strong>'+open.length+'</strong><span>Active tasks</span></div><div><strong>'+done+'</strong><span>Completed</span></div></div><div class="note-tasks'+(open.length>2?" qol-note-scroll":"")+'">'+(open.length?open.map(t=>'<div class="note-task" data-qol-task="'+esc(t.id)+'"><span class="paper-check"></span><div><b>'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</b>'+priorityTag(t)+'</div></div>').join(""):'<div class="note-tasks-empty dashed-empty">'+icon("check")+' No current tasks</div>')+'</div><div class="note-footer"><span>'+meanProgress(all)+'% complete</span>'+icon("arrow")+'</div><span class="paper-progress" style="--progress:'+ meanProgress(all)+'%"></span></button><span class="pin" aria-hidden="true"></span></div></div></div>'}).join("")}
function pendingApprovalsHome(){const pending=tasks.filter(t=>t.approval?.status==="Pending");return supportsV09()&&pending.length?'<section class="workflow approval-home"><div class="section-head between"><h2>Pending approvals · '+pending.length+'</h2></div>'+listTasks(pending)+'</section>':""}
function home(){const mine=taskOrder(tasks.filter(t=>assigned(t,me())&&recentTask(t)));return '<div class="heading home-heading"><h1>Hello, <strong>'+esc(me())+'</strong>.</h1><p>Welcome back. Here’s what’s on the board today.</p></div>'+pendingApprovalsHome()+clockPanel()+boards()+'<div class="section-head between"><h2>My latest tasks</h2><button class="button small" data-act="my-work">View all '+icon("arrow")+'</button></div><div class="my-task-list">'+taskTiles(mine.slice(0,5))+'</div>'+'<section class="queries-block">'+queriesHome()+'</section>'}
function taskTiles(list){return list.length?'<div class="dashboard-task-grid">'+taskOrder(list).map(t=>'<button type="button" class="dashboard-task-tile" data-qol-draggable="true" data-act="task" data-val="'+esc(t.id)+'"><div class="dashboard-tile-heading"><span class="'+(t.status==="Done"?"check":"muted")+'">'+icon(t.status==="Done"?"check":"circle")+'</span><b>'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</b></div>'+taskFocusLabel(t)+'<div class="sub dashboard-tile-assignees">'+esc(t.assignees.join(", "))+'</div><div class="dashboard-tile-bottom"><span class="sub">'+esc(formatDate(t.due))+'</span>'+priorityTag(t)+status(t)+'</div></button>').join("")+'</div>':'<div class="blank">No tasks here yet.</div>'}
function listTasks(list){list=taskOrder(list);return list.length?'<div class="tasklist">'+list.map(t=>'<button class="taskrow" data-qol-draggable="true" data-act="task" data-val="'+t.id+'"><span class="'+(t.status==="Done"?"check":"muted")+'">'+icon(t.status==="Done"?"check":"circle")+'</span><div><b>'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</b>'+taskFocusLabel(t)+'<span class="sub">'+esc(t.assignees.join(", "))+'</span></div><span class="sub">'+formatDate(t.due)+' · '+priorityTag(t)+'</span>'+status(t)+'</button>').join("")+'</div>':'<div class="blank">No tasks here yet.</div>'}
function work(){
 if(workMember!=="All team"&&!taskPeople().some(p=>p.name===workMember))workMember="All team";
 let list=tasks.filter(t=>workTab==="My tasks"?t.assignees.includes(me()):workTab==="Issues"?t.kind==="Issue":workTab==="Completed"?t.status==="Done":true).filter(t=>workMember==="All team"||t.assignees.includes(workMember)).filter(t=>!workSearch||(t.title+" "+t.description+" "+(t.brand||"")+" "+t.assignees.join(" ")).toLowerCase().includes(workSearch.toLowerCase()));
 if(!mobileWorkOpen)return '<div class="heading between"><h1>Work</h1><button class="button small" data-act="work-member" data-val="All team">All tasks '+icon("arrow")+'</button></div>'+boards("work-member");
 const groups=Object.create(null);
 for(let t of taskOrder(list)){let name=t.brand?.trim()||"Uncategorized tasks";(groups[name]??=[]).push(t)}
 let person=workMember==="All team"?"All team":workMember;
 return '<button class="button small back-button" data-act="work-board">'+icon("left")+' Team pinboard</button><div class="heading between work-person-title"><div class="row">'+(person==="All team"?"":avatar(person,"big"))+'<div><h1>'+esc(person)+'</h1><p>'+list.filter(t=>t.status!=="Done").length+' active · '+list.filter(t=>t.status==="Done").length+' completed</p></div></div>'+'<button class="button primary" data-act="new-task">'+icon("plus")+' New</button>'+'</div><div class="filters"><div class="tabs">'+["All tasks","My tasks","Completed"].map(x=>'<button class="chip '+(workTab===x?"active":"")+'" data-act="work-tab" data-val="'+x+'">'+x+'</button>').join("")+'</div><div class="search">'+icon("search")+'<input id="work-search" placeholder="Search tasks" value="'+esc(workSearch)+'"></div></div>'+ (list.length?Object.entries(groups).map(([brand,items])=>'<section class="mobile-task-group"><div class="between"><h2>'+esc(brand)+'</h2><span class="sub">'+items.length+' tasks</span></div>'+statuses.map((statusName,i)=>{let rows=items.filter(t=>t.status===statusName);return rows.length?'<div class="mobile-status-group"><h3><i class="dot" style="background:'+statusColors[i]+'"></i> '+statusLabel(statusName)+'</h3>'+rows.map(t=>'<button class="mobile-task-card" data-qol-draggable="true" data-act="task" data-val="'+esc(t.id)+'"><div class="between"><span class="sub">'+esc(t.kind)+'</span>'+priorityTag(t)+'</div><b>'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</b>'+taskFocusLabel(t)+'<p>'+esc(t.description)+'</p><div class="tags">'+t.assignees.map(tag).join("")+'</div><div class="between"><span class="sub">'+icon("clock")+' '+formatDate(t.due)+'</span>'+status(t)+'</div></button>').join("")+'</div>':""}).join("")+'</section>').join(""):'<div class="blank">No current tasks</div>');
}
function groupFor(n){return groups.find(g=>g.id===n)}
function messageChannel(m){return m.recipient==="Team"||m.recipient?.startsWith("group:")?m.recipient:m.sender===me()?m.recipient:m.sender}
function channels(){return ["Team",...(supportsV08()?[me(),...groups.map(g=>g.id)]:[]),...employees.filter(p=>p.name!==me()).sort((a,b)=>(b.role==="Admin")-(a.role==="Admin")).map(p=>p.name)]}
function channelName(n){return groupFor(n)?.name||(n===me()?"You":personLabel(n))}
function channelAvatar(n,known){let g=known?.id===n?known:groupFor(n);if(g)return '<span class="av group-logo" style="--tag:#4a9f91">'+(safePhoto(g.photo)?'<img src="'+safePhoto(g.photo)+'" alt="">':esc(g.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase()||"G"))+'</span>';return n==="Team"?'<img src="logo.png" width="38" height="38" alt="">':avatar(n)}
let chatIndexSource=null,chatIndexName="",chatIndexOutbox="",chatThreads=new Map(),chatByID=new Map();
let historyChannel="",historyLimit=0;
const historyBatch=()=>isMobile?100:60;
function threadIndex(){
 const stamp=[...outbox.values()].map(x=>[x.row.id,x.status,x.row.edited_at||"",x.row.body||"",x.row.attachment?.id||"",x.progress||0,attachmentNames(x.row)].join("~")).join("|");
 if(chatIndexSource===messages&&chatIndexName===me()&&chatIndexOutbox===stamp)return;
 chatIndexSource=messages;chatIndexName=me();chatIndexOutbox=stamp;
 chatByID=new Map(messages.map(m=>[m.id,m]));
 for(const item of outbox.values())if(!chatByID.has(item.row.id))chatByID.set(item.row.id,{...item.row,delivery:item.status,progress:item.progress,pendingNames:item.files?.map(f=>f.name)});
 chatThreads=new Map();
 for(const m of chatByID.values()){const key=messageChannel(m);if(!chatThreads.has(key))chatThreads.set(key,[]);chatThreads.get(key).push(m)}
 for(const list of chatThreads.values())list.sort((a,b)=>a.created_at.localeCompare(b.created_at));
}
function thread(n){if(hiddenChats.has(n)||pendingDeletes.has(n))return [];threadIndex();return chatThreads.get(n)||[]}
function replyMessage(m){threadIndex();const r=chatByID.get(m.reply_id);return r&&!r.deleted&&messageChannel(r)===messageChannel(m)?r:null}
function visibleThread(){
 if(historyChannel!==chatWith){historyChannel=chatWith;historyLimit=historyBatch()}
 const all=thread(chatWith);return {list:all.slice(-historyLimit),hidden:Math.max(0,all.length-historyLimit)+(Number(remoteOlder[chatWith])||0)};
}
function olderHTML(hidden){return hidden?'<button type="button" class="button chat-older" data-act="older-messages">Load earlier messages ('+hidden+')</button>':""}
function messageSignature(m){const r=replyMessage(m),a=m.attachment;
 return JSON.stringify([m.sender,m.recipient,m.created_at,m.edited_at,m.deleted,m.pinned,m.forwarded,stars.has(m.id),m.delivery,m.body,m.reply_id,r?.sender,r?.body,r?.attachment?.name,a?.id,a?.name,a?.mime,a?.kind,a?.size,a?.preview?.length,supportsV08(),supportsV09(),m.task_id,m.progress,attachmentsOf(m).map(a=>[a.id,a.name,a.mime,a.size,a.preview?.length]),m.reactions,m.delivered_to,m.seen_by,m.feedback]);
}
function initChatSignatures(){const pane=$(".chat-messages");if(!pane)return;threadIndex();for(const el of pane.querySelectorAll("[data-message-id]")){const m=chatByID.get(el.dataset.messageId);if(m)el._signature=messageSignature(m)}}
async function loadEarlier(){
 const pane=$(".chat-messages");if(!pane||historyLoading||activeWrites)return;
 const height=pane.scrollHeight,top=pane.scrollTop,channel=chatWith,session=cloud,epoch=fastEpoch;
 if(thread(channel).length>historyLimit){historyLimit+=historyBatch();refreshChat(false);pane.scrollTop=top+(pane.scrollHeight-height);return}
 if(!(Number(remoteOlder[channel])>0)||!session)return;
 if(historyIDs.size>=1800){toast("This session has loaded its history limit. Refresh to release the older pages.");return}
 historyLoading=true;
 try{
  while(syncing&&cloud===session)await new Promise(r=>setTimeout(r,60));if(cloud!==session)return;
  const response=await googleCall({action:"history",channel,historyIDs:[...historyIDs]});
  if(cloud!==session||epoch!==fastEpoch)return;
  const map=new Map(messages.map(m=>[m.id,m]));
  for(const m of response.messages){if(historyIDs.size>=1800)break;historyIDs.add(m.id);map.set(m.id,m);seenIDs.add(m.id)}
  messages=[...map.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at));remoteOlder={...remoteOlder,[channel]:response.remaining};
  googleRevision=null;
  if(chatWith===channel&&page==="Chat"&&pane.isConnected){historyLimit+=response.messages.length;refreshChat(false);pane.scrollTop=top+(pane.scrollHeight-height)}
  scheduleSendSync()
 }catch(e){toast(e.message)}finally{historyLoading=false}
}

var hiddenChats=new Set();
function contactHTML(){let ch=sortedChannels();if(!ch.includes(chatWith))chatWith="Team";return '<div class="chat-list-top"><h2>Chat</h2>'+(supportsV08()?'<div class="row"><button class="icon-btn" data-act="chat-search" title="Search messages">'+icon("search")+'</button><button class="icon-btn" data-act="starred-all" title="Starred messages">'+icon("star")+'</button><button class="icon-btn" data-act="brand-library" title="Brand library">▤</button>'+(isAdmin()?'<button class="icon-btn" data-act="group-create" title="Create group">'+icon("plus")+'</button>':'')+'</div>':"")+'</div>'+(supportsV08()?'<button class="button small new-chat-button" data-act="new-chat">'+icon("plus")+' New chat</button>':'')+(hiddenChats.size?'<button class="button small hidden-list" data-act="hidden-list">Hidden chats ('+hiddenChats.size+')</button>':'')+ch.filter(n=>!hiddenChats.has(n)&&!pendingDeletes.has(n)&&(!deletedChats.has(n)||thread(n).length)).map(n=>{let last=thread(n).at(-1);return '<button class="contact '+(chatWith===n?"active":"")+'" data-act="channel" data-val="'+esc(n)+'">'+channelAvatar(n)+'<div class="contact-text"><b>'+esc(channelName(n))+(isConversationPinned(n)?'<span class="conversation-pin" title="Pinned conversation">'+icon("pin")+'</span>':"")+(n!==me()&&!groupFor(n)&&n!=="Team"&&member(n).role==="Admin"?' <span class="mini-role">Admin</span>':"")+'</b><small>'+esc(last?(last.sender===me()?"You: ":"")+(last.deleted?"Message deleted":last.body||last.attachment?.name||"Attachment"):(n===me()?"Your private saved messages":n==="Team"?employees.length+" members":groupFor(n)?groupFor(n).members.length+" members":"No messages yet"))+'</small></div><time>'+ (last?formatTime(last.created_at):"")+countBadge(n)+'</time></button>'}).join("")}
function chatHeaderStatus(channel,g,typing,time=Date.now()){
 if(typing.length)return {text:typing.join(", ")+" typing…",custom:false};
 if(g)return {text:g.members.length+" members",custom:false};
 if(channel==="Team")return {text:"Team conversation",custom:false};
 const person=member(channel),status=activeCustomStatus(person,time);
 if(status)return {text:[status.emoji,status.text].filter(Boolean).join(" "),custom:true};
 return {text:channel===me()?"Private saved messages":person.role==="Admin"?"Administrator · Private chat":"Private conversation",custom:false};
}
function chatHeader(){let target=cloudProfiles.find(x=>x.name===chatWith&&x.active&&!x.removed&&!x.owner&&x.username!=="palak"),g=groupFor(chatWith),line=chatHeaderStatus(chatWith,g,typingNames);return '<button class="icon-btn mobile-chat-back" data-act="chat-back" aria-label="Back to chats">'+icon("left")+'</button><button type="button" class="chat-avatar-button" data-act="chat-info" aria-label="Conversation information">'+channelAvatar(chatWith)+'</button><div class="chat-title"><strong>'+esc(channelName(chatWith))+'</strong><span class="sub'+(line.custom?" chat-custom-status":"")+'" id="chat-typing"'+(line.custom?' title="'+esc(line.text)+'"':"")+'>'+esc(line.text)+'</span></div>'+'<button type="button" class="button small conversation-actions" data-act="chat-options" data-val="'+esc(chatWith)+'" title="Conversation options">Chat options ▾</button>'+(supportsV09()?'<button class="icon-btn" data-act="chat-search-current" title="Search this conversation">'+icon("search")+'</button>':"")+(supportsV08()?'<button class="icon-btn" data-act="chat-info" title="Conversation information">'+icon("info")+'</button>':"")+(supportsV06()&&isAdmin()&&target?.username&&target.username!==cloud?.username?'<button class="button small chat-role-button" data-act="role-change" data-val="'+esc(target.username)+'" data-operation="'+(target.role==="Admin"?"demote":"promote")+'">'+(target.role==="Admin"?"Make employee":"Make admin")+'</button>':"")}
function webChatSlug(n,label){
 const raw=label||groupFor(n)?.name||n;
 return raw.trim().replace(/[^\p{L}\p{N}_.-]+/gu,"-").replace(/^-+|-+$/g,"").replace(/\.+$/,"")||n.replace(":","-")
}
function webChatTarget(q){
 const token=q.toLowerCase();
 return groups.find(g=>webChatSlug(g.id,g.name).toLowerCase()===token)?.id
}
function externalURL(value){try{const u=new URL(String(value||"").trim());return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}}
function externalLinkHTML(value,cls,content){const href=externalURL(value);return href?'<a class="'+esc(cls)+'" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+content+'</a>':content}
function messageText(body){return String(body||"").split(/(https?:\/\/[^\s<>]+|@[\p{L}\p{N}_.-]+|\/[\p{L}\p{N}_.-]+)/gu).map((m,i)=>i%2&&m.startsWith("@")?'<span class="mention-text">'+esc(m)+'</span>':i%2&&m.startsWith("http")?externalLinkHTML(m,"message-link",esc(m)):i%2&&m.startsWith("/")&&webChatTarget(m.slice(1).replace(/\.+$/,""))?'<button type="button" class="message-link chat-reference" data-web-chat="'+esc(webChatTarget(m.slice(1).replace(/\.+$/,"")))+'">'+esc(m)+'</button>':esc(m)).join("")}

function messageNode(m){const reply=replyMessage(m);return '<div class="message '+(m.sender===me()?"own":"")+'" data-message-id="'+esc(m.id)+'"><div class="msg-meta">'+esc(m.sender===me()?"You":m.sender)+' · '+formatTime(m.created_at)+(m.edited_at?" · edited":"")+(m.pinned?' · <span class="message-marker">Pinned</span>':"")+(stars.has(m.id)?' · <span class="message-marker">★</span>':"")+receiptHTML(m)+(m.delivery&&m.delivery!=="sent"?'<span class="delivery-state '+esc(m.delivery)+'"> · '+(m.delivery==="failed"?'Not sent':m.delivery==="sent"?'Sent':m.delivery==="uploading"?'Uploading':m.delivery==="queued"?'Queued':'Sending…')+'</span>':"")+'</div><div class="bubble"'+(qolMessageAvailable(m)?' draggable="true"':'')+'>'+ (m.deleted?'<i class="sub">Message deleted</i>':(m.forwarded?'<small class="sub">Forwarded</small>':"")+(reply?'<button type="button" class="reply-quote" data-act="jump-message" data-val="'+esc(reply.id)+'"><b>'+esc(reply.sender)+'</b><span>'+esc((reply.body||reply.attachment?.name||"Attachment").slice(0,120))+'</span></button>':"")+messageMediaHTML(m)+feedbackCardHTML(m)+(m.task_id?'<button type="button" class="button shared-task" data-act="task" data-val="'+esc(m.task_id)+'">Open shared task '+icon("arrow")+'</button>':"")+(m.body?'<div class="message-caption">'+messageText(m.body)+'</div>'+linkPreviewHTML(m.body):""))+batchDeliveryHTML(m)+(m.delivery==="failed"?'<div class="row"><button type="button" class="button small" data-act="retry-message" data-val="'+esc(m.id)+'">Retry</button><button type="button" class="button small" data-act="discard-message" data-val="'+esc(m.id)+'">Discard</button></div>':"")+'</div>'+reactionHTML(m)+quickMessageHTML(m)+'</div>'}
function messageHTML(){let {list,hidden}=visibleThread();return list.length?olderHTML(hidden)+list.map(messageNode).join(""):'<div class="empty">No messages yet. Start the conversation.</div>'}
function chat(){return '<div class="chat-layout '+(chatInfo?"with-info":"")+'"><aside class="chat-left">'+contactHTML()+'</aside><div class="chat-right"><div class="chat-header">'+chatHeader()+'</div><div class="chat-pinned">'+pinnedHTML()+'</div><div class="chat-messages">'+messageHTML()+'</div><div class="reply-draft">'+replyHTML()+'</div><div class="batch-draft" hidden></div><div id="emoji-picker" class="emoji-picker" hidden></div><form id="chat-form" class="composer"><textarea name="body" rows="1" autocomplete="off" maxlength="4000" placeholder="Message or /group…" aria-label="Message" style="flex:1 1 0;min-width:0;min-height:0;height:36px;max-height:120px;padding:8px;line-height:20px;background:transparent;color:var(--ink);border:0;box-shadow:none;outline:none;resize:none;overflow-y:auto"></textarea>'+(supportsV09()?'<button type="button" class="icon-btn emoji-trigger" data-act="emoji-menu" aria-label="Emoji">'+icon("smileWeb")+'</button>':"")+'<button type="button" class="icon-btn" data-act="voice-record" title="Voice message" aria-label="Voice message">'+icon("micWeb")+'</button><button type="button" class="icon-btn" data-act="schedule-list" title="Scheduled messages" aria-label="Scheduled messages">'+icon("clockWeb")+'</button><div class="composer-attach">'+mediaPicker(true)+'</div><button class="button primary" aria-label="Send message">'+icon("send")+'</button></form><div class="mention-menu" hidden></div></div><aside class="chat-info" '+(chatInfo?"":"hidden")+'>'+infoHTML()+'</aside></div>'}
function refreshChat(autoScroll=true){
 if(!$(".chat-layout"))return;$(".chat-layout").classList.toggle("with-info",chatInfo);const inf=$(".chat-info");if(inf){inf.hidden=!chatInfo;if(chatInfo){if(document.activeElement?.id==="info-search"){let tmp=document.createElement("div");tmp.innerHTML=infoHTML();updateHTML($(".info-content"),tmp.querySelector(".info-content")?.innerHTML||"")}else updateHTML(inf,infoHTML())}}updateHTML($(".chat-pinned"),pinnedHTML());updateHTML($(".reply-draft"),replyHTML());updateHTML($(".chat-left"),contactHTML());updateHTML($(".chat-header"),chatHeader());
 const pane=$(".chat-messages"),channelChanged=renderedChannel!==chatWith,{list,hidden}=visibleThread(),atBottom=pane.scrollHeight-pane.scrollTop-pane.clientHeight<100;
 const attach=$(".composer-attach");if(supportsV09()&&!$(".emoji-trigger")&&attach){const el=document.createElement("button");el.type="button";el.className="icon-btn emoji-trigger";el.dataset.act="emoji-menu";el.setAttribute("aria-label","Emoji");el.textContent="☺";attach.before(el)}if(attach&&attach.dataset.available!==String(apiVersion)){if(!attach.querySelector("input")?.files?.length){attach.innerHTML=mediaPicker(true);attach.dataset.available=String(apiVersion)}}
 if(channelChanged){webSlashItems=[];if($(".mention-menu"))$(".mention-menu").hidden=true;replyTo="";clearBatchDraft($("#chat-form"));$("#emoji-picker").hidden=true;pane.replaceChildren();$("#chat-form").reset();resetMediaLabel($("#chat-form"));renderedChannel=chatWith;}
 if(!list.length){updateHTML(pane,'<div class="empty">No messages yet. Start the conversation.</div>');return;}
 pane.querySelector(".empty")?.remove();pane._lastHTML="";
 let older=pane.querySelector(".chat-older");if(hidden){if(!older){let temp=document.createElement("template");temp.innerHTML=olderHTML(hidden);older=temp.content.firstElementChild;pane.prepend(older)}else if(older._hidden!==hidden)older.textContent="Load earlier messages ("+hidden+")";older._hidden=hidden;}else{older?.remove();older=null}
 let existing=new Map([...pane.querySelectorAll("[data-message-id]")].map(el=>[el.dataset.messageId,el])),wanted=new Set(list.map(m=>m.id)),added=false;
 for(const [id,el] of existing)if(!wanted.has(id))el.remove();
 let previous=older;for(const m of list){let signature=messageSignature(m),el=existing.get(m.id);if(!el){let temp=document.createElement("template");temp.innerHTML=messageNode(m);el=temp.content.firstElementChild;el._signature=signature;el.classList.add("message-new");added=true;}else if(el._signature!==signature){let temp=document.createElement("template");temp.innerHTML=messageNode(m);let fresh=temp.content.firstElementChild;const oldMedia=new Map([...el.querySelectorAll(".chat-media")].map(x=>[x.dataset.mediaId,x]));for(const newMedia of fresh.querySelectorAll(".chat-media")){const old=oldMedia.get(newMedia.dataset.mediaId);if(old)newMedia.replaceWith(old)}el.replaceChildren(...fresh.childNodes);el._signature=signature;}
 const expected=previous?previous.nextElementSibling:pane.firstElementChild;if(el!==expected)pane.insertBefore(el,expected);previous=el;}
 if(autoScroll&&(channelChanged||atBottom||added&&list.at(-1)?.sender===me()))pane.scrollTop=pane.scrollHeight;
 observeChatMedia();
}
let sendSyncTimer;function scheduleSendSync(){
 clearTimeout(sendSyncTimer);const session=cloud;if(!session)return;
 const sync=()=>{if(cloud!==session)return;if(syncing||historyLoading||activeWrites){sendSyncTimer=setTimeout(sync,140);return}pull()};
 sendSyncTimer=setTimeout(sync,0)
}
let chatPaintFrame=0;
function scheduleChatPaint(){
 if(!started||page!=="Chat"||chatPaintFrame)return;
 chatPaintFrame=requestAnimationFrame(()=>{chatPaintFrame=requestAnimationFrame(()=>{chatPaintFrame=0;if(started&&page==="Chat")refreshChat()})})
}
function showPendingMessage(item){
 // Insert just the new bubble before doing the full conversation reconciliation.
 if(!started||page!=="Chat"||renderedChannel!==chatWith||messageChannel(item.row)!==chatWith||hiddenChats.has(chatWith)||pendingDeletes.has(chatWith)){scheduleChatPaint();return}
 const pane=$(".chat-messages");if(!pane){scheduleChatPaint();return}
 if([...pane.querySelectorAll("[data-message-id]")].some(el=>el.dataset.messageId===item.row.id)){scheduleChatPaint();return}
 const m={...item.row,delivery:item.status,progress:item.progress,pendingNames:item.files?.map(f=>f.name)};
 const temp=document.createElement("template");temp.innerHTML=messageNode(m);const el=temp.content.firstElementChild;
 if(el){el._signature=messageSignature(m);pane.querySelector(".empty")?.remove();pane._lastHTML="";pane.append(el);pane.scrollTop=pane.scrollHeight}
 scheduleChatPaint();
}
async function transmitMessage(item){
 if(item.running)return;item.running=true;item.status="sending";scheduleChatPaint();const session=cloud;
 try{
  if(session?.provider==="google"){const packet={action:"mutate",table:"messages",method:"POST",row:{...item.row,attachment:undefined,attachments:undefined}};let result;
   for(let attempt=0;;attempt++){try{result=await googleCall(packet);break}catch(e){if(cloud!==session||e.code!=="busy"||attempt>=4)throw e;await new Promise(r=>setTimeout(r,80*(attempt+1)));if(cloud!==session)return}}
   if(cloud!==session)return;if(result.message)item.row=result.message;item.status="sent";item.files=null;if(messages.some(x=>x.id===item.row.id))outbox.delete(item.row.id);}
  else{await mutate("messages","POST",item.row);outbox.delete(item.row.id);}
 }catch(e){if(cloud===session){item.status="failed";item.error=e.message;toast("Message not sent. Tap Retry.");}}
 finally{item.running=false;if(cloud===session)scheduleChatPaint();}
 if(cloud===session&&item.status==="sent"){scheduleSendSync()}
}
function queueMessage(row){const item={row,status:"sending",running:false};outbox.set(row.id,item);transmitMessage(item);showPendingMessage(item)}
function profileHead(){return avatar(me(),"big")+'<div><h1>'+esc(me())+'</h1><p class="muted">Campus by Skool Co.</p><span class="tag" style="--tag:'+member(me()).color+'">'+esc(member(me()).role)+'</span></div><div style="margin-left:auto"><button class="button" data-act="signout">'+icon("logout")+' '+(cloud?"Sign out":"Switch user")+'</button></div>'}
function profileTabs(){return ["My info","Preferences","Notifications","Workspace"].map(t=>'<button data-act="profile-tab" data-val="'+t+'" class="'+(profileTab===t?"active":"")+'">'+t+'</button>').join("")}
function profile(){return '<div class="panel profile-panel"><div class="profile-head">'+profileHead()+'</div><nav class="profile-tabs">'+profileTabs()+'</nav><section class="profile-body">'+profileContent()+'</section></div>'}
function refreshProfile(){updateHTML($(".profile-head"),profileHead());updateHTML($(".profile-tabs"),profileTabs());if(renderedProfileTab!==profileTab){$(".profile-body").innerHTML=profileContent();renderedProfileTab=profileTab}else if(!$(".profile-body").contains(document.activeElement)&&!activeModal)updateHTML($(".profile-body"),profileContent())}
function profileContent(){if(profileTab==="My info")return '<div class="info-table">'+[["Name",me()],["Role",member(me()).role],["Account",cloud?(cloud.username||cloud.email||"Office account"):(state.accounts.find(a=>a.name===me())?.username||"Local workspace")],["Mobile",cloud?ownMobile:(state.profiles[me()]?.mobile||"Not added")],["Workspace","Campus by Skool Co."],["Connection",modeLabel()]].map(([k,v])=>'<div class="info-row"><span>'+k+'</span><strong>'+esc(v)+'</strong></div>').join("")+'</div>'+customStatusPanel()+'<div class="profile-photo-section"><label class="photo-picker">'+avatar(me(),"big",false)+'<span><b>Choose profile image</b><small>Upload from your device</small></span><input id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="button small" data-act="remove-photo">Remove photo</button></div>'+ (supportsV10()?'<div class="info-row"><span>Birthday</span><strong>'+esc(birthdayLabel(me()))+'</strong>'+cp("birthday","Edit birthday")+'</div>':"");
 if(profileTab==="Preferences"||profileTab==="Notifications")return '<div class="info-table">'+(profileTab==="Preferences"?themeOptions():"")+(profileTab==="Preferences"?[["Smooth animations","motion"],["Rising background particles","particles"],["Performance mode","performance"],...(!isMobile?[["Ambient desktop animations","desktopEffects"]]:[])]:[["Message and task notifications","notifications"]]).map(([l,k])=>'<label class="switch-row"><div>'+l+'</div><input type="checkbox" data-pref="'+k+'" '+(state.prefs[k]?"checked":"")+'></label>').join("")+(profileTab==="Notifications"?'<div class="row wrap"><button class="button small" data-web-notifications>Enable browser notifications</button><button class="button small" data-act="test-notify">Test notification</button></div>':'')+'</div>';
 return accountPanel()}
function activeCustomStatus(person,time=Date.now()){
 const s=person?.customStatus;
 return s&&typeof s.text==="string"&&typeof s.emoji==="string"&&(s.text||s.emoji)&&(s.expiresAt===null||Number.isFinite(s.expiresAt)&&s.expiresAt>time)?s:null;
}
function statusEmojiValid(emoji){
 return typeof emoji==="string"&&emoji.length<=64&&(!emoji||([...new Intl.Segmenter(undefined,{granularity:"grapheme"}).segment(emoji)].length===1&&/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(emoji)));
}
function customStatusExpiry(duration,current,time=Date.now()){
 if(duration==="keep"&&current)return current.expiresAt;
 if(duration==="never")return null;
 if(duration==="hour")return time+3600000;
 if(duration==="four-hours")return time+14400000;
 if(duration==="today")return (Math.floor((time+19800000)/86400000)+1)*86400000-19800000;
 throw Error("Choose when to clear your status.");
}
function customStatusText(s){
 return s?'<span class="custom-status-value">'+(s.emoji?'<span class="custom-status-emoji">'+esc(s.emoji)+'</span>':'')+(s.text?'<span>'+esc(s.text)+'</span>':'')+'</span>':'<span class="sub">No custom status</span>';
}
function customStatusPanelHTML(){
 const s=activeCustomStatus(member(me()));
 return '<div class="custom-status-field"><div><b>Custom status</b>'+customStatusText(s)+'</div><button type="button" class="button small" data-member-action="edit-status">'+(s?"Edit status":"Set status")+'</button></div>';
}
function customStatusPanel(){return '<section id="custom-status-panel">'+customStatusPanelHTML()+'</section>'}
let memberProfileView=null,memberProfileReturn=null,memberStatusSaving=false;
function profileCardHTML(p){
 const s=activeCustomStatus(p),photo=safePhoto(p.photo),available=presenceOf(p.name)||(cloud?"Offline":"Local workspace"),own=p.name===me();
 return '<header class="member-card-top"><button type="button" class="icon-btn" data-member-action="close" aria-label="Close profile">'+icon("close")+'</button></header><div class="member-card-hero">'+(photo?'<button type="button" class="member-photo-button" data-member-action="photo" aria-label="View '+esc(p.name)+'’s profile picture">'+avatar(p.name,"big",false)+'</button>':avatar(p.name,"big",false))+'<div><h2>'+esc(p.name)+'</h2><span class="tag" style="--tag:'+esc(p.color)+'">'+esc(p.role)+'</span><div class="member-card-availability">'+esc(available)+'</div></div></div><div class="member-card-status"><span class="sub">Custom status</span>'+customStatusText(s)+'</div>'+(own?'<button type="button" class="button" data-member-action="edit-status">'+(s?"Edit status":"Set status")+'</button>':'');
}
function validPhotoCrop(c){return !!c&&[c.x,c.y,c.w,c.h].every(Number.isFinite)&&c.x>=0&&c.y>=0&&c.w>=.0001&&c.h>=.0001&&c.x+c.w<=1.0000001&&c.y+c.h<=1.0000001}
function profilePhotoHTML(p){
 const thumb=safePhoto(p.photo),asset=p.photoAsset,original=asset&&/^[a-f0-9-]{36}$/i.test(asset.id||"")&&/^image\/(jpeg|png|webp)$/.test(asset.mime||""),photo=original?mediaURL(asset):thumb,crop=original&&validPhotoCrop(p.photoCrop)?p.photoCrop:null;
 const alt=esc(p.name)+"’s profile picture",image=crop?'<div class="member-photo-frame"><img class="member-full-photo crop-original" src="'+esc(photo)+'" alt="'+alt+'" style="width:'+100/crop.w+'%;height:'+100/crop.h+'%;left:'+(-100*crop.x/crop.w)+'%;top:'+(-100*crop.y/crop.h)+'%"></div>':photo?'<img class="member-full-photo'+(original?"":" legacy-profile-photo")+'" src="'+esc(photo)+'" alt="'+alt+'">':'<div class="blank">This member has no profile picture.</div>';
 return '<header class="member-card-top member-photo-top"><button type="button" class="button small" data-member-action="back">'+icon("left")+' Profile</button><button type="button" class="icon-btn" data-member-action="close" aria-label="Close photo">'+icon("close")+'</button></header>'+image+'<h3 class="member-photo-name">'+esc(p.name)+'</h3>'+(thumb&&!original?'<p class="sub member-photo-name">Older profile image · Re-upload the original for a sharper preview.</p>':'');
}
function statusEditorHTML(p){
 const s=activeCustomStatus(p),durations=[...(s?[["keep","Keep current expiry"]]:[]),["hour","1 hour"],["four-hours","4 hours"],["today","Today (IST)"],["never","Until I clear it"]];
 return '<header class="member-card-top member-photo-top"><button type="button" class="button small" data-member-action="back">'+icon("left")+' Profile</button><button type="button" class="icon-btn" data-member-action="close" aria-label="Close status editor">'+icon("close")+'</button></header><h2>Set custom status</h2><form id="member-status-form"><div class="field"><label for="member-status-text">Status</label><div class="member-status-input"><input type="hidden" name="emoji" value="'+esc(s?.emoji||"")+'"><button type="button" class="button status-emoji-trigger" data-member-action="status-emoji" aria-controls="status-emoji-picker" aria-expanded="false" aria-label="Choose status emoji">'+esc(s?.emoji||"🙂")+'</button><input id="member-status-text" name="text" maxlength="120" placeholder="What are you up to?" value="'+esc(s?.text||"")+'"></div><div id="status-emoji-picker" class="status-emoji-picker" hidden></div><small class="sub">Write your own status and optionally choose an emoji.</small></div><div class="field"><label for="member-status-expiry">Clear after</label><select id="member-status-expiry" name="duration" data-native-control="true">'+durations.map(([v,label])=>'<option value="'+v+'" '+(v===(s?"keep":"today")?'selected':'')+'>'+label+'</option>').join("")+'</select></div><p class="member-status-error" role="alert" hidden></p><div class="actions">'+(s?'<button type="button" class="button" data-member-action="clear-status">Clear status</button>':'')+'<button type="submit" class="button primary">Save status</button></div></form>';
}
function refreshMemberProfile(){
 const layer=$("#campus-member-layer");if(!layer||!memberProfileView)return;
 const p=employees.find(x=>x.name===memberProfileView.name);
 if(!p){closeMemberProfile();return}
 if(memberProfileView.mode==="edit")return;
 updateHTML(layer.querySelector(".member-card"),memberProfileView.mode==="photo"?profilePhotoHTML(p):profileCardHTML(p));
}
function openMemberProfile(name,mode="card",trigger=null){
 if(!started)return;
 const p=employees.find(x=>x.name===name);if(!p||mode==="edit"&&name!==me())return;
 let layer=$("#campus-member-layer");if(!layer){
  memberProfileReturn=trigger||document.activeElement;
  layer=document.createElement("div");layer.id="campus-member-layer";layer.className="member-profile-layer";layer.innerHTML='<section class="member-card" role="dialog" aria-modal="true" aria-label="Member profile"></section>';
  layer.addEventListener("click",e=>{
   e.stopPropagation();if(e.target===layer){closeMemberProfile();return}
   const b=e.target.closest("[data-member-action]");if(!b||!memberProfileView)return;const n=memberProfileView.name;
   switch(b.dataset.memberAction){case "close":closeMemberProfile();break;case "photo":openMemberProfile(n,"photo");break;case "back":openMemberProfile(n);break;case "edit-status":openMemberProfile(n,"edit");break;case "clear-status":submitMemberStatus(true);break;case "status-emoji":toggleStatusEmojiPicker(layer.querySelector("#member-status-form"));break}
  });
  layer.addEventListener("error",e=>{if(e.target.matches?.(".member-full-photo:not(.legacy-profile-photo)")){const message=document.createElement("p");message.className="sub member-photo-name";message.textContent="Could not load the original image. Reopen the photo to retry.";(e.target.closest(".member-photo-frame")||e.target).replaceWith(message)}},true);
  layer.addEventListener("submit",e=>{if(e.target.id==="member-status-form"){e.preventDefault();e.stopPropagation();submitMemberStatus(false)}});
  document.body.append(layer);
 }
 memberProfileView={name,mode};
 const card=layer.querySelector(".member-card");card.classList.toggle("member-card-photo",mode==="photo");
 updateHTML(card,mode==="edit"?statusEditorHTML(p):mode==="photo"?profilePhotoHTML(p):profileCardHTML(p));
 (mode==="edit"?card.querySelector("[name=text]"):card.querySelector("[data-member-action=close]"))?.focus({preventScroll:true});
}
function closeMemberProfile(restoreFocus=true){
 $("#campus-member-layer")?.remove();memberProfileView=null;
 const previous=memberProfileReturn;memberProfileReturn=null;
 if(restoreFocus&&previous?.isConnected)previous.focus?.({preventScroll:true});
}
async function submitMemberStatus(clear){
 const layer=$("#campus-member-layer"),form=layer?.querySelector("#member-status-form");
 if(!form||memberStatusSaving||memberProfileView?.name!==me())return;
 const error=form.querySelector(".member-status-error"),buttons=[...form.querySelectorAll("button")];error.hidden=true;
 memberStatusSaving=true;buttons.forEach(b=>b.disabled=true);
 const session=cloud,name=me();
 try{
  const fd=new FormData(form),text=String(fd.get("text")||"").trim(),emoji=String(fd.get("emoji")||"").trim(),duration=String(fd.get("duration")||"today");
  if(!clear&&(!text&&!emoji||text.length>120||/[\u0000-\u001f\u007f]/.test(text)||!statusEmojiValid(emoji)))throw Error("Enter a status up to 120 characters and, optionally, one emoji.");
  let customStatus=null;
  if(session){
   if(session.provider!=="google")throw Error("Custom status requires the updated Campus server.");
   fastEpoch++;
   const response=await googleCall(clear?{action:"customStatus",op:"clear"}:{action:"customStatus",op:"set",text,emoji,duration});
   if(session!==cloud||name!==me())return;
   customStatus=response.customStatus||null;
  }else{
   customStatus=clear?null:{text,emoji,expiresAt:customStatusExpiry(duration,activeCustomStatus(member(name)))};
   state.profiles[name]={...state.profiles[name],customStatus};await save();
  }
  const p=employees.find(x=>x.name===name);if(p)p.customStatus=customStatus;
  if(started){const panel=$("#custom-status-panel");if(panel)updateHTML(panel,customStatusPanelHTML());if(page==="Chat")updateTyping()}
  if(form.isConnected&&memberProfileView?.name===name&&memberProfileView.mode==="edit")openMemberProfile(name);
  if(session)scheduleSendSync();
 }catch(e){if(form.isConnected){error.textContent=e.message;error.hidden=false}}
 finally{memberStatusSaving=false;buttons.forEach(b=>b.disabled=false)}
}
function memberProfileClick(e){
 const b=e.target.closest?.("[data-member-action=edit-status]");
 if(b&&!b.closest("#campus-member-layer")){e.preventDefault();e.stopImmediatePropagation();openMemberProfile(me(),"edit",b);return}
 const a=e.target.closest?.("[data-member-profile]");
 if(!a||a.closest("label,form,.mention-menu")||!started||!employees.some(p=>p.name===a.dataset.memberProfile))return;
 e.preventDefault();e.stopImmediatePropagation();
 if(a.dataset.memberProfile===me()&&a.closest(".sideuser,.topactions")){if(page==="Chat"){stopTyping();clearBatchDraft($("#chat-form"))}closeMemberProfile(false);profileTab="My info";page="Profile";selectedPerson=null;render();return}
 openMemberProfile(a.dataset.memberProfile,"card",a);
}
document.addEventListener("click",memberProfileClick,true);
document.addEventListener("keydown",e=>{
 if(photoCropDialog){if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();closePhotoCrop()}return}
 const layer=$("#campus-member-layer");
 if(layer){
  if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();const picker=layer.querySelector("#status-emoji-picker");if(picker&&!picker.hidden)closeStatusEmojiPicker(layer.querySelector("#member-status-form"),true);else closeMemberProfile();return}
  if(e.key==="Tab"){
   const list=[...layer.querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled])")].filter(el=>el.getClientRects().length);const first=list[0],last=list.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();e.stopImmediatePropagation()}return;
 }
 if((e.key==="Enter"||e.key===" ")&&e.target.matches?.("[data-member-profile]"))memberProfileClick(e);
},true);

let removalTimer;
function accountRows(){
 clearTimeout(removalTimer);
 const now=Date.now(),pending=cloudProfiles.filter(x=>x.removed&&Number(x.removedAt)+600000>now);
 if(pending.length)removalTimer=setTimeout(()=>{if(started&&page==="Profile"&&profileTab==="Workspace"){const body=$(".profile-body");if(body){body._lastHTML=null;updateHTML(body,profileContent())}}},Math.max(50,Math.min(...pending.map(x=>Number(x.removedAt)+600000-now))+50));
 return cloud?cloudProfiles.filter(x=>(!x.removed||Number(x.removedAt)+600000>now)&&!x.owner):state.accounts}
function accountPanel(){let roster=accountRows();return `<div class="between wrap"><div><h2 style="margin:0">Team accounts</h2><p class="sub">${isAdmin()?"Create accounts, invite teammates and control access.":"Your office team."}</p></div><div class="row wrap">${isAdmin()?'<button class="button primary" data-act="invite">'+icon("plus")+' Invite someone</button>':''}${isAdmin()&&cloud&&window.nativeExportWorkspace?'<button class="button" data-act="export-connected">Export team EXE</button>':''}</div></div>
 <div class="people-grid">${employees.map(p=>'<div class="person">'+avatar(p.name)+'<div><b>'+esc(p.name)+'</b><span class="sub">'+esc(p.role)+'</span></div></div>').join("")}</div>
 ${isAdmin()?'<div class="account-list">'+(roster.length?roster.map(a=>`<div class="account-row"><div class="account-name">${avatar(a.name,"",false)}<div><b>${esc(a.name)}</b><small>${esc(a.username||"Legacy account")} · ${a.removed?"Removed · disappears after 10 min":a.active?esc(a.role||"Member")+" · Active":"Suspended"}</small></div></div>${a.username&&!a.removed?`<div class="row wrap">${supportsV06()&&isAdmin()&&a.active&&a.username!==cloud?.username?'<button class="button small" data-act="role-change" data-val="'+esc(a.username)+'" data-operation="'+(a.role==="Admin"?"demote":"promote")+'">'+(a.role==="Admin"?"Make employee":"Make admin")+'</button>':""}${a.role!=="Admin"&&a.username!=="palak"?`<button class="button small" data-act="reset-pass" data-val="${esc(a.username)}">Reset password</button><button class="button small" data-act="account-access" data-val="${esc(a.username)}" data-operation="${a.active?"suspend":"resume"}">${a.active?"Suspend":"Restore"}</button><button class="button danger small" data-act="account-access" data-val="${esc(a.username)}" data-operation="remove">Remove</button>`:""}</div>`:""}</div>`).join(""):'<div class="blank">No employee accounts yet.</div>')+'</div>':''}
 <p class="footer-text">${cloud?"Accounts use the shared office server. Removing someone retains task and chat history.":"Local preview: connect the Google workspace before inviting remote employees."}</p>${isAdmin()&&!cloud?'<button class="button small" data-act="local-preview-invite">Create local test account (same PC only)</button>':""}`}

function modal(html,narrow=false){feedbackState?.media?.pause?.();feedbackState=null;if(mediaPreviewURL){URL.revokeObjectURL(mediaPreviewURL);mediaPreviewURL=""}let continuing=!!activeModal;overlay.innerHTML='<div class="modal-backdrop"><section class="modal '+(narrow?"narrow":"")+'" role="dialog" aria-modal="true">'+html+'</section></div>';activeModal=true;if(continuing){overlay.querySelector('.modal-backdrop').style.animation='none';overlay.querySelector('.modal').style.animation='none'}}
function closeModal(){closeQolLens();feedbackState?.media?.pause?.();feedbackState=null;annotationState=null;if(mediaPreviewURL){URL.revokeObjectURL(mediaPreviewURL);mediaPreviewURL=""}overlay.innerHTML="";activeModal=null;inviteText="";if(refreshAfterModal){refreshAfterModal=false;if(started)render()}}
const titlebar=t=>'<div class="titlebar"><h2>'+esc(t)+'</h2><button class="icon-btn" data-act="close" aria-label="Close">'+icon("close")+'</button></div>';
function personNote(n){if(!taskPeople().some(p=>p.name===n))return toast("This pinboard is private.");selectedPerson=n;let list=tasks.filter(t=>assigned(t,n)&&recentTask(t));modal(titlebar(n+"’s daily tasks")+'<div class="row" data-person-note="'+esc(n)+'" style="margin-bottom:19px">'+avatar(n)+'<div><b>'+list.filter(t=>t.status!=="Done").length+' active tasks</b><div class="sub">'+list.filter(t=>t.status==="Done").length+' completed</div></div>'+'<button class="button primary small" style="margin-left:auto" data-act="assign-person" data-val="'+esc(n)+'">'+icon("plus")+' Assign task</button>'+'</div>'+listTasks(list))}
function validLink(x){if(!x)return true;try{let u=new URL(x);return ['https:','http:'].includes(u.protocol)}catch{return false}}
function taskForm(t=null,assignee=me(),duplicate=false){requestAnimationFrame(renumberLinks);let selected=t?.direct||t?.assignees||[assignee];modal(titlebar(duplicate?"Duplicate task":t?"Edit task":"Create a task")+'<form id="task-form" data-id="'+esc(duplicate?"":t?.id||"")+'" data-kind="'+esc(duplicate?t.kind||"Task":"")+'" data-priority="'+esc(duplicate?t.priority||"This week":"")+'"><div class="field"><label>Task title</label><input name="title" required maxlength="140" value="'+esc(t?.title)+'" placeholder="e.g. Final reel changes"></div><div class="field"><label>Brand / client</label><input name="brand" maxlength="80" value="'+esc(t?.brand||"")+'" placeholder="e.g. Gambol" '+(!supportsV06()?"disabled":"")+'></div><div class="field"><label>Description</label><textarea name="description" maxlength="6000" placeholder="What needs to be done?">'+esc(t?.description)+'</textarea></div><div class="field"><div class="between"><label>Assign to</label><button type="button" class="button small" data-act="select-all">Everyone</button></div>'+groupChoice(t)+'<div class="assigns">'+taskPeople().map(p=>'<label class="assign"><input type="checkbox" name="assignee" value="'+esc(p.name)+'" '+(selected.includes(p.name)?"checked":"")+'>'+avatar(p.name,"mini",false)+esc(p.name)+'</label>').join("")+'</div></div><div class="formgrid"><div class="field"><label>Deadline</label><input type="date" name="due" value="'+esc(duplicate?t?.due||"":t?.due||addDays(7))+'"></div><div class="field"><label>Status</label><select name="status">'+taskStatuses(t).map(x=>'<option value="'+x+'" '+(t?.status===x?"selected":"")+'>'+statusLabel(x)+'</option>').join("")+'</select></div></div><div class="v10-links">'+taskLinkInputs(t)+'</div><div class="row wrap"><button type="button" class="button" data-act="task-link-add" data-val="references">+ Add reference</button><button type="button" class="button" data-act="task-link-add" data-val="links">+ Add link</button></div>'+(!t?'<div class="field"><label>Bulk assignments (optional, one per line)</label><textarea name="bulk_titles" placeholder="Title | Brand | YYYY-MM-DD | Employee names, comma-separated (or title only)"></textarea></div>':"")+(!t||duplicate?mediaPicker():attachmentHTML(t.attachment))+'<div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">'+icon("check")+(t&&!duplicate?" Save changes":" Create task")+'</button></div></form>')}
function taskPeople(){return employees.filter(p=>isAdmin()||p.role!=="Admin")}
function taskStatuses(t){return statuses.filter(x=>isAdmin()||x!=="Done"||t?.status==="Done")}
function canManage(t){return !!t&&!!me()&&(isAdmin()||!(t.assignees||[]).some(n=>member(n).role==="Admin"))}
function canUpdate(t){return canManage(t)||!!t&&!!me()&&(t.assignees||[]).includes(me())}
function taskDetail(id){
 const t=tasks.find(x=>x.id===id);
 if(!t){toast("Task no longer exists");closeModal();return}
 const editable=canUpdate(t),pending=t.approval?.status==="Pending",old=comments.filter(c=>c.task_id===id).sort((a,b)=>a.created_at.localeCompare(b.created_at));
 modal(titlebar(t.title)+'<div class="assign-detail"><div><small class="sub">Assigned to</small><div class="tags">'+t.assignees.map(tag).join("")+'</div></div>'+(canManage(t)?'<button class="button small" data-act="reassign" data-val="'+id+'">'+icon("people")+' Change assignees</button>':"")+'</div><div class="row wrap task-detail-state">'+priorityTag(t)+status(t)+'</div><div class="callout">'+esc([t.brand,t.kind,"Due "+formatDate(t.due),"Assigned by "+t.created_by].filter(Boolean).join(" · "))+'</div>'+deadlineForm(t)+(t.description?'<p class="cpDescription">'+esc(t.description)+'</p>':"")+attachmentHTML(t.attachment)+
 (editable&&!pending?'<form id="task-update" data-id="'+id+'"><div class="formgrid"><div class="field"><label>Status</label><select name="status">'+taskStatuses(t).map(x=>'<option value="'+x+'" '+(t.status===x?"selected":"")+'>'+statusLabel(x)+'</option>').join("")+'</select></div><div class="field"><label>Work / Drive link</label><input name="link" type="url" value="'+esc(t.link)+'" placeholder="https://drive.google.com/…"></div></div><div class="actions"><button class="button small">Save status / link</button></div></form>':"")+
 taskLinkDisplay(t)+(t.link&&!t.links?.length?'<p>'+externalLinkHTML(t.link,"link",icon("link")+' Open shared link')+'</p>':"")+
 '<section class="revision-checklist" data-task="'+esc(id)+'" data-signature="'+esc(JSON.stringify([t.checklistVersion||0,t.status,canUpdate(t),t.checklist]))+'">'+checklistHTML(t)+'</section>'+taskWorkflowHTML(t)+
 (old.length?'<details class="task-history"><summary>Previous activity &amp; attachments</summary>'+old.map(c=>'<div class="comment"><small>'+esc(c.author)+' · '+formatDate(c.created_at)+'</small>'+esc(c.body)+attachmentHTML(c.attachment)+'</div>').join("")+'</details>':"")+
 (canManage(t)?'<div class="actions"><button class="button small" data-act="edit-task" data-val="'+id+'">'+icon("edit")+' Edit task</button><button class="button danger small" data-act="delete-task" data-val="'+id+'">Delete</button></div>':"")+(selectedPerson?'<button class="button small" data-act="person-note" data-val="'+esc(selectedPerson)+'">'+icon("left")+' Back to notes</button>':""));
}
function connectionForm(){modal(titlebar("Connect Google workspace")+`<div class="callout">One-time setup in your existing Google account. Deploy the included Apps Script, then paste its /exec URL here. Never enter your Google password. <button class="link" type="button" data-act="open-link" data-val="https://script.google.com/home">Open Google Apps Script</button></div><form id="connect-form"><div class="field"><label>Google web app URL</label><input name="url" required type="url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(isGoogleURL(state.cloud.url)?state.cloud.url:"")}"></div><div class="field"><label>Admin username</label><input name="username" value="palak" readonly></div><div class="field"><label>Campus by Skool Co. admin password</label><input name="password" type="password" required minlength="8" maxlength="64" autocomplete="current-password" placeholder="Your workspace password (not Gmail)"></div><div class="field"><label>One-time setup code (first connection only)</label><input name="bootstrap" type="password" autocomplete="off" placeholder="From initializeWorkspace execution log"></div><p class="error" id="connection-error"></p><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Connect & sign in</button></div></form>`,true)}

function reassignForm(id){let t=tasks.find(x=>x.id===id);if(!t||!canManage(t))throw Error("Task is unavailable.");modal(titlebar("Change assignees")+'<p class="muted">'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</p><form id="reassign-form" data-id="'+esc(id)+'"><div class="field"><div class="between"><label>Assign to</label><button type="button" class="button small" data-act="select-all">Select everyone</button></div><div class="assigns">'+taskPeople().map(p=>'<label class="assign"><input type="checkbox" name="assignee" value="'+esc(p.name)+'" '+(t.assignees.includes(p.name)?"checked":"")+'>'+avatar(p.name,"mini",false)+esc(p.name)+'</label>').join("")+'</div></div><div class="actions"><button type="button" class="button" data-act="task" data-val="'+id+'">Cancel</button><button class="button primary">Save assignment</button></div></form>',true)}
async function readPhoto(file,logo=false){
 if(!/^image\/(jpeg|png|webp)$/.test(fileMime(file))||!file.size||file.size>12*1024*1024)throw Error("Choose a JPG, PNG or WebP under 12 MB.");
 const url=URL.createObjectURL(file);
 try{
  const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error("Could not read image"));i.src=url});
  const c=document.createElement("canvas"),min=Math.min(img.width,img.height),limit=logo?36000:44000;
  for(const size of [320,256,224,192,160]){
   c.width=c.height=size;const ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.fillStyle="#23282a";ctx.fillRect(0,0,size,size);
   if(logo){const scale=size*.875/Math.max(img.width,img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(size-w)/2,(size-h)/2,w,h)}else ctx.drawImage(img,(img.width-min)/2,(img.height-min)/2,min,min,0,0,size,size);
   for(const quality of [.93,.85,.75,.65]){const out=c.toDataURL("image/jpeg",quality);if(out.length<=limit&&safePhoto(out))return out}
  }
  throw Error("Could not resize the profile image.");
 }finally{URL.revokeObjectURL(url)}
}
// The crop is stored as source-image coordinates. The original upload is never re-encoded.
function photoCropGeometry(width,height,zoom=1,cx=.5,cy=.5){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error("Invalid image size.");
 const z=Math.max(1,Math.min(4,Number.isFinite(zoom)?zoom:1)),side=Math.min(width,height)/z,w=side/width,h=side/height;
 const x=Math.max(0,Math.min(1-w,(Number.isFinite(cx)?cx:.5)-w/2)),y=Math.max(0,Math.min(1-h,(Number.isFinite(cy)?cy:.5)-h/2));
 return {x,y,w,h};
}
function drawProfileCrop(canvas,img,crop,size){
 canvas.width=canvas.height=size;const ctx=canvas.getContext("2d");
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.fillStyle="#23282a";ctx.fillRect(0,0,size,size);
 ctx.drawImage(img,crop.x*img.naturalWidth,crop.y*img.naturalHeight,crop.w*img.naturalWidth,crop.h*img.naturalHeight,0,0,size,size);
}
function cropThumbnail(img,crop){
 const c=document.createElement("canvas");
 for(const size of [320,256,224,192,160]){
  drawProfileCrop(c,img,crop,size);
  for(const quality of [.93,.85,.75,.65]){const out=c.toDataURL("image/jpeg",quality);if(out.length<=44000&&safePhoto(out))return out}
 }
 throw Error("Could not resize the profile image.");
}
let photoCropDialog=null;
function closePhotoCrop(restoreFocus=true){photoCropDialog?.finish(null,restoreFocus)}
function chooseProfileCrop(file,trigger){
 if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>12*1024*1024)throw Error("Choose a JPG, PNG or WebP under 12 MB.");
 closePhotoCrop(false);
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image(),layer=document.createElement("div");
  let ended=false,zoom=1,cx=.5,cy=.5,crop=null;const points=new Map();
  const finish=(value=null,restoreFocus=true,error=null)=>{
   if(ended)return;ended=true;img.onload=img.onerror=null;URL.revokeObjectURL(url);layer.remove();
   if(photoCropDialog?.finish===finish)photoCropDialog=null;
   if(restoreFocus&&trigger?.isConnected)trigger.focus?.({preventScroll:true});
   if(error)reject(error);else resolve(value);
  };
  photoCropDialog={finish};
  layer.id="photo-crop-layer";layer.className="member-profile-layer photo-crop-layer";
  layer.innerHTML='<section class="member-card photo-crop-card" role="dialog" aria-modal="true" aria-labelledby="photo-crop-title"><header class="between"><h2 id="photo-crop-title">Adjust profile photo</h2><button type="button" class="icon-btn" data-crop="cancel" aria-label="Close">'+icon("close")+'</button></header><p class="sub">Move and zoom the photo. The circle shows what others will see.</p><div class="photo-crop-stage" tabindex="0" aria-label="Photo crop. Drag or use arrow keys to reposition."><canvas aria-hidden="true"></canvas><div class="photo-crop-mask" aria-hidden="true"></div></div><label class="photo-crop-zoom"><span>Zoom</span><input type="range" min="1" max="4" step=".05" value="1" aria-label="Photo zoom"><output>100%</output></label><div class="between photo-crop-actions"><button type="button" class="button" data-crop="reset">Reset</button><div class="row"><button type="button" class="button" data-crop="cancel">Cancel</button><button type="button" class="button primary" data-crop="save" disabled>Use photo</button></div></div></section>';
  const stage=layer.querySelector(".photo-crop-stage"),canvas=stage.querySelector("canvas"),slider=layer.querySelector("input"),output=layer.querySelector("output"),saveButton=layer.querySelector('[data-crop="save"]');
  const renderCrop=()=>{if(!img.naturalWidth||ended)return;crop=photoCropGeometry(img.naturalWidth,img.naturalHeight,zoom,cx,cy);cx=crop.x+crop.w/2;cy=crop.y+crop.h/2;drawProfileCrop(canvas,img,crop,Math.max(320,Math.min(800,Math.round(stage.clientWidth*(window.devicePixelRatio||1)))));slider.value=String(zoom);output.textContent=Math.round(zoom*100)+"%";saveButton.disabled=false};
  const setZoom=value=>{zoom=Math.max(1,Math.min(4,value));renderCrop()};
  const move=(dx,dy)=>{if(!crop)return;const rect=stage.getBoundingClientRect();if(!rect.width)return;cx-=dx/rect.width*crop.w;cy-=dy/rect.height*crop.h;renderCrop()};
  stage.addEventListener("pointerdown",e=>{if(!crop||e.button!==0&&e.pointerType==="mouse")return;e.preventDefault();stage.focus({preventScroll:true});points.set(e.pointerId,{x:e.clientX,y:e.clientY});stage.setPointerCapture(e.pointerId);stage.classList.add("dragging")});
  stage.addEventListener("pointermove",e=>{
   const old=points.get(e.pointerId);if(!old)return;const peer=[...points].find(([id])=>id!==e.pointerId)?.[1];points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(peer){const before=Math.hypot(old.x-peer.x,old.y-peer.y),after=Math.hypot(e.clientX-peer.x,e.clientY-peer.y);if(before>0)setZoom(zoom*after/before)}
   else move(e.clientX-old.x,e.clientY-old.y);
  });
  const release=e=>{points.delete(e.pointerId);if(!points.size)stage.classList.remove("dragging")};
  for(const name of ["pointerup","pointercancel","lostpointercapture"])stage.addEventListener(name,release);
  stage.addEventListener("wheel",e=>{e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.0015))},{passive:false});
  stage.addEventListener("keydown",e=>{const delta={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(delta){e.preventDefault();move(...delta)}});
  slider.addEventListener("input",()=>setZoom(Number(slider.value)));
  layer.addEventListener("click",e=>{
   e.stopPropagation();const action=e.target.closest("[data-crop]")?.dataset.crop;
   if(action==="cancel"||e.target===layer){finish();return}
   if(action==="reset"){zoom=1;cx=cy=.5;renderCrop()}
   if(action==="save"&&crop){try{finish({photo:cropThumbnail(img,crop),crop:{...crop}})}catch(error){finish(null,true,error)}}
  });
  layer.addEventListener("keydown",e=>{
   e.stopPropagation();
   if(e.key==="Escape"){e.preventDefault();finish();return}
   if(e.key==="Tab"){const list=[...layer.querySelectorAll("button:not([disabled]),input,[tabindex='0']")],first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
  });
  img.onload=()=>{renderCrop();stage.focus({preventScroll:true})};img.onerror=()=>finish(null,true,Error("Could not read image"));
  document.body.append(layer);layer.querySelector('[data-crop="cancel"]').focus({preventScroll:true});img.src=url;
 });
}
let photoSaving=false;
async function updatePhoto(photo,file=null,crop=null){
 if(photo&&!safePhoto(photo))throw Error("Invalid profile photo");
 if(photoSaving)throw Error("Photo is already being updated.");
 photoSaving=true;
 const session=cloud;let id=null;
 try{
  if(cloud){
   if(cloud.provider==="google"){
    if(photo.length>46000)throw Error("Photo is too large, choose a smaller image.");
    if(file){
     id=uid();toast("Uploading original profile photo…");const check=()=>{if(cloud!==session)throw Error("Session changed.")};
     await uploadFileParts(file,fileMime(file),id,p=>capturedMedia(session,p),check,()=>{},false,true);
     check();
    }
    const result=await saveProfilePhotoPacket(session,{action:"photo",photo,photoAsset:id,photoCrop:id?crop:null});if(cloud!==session)return;
    fastEpoch++;for(const person of [employees.find(p=>p.name===me()),cloudProfiles.find(p=>p.name===me())].filter(Boolean)){person.photo=photo;if(result.photoAsset){person.photoAsset=result.photoAsset;person.photoCrop=crop}else{delete person.photoAsset;delete person.photoCrop}}
    refreshMemberProfile();scheduleSendSync();
   }else await api("rpc/update_office_photo","POST",{p_photo:photo});
   if(cloud.provider!=="google"){while(syncing)await new Promise(r=>setTimeout(r,60));if(cloud!==session)return;await pull()}
  }else{state.profiles[me()]={...(state.profiles[me()]||{}),photo};localData();save()}
  if(page==="Profile"&&$(".profile-body")){$(".profile-body")._lastHTML=null;updateHTML($(".profile-body"),profileContent())}render();toast(photo?"Profile photo updated":"Profile photo removed");
 }catch(e){if(id&&cloud===session)capturedMedia(session,{op:"abort",id}).catch(()=>{});throw e}
 finally{photoSaving=false}
}
const b64encode=obj=>btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const b64decode=s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))));
const isGoogleURL=url=>typeof url==="string"&&/^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{12,250}\/exec$/.test(url);
const hasConfig=c=>!!(c&&c.url&&(isGoogleURL(c.url)||c.key));
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
function validateProject(url,key=""){if(isGoogleURL(url)){if(key)throw Error("Google connection must not include an API key.");return}if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))throw Error("Use an HTTPS Supabase project URL.");if(key.startsWith("sb_publishable_"))return;if(key.startsWith("ey")){try{let k=JSON.parse(atob(key.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));if(k.role==="anon")return}catch{}}throw Error("Use only an anon or publishable key, never a secret or service-role key.")}
async function googleProof(password,salt=base64url(crypto.getRandomValues(new Uint8Array(16)))){if(!passwordOK(password)||!/^[-A-Za-z0-9_]{22}$/.test(salt))throw Error("Choose an 8–64 byte password.");const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode("SkoolCo:v05:"+salt),iterations:600000,hash:"SHA-256"},key,256);return {salt,proof:base64url(new Uint8Array(bits))}}
// Windows native calls return immediately; completion is dispatched by a worker.
if(typeof window.nativeGoogleStart==="function"){
 const pending=new Map();
 window.__skoolDesktopComplete=(id,result,error)=>{const entry=pending.get(id);if(!entry)return;pending.delete(id);clearTimeout(entry.timer);if(error)entry.reject(Error(error));else entry.resolve(result)};
 window.nativeGoogleRequest=(url,payload)=>new Promise((resolve,reject)=>{
  const id=uid();const timer=setTimeout(()=>{pending.delete(id);reject(Error("Workspace request timed out. Please retry."))},70000);
  pending.set(id,{resolve,reject,timer});
  Promise.resolve().then(()=>window.nativeGoogleStart(id,url,payload)).catch(error=>window.__skoolDesktopComplete(id,"",String(error?.message||error)));
 });
}
async function googleRequest(url,packet){if(!isGoogleURL(url))throw Error("Use your published Google Apps Script /exec URL.");if(!window.nativeGoogleRequest)throw Error("Start the Campus by Skool Co. website server to connect.");const raw=await window.nativeGoogleRequest(url,JSON.stringify(packet));let j=typeof raw==="string"?JSON.parse(raw):raw;if(!j?.ok){let e=Error(j?.error||"Campus workspace request failed");e.code=j?.code||"server";throw e}return j}
async function googleCall(packet){if(!cloud||cloud.provider!=="google")throw Error("Not connected to Campus workspace");const write=!["sync","typing","receipt","backgroundEvents","salt","history","messageSearch","attendanceMonth","conversationMedia"].includes(packet.action)&&!(packet.action==="media"&&["get","getBatch"].includes(packet.op));const session=cloud;if(write)activeWrites++;
 try{
  const payload={...packet,token:session.token};
  try{return await googleRequest(session.url,payload)}
  catch(e){if(!write||e.code!=="busy"||cloud!==session)throw e;await new Promise(r=>setTimeout(r,100));if(cloud!==session)throw e;return await googleRequest(session.url,payload)}
 }finally{if(write)activeWrites=Math.max(0,activeWrites-1)}}
let warmLoginSalt=null;
function prefetchLoginSalt(url,username){
 if(!isGoogleURL(url)||!/^[-a-z0-9._]{3,32}$/.test(username))return;
 if(warmLoginSalt?.url===url&&warmLoginSalt.username===username&&Date.now()-warmLoginSalt.at<30000)return;
 warmLoginSalt={url,username,at:Date.now(),promise:googleRequest(url,{action:"salt",username}).catch(()=>null)};
}
document.addEventListener("focusout",e=>{if(e.target.id==="login-user"&&location.hash!=="#setup")prefetchLoginSalt(embeddedWorkspace?.url,String(e.target.value).trim().toLowerCase())});
async function googleLogin(url,username,password,bootstrap="",expectedRole=""){
 let proof,warmed=false;
 if(bootstrap){proof=await googleProof(password)}else{
  const cached=warmLoginSalt;warmLoginSalt=null;
  let pre=cached?.url===url&&cached.username===username&&Date.now()-cached.at<30000?await cached.promise:null;
  warmed=!!pre;if(!pre)pre=await googleRequest(url,{action:"salt",username});proof=await googleProof(password,pre.salt)
 }
 const request=()=>googleRequest(url,{action:bootstrap?"activateWebsite":"login",username,withSync:true,...proof,...(bootstrap?{code:bootstrap}:{})});
 let res;
 try{res=await request()}catch(e){
  // A password reset can invalidate a pre-fetched salt; only retry with a changed salt.
  if(!warmed||e.code!=="denied")throw e;
  const fresh=await googleRequest(url,{action:"salt",username});if(fresh.salt===proof.salt)throw e;
  proof=await googleProof(password,fresh.salt);res=await request()
 }
 if(!res.token||!res.name||!res.role)throw Error("Invalid workspace login response");
 if(expectedRole && res.role!==expectedRole){try{await googleRequest(url,{action:"logout",token:res.token})}catch{}throw Error(expectedRole==="Admin"?"This is an employee account. Use Employee sign in.":"This is an admin account. Use Admin sign in.");}
 let prev=cloud;cloud={provider:"google",url,key:"",username:res.username,name:res.name,role:res.role,token:res.token,expires:res.expires,anonymous:false};
 try{await finishCloud(res.initialSync);toast(document.documentElement.dataset.workspaceMode==="local"?"Connected to local workspace":"Connected to Campus workspace")}catch(e){try{await googleRequest(url,{action:"logout",token:res.token})}catch{}cloud=prev;cloudHealthy=!!prev;throw e}
}

const usernameOK=u=>/^[a-z0-9][a-z0-9._-]{2,31}$/.test(u)&&!["admin","team","palak"].includes(u);
const passwordOK=p=>{let n=new TextEncoder().encode(p).length;return n>=8&&n<=64};
const memberEmail=u=>u+"@members.skoolco.invalid";
function inviteForm(preview=false){if(!isAdmin())throw Error("Only the workspace admin can create accounts.");if(!cloud&&!preview){connectionForm();toast("Connect the Google workspace before inviting someone on another PC.");return}modal(titlebar("Invite teammate")+`<div class="callout">${cloud?"Create an employee login. Privately share the username, password and workspace website link.":"Same-PC preview only. Connect the shared workspace to invite another computer."}</div><form id="invite-form"><div class="field"><label>Employee name</label><input name="name" required maxlength="45" placeholder="Pranav" autocomplete="off"></div><div class="field"><label>Username</label><input name="username" required minlength="3" maxlength="32" placeholder="pranav" autocomplete="off"></div><div class="field"><label>Password (8–64 characters)</label><div class="row"><input name="password" required minlength="8" maxlength="64" type="password" autocomplete="new-password"><button type="button" class="button small" data-act="generate-password">Generate</button></div></div><div class="field"><label>Workspace website link ${cloud?"":"(optional)"}</label><input name="download" type="url" ${cloud?"required":""} value="${esc(state.cloud.download||location.origin)}" placeholder="https://workspace.example.com"></div><p id="invite-error" class="error" role="alert"></p><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Create account</button></div></form>`,true)}
async function localPassword(password,salt=""){let raw=salt?Uint8Array.from(atob(salt),c=>c.charCodeAt(0)):crypto.getRandomValues(new Uint8Array(16));const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:raw,iterations:120000,hash:"SHA-256"},key,256);return {salt:btoa(String.fromCharCode(...raw)),hash:btoa(String.fromCharCode(...new Uint8Array(bits)))}}
async function accountAPI(payload){if(!cloud||!isAdmin())throw Error("Connect as the workspace admin first.");if(cloud.provider==="google"){let {action,password,...rest}=payload;const proof=password?await googleProof(password):{};return googleCall({action:"account",op:action,...rest,...proof})}await refreshSession();let r=await fetch(cloud.url+"/functions/v1/skool-accounts",{method:"POST",headers:{apikey:cloud.key,Authorization:"Bearer "+cloud.token,"Content-Type":"application/json"},body:JSON.stringify(payload)});let j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error(j.error||j.message||"Account service not configured. Deploy skool-accounts on your shared workspace.");return j}
async function refreshAccounts(){while(syncing)await new Promise(r=>setTimeout(r,60));if(cloud)await pull();else{localData();save()}render()}
async function generateInvitation(fd){if(!isAdmin())throw Error("Admin access required");let name=normalizeName(fd.get("name")),username=String(fd.get("username")).trim().toLowerCase(),password=String(fd.get("password")),download=String(fd.get("download")).trim();if(!validName(name)||name.toLowerCase()===ownerName.toLowerCase())throw Error("Enter a valid employee name.");if(!usernameOK(username))throw Error("Username must be 3–32 letters, numbers, dots, underscores or hyphens.");if(!passwordOK(password))throw Error("Choose a password of 8–64 bytes.");if(download&&!/^https:\/\//.test(download))throw Error("Use an HTTPS download link.");if(cloud&&!download)throw Error("Add the workspace website link.");
 if(cloud){await accountAPI({action:"create",name,username,password})}else{if(state.roster.some(n=>n.toLowerCase()===name.toLowerCase())||state.accounts.some(x=>x.username===username))throw Error("Name or username already exists.");let proof=await localPassword(password);state.accounts.push({name,username,...proof,active:true,removed:false});state.roster.push(name);state.profiles[name]={photo:"",mobile:""}}
 state.cloud.download=download;save();await refreshAccounts();
 inviteText=(cloud?"":"[LOCAL ACCOUNT PREVIEW · SAME PC ONLY]\n\n")+"Hey "+name+"! We invite you to Campus by Skool Co., where we can talk, assign tasks, share work links, and track progress together.\n\nOpen the workspace: "+(download||"[Workspace URL]")+"\n\nSign in on the website.\nUsername: "+username+"\nPassword: "+password+"\n\nPlease keep these credentials private. See you in the workspace!";
 modal(titlebar("Account created")+'<p class="muted">Copy and send privately. The password is only shown here now.</p><textarea readonly class="invite-text" id="invite-output">'+esc(inviteText)+'</textarea><div class="actions"><button class="button" data-act="close">Done</button><button class="button primary" data-act="copy-invite">Copy invitation</button></div>',true)}
async function copyInvitation(){const el=$("#invite-output");if(!el)return;if(window.nativeCopy){await window.nativeCopy(el.value);toast("Invitation copied");return;}try{await navigator.clipboard.writeText(el.value)}catch{el.select();if(!document.execCommand("copy")){toast("Select and copy the invitation text manually.");return}}toast("Invitation copied")}
function employeeWorkspaceURL(){return isGoogleURL(embeddedWorkspace?.url)?embeddedWorkspace.url:isGoogleURL(state.cloud.url)?state.cloud.url:""}
function adminWorkspaceURL(){return isGoogleURL(state.cloud.adminURL)?state.cloud.adminURL:employeeWorkspaceURL()}
function adminURLDue(){const confirmed=Number(state.cloud.adminConfirmedAt)||0;return !adminWorkspaceURL()||confirmed<=0||confirmed>Date.now()||Date.now()-confirmed>=adminConfirmInterval||state.cloud.adminConfirmedURL!==adminWorkspaceURL()}
function memberLoginPage(){
 started=false;document.body.classList.remove("chat-open","chat-page");toastBox.replaceChildren();
 const configured=isGoogleURL(embeddedWorkspace?.url);
 app.innerHTML='<main class="welcome-screen"><div class="onboard-shell"><section class="onboard-content"><div class="mobile-login-brand"><img src="logo.png" alt="Campus by Skool Co."><span>Campus by Skool Co.</span>'+themeToggle()+'</div><h1>Hello, superhuman!</h1><p class="muted">Sign in to your team workspace.</p><form id="member-login-form"><div class="field"><label for="login-user">Username</label><input id="login-user" name="username" required autocomplete="username" autocapitalize="none" placeholder="Your username"></div><div class="field"><label for="login-password">Password</label><div class="password-field"><input id="login-password" type="password" name="password" required autocomplete="current-password" placeholder="Your password"><button type="button" class="icon-btn" id="login-visibility" aria-label="Show password" title="Show password">Show</button></div></div><p id="member-error" class="error" role="alert"></p>'+(!configured?'<div class="callout login-unconfigured">The workspace server is unavailable. Contact your administrator.</div>':'')+'<button class="button primary wide" type="submit" '+(!configured?'disabled':'')+'>Sign in '+icon("arrow")+'</button></form></section></div></main>';applyPrefs()
 if(location.hash==='#setup'){
  const form=document.getElementById('member-login-form');
  app.querySelector('h1').textContent='Set your password';
  app.querySelector('.onboard-content .muted').textContent='Use the private setup code for your account.';
  form.querySelector('[name=password]').autocomplete='new-password';
  form.querySelector('[name=password]').placeholder='New password (12–64 bytes)';
  form.querySelector('button[type=submit]').textContent='Save and sign in';
  form.querySelector('#member-error').insertAdjacentHTML('beforebegin','<div class="field"><label for="private-code">One-time setup code</label><input id="private-code" name="setupCode" type="password" autocomplete="off" required></div>');
 }

}
function workspaceCodeForm(){throw Error("The website connection is managed by the hosting administrator.")}
async function memberSignIn(fd){
 const username=String(fd.get("username")).trim().toLowerCase(),password=String(fd.get("password"));
 if(!usernameOK(username)&&username!=="palak")throw Error("Enter your assigned username.");
 const url=embeddedWorkspace?.url;if(!isGoogleURL(url))throw Error("The workspace server is unavailable. Contact your administrator.");
 const code=String(fd.get("setupCode")||"").trim();
 if(location.hash==="#setup"&&(!/^[a-f0-9]{64}$/.test(code)||new TextEncoder().encode(password).length<12))throw Error("Enter your private code and a password of 12–64 bytes.");
 await googleLogin(url,username,password,code);
 if(code)history.replaceState(null,"",location.pathname);
}
function resetPasswordForm(username){if(!isAdmin())throw Error("Admin only");modal(titlebar("Reset password")+`<form id="reset-password-form" data-id="${esc(username)}"><div class="field"><label>New password</label><div class="row"><input name="password" minlength="8" maxlength="64" required type="password" autocomplete="new-password"><button type="button" class="button small" data-act="generate-password">Generate</button></div></div><p class="sub">The employee must sign in again using the new password.</p><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Reset password</button></div></form>`,true)}
async function changeAccount(action,username,password){if(!isAdmin())throw Error("Admin only");if(action==="reset"&&!passwordOK(password))throw Error("Choose a password of 8–64 bytes.");if(cloud){await accountAPI({action,username,...(password?{password}:{})})}else{let a=state.accounts.find(x=>x.username===username&&!x.removed);if(!a)throw Error("Account not found");if(action==="reset")Object.assign(a,await localPassword(password));else if(action==="resume")a.active=true;else{a.active=false;if(action==="remove")a.removed=true;}}await refreshAccounts();closeModal();render();if(action==="reset"){modal(titlebar("Password reset")+'<p>Share the new password privately with '+esc(username)+'.</p><textarea readonly class="invite-text" id="invite-output">'+esc("Username: "+username+"\nPassword: "+password)+'</textarea><div class="actions"><button class="button" data-act="close">Done</button><button class="button primary" data-act="copy-invite">Copy credentials</button></div>',true)}else toast(action==="promote"||action==="demote"?"Admin role updated":action==="resume"?"Access restored":action==="remove"?"Account removed":"Account suspended")}
async function forceMemberSignOut(){clearChatPrivate();calendarEntries=[];clearInterval(timer);cloud=null;cloudHealthy=false;employees=[];tasks=[];comments=[];messages=[];queries=[];notifications=[];if(window.nativeSaveSession)await window.nativeSaveSession("").catch(()=>{});closeModal();memberLoginPage();toast("Your account access has been revoked. Contact the administrator.")}
async function redeemInvitation(fd,mode){let name=normalizeName(fd.get("name")),mobile=String(fd.get("mobile")).trim(),input=String(fd.get("invite")).trim();
 if(!validName(name))throw Error("Enter your full name.");
 if(!/^[+\d][\d\s()-]{7,19}$/.test(mobile)||mobile.replace(/\D/g,"").length<8)throw Error("Enter a valid mobile number (not SMS verified).");
 if(mode==="admin"||mode==="existing"){if(input.replace(/\s/g,"")!=="12345")throw Error("Incorrect admin setup code. Enter 12345.");if(!["palak","palak chaurasia"].includes(name.toLowerCase()))throw Error("For the local admin, enter Palak or Palak Chaurasia.");if(mode==="existing"&&state.profiles[ownerName]?.mobile&&state.profiles[ownerName].mobile.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,"")!==mobile.replace(/\D/g,"").replace(/^91(?=\d{10}$)/,""))throw Error("Enter the mobile number used for your local admin account.");if(!state.roster.includes(ownerName))state.roster.unshift(ownerName);state.profiles[ownerName]={...state.profiles[ownerName],mobile,photo:joinPhoto||state.profiles[ownerName]?.photo||""};startLocal(ownerName);toast("Welcome, Palak");return}
 if(input==="12345")throw Error("That's the local admin setup code. Select Admin setup above.");
 let match=input.match(/(?:SKOOL|DEMO)-[A-Za-z0-9_-]+/);if(!match)throw Error("Enter a valid invitation code.");let code=match[0],info;try{info=b64decode(code.slice(code.indexOf("-")+1))}catch{throw Error("Invalid invitation code.")}if(info.v!==3||!validName(info.name)||info.name.toLowerCase()===ownerName.toLowerCase()||name.toLowerCase()!==info.name.toLowerCase())throw Error("Enter the exact name on your invitation.");
 if(code.startsWith("DEMO-")){let inv=state.invites.find(x=>x.token===info.token&&x.name===info.name&&!x.used&&x.expires>Date.now());if(!inv)throw Error("Invitation expired, already used, or created on another PC.");if(state.roster.some(n=>n.toLowerCase()===info.name.toLowerCase()))throw Error("This employee already joined.");inv.used=true;state.roster.push(info.name);state.profiles[info.name]={mobile,photo:joinPhoto};startLocal(info.name);toast("Welcome to the workspace, "+info.name);return}
 validateProject(info.url,info.key);
 let r=await fetch(info.url+"/auth/v1/signup",{method:"POST",headers:{apikey:info.key,"Content-Type":"application/json"},body:JSON.stringify({data:{}})}),j=await r.json();if(!r.ok||!j.access_token)throw Error(j.msg||j.message||"Could not start invitation account. Ask the admin to enable anonymous sign-ins.");
 let prior=cloud;cloud={url:info.url,key:info.key,email:"",token:j.access_token,refresh:j.refresh_token,expires:Date.now()+j.expires_in*1000,name:info.name,anonymous:true};try{await api("rpc/redeem_office_invite","POST",{p_token:info.token,p_name:info.name,p_mobile:mobile,p_photo:joinPhoto});ownMobile=mobile;state.cloud={...state.cloud,url:info.url,key:info.key};await finishCloud();toast("Welcome to the team, "+info.name)}catch(e){cloud=prior;throw e}}
async function storeSession(){if(window.nativeSaveSession&&cloud){try{await window.nativeSaveSession(JSON.stringify(cloud))}catch{toast("Could not securely remember login.")}}}
async function refreshSession(){if(!cloud)throw Error("Not connected");if(cloud.provider==="google"){if(Date.now()>cloud.expires){let e=Error("Session expired. Sign in again.");e.code="unauthorized";throw e}return}if(Date.now()<=cloud.expires-30000)return;if(!refreshing){let cur=cloud;refreshing=(async()=>{let r=await fetch(cur.url+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{apikey:cur.key,"Content-Type":"application/json"},body:JSON.stringify({refresh_token:cur.refresh})});if(!r.ok)throw Error("Session expired. Ask your admin to restore access.");let j=await r.json();if(cloud!==cur)throw Error("Session changed");cur.token=j.access_token;cur.refresh=j.refresh_token;cur.expires=Date.now()+j.expires_in*1000;await storeSession()})().finally(()=>refreshing=null)}await refreshing}
async function finishCloud(initialSync=null){clearChatPrivate();notifications=[];calendarEntries=[];seenIDs.clear();queries=[];apiVersion=5;googleRevision=null;chatWith="Team";await pull(true,initialSync);if(cloud.provider!=="google"){try{let personal=await api("private_profiles","GET",null,"select=mobile");ownMobile=personal[0]?.mobile||""}catch{ownMobile=""}}state.cloud={...state.cloud,url:cloud.url,key:cloud.key||"",provider:cloud.provider||"supabase"};await save();await storeSession();clearInterval(timer);timer=setInterval(workspacePollTick,125);started=true;page="Home";lastRenderedPage="";closeModal();render();checkBirthdays();if(pendingNotificationRoute){let route=pendingNotificationRoute;pendingNotificationRoute=null;openRoute(route)}}
function workspacePollInterval(hidden,healthy,notificationsEnabled,currentPage,provider){
 if(!healthy)return 8000;
 if(provider!=="google")return 5000;
 if(hidden)return notificationsEnabled?1000:45000;
 return currentPage==="Chat"?500:750;
}
function workspacePollTick(){
 if(!started||!cloud||syncing||historyLoading||activeWrites)return;
 const interval=workspacePollInterval(document.hidden,cloudHealthy,state.prefs.notifications,page,cloud.provider);
 if(Date.now()-lastSyncAttempt>=interval)pull();
}
let refreshing=null;
async function restoreCloud(){if(!window.nativeLoadSession)return false;try{let raw=await window.nativeLoadSession();if(!raw)return false;let {initialSync,...stored}=JSON.parse(raw);validateProject(stored.url,stored.key||"");cloud=stored;if(isGoogleURL(stored.url))cloud.provider="google";state.cloud={...state.cloud,url:cloud.url,key:cloud.key||"",provider:cloud.provider||"supabase"};await save();await refreshSession();await finishCloud(initialSync);return true}catch{cloud=null;cloudHealthy=false;return false}}

function notificationRowsHTML(){return notifications.length?notifications.map(n=>'<button class="notification notification-entry" data-act="notification-open" data-val="'+esc(n.id)+'">'+(n.sender&&n.sender!=="Team"?avatar(n.sender):'<img src="logo.png" alt="Campus by Skool Co.">')+'<div><b>'+esc(n.title)+'</b><p>'+esc(n.body)+'</p><small>'+formatDate(n.created_at)+' · '+formatTime(n.created_at)+'</small></div>'+icon("arrow")+'</button>').join(""):'<div class="blank">You’re all caught up.</div>'}
function showNotifications(){modal(titlebar("Notifications")+'<div id="notification-rows">'+notificationRowsHTML()+'</div><div class="actions"><button class="button" data-act="clear-notifications">Clear all</button></div>',true)}
function pruneReadMessageNotifications(ids){const read=new Set(ids);if(!read.size)return;const matches=n=>n.route?.type==="chat"&&read.has(n.route.messageId);const before=notifications.length;notifications=notifications.filter(n=>!matches(n));if(!cloud&&before!==notifications.length){state.notifications=state.notifications.filter(n=>!matches(n));save()}for(const el of [...toastBox.children])if(read.has(el.dataset.messageId))el.remove();for(const id of read)window.nativeDismissNotification?.(id);if(before!==notifications.length){refreshNotificationBadge();const rows=$("#notification-rows");if(rows)updateHTML(rows,notificationRowsHTML())}}
async function api(table,method="GET",payload=null,filter=""){if(!cloud)throw Error("Not connected");await refreshSession();
 let r=await fetch(cloud.url+"/rest/v1/"+table+(filter?"?"+filter:""),{method,headers:{apikey:cloud.key,Authorization:"Bearer "+cloud.token,"Content-Type":"application/json",Prefer:"return=representation"},...(payload?{body:JSON.stringify(payload)}:{})});if(!r.ok){let e=await r.json().catch(()=>({}));throw Error(e.message||"Database error "+r.status)}return r.status===204?[]:r.json()}
let lastSyncAttempt=0,fastEpoch=0,syncTicket="";
let syncFailureCount=0,syncFailureSince=0,syncWarningAt=0;
function resetSyncHealth(){syncFailureCount=0;syncFailureSince=0;syncWarningAt=0}
function syncSucceeded(){cloudHealthy=true;syncFailureCount=0;syncFailureSince=0}
function syncFailed(error){
 const time=Date.now(),wasHealthy=cloudHealthy;
 cloudHealthy=false;
 if(!syncFailureCount)syncFailureSince=time;
 syncFailureCount++;
 if(syncFailureCount>=3&&time-syncFailureSince>=12000&&(!syncWarningAt||time-syncWarningAt>=120000)){
  syncWarningAt=time;toast("Cloud connection interrupted. Retrying…");
 }
 if(wasHealthy&&started&&!activeModal)render();
 console.debug("Campus sync retry",error?.code||error?.name||"error");
}
const fastLocks=new Map();
async function pull(initial=false,initialSync=null,force=false){if(!cloud||syncing||historyLoading||activeWrites&&!initial)return;syncing=true;lastSyncAttempt=Date.now();const epoch=fastEpoch,current=cloud;try{
 let p,t,c,m,q=[],cal=[];if(cloud.provider==="google"){await refreshSession();const periodic=Date.now()-lastFullSync>120000;let j=initialSync||await googleCall({action:"sync",revision:initial||periodic||force?null:googleRevision,syncTicket:initial||periodic||force?"":syncTicket,snapshot:initial||force?"":syncSnapshot,historyIDs:[...historyIDs],delta:2,clientVersion:8,featureVersion:10,attendanceDay:campus.attendanceDay||campus.teamAttendance?.today||istDay(Date.now()),channel:page==="Chat"?chatWith:""});if(cloud!==current||epoch!==fastEpoch)return;syncTicket=j.syncTicket||"";if(!j.unchanged){try{j=assembleSnapshot(j);lastFullSync=Date.now()}catch(e){syncSnapshot="";syncBaseline=null;googleRevision=null;throw e}}const onlineBefore=cloudHealthy;const prevVersion=apiVersion;apiVersion=j.apiVersion||5;if(!j.unchanged){const self=j.profiles?.find(x=>x.name===cloud.name);if(self&&self.role!==cloud.role){cloud.role=self.role;renderedIdentity="";attendanceCache.clear();attendanceLoading.clear();attendancePerson="";}campus=j.campus||{};brands=j.brands||[];scheduled=j.scheduled||[];remoteOlder=j.older||{};}if(!j.probe){presence=j.presence||{};updatePresence();refreshMemberProfile();typingNames=Array.isArray(j.typing)?j.typing:[];updateTyping()}if(j.unchanged){syncSucceeded();checkBirthdays();if(supportsV10())queueReceipts();checkDueReminders();if(started&&(!onlineBefore||prevVersion!==apiVersion))render();return}googleRevision=j.revision;[p,t,c,m]=[j.profiles,j.tasks,j.comments,j.messages];q=Array.isArray(j.queries)?j.queries:[];cal=Array.isArray(j.calendar)?j.calendar:[];deletedChats=new Set(j.deletedChats||[]);hiddenChats=new Set((j.hiddenChats||[]).filter(n=>!deletedChats.has(n)));groups=Array.isArray(j.groups)?j.groups:[];stars=new Set(Array.isArray(j.stars)?j.stars:[]);calendarRules=Array.isArray(j.calendarRules)?j.calendarRules:[];ownMobile=j.mobile||"";if(![p,t,c,m].every(Array.isArray))throw Error("Invalid sync response")}else{[p,t,c,m]=await Promise.all([api("profiles","GET",null,"select=name,role,photo,username,active,removed"),api("tasks","GET",null,"select=*&order=created_at.desc"),api("task_comments","GET",null,"select=*&order=created_at.asc"),api("messages","GET",null,"select=*&order=created_at.desc&limit=1000")]);}
 if(!cloud)return;cloudProfiles=p;let mapped=p.filter(x=>x.active!==false&&!x.removed).map(x=>({...makeMember(x.name,x.photo),...x}));if(!mapped.find(x=>x.name===cloud.name)){if(!initial&&cloud.username){await forceMemberSignOut();return}throw Error("This account is not an approved workspace member.");}let oldTasks=tasks;const oldTaskById=new Map(oldTasks.map(t=>[t.id,t]));const incoming=m.filter(x=>x.sender!==me()&&!x.deleted&&!seenIDs.has(x.id)&&!(x.seen_by||[]).includes(me())&&!receiptPending.has(x.id));let newTasks=t.filter(x=>x.assignees.includes(me())&&!oldTaskById.get(x.id)?.assignees.includes(me())&&x.created_by!==me());let changed=t.filter(x=>{let old=oldTaskById.get(x.id);return old&&old.status!==x.status&&!approvalChanged(old.approval,x.approval)&&(x.created_by===me()||x.assignees.includes(me()))});
 const oldQueries=queries,oldCal=calendarEntries;const different=true;employees=mapped;refreshMemberProfile();tasks=t;comments=c;messages=m;const readIDs=m.filter(x=>x.deleted||(x.seen_by||[]).includes(me())).map(x=>x.id);for(const id of readIDs)receiptPending.delete(id);for(const id of receiptPending)if(!m.some(x=>x.id===id))receiptPending.delete(id);pruneReadMessageNotifications(readIDs);refreshChecklist();refreshQueryTasks();queries=q;calendarEntries=cal;for(const entry of m)outbox.delete(entry.id);if(mediaCache.size){const accessible=new Set([...tasks,...comments,...messages,...[...outbox.values()].map(x=>x.row),...queries,...queries.flatMap(q=>q.events||[])].flatMap(attachmentsOf).concat(brands.flatMap(b=>[...(b.logos||[]),...(b.fields||[]).map(f=>f.asset).filter(Boolean)])).map(a=>a.id));for(const [id,cached] of mediaCache)if(!accessible.has(id)){URL.revokeObjectURL(cached.url);mediaCache.delete(id)}}const wasOnline=cloudHealthy;
 for(const x of m)seenIDs.add(x.id);if(!initial){for(const event of cal){let prev=oldCal.find(x=>x.id===event.id);if(event.kind==="leave"&&!prev&&event.author!==me()&&isAdmin()&&event.status==="Pending")notify("New leave request",event.author+" · "+formatDate(event.start),{type:"calendar",id:event.id},event.author);else if(event.kind==="leave"&&prev&&prev.status!==event.status&&event.author===me()&&event.updated_by!==me())notify("Leave "+event.status.toLowerCase(),formatDate(event.start),{type:"calendar",id:event.id});}for(const item of q){const previous=oldQueries.find(x=>x.id===item.id),last=item.events?.at(-1);if((!previous&&item.author!==me()&&isAdmin())||(previous&&item.updated_at!==previous.updated_at&&last?.author!==me()))notify(previous?"Query updated":"New task query",item.task_title,{type:"query",id:item.id},last?.author||item.author)}incoming.forEach(x=>notify(groupFor(x.recipient)?groupFor(x.recipient).name+" · "+x.sender:"Message from "+x.sender,(x.body||x.attachment?.name||"Attachment").slice(0,160),{type:"chat",channel:messageChannel(x),messageId:x.id},x.sender));newTasks.forEach(x=>notify("New assigned task",x.title,{type:"task",id:x.id},x.created_by));changed.forEach(x=>notify("Task updated",x.title+" · "+statusLabel(x.status),{type:"task",id:x.id}));for(const x of t){const prev=oldTaskById.get(x.id);if(prev&&(prev.due||null)!==(x.due||null)&&x.deadlineBy!==me()&&(isAdmin()||x.assignees.includes(me())||x.created_by===me()))notify("Deadline changed",x.title+" · "+formatDate(x.due),{type:"task",id:x.id},x.deadlineBy||"")}}
 approvalNotifications(oldTasks,t,initial);checkBirthdays();if(supportsV10()&&(!started||page!=="Chat"||activeModal))queueReceipts();checkDueReminders();syncSucceeded();
 if(started&&(different||!wasOnline)){if(activeModal)refreshAfterModal=true;else {render();if(page==="Chat")queueReceipts()}}
 }catch(e){if(initial)throw e;if(cloud!==current||epoch!==fastEpoch)return;if(e.code==="unauthorized"&&cloud?.provider==="google"){await forceMemberSignOut();return}syncTicket="";syncSnapshot="";syncBaseline=null;googleRevision=null;syncFailed(e)}finally{syncing=false}}
async function connect(form){let fd=new FormData(form),url=String(fd.get("url")).trim().replace(/\/$/,""),password=String(fd.get("password")),code=String(fd.get("bootstrap")||"").trim();
 if(!isGoogleURL(url))throw Error("Use the deployed Google web app URL ending in /exec.");if(!passwordOK(password))throw Error("Use a strong Campus by Skool Co. password, at least 8 characters. Not your Gmail password.");await googleLogin(url,"palak",password,code,"Admin");state.cloud.adminURL=url;state.cloud.adminConfirmedURL=url;state.cloud.adminConfirmedAt=Date.now();await save()}

// Optimistic operations update just their affected record, never the complete workspace.
function putLocalTask(id,value){
 const i=tasks.findIndex(t=>t.id===id);
 tasks=value?(i<0?[value,...tasks]:tasks.map(t=>t.id===id?value:t)):tasks.filter(t=>t.id!==id);
}
function putLocalMessage(id,value){
 const i=messages.findIndex(m=>m.id===id);
 messages=value?(i<0?[value,...messages].sort((a,b)=>b.created_at.localeCompare(a.created_at)):messages.map(m=>m.id===id?value:m)):messages.filter(m=>m.id!==id);
}
function redrawFast(){if(!started)return;if(page==="Chat")refreshChat(false);else render();refreshChecklist();refreshQueryTasks()}
async function fastTransaction(key,apply,request,accept,rollback){
 const session=cloud;if(!session||session.provider!=="google")throw Error("Connect to Campus first");
 if(fastLocks.has(key))throw Error("This item is still saving. Try again in a moment.");
 const lock={};fastLocks.set(key,lock);fastEpoch++;activeWrites++;
 let applied=false;
 try{
  applied=true;apply();redrawFast();
  const result=await request();if(cloud!==session)throw Error("Session changed before confirmation");
  if(accept)accept(result);return result;
 }catch(error){if(cloud===session&&applied)rollback();throw error}
 finally{
  if(fastLocks.get(key)===lock)fastLocks.delete(key);
  activeWrites=Math.max(0,activeWrites-1);
  if(cloud===session){redrawFast();scheduleSendSync()}
 }
}
function taskPreview(before,row,id){
 const merged={...before,...row,id};
 const group=groups.find(g=>g.id===merged.groupId);
 if(group){
  const direct=row.assignees||before?.direct||merged.assignees||[];
  merged.direct=direct;merged.groupName=group.name;merged.assignees=[...new Set([...direct,...group.members])];
 }else if(!merged.groupId){delete merged.direct;delete merged.groupName}
 return merged
}
async function showTaskSaving(id,work){
 const promise=work();taskDetail(id);
 const panel=$(".revision-checklist");
 const same=()=>panel?.isConnected&&panel.dataset.task===id;
 try{const result=await promise;if(same())taskDetail(id);return result}
 catch(e){if(same())taskDetail(id);throw e}
}
async function saveTaskFormFast(form,save){
 const session=cloud,backdrop=form.closest(".modal-backdrop");
 if(session?.provider!=="google"||!backdrop||!form.isConnected){await save();if(form.isConnected)closeModal();return}
 const pending=save();closeModal();render();
 try{await pending}
 catch(error){if(cloud===session&&!activeModal){overlay.appendChild(backdrop);activeModal=true;const button=form.querySelector('button:not([type="button"])');if(button){button.disabled=false;button.removeAttribute("aria-busy")}}throw error}
}
async function fastTaskMutation(method,row,id){
 id=id||row?.id;const before=tasks.find(t=>t.id===id);
 if(method!=="POST"&&!before)throw Error("Task no longer exists");
 const optimistic=method==="DELETE"?null:taskPreview(before||{},row||{},id);
 return fastTransaction("task:"+id,()=>putLocalTask(id,optimistic),
  ()=>googleCall({action:"mutate",table:"tasks",method,row,id}),
  result=>{if(method==="DELETE"){comments=comments.filter(c=>c.task_id!==id)}else if(result.task)putLocalTask(id,result.task)},
  ()=>putLocalTask(id,before||null));
}
async function fastMessageAction(packet){
 const id=packet.id,before=messages.find(m=>m.id===id);if(!before)throw Error("Message unavailable");
 const hadStar=stars.has(id);let next={...before};
 if(packet.action==="deleteForMe")next=null;
 else if(packet.action==="reaction")next.reactions=[...(before.reactions||[]).filter(r=>r.by!==me()),...(packet.active?[{by:me(),emoji:packet.emoji}]:[])];
 else if(packet.op==="delete"){next={...next,deleted:true,body:"",pinned:false};for(const k of ["attachment","attachments","reactions","task_id","feedback"])delete next[k]}
 else if(packet.op==="edit"){next.body=packet.body;next.edited_at=now()}
 else if(packet.op==="pin")next.pinned=!!packet.active;
 return fastTransaction("message:"+id,()=>{
  if(packet.op==="star"){if(packet.active)stars.add(id);else stars.delete(id)}else putLocalMessage(id,next);
  if(next===null||next.deleted){if(replyTo===id)replyTo=""}
 },()=>googleCall(packet),null,()=>{putLocalMessage(id,before);if(hadStar)stars.add(id);else stars.delete(id)})
}
async function mutate(table,method,row,id){if(cloud){if(cloud.provider==="google"){if(table==="tasks")return fastTaskMutation(method,row,id);await googleCall({action:"mutate",table,method,row,id});while(syncing)await new Promise(r=>setTimeout(r,60));await pull();return}let result=await api(table,method,row,id?"id=eq."+encodeURIComponent(id):"");if((method==="PATCH"||method==="DELETE")&&!result.length)throw Error("You do not have permission to modify this item.");while(syncing)await new Promise(r=>setTimeout(r,60));await pull();return}
 let key={tasks:"tasks",task_comments:"comments",messages:"messages"}[table],list=state[key],before=id?list.find(x=>x.id===id):null;
 if(table==="messages"&&method==="POST")queueLocal("Message from "+row.sender,row.body.slice(0,160),{type:"chat",channel:row.recipient==="Team"?"Team":row.sender},row.sender,row.recipient==="Team"?state.roster:[row.recipient]);
 if(table==="tasks"&&method==="POST")queueLocal("New assigned task",row.title,{type:"task",id:row.id},row.created_by,row.assignees);
 if(table==="tasks"&&method==="PATCH"&&before){if(row.assignees)queueLocal("New assigned task",before.title,{type:"task",id:before.id},me(),row.assignees.filter(n=>!before.assignees.includes(n)));if(row.status&&row.status!==before.status)queueLocal("Task updated",before.title+" · "+statusLabel(row.status),{type:"task",id:before.id},me(),[before.created_by,...before.assignees])}
 if(method==="POST")list.unshift(row);else if(method==="PATCH"){let i=list.findIndex(x=>x.id===id);if(i>=0)list[i]={...list[i],...row}}else if(method==="DELETE"){state[key]=list.filter(x=>x.id!==id);if(table==="tasks")state.comments=state.comments.filter(c=>c.task_id!==id)}localData();save()}
function rerender(){if(started)render()}
// V0.9: shared, lightweight chat and task UI.
const supportsV09=()=>apiVersion>=9&&cloud?.provider==="google";
const batchFiles=new WeakMap(),batchLimit=1024*1024*1024;
const reactionEmoji=["👍","❤️","🔥","😂","✅","👀","🎉","🙏","😮","😢"];
let presence={},batchTail=Promise.resolve();
function attachmentsOf(m){return Array.isArray(m?.attachments)&&m.attachments.length?m.attachments:m?.attachment?[m.attachment]:[]}
function attachmentNames(m){return attachmentsOf(m).map(a=>a.name).join(", ")}
function presenceOf(n){return supportsV09()?(presence[n]||"Offline"):""}
function presenceDot(n){const s=presenceOf(n);return s?'<i class="presence-dot" data-presence-name="'+esc(n)+'" data-presence="'+esc(s)+'" title="'+esc(s)+'" aria-label="'+esc(s)+'"></i>':""}
function updatePresence(){document.querySelectorAll("[data-presence-name]").forEach(el=>{const s=presenceOf(el.dataset.presenceName);el.dataset.presence=s;el.title=s;el.setAttribute("aria-label",s)});}
function taskFocusLabel(t){return t.focus?'<span class="first-priority">⚑ Work on this first</span>':""}
function taskOrder(list){return [...list].sort((a,b)=>Number(!!b.focus&&b.status!=="Done")-Number(!!a.focus&&a.status!=="Done"))}
let approvalReminderPoll=null;
function checkApprovalDeadlineReminders(){
 if(!cloud||!supportsV09()||!isAdmin()||!state.prefs.notifications){approvalReminderPoll=null;return}
 const today=istDay(Date.now()),due=tasks.filter(t=>t.status!=="Done"&&t.approval?.status==="Pending"&&t.due&&t.due<=today);
 if(!due.length){approvalReminderPoll=null;return}
 const session=cloud,key=JSON.stringify(due.map(t=>[t.id,t.approval.event_id||t.approval.at,t.due]).sort());
 if(!approvalReminderPoll||approvalReminderPoll.session!==session||approvalReminderPoll.key!==key)approvalReminderPoll={session,key,nextAt:0,busy:false};
 const pending=approvalReminderPoll;
 if(pending.busy||Date.now()<pending.nextAt)return;
 pending.busy=true;pending.nextAt=Date.now()+60000;
 googleCall({action:"approvalDeadlineReminders"}).then(r=>{
  if(cloud!==session||!isAdmin()||!state.prefs.notifications)return;
  if(Number.isFinite(r.nextAt))pending.nextAt=Math.max(Date.now()+1000,r.nextAt);
  for(const n of r.reminders||[]){
   const t=tasks.find(x=>x.id===n.id);
   if(t?.approval?.status==="Pending"&&t.status!=="Done"&&t.due===n.due&&(t.approval.event_id||t.approval.at)===n.event&&t.due<=istDay(Date.now()))notify("Approval still pending",t.title+" — deadline "+(t.due===istDay(Date.now())?"today":"passed")+". Please review the work.",{type:"task",id:t.id},n.by);
  }
 }).catch(()=>{}).finally(()=>{pending.busy=false});
}
function checkDueReminders(){
 checkApprovalDeadlineReminders();
 if(!supportsV09()||!state.prefs.notifications)return;
 const date=addDays(0),key=cloud.username+":"+date;let saved=state.dueReminders||{};
 let seen=new Set(saved[key]||[]),changed=false;for(const t of tasks.filter(t=>t.assignees.includes(me())&&t.status!=="Done"&&t.due&&t.due<=date)){
  if(seen.has(t.id))continue;seen.add(t.id);changed=true;notify(t.due===date?"Task due today":"Overdue task",t.title,{type:"task",id:t.id});
 }
 if(changed){state.dueReminders={[key]:[...seen]};save();if(started&&!activeModal)render();}
}
function approvalChanged(previous,current){
 return !!current&&(current.status!==previous?.status||(current.event_id||current.at)!==(previous?.event_id||previous?.at));
}
const noticeMemory=new Set();
function onceNotice(key){
 if(noticeMemory.has(key))return false;
 try{if(localStorage.getItem(key))return false;localStorage.setItem(key,"1")}catch{}
 noticeMemory.add(key);return true;
}
function approvalNotice(t,kind){
 const a=t.approval;if(!a)return false;
 const key="campus-approval-v116:"+encodeURIComponent(cloud?.username||me())+":"+t.id+":"+kind+":"+(a.event_id||a.at||a.decided_at);
 if(!onceNotice(key))return false;
 const title=kind==="sent"?"Approval request sent":kind==="review"?"New approval request":"Work "+a.status.toLowerCase();
 notify(title,t.title,{type:"task",id:t.id},kind==="result"?a.decided_by:a.by);
 if(kind==="sent"&&!state.prefs.notifications)toast(title);
 return true;
}
function approvalNotifications(oldTasks,newTasks,initial=false){
 if(!supportsV09())return;
 const prev=new Map(oldTasks.map(t=>[t.id,t.approval]));
 for(const t of newTasks){
  const a=t.approval,p=prev.get(t.id);if(!approvalChanged(p,a))continue;
  if(a.status==="Pending"){
   if(a.by===me()){if(!initial)approvalNotice(t,"sent")}
   else if(isAdmin())approvalNotice(t,"review");
  }else if(!initial&&a.by===me()&&a.decided_by!==me()&&["Approved","Rejected","Changes requested"].includes(a.status))approvalNotice(t,"result");
 }
}
function taskWorkflowHTML(t){
 if(!supportsV09())return "";
 const a=t.approval,allowed=canUpdate(t),pending=a?.status==="Pending";
 return '<section class="workflow"><div class="between"><b>Approval</b>'+taskFocusLabel(t)+'</div>'+
 (a?'<div class="approval-state" data-approval="'+esc(a.status)+'"><b>'+esc(a.status)+'</b><small>'+esc(a.by)+(a.decided_by?' · reviewed by '+esc(a.decided_by):' · submitted '+formatDate(a.at))+'</small></div>':"")+
 '<div class="row wrap">'+(allowed&&t.status!=="Done"&&!pending?'<button class="button primary small" data-act="task-submit" data-val="'+t.id+'">Submit for approval</button>':"")+
 (pending&&allowed?'<button class="button small" data-act="task-withdraw" data-val="'+esc(t.id)+'">Withdraw approval request</button>':"")+
 (pending&&allowed&&isAdmin()?['approve','changes','reject'].map(op=>'<button class="button '+(op==="approve"?"primary":op==="reject"?"danger":"")+' small" data-act="task-decision" data-val="'+t.id+'" data-operation="'+op+'">'+({approve:"Approve",changes:"Request changes",reject:"Reject"}[op])+'</button>').join(""):"")+
 '<button class="button small" data-act="task-menu" data-val="'+t.id+'">Task actions '+icon("more")+'</button></div>'+
 ((t.history||[]).length?'<details class="task-history"><summary>Recent activity</summary>'+t.history.slice().reverse().map(x=>'<div><small>'+esc(x.by)+' · '+formatDate(x.at)+'</small><p>'+esc(x.action)+'</p></div>').join("")+'</details>':"")+'</section>';
}
function taskActionMenu(id){
 const t=tasks.find(x=>x.id===id);if(!t)return;
 const btn=(act,label,extra="")=>'<button class="button" data-act="'+act+'" data-val="'+esc(id)+'" '+extra+'>'+label+'</button>';
 modal(titlebar(t.title)+'<div class="message-action-list">'+btn("task","Open task")+btn("task-share","Share in chat")+(canUpdate(t)?(t.status!=="Done"&&t.approval?.status!=="Pending"?btn("task-submit","Submit finished work for approval")+btn("task-focus",t.focus?"Remove first priority":"Work on this first"):t.status==="Done"?btn("complete","Reopen task"):"")+(canManage(t)?btn("task-transfer","Transfer task")+btn("task-duplicate","Duplicate task"):"")+btn("task","Change status / work link"):"")+'</div>',true);
}
function taskSubmitForm(id,op="submit"){
 const t=tasks.find(x=>x.id===id);if(!canUpdate(t)||op!=="submit"&&!isAdmin())throw Error("Admin approval required");
 const title=({submit:"Submit work for approval",approve:"Approve completed work",changes:"Request changes",reject:"Reject submission"})[op];
 modal(titlebar(title)+'<p class="sub">'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</p><form id="task-approval-form" data-id="'+esc(id)+'" data-operation="'+op+'">'+(op==="submit"?'<div class="field"><label>Work / Drive link</label><input name="link" type="url" value="'+esc(t.link||"")+'" placeholder="https://…"></div>':"")+'<div class="field"><label>'+ (op==="submit"?"Submission notes":op==="approve"?"Approval note (optional)":"Revision items (one per line)")+'</label><textarea name="comment" maxlength="2000"></textarea></div>'+(op==="submit"?mediaPicker():"")+'<div class="actions"><button type="button" class="button" data-act="task" data-val="'+esc(id)+'">Back</button><button class="button '+(op==="reject"?"danger":"primary")+'">'+esc(title)+'</button></div></form>',true)
}
function taskTransferForm(id){const t=tasks.find(x=>x.id===id);if(!t||!canManage(t))throw Error("Task transfer is not permitted");modal(titlebar("Transfer task")+'<p class="sub">'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</p><form id="task-transfer-form" data-id="'+esc(id)+'"><div class="assigns">'+taskPeople().map(p=>'<label class="assign"><input type="checkbox" name="assignee" value="'+esc(p.name)+'" '+(t.assignees.includes(p.name)?"checked":"")+'>'+avatar(p.name,"mini",false)+esc(p.name)+'</label>').join("")+'</div><div class="actions"><button type="button" class="button" data-act="task" data-val="'+esc(id)+'">Cancel</button><button class="button primary">Transfer</button></div></form>',true)}
function taskShareForm(id){const t=tasks.find(x=>x.id===id);if(!t)throw Error("Task unavailable");modal(titlebar("Share task in chat")+'<p>'+esc(t.title+((t.groupName||t.sharedGroup)?" · "+(t.groupName||t.sharedGroup):""))+'</p><form id="task-share-form" data-id="'+esc(id)+'"><div class="field"><label>Conversation</label><select name="recipient">'+channels().map(n=>'<option value="'+esc(n)+'">'+esc(channelName(n))+'</option>').join("")+'</select></div><div class="actions"><button class="button primary">Share task</button></div></form>',true)}
function reactionHTML(m){
 if(!supportsV09()||m.deleted||m.delivery||!m.reactions?.length)return "";
 const groups=new Map();for(const r of m.reactions||[]){const g=groups.get(r.emoji)||[];g.push(r.by);groups.set(r.emoji,g)}
 return '<div class="reaction-bar">'+[...groups].map(([emoji,who])=>'<button type="button" class="reaction '+(who.includes(me())?"mine":"")+'" data-act="message-reaction" data-val="'+esc(m.id)+'" data-emoji="'+esc(emoji)+'" title="'+esc(who.join(", "))+'">'+emoji+' '+who.length+'</button>').join("")+'</div>';
}
function reactionMenu(id){modal(titlebar("React to message")+'<div class="emoji-grid">'+reactionEmoji.map(e=>'<button type="button" class="button emoji-button" data-act="message-reaction" data-val="'+esc(id)+'" data-emoji="'+e+'">'+e+'</button>').join("")+'</div>',true)}
const composerEmoji=[...reactionEmoji,"😀","😊","😍","🤣","🤔","😅","😉","😎","👏","💯","💚","✨","🚀","📌","📎","⚡","🙌","🤝","💪","🥳","😴","❌","⏳","🕒","📅","🎨","🎬","💻","📁","📷","🎥","⭐","💬","🙋","☕"];
const emojiCategories=[["Recent","🕘"],["Smileys & Emotion","😀"],["People & Body","👋"],["Animals & Nature","🐻"],["Food & Drink","🍔"],["Travel & Places","🚗"],["Activities","⚽"],["Objects","💡"],["Symbols","❤️"],["Flags","🏳️"],["Component","🏻"]];
const emojiTones=["🏻","🏼","🏽","🏾","🏿"];
const emojiPickerState={category:"Smileys & Emotion",tone:"base",search:"",data:null,loading:null,recent:null};
function recentEmojis(){
 if(!emojiPickerState.recent){try{const rows=JSON.parse(localStorage.getItem("campus-recent-emojis")||"[]");emojiPickerState.recent=Array.isArray(rows)?rows.filter(x=>typeof x==="string"&&x.length<=64).slice(0,48):[]}catch{emojiPickerState.recent=[]}}
 return emojiPickerState.recent;
}
function rememberEmoji(e){emojiPickerState.recent=[e,...recentEmojis().filter(x=>x!==e)].slice(0,48);try{localStorage.setItem("campus-recent-emojis",JSON.stringify(emojiPickerState.recent))}catch{}}
function emojiRows(data,category,search,tone,recent){
 const all=Object.values(data||{}).flat(),q=search.trim().toLowerCase();
 let rows=category==="Recent"&&!q?recent.map(e=>all.find(row=>row[0]===e)||[e,e]):q?all.filter(([e,name])=>e.includes(q)||q.split(/\s+/).every(word=>name.toLowerCase().includes(word))):data?.[category]||[];
 if(!q&&category!=="Recent"&&category!=="Component"&&tone!=="all")rows=rows.filter(([e])=>!emojiTones.some(t=>e.includes(t))||tone!=="base"&&e.includes(tone));
 return rows;
}
function ensureEmojiData(){
 if(emojiPickerState.data)return Promise.resolve(emojiPickerState.data);
 if(!emojiPickerState.loading)emojiPickerState.loading=fetch("emoji-data.json?v=campus119",{cache:"force-cache"}).then(r=>{if(!r.ok)throw Error("Emoji data unavailable");return r.json()}).then(d=>{emojiPickerState.data=d.groups;return d.groups}).finally(()=>emojiPickerState.loading=null);
 return emojiPickerState.loading;
}
function refreshEmojiGrid(){
 const panel=$("#emoji-picker");if(!panel||panel.hidden)return;
 const {data,category,tone,search}=emojiPickerState,grid=panel.querySelector(".emoji-picker-items");if(!grid)return;
 const rows=data?emojiRows(data,category,search,tone,recentEmojis()):composerEmoji.map(e=>[e,e]);
 grid.innerHTML=rows.length?rows.map(([e,name])=>'<button type="button" class="emoji-button" data-act="emoji-insert" data-val="'+esc(e)+'" title="'+esc(name)+'" aria-label="'+esc(name)+'">'+esc(e)+'</button>').join(""):'<div class="sub emoji-empty">No emojis found</div>';
 panel.querySelectorAll("[data-emoji-category]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.emojiCategory===category)));
 grid.scrollTop=0;
}
function emojiMenu(){
 const panel=$("#emoji-picker");if(!panel)return;panel.hidden=!panel.hidden;if(panel.hidden)return;
 emojiPickerState.search="";emojiPickerState.category=recentEmojis().length?"Recent":"Smileys & Emotion";
 panel.innerHTML='<div class="emoji-picker-header"><input type="search" class="emoji-search" aria-label="Search emojis" placeholder="Search emojis"><button type="button" class="icon-btn" data-emoji-close aria-label="Close emoji picker">×</button></div><div class="emoji-categories">'+emojiCategories.map(([name,e])=>'<button type="button" data-emoji-category="'+esc(name)+'" aria-label="'+esc(name)+'" title="'+esc(name)+'">'+e+'</button>').join("")+'</div><div class="emoji-tone-row"><label for="emoji-tone">Skin tone</label><select id="emoji-tone" data-native-control="true"><option value="base">Default</option>'+emojiTones.map((e,i)=>'<option value="'+e+'">'+e+' Tone '+(i+1)+'</option>').join("")+'<option value="all">All variants</option></select></div><div class="emoji-grid emoji-picker-items" role="group" aria-label="Emojis"></div>';
 const input=panel.querySelector(".emoji-search"),tone=panel.querySelector("#emoji-tone");
 tone.value=emojiPickerState.tone;
 input.oninput=()=>{emojiPickerState.search=input.value;refreshEmojiGrid()};
 tone.onchange=()=>{emojiPickerState.tone=tone.value;refreshEmojiGrid()};
 panel.querySelectorAll("[data-emoji-category]").forEach(b=>b.onclick=()=>{emojiPickerState.category=b.dataset.emojiCategory;emojiPickerState.search="";input.value="";refreshEmojiGrid()});
 panel.querySelector("[data-emoji-close]").onclick=()=>{panel.hidden=true};
 refreshEmojiGrid();
 if(!emojiPickerState.data)ensureEmojiData().then(refreshEmojiGrid).catch(()=>{if(!panel.hidden)toast("Full emoji collection unavailable. Reopen to retry.")});
}
function closeStatusEmojiPicker(form,focus=false){
 const panel=form?.querySelector("#status-emoji-picker"),trigger=form?.querySelector(".status-emoji-trigger");if(!panel||!trigger)return;
 panel.hidden=true;trigger.setAttribute("aria-expanded","false");if(focus)trigger.focus({preventScroll:true});
}
function chooseStatusEmoji(form,emoji){
 if(!form||!statusEmojiValid(emoji))return false;
 const field=form.elements.emoji,trigger=form.querySelector(".status-emoji-trigger");if(!field||!trigger)return false;
 field.value=emoji;trigger.textContent=emoji||"🙂";trigger.setAttribute("aria-label",emoji?"Change status emoji: "+emoji:"Choose status emoji");
 if(emoji)rememberEmoji(emoji);closeStatusEmojiPicker(form,true);return true;
}
function toggleStatusEmojiPicker(form){
 const panel=form?.querySelector("#status-emoji-picker"),trigger=form?.querySelector(".status-emoji-trigger");if(!panel||!trigger||trigger.disabled)return;
 if(!panel.hidden){closeStatusEmojiPicker(form,true);return}
 panel.hidden=false;trigger.setAttribute("aria-expanded","true");
 let category=recentEmojis().length?"Recent":"Smileys & Emotion",tone="base",search="";
 panel.innerHTML='<div class="emoji-picker-header"><input type="search" class="emoji-search" aria-label="Search status emojis" placeholder="Search emojis"><button type="button" class="icon-btn" data-status-emoji-close aria-label="Close emoji picker">×</button></div><div class="emoji-categories">'+emojiCategories.map(([name,e])=>'<button type="button" data-status-category="'+esc(name)+'" aria-label="'+esc(name)+'" title="'+esc(name)+'">'+e+'</button>').join("")+'</div><div class="emoji-tone-row"><label for="status-emoji-tone">Skin tone</label><select id="status-emoji-tone" data-native-control="true"><option value="base">Default</option>'+emojiTones.map((e,i)=>'<option value="'+e+'">'+e+' Tone '+(i+1)+'</option>').join("")+'<option value="all">All variants</option></select><button type="button" class="button small status-emoji-remove">No emoji</button></div><div class="emoji-grid emoji-picker-items" role="group" aria-label="Status emojis"></div><small class="sub status-emoji-load-error" hidden>Full selection unavailable. Reopen to retry.</small>';
 const input=panel.querySelector(".emoji-search"),select=panel.querySelector("#status-emoji-tone"),grid=panel.querySelector(".emoji-picker-items");
 const draw=()=>{
  if(panel.hidden||!panel.isConnected)return;
  const rows=(emojiPickerState.data?emojiRows(emojiPickerState.data,category,search,tone,recentEmojis()):composerEmoji.map(e=>[e,e])).filter(([e])=>statusEmojiValid(e));
  grid.innerHTML=rows.length?rows.map(([e,name])=>'<button type="button" class="emoji-button" data-status-emoji-value="'+esc(e)+'" title="'+esc(name)+'" aria-label="'+esc(name)+'">'+esc(e)+'</button>').join(""):'<div class="sub emoji-empty">No emojis found</div>';
  panel.querySelectorAll("[data-status-category]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.statusCategory===category)));grid.scrollTop=0;
 };
 input.oninput=()=>{search=input.value;draw()};input.onkeydown=e=>{if(e.key==="Enter")e.preventDefault()};select.onchange=()=>{tone=select.value;draw()};
 panel.querySelectorAll("[data-status-category]").forEach(b=>b.onclick=()=>{category=b.dataset.statusCategory;search="";input.value="";draw()});
 panel.querySelector("[data-status-emoji-close]").onclick=()=>closeStatusEmojiPicker(form,true);
 panel.querySelector(".status-emoji-remove").onclick=()=>chooseStatusEmoji(form,"");
 grid.onclick=e=>{const b=e.target.closest("[data-status-emoji-value]");if(b&&!memberStatusSaving)chooseStatusEmoji(form,b.dataset.statusEmojiValue)};
 draw();if(!emojiPickerState.data)ensureEmojiData().then(draw).catch(()=>{if(!panel.hidden)panel.querySelector(".status-emoji-load-error").hidden=false});
 input.focus({preventScroll:true});
}
function insertEmoji(e){
 const input=$('#chat-form textarea[name="body"]');if(!input||typeof e!=="string"||!e)return;
 const start=input.selectionStart??input.value.length,end=input.selectionEnd??start;
 if(input.value.length-(end-start)+e.length>4000)return;
 input.value=input.value.slice(0,start)+e+input.value.slice(end);input.focus({preventScroll:true});input.setSelectionRange(start+e.length,start+e.length);
 rememberEmoji(e);input.dispatchEvent(new Event("input",{bubbles:true}));
}
document.addEventListener("pointerdown",e=>{const panel=$("#emoji-picker");if(panel&&!panel.hidden&&!panel.contains(e.target)&&!e.target.closest(".emoji-trigger")&&!e.target.closest("#chat-form textarea"))panel.hidden=true},true);
document.addEventListener("keydown",e=>{const panel=$("#emoji-picker");if(e.key==="Escape"&&panel&&!panel.hidden){panel.hidden=true;e.preventDefault();e.stopImmediatePropagation();focusComposer()}},true);
function messageMediaHTML(m){
 const files=attachmentsOf(m);
 if(!files.length)return m.pendingNames?.length?'<div class="sub batch-pending">'+esc(m.pendingNames.join(", "))+'</div>':"";

 return '<div class="batch-card"><div class="between"><b>'+files.length+' files</b>'+(supportsV09()&&!m.delivery?'<button class="button small" data-act="batch-download" data-val="'+esc(m.id)+'">Download All as ZIP</button>':"")+'</div><div class="batch-media">'+files.map(chatAttachment).join("")+'</div></div>';
}
function batchDeliveryHTML(m){
 if(m.delivery==="uploading"||m.delivery==="queued")return '<div class="upload-state"><span>'+ (m.delivery==="queued"?"Waiting to upload":"Uploading "+Math.round(m.progress||0)+"%")+'</span><progress max="100" value="'+Math.round(m.progress||0)+'"></progress><button type="button" class="button small" data-act="batch-cancel" data-val="'+esc(m.id)+'">Cancel</button></div>';
 return "";
}
function batchFileHTML(f){return '<span class="batch-file">'+icon(fileMime(f).startsWith("image/")?"image":fileMime(f).startsWith("video/")?"play":"file")+'<span>'+esc(f.name)+'<small>'+ (f.size/1048576).toFixed(2)+' MB</small></span></span>'}
function showBatchDraft(form,files,mode){
 if(!supportsV09()||!form||form.id!=="chat-form")return;
 const arr=[...files];if(!arr.length){clearBatchDraft(form);return}
 if(arr.length>100)throw Error("Choose up to 100 files at once.");
 if(!mode)mode="media";
 for(const f of arr)validateMedia(f,mode==="document");
 const prev=batchFiles.get(form);for(const u of prev?.urls||[])if(u)URL.revokeObjectURL(u);const urls=arr.map(file=>mode==="media"&&fileMime(file).startsWith("image/")?URL.createObjectURL(file):"");batchFiles.set(form,{files:arr,mode,urls});
 const panel=$(".batch-draft");if(!panel)return;
 panel.hidden=false;panel.innerHTML='<div class="between"><b>'+arr.length+' attachment'+(arr.length===1?"":"s")+'</b><button type="button" class="icon-btn" data-act="batch-draft-clear" title="Remove files">'+icon("close")+'</button></div><div class="batch-draft-files">'+arr.map((f,i)=>'<div>'+(urls[i]?'<img class="draft-thumb" src="'+esc(urls[i])+'" alt="">':"")+batchFileHTML(f)+'<button type="button" class="icon-btn" data-act="batch-draft-rename" data-val="'+i+'" title="Rename file" aria-label="Rename file">'+icon("edit")+'</button><button type="button" class="icon-btn" data-act="batch-draft-remove" data-val="'+i+'" title="Remove file">'+icon("close")+'</button></div>').join("")+'</div><div class="row wrap"><button class="chip '+(mode==="media"?"active":"")+'" data-act="batch-mode" data-val="media">Photos &amp; videos</button><button class="chip '+(mode==="document"?"active":"")+'" data-act="batch-mode" data-val="document">Send as document</button></div>';
 const label=form.querySelector(".media-filename");if(label)label.textContent="";
}
function clearBatchDraft(form){if(form){for(const u of batchFiles.get(form)?.urls||[])if(u)URL.revokeObjectURL(u);batchFiles.delete(form);if(form.elements.media)form.elements.media.value="";resetMediaLabel(form)}const p=$(".batch-draft");if(p){p.hidden=true;p.innerHTML=""}}
async function capturedMedia(session,packet){
 if(cloud!==session)throw Error("Session changed");
 activeWrites++;
 try{
  for(let i=0;;i++){
   if(cloud!==session)throw Error("Session changed");
   try{return await googleRequest(session.url,{action:"media",...packet,token:session.token})}
   catch(e){if(cloud!==session||i>= (e.code==="busy"?7:3)||!(["busy","network"].includes(e.code)||e.name==="TypeError"||e.name==="SyntaxError"))throw e;await new Promise(r=>setTimeout(r,Math.min(4000,400*2**i)+Math.random()*250))}
  }
 }finally{activeWrites=Math.max(0,activeWrites-1)}
}
function renderBatchProgress(item){if(page==="Chat"&&started&&Date.now()-(item.lastRender||0)>180){item.lastRender=Date.now();refreshChat()}}
function queueBatch(row,files,mode){
 const item={row,files,mode,session:cloud,status:"queued",running:false,aborted:false,uploaded:[],uploadIDs:[],progress:0};
 outbox.set(row.id,item);showPendingMessage(item);scheduleBatch(item);
}
function scheduleBatch(item){item.status="queued";item.aborted=false;scheduleChatPaint();batchTail=batchTail.catch(()=>{}).then(()=>runBatch(item))}
async function uploadFileParts(file,mime,id,call,check,progress,makePreview=true,profileUpload=false){
 check();
 const preview=!makePreview||mime==="application/octet-stream"||mime.startsWith("audio/")||mime.startsWith("image/")&&file.size>32*1024*1024?"":await makeMediaThumb(file,mime);
 check();
 const start=await call({op:"begin",id,name:file.name,mime,size:file.size,preview,...(profileUpload?{profileUpload:true}:{})});
 if(start.attachment){progress(file.size);return start.attachment}
 const step=start.chunkSize;
 if(!Number.isInteger(step)||step<1||step>2*1024*1024)throw Error("Invalid upload configuration");
 const count=Math.ceil(file.size/step),missing=start.missing??Array.from({length:count},(_,i)=>i);
 if(!Array.isArray(missing)||new Set(missing).size!==missing.length||missing.some(i=>!Number.isInteger(i)||i<0||i>=count))throw Error("Invalid resume state");
 const partSize=i=>Math.min(step,file.size-i*step);
 let done=file.size-missing.reduce((n,i)=>n+partSize(i),0);progress(done);
 const batch=step>512*1024?1:3;
 for(let k=0;k<missing.length;k+=batch){
  check();const parts=[];
  for(const index of missing.slice(k,k+batch)){
   const part=file.slice(index*step,index*step+partSize(index));
   parts.push({index,data:bytes64(new Uint8Array(await part.arrayBuffer()))});
  }
  check();await call({op:"chunkBatch",id,parts});
  done+=parts.reduce((n,x)=>n+partSize(x.index),0);progress(done);
 }
 check();const result=await call({op:"finish",id});
 if(!result.attachment||result.attachment.size!==file.size)throw Error("Upload completion could not be verified");
 return result.attachment;
}
function abortBatchUploads(item){
 if(cloud!==item.session)return;
 for(const id of new Set([...(item.uploadIDs||[]),...(item.uploaded||[]).filter(Boolean).map(a=>a.id)].filter(Boolean)))capturedMedia(item.session,{op:"abort",id}).catch(()=>{});
}
async function runBatch(item){
 if(item.aborted||!outbox.has(item.row.id)||cloud!==item.session)return;
 const session=item.session;item.running=true;item.status="uploading";if(page==="Chat")refreshChat();
 const total=item.files.reduce((n,f)=>n+f.size,0),progress=item.files.map((f,i)=>item.uploaded[i]?f.size:0);
 item.uploadIDs??=[];let next=0,failed=null;
 const update=(index,n)=>{progress[index]=n;item.progress=Math.min(99,progress.reduce((sum,x)=>sum+x,0)/total*100);renderBatchProgress(item)};
 const check=()=>{if(item.aborted||cloud!==session||failed)throw Error("Upload cancelled")};
 const worker=async()=>{
  while(!failed&&next<item.files.length){
   const index=next++,file=item.files[index];if(item.uploaded[index])continue;
   const mime=validateMedia(file,item.mode==="document"),id=item.uploadIDs[index]??=uid();
   try{
    const attachment=await uploadFileParts(file,mime,id,p=>capturedMedia(session,p),check,n=>update(index,n));
    item.uploaded[index]=attachment;
    if(file.size<=48*1024*1024)try{cacheMedia(id,new Blob([file],{type:mime}))}catch{}
   }catch(e){failed=failed||e;throw e}
  }
 };
 try{
  const results=await Promise.allSettled(Array.from({length:Math.min(1,item.files.length)},worker));
  if(failed||results.some(x=>x.status==="rejected"))throw failed||results.find(x=>x.status==="rejected").reason;
  check();item.row={...item.row,attachment_ids:item.uploaded.map(a=>a.id),attachments:item.uploaded,attachment:item.uploaded[0]};
  item.progress=100;item.running=false;item.status="sending";await transmitMessage(item);
 }catch(e){
  if(cloud===session){
   if(item.aborted){abortBatchUploads(item);outbox.delete(item.row.id);toast("Upload cancelled")}
   else{item.status="failed";item.error=e.message;toast("Upload paused: "+e.message+". Tap Retry to resume.")}
  }
 }finally{item.running=false;if(cloud===session&&page==="Chat")refreshChat()}
}
function cancelBatch(id){
 const item=outbox.get(id);if(!item?.files||item.status==="sending"||item.status==="sent")return;
 item.aborted=true;if(!item.running){abortBatchUploads(item);outbox.delete(id)}
 if(page==="Chat")refreshChat();
}
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function zipStored(files){
 const encoder=new TextEncoder(),parts=[],central=[],names=new Set();let offset=0,centralSize=0;
 for(const f of files){
  let name=String(f.name||"file").replace(/[\\/\x00-\x1f]/g,"_").replace(/^\.+/,"_")||"file",base=name,i=1;while(names.has(name.toLowerCase()))name=(i++)+"-"+base;names.add(name.toLowerCase());
  const n=encoder.encode(name),data=f.data,crc=crc32(data),h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);h.set(n,30);
  const ch=new Uint8Array(46+n.length),cv=new DataView(ch.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,n.length,true);cv.setUint32(42,offset,true);ch.set(n,46);
  parts.push(h,data);central.push(ch);offset+=h.length+data.length;centralSize+=ch.length;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:"application/zip"});
}
async function downloadBatch(id){
 const m=messages.find(x=>x.id===id&&!x.deleted);if(!m)throw Error("Collection unavailable");
 return downloadZIP(attachmentsOf(m),"SkoolCo_"+id.slice(0,8)+".zip");
}
async function downloadConversationZIP(channel){
 const session=cloud;let files=[],after=null;
 const name="SkoolCo_"+channelName(channel).replace(/[^a-z0-9_-]/gi,"_")+".zip";
 let handle=null;
 if(typeof window.showSaveFilePicker==="function"&&navigator.userActivation?.isActive){
  try{handle=await window.showSaveFilePicker({suggestedName:name})}catch(e){if(e.name==="AbortError")return;if(e.name!=="SecurityError"&&e.name!=="NotAllowedError")throw e}
 }
 toast("Preparing ZIP download");
 do{
  if(cloud!==session)throw Error("Session changed");
  const result=await googleCall({action:"conversationMedia",channel,after});
  files.push(...result.files);after=result.after;
 }while(after);
 return downloadZIP(files,name,handle);
}
// ZIP32 stored entries, with a data descriptor for each streamed file.
async function streamZIP(files,writer,read,progress=()=>{}){
 const encoder=new TextEncoder(),central=[],names=new Set();let offset=0,centralSize=0,done=0;
 const write=async bytes=>{await writer.write(bytes);offset+=bytes.byteLength};
 for(const f of files){
  let name=String(f.name||"file").replace(/[\\/\x00-\x1f]/g,"_").replace(/^\.+/,"_")||"file",base=name,i=1;
  while(names.has(name.toLowerCase()))name=(i++)+"-"+base;names.add(name.toLowerCase());
  const n=encoder.encode(name),start=offset,h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x808,true);v.setUint16(12,0x21,true);v.setUint16(26,n.length,true);h.set(n,30);await write(h);
  let crc=0xffffffff,size=0;
  for await(const data of read(f)){
   for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);
   size+=data.byteLength;await write(data);
   if(size>f.size)throw Error("Incomplete ZIP entry");
  }
  if(size!==f.size)throw Error("Incomplete ZIP entry");
  crc=(crc^0xffffffff)>>>0;const descriptor=new Uint8Array(16),d=new DataView(descriptor.buffer);
  d.setUint32(0,0x08074b50,true);d.setUint32(4,crc,true);d.setUint32(8,size,true);d.setUint32(12,size,true);await write(descriptor);
  const ch=new Uint8Array(46+n.length),cv=new DataView(ch.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x808,true);cv.setUint16(14,0x21,true);cv.setUint32(16,crc,true);cv.setUint32(20,size,true);cv.setUint32(24,size,true);cv.setUint16(28,n.length,true);cv.setUint32(42,start,true);ch.set(n,46);central.push(ch);centralSize+=ch.length;progress(++done,files.length);
 }
 const centralOffset=offset;for(const ch of central)await write(ch);
 const end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,centralSize,true);e.setUint32(16,centralOffset,true);await write(end);
}
async function* zipMediaChunks(a,session){
 const cached=mediaCache.get(a.id);
 if(cached&&cached.blob.size===a.size){for(let i=0;i<a.size;i+=2*1024*1024){if(cloud!==session)throw Error("Session changed");yield new Uint8Array(await cached.blob.slice(i,i+2*1024*1024).arrayBuffer())}}
 else yield* mediaByteChunks(a,session);
}
async function saveLargeZIP(files,name,handle=null){
 const session=cloud;
 if(!handle){if(typeof window.showSaveFilePicker!=="function")throw Error("Open Campus in desktop Chrome or Edge to save a large ZIP, or download the files individually.");
 try{handle=await window.showSaveFilePicker({suggestedName:name})}catch(e){if(e.name==="AbortError")return;throw e}}
 if(cloud!==session)throw Error("Session changed");
 const writer=await handle.createWritable(),progress=document.createElement("div");progress.className="zip-progress";document.body.append(progress);progress.textContent="Downloading ZIP…";
 try{await streamZIP(files,writer,a=>zipMediaChunks(a,session),(n,total)=>progress.textContent="Downloading ZIP · "+n+" / "+total);await writer.close();toast("Saved "+name)}
 catch(e){await writer.abort().catch(()=>{});throw e}finally{progress.remove()}
}
async function downloadZIP(files,name,handle=null){
 if(!files.length)throw Error("No files to download");
 if(files.length>=65535||files.reduce((n,x)=>n+x.size,0)>1024*1024*1024)throw Error("ZIP exceeds 1 GB. Download smaller groups.");
 if(handle)return saveLargeZIP(files,name,handle);
 if(typeof window.showSaveFilePicker==="function"&&navigator.userActivation?.isActive){
  try{return await saveLargeZIP(files,name)}catch(e){if(e.name!=="SecurityError"&&e.name!=="NotAllowedError")throw e}
 }
 if(files.reduce((n,x)=>n+x.size,0)>64*1024*1024){
  if(navigator.userActivation?.isActive)return saveLargeZIP(files,name);
  // The conversation listing may have consumed the original user gesture.
  modal(titlebar("Download large ZIP")+'<p>Save the archive directly to your device.</p><button id="save-large-zip" class="button primary">Save ZIP</button>',true);
  $("#save-large-zip").onclick=()=>{closeModal();saveLargeZIP(files,name).catch(e=>toast(e.message))};return;
 }
 const session=cloud,progress=document.createElement("div");progress.className="zip-progress";progress.setAttribute("role","status");document.body.append(progress);
 const contents=new Array(files.length);let next=0,done=0;
 try{
  progress.textContent="Preparing ZIP · 0 / "+files.length;
  await Promise.all(Array.from({length:Math.min(3,files.length)},async()=>{
   while(next<files.length){const i=next++,a=files[i];if(cloud!==session)throw Error("Session changed");
    const blob=await loadMediaBlob(a);contents[i]={name:a.name,data:new Uint8Array(await blob.arrayBuffer())};progress.textContent="Preparing ZIP · "+(++done)+" / "+files.length}
  }));
  if(cloud!==session)throw Error("Session changed");
  progress.textContent="Creating ZIP…";await new Promise(r=>setTimeout(r,0));
  const zip=zipStored(contents);
  const url=URL.createObjectURL(zip),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
  toast("ZIP download requested");
 }finally{progress.remove()}
}
let feedbackState=null;
const feedbackTools=[["arrow","Arrow"],["circle","Circle"],["rectangle","Rectangle"],["draw","Draw"],["note","Comment"]];
const feedbackColors=["#ff783f","#facc15","#2dd4bf","#60a5fa","#c084fc","#f472b6","#ffffff","#111827"];
function feedbackMenuHTML(m){return !supportsV10()?"":attachmentsOf(m).filter(a=>/^(image|video)\//.test(a.mime)).map(a=>'<button class="button" data-act="feedback-create" data-val="'+esc(m.id)+'" data-asset="'+esc(a.id)+'">Annotate / comment · '+esc(a.name)+'</button>').join("")}
function feedbackCardHTML(m){const f=m.feedback;if(!f)return "";return '<button type="button" class="button feedback-card" data-act="feedback-view" data-val="'+esc(m.id)+'"><b>View media feedback</b><small>'+esc(f.attachment?.name||"Original media")+' · '+(f.marks?.length||0)+' annotations '+icon("arrow")+'</small></button>'}
function feedbackTime(seconds){const n=Math.max(0,Math.floor(seconds||0));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
async function openMediaFeedback(sourceId,assetId){
 const source=messages.find(m=>m.id===sourceId&&!m.deleted),asset=attachmentsOf(source).find(a=>a.id===assetId);
 if(!source||!asset||!supportsV10()||! /^(image|video)\//.test(asset.mime))throw Error("Media unavailable");
 await mountFeedback(source,asset,[],false);
}
async function openSharedFeedback(id){
 const m=messages.find(x=>x.id===id&&!x.deleted)||outbox.get(id)?.row,f=m?.feedback;
 if(!f?.attachment)throw Error("Feedback unavailable");
 await mountFeedback(m,f.attachment,f.marks||[],true);
}
async function mountFeedback(source,asset,marks,readOnly){
 modal(titlebar(readOnly?"Media feedback":"Annotate "+asset.name)+'<div class="callout" id="feedback-loading">Loading original media…</div>');
 const marker=$("#feedback-loading"),session=cloud,isVideo=asset.mime.startsWith("video/");
 try{
  const large=isVideo||asset.size>LARGE_PREVIEW,blob=large?null:await loadMediaBlob(asset);
  if(!marker?.isConnected||session!==cloud)return;
  if(blob)mediaPreviewURL=URL.createObjectURL(blob);
  const url=large?mediaURL(asset):mediaPreviewURL;
  const st=feedbackState={source,asset,marks:[...marks],readOnly,isVideo,kind:"arrow",color:feedbackColors[0],draft:null,drag:false};
  marker.className="feedback-panel";
  marker.innerHTML=(!readOnly?'<div class="row wrap feedback-tools">'+feedbackTools.map(([k,t])=>'<button class="chip '+(k===st.kind?"active":"")+'" data-act="feedback-tool" data-val="'+k+'">'+t+'</button>').join("")+'</div><div class="row wrap feedback-colors">'+feedbackColors.map(c=>'<button class="feedback-swatch" style="--swatch:'+c+'" aria-label="Color '+c+'" aria-pressed="'+(c===st.color)+'" data-act="feedback-color" data-val="'+c+'"></button>').join("")+'</div>':'')+
  '<div class="annotation-image feedback-media">'+(isVideo?'<video playsinline preload="metadata" src="'+esc(url)+'"></video>':'<img alt="'+esc(asset.name)+'" src="'+esc(url)+'">')+'<svg class="feedback-layer" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg></div>'+(isVideo?'<div class="row feedback-video-controls"><button class="button small" data-act="feedback-play">Play / pause</button><input type="range" data-feedback-seek min="0" max="0" step="0.1" value="0" aria-label="Video position"><span id="feedback-time">0:00</span></div>':'')+
  (!readOnly?'<div class="field"><textarea id="feedback-comment" maxlength="500" placeholder="Comment on your mark or current frame"></textarea></div><div class="row wrap"><button class="button" data-act="feedback-add">Add mark / comment</button><button class="button" data-act="feedback-undo">Undo</button><button class="button primary" data-act="feedback-send">Send feedback</button></div>':'')+'<div id="feedback-marks" class="feedback-marks"></div>';
  const media=marker.querySelector("img,video"),svg=marker.querySelector("svg");
  st.media=media;st.svg=svg;media.onerror=()=>{if(marker.isConnected)marker.textContent="Original media is unavailable or cannot be displayed."};
  if(isVideo){const seek=marker.querySelector("[data-feedback-seek]");media.onloadedmetadata=()=>{seek.max=Number.isFinite(media.duration)?media.duration:0;redrawFeedback()};media.ontimeupdate=()=>{if(feedbackState!==st)return;seek.value=media.currentTime;const time=$("#feedback-time");if(time)time.textContent=feedbackTime(media.currentTime);redrawFeedback(true)};seek.oninput=()=>{media.pause();media.currentTime=Number(seek.value);redrawFeedback(true)}}
  if(!readOnly){
   const point=e=>{const r=svg.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))].map(x=>Math.round(x*10000)/10000)};
   svg.onpointerdown=e=>{if(e.button!==0)return;if(st.marks.length>=20)return toast("Maximum 20 marks per feedback message");if(st.draft){try{commitFeedbackDraft(st)}catch(e){toast(e.message);return}}if(st.marks.length>=20)return;media.pause?.();const p=point(e);st.drag=true;st.draft={kind:st.kind,color:st.color,points:st.kind==="note"?[p]:[p,p],seconds:isVideo?Math.round(media.currentTime*100)/100:0,comment:""};svg.setPointerCapture(e.pointerId);redrawFeedback(true)};
   svg.onpointermove=e=>{if(!st.drag||!st.draft)return;const pts=st.draft.points,p=point(e);if(st.draft.kind==="draw"){if(pts.length<80)pts.push(p);else pts[79]=p}else if(st.draft.kind!=="note")pts[1]=p;redrawFeedback(true)};
   svg.onpointerup=svg.onpointercancel=()=>{st.drag=false};
  }else svg.style.pointerEvents="none";
  redrawFeedback();
 }catch(e){if(marker?.isConnected)marker.textContent=e.message}
}
function redrawFeedback(overlayOnly=false){
 const st=feedbackState;if(!st?.svg)return;const time=st.isVideo?st.media.currentTime:0,visible=x=>!st.isVideo||Math.abs(x.seconds-time)<.6;
 st.svg.innerHTML=st.marks.filter(visible).map(annotationSVG).join("")+(st.draft&&visible(st.draft)?annotationSVG(st.draft):"");
 if(overlayOnly)return;
 const list=$("#feedback-marks");if(list)list.innerHTML=st.marks.map((m,i)=>'<div class="comment"><button class="button small" data-act="feedback-jump" data-val="'+i+'">'+(st.isVideo?feedbackTime(m.seconds)+" · ":"")+esc(m.kind)+'</button><span>'+esc(m.comment||"Annotation")+'</span>'+(!st.readOnly?'<button class="button small" data-act="feedback-remove" data-val="'+i+'">Erase</button>':'')+'</div>').join("");
}
function commitFeedbackDraft(st){
 const input=$("#feedback-comment"),comment=(input?.value||"").trim();
 if(!st.draft&&!comment)return;if(st.marks.length>=20)throw Error("Maximum 20 marks per feedback message");
 const mark=st.draft||{kind:"note",color:st.color,points:[[.5,.5]],seconds:st.isVideo?Math.round(st.media.currentTime*100)/100:0};
 mark.comment=comment;if(mark.kind==="note"&&!comment){st.draft=null;return}
 st.marks.push(mark);st.draft=null;if(input)input.value="";redrawFeedback();
}
function feedbackAction(act,val){
 const st=feedbackState;if(!st)return;
 if(act==="feedback-play"){if(st.media.paused)st.media.play()?.catch(()=>{});else st.media.pause();return}
 if(act==="feedback-jump"){if(st.isVideo&&st.marks[Number(val)]){st.media.pause();st.media.currentTime=st.marks[Number(val)].seconds}return}
 if(st.readOnly)return;
 if(act==="feedback-tool"){st.kind=val;document.querySelectorAll(".feedback-tools .chip").forEach(b=>b.classList.toggle("active",b.dataset.val===val))}
 if(act==="feedback-color"){st.color=val;document.querySelectorAll(".feedback-swatch").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.val===val)))}
 if(act==="feedback-undo"){if(st.draft)st.draft=null;else st.marks.pop()}
 if(act==="feedback-remove")st.marks.splice(Number(val),1);
 if(act==="feedback-add")commitFeedbackDraft(st);
 if(act==="feedback-send"){
  commitFeedbackDraft(st);if(!st.marks.length)throw Error("Add an annotation or comment first");
  const row={id:uid(),sender:me(),recipient:messageChannel(st.source),body:"Feedback on "+st.asset.name.slice(0,500),reply_id:st.source.id,feedback:{attachment_id:st.asset.id,attachment:{id:st.asset.id,name:st.asset.name,mime:st.asset.mime,size:st.asset.size,chunkSize:st.asset.chunkSize},marks:st.marks},created_at:now()};
  closeModal();queueMessage(row);return;
 }
 redrawFeedback();
}

let annotationState=null;
function annotationSVG(a){
 const pts=a.points||[],p=pts[0],q=pts.at(-1);if(!p||!q)return "";
 const x=p[0]*1000,y=p[1]*1000,X=q[0]*1000,Y=q[1]*1000;
 const color=/^#[0-9a-f]{6}$/i.test(a.color||"")?a.color:"#ff783f",base=' stroke="'+color+'" stroke-width="4" vector-effect="non-scaling-stroke" fill="none"';
 if(a.kind==="circle")return '<ellipse cx="'+((x+X)/2)+'" cy="'+((y+Y)/2)+'" rx="'+Math.abs(X-x)/2+'" ry="'+Math.abs(Y-y)/2+'"'+base+'/>';
 if(a.kind==="rectangle")return '<rect x="'+Math.min(x,X)+'" y="'+Math.min(y,Y)+'" width="'+Math.abs(X-x)+'" height="'+Math.abs(Y-y)+'"'+base+'/>';
 if(a.kind==="highlight")return '<rect x="'+Math.min(x,X)+'" y="'+Math.min(y,Y)+'" width="'+Math.abs(X-x)+'" height="'+Math.abs(Y-y)+'" stroke="#ffd55b" stroke-width="3" vector-effect="non-scaling-stroke" fill="#ffd55b40"/>';
 if(a.kind==="arrow"){
  const angle=Math.atan2(Y-y,X-x),d=28,lx=X-d*Math.cos(angle-.45),ly=Y-d*Math.sin(angle-.45),rx=X-d*Math.cos(angle+.45),ry=Y-d*Math.sin(angle+.45);
  return '<path d="M '+x+' '+y+' L '+X+' '+Y+' M '+lx+' '+ly+' L '+X+' '+Y+' L '+rx+' '+ry+'"'+base+'/>';
 }
 if(a.kind==="draw")return '<polyline points="'+pts.map(p=>p[0]*1000+","+p[1]*1000).join(" ")+'"'+base+' stroke-linecap="round" stroke-linejoin="round"/>';
 return '<circle cx="'+x+'" cy="'+y+'" r="11" fill="'+color+'" stroke="white" stroke-width="2"/>';
}
function redrawAnnotations(drawOnly=false){const st=annotationState,svg=$("#annotation-layer");if(!st||!svg)return;svg.innerHTML=st.rows.map(annotationSVG).join("")+(st.draft?annotationSVG(st.draft):"");if(drawOnly)return;const list=$("#annotation-comments");if(list)list.innerHTML=st.rows.map(r=>'<div class="comment"><small>'+esc(r.author)+' · '+esc(r.kind)+'</small>'+esc(r.comment||"Annotation")+(r.author===me()||isAdmin()?'<button class="button small" data-act="annotation-remove" data-val="'+esc(r.id)+'">Remove</button>':"")+'</div>').join("")}
async function openAnnotations(id){
 const a=findAttachment(id);if(!supportsV09()||!a?.mime.startsWith("image/"))throw Error("Image not available");if(a.size>LARGE_PREVIEW)throw Error("This image is too large for the annotation editor. Download the original.");
 modal(titlebar("Annotate "+a.name)+'<div id="annotation-loading" class="callout">Loading image and annotations…</div>');
 const marker=$("#annotation-loading"),session=cloud;const [blob,result]=await Promise.all([loadMediaBlob(a),googleCall({action:"annotation",op:"list",attachment_id:id})]);
 if(!marker?.isConnected||cloud!==session)return;mediaPreviewURL=URL.createObjectURL(blob);
 annotationState={id,rows:result.annotations||[],draft:null,kind:"arrow",drag:false};
 marker.className="annotation-panel";marker.innerHTML='<div class="row wrap annotation-tools">'+[["arrow","Arrow"],["circle","Circle"],["highlight","Highlight"],["draw","Draw"],["note","Comment"]].map(([k,label])=>'<button class="chip '+(k==="arrow"?"active":"")+'" data-act="annotation-tool" data-val="'+k+'">'+label+'</button>').join("")+'</div><div class="annotation-image"><img alt="'+esc(a.name)+'" src="'+esc(mediaPreviewURL)+'"><svg id="annotation-layer" viewBox="0 0 1000 1000" preserveAspectRatio="none"></svg></div><div class="field"><textarea id="annotation-comment" maxlength="500" placeholder="Add feedback to the marked area"></textarea></div><div class="actions"><button class="button" data-act="annotation-undo">Clear draft</button><button class="button primary" data-act="annotation-save">Save annotation</button></div><div id="annotation-comments"></div>';
 const layer=$("#annotation-layer"),coord=e=>{const r=layer.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width))),Math.max(0,Math.min(1,(e.clientY-r.top)/Math.max(1,r.height)))]};
 layer.addEventListener("pointerdown",e=>{e.preventDefault();annotationState.drag=true;const p=coord(e);annotationState.draft={kind:annotationState.kind,points:[p,p]};layer.setPointerCapture?.(e.pointerId);redrawAnnotations()});
 layer.addEventListener("pointermove",e=>{if(!annotationState?.drag)return;const pts=annotationState.draft.points,p=coord(e);if(annotationState.kind==="draw"){if(pts.length<80)pts.push(p);else pts[pts.length-1]=p}else pts[1]=p;redrawAnnotations(true)});
 layer.addEventListener("pointerup",()=>{if(annotationState)annotationState.drag=false});layer.addEventListener("pointercancel",()=>{if(annotationState)annotationState.drag=false});
 redrawAnnotations();
}

document.addEventListener("click",async e=>{let b=e.target.closest("[data-act]");if(!b)return;let act=b.dataset.act,val=b.dataset.val;if(mediaLoading&&!["media-open","theme-toggle","theme-set","media-cancel","open-link","media-download","batch-download","conversation-zip"].includes(act)){toast("Please wait for the media transfer to finish.");return}try{switch(act){

case "task-menu":taskActionMenu(val);break;
case "task-duplicate":duplicateTask(val);break;
case "qol-copy-image":await copyOriginalImage(val);break;
case "task-withdraw":{const t=tasks.find(x=>x.id===val);if(!t||!confirm("Withdraw approval and resume editing?"))break;await v08Call({action:"taskAction",op:"withdraw",id:val,expected:t.approval.event_id||t.approval.at});taskDetail(val);render();toast("Approval withdrawn. You can update progress.");break}
case "task-submit":taskSubmitForm(val);break;
case "task-decision":taskSubmitForm(val,b.dataset.operation);break;
case "brand-library":brandLibrary();break;
case "brand-edit":brandEditor(val);break;
case "brand-delete":if(confirm("Remove this brand?")){await v10Write({action:"brand",op:"delete",id:val});brandLibrary()}break;
case "copy-color":await navigator.clipboard.writeText(val);toast("Copied "+val);break;
case "global-search":globalSearch();break;
case "calendar-range":calendarRangeMode=true;calendarRangeEnd="";toast("Select the end date");break;
case "task-link-add":addTaskLink(val);break;
case "task-link-remove":b.closest(".v10-link-row").remove();renumberLinks();break;
case "schedule-list":scheduleList();break;
case "schedule-edit":scheduleEditor(val);break;
case "schedule-cancel":await v10Write({action:"schedule",op:"cancel",id:val});scheduleList();break;
case "voice-record":await recordVoice();break;
case "voice-play":await playVoice(val);break;
case "video-jump":{const v=$("#v10-video");if(v)v.currentTime=Number(val);break}
case "video-resolve":{await v10Write({action:"videoFeedback",op:"resolve",media:b.dataset.media,id:val,resolved:b.dataset.resolved==="yes"});await loadVideoFeedback(b.dataset.media);break}
case "task-transfer":taskTransferForm(val);break;
case "task-share":taskShareForm(val);break;
case "task-focus":{const t=tasks.find(x=>x.id===val);if(!t)throw Error("Task unavailable");await v08Call({action:"taskAction",op:"focus",id:val,active:!t.focus});taskDetail(val);render();break}
case "emoji-menu":emojiMenu();break;
case "emoji-insert":insertEmoji(val);break;
case "reaction-menu":reactionMenu(val);break;
case "message-reaction":{const m=messages.find(x=>x.id===val),emoji=b.dataset.emoji;if(!m)throw Error("Message unavailable");if(activeModal)closeModal();await fastMessageAction({action:"reaction",id:val,emoji,active:!(m.reactions||[]).some(r=>r.by===me()&&r.emoji===emoji)});break}
case "batch-mode":{const f=$("#chat-form"),d=batchFiles.get(f);if(d)showBatchDraft(f,d.files,val);break}
case "batch-draft-clear":clearBatchDraft($("#chat-form"));break;
case "batch-draft-rename":renameDraftFile(Number(val));break;
case "batch-draft-remove":{const f=$("#chat-form"),d=batchFiles.get(f);if(d)showBatchDraft(f,d.files.filter((x,i)=>i!==Number(val)),d.mode);break}
case "batch-cancel":cancelBatch(val);break;
case "batch-download":await downloadBatch(val);break;
case "conversation-zip":await downloadConversationZIP(val);break;
case "feedback-create":await openMediaFeedback(val,b.dataset.asset);break;
case "feedback-view":await openSharedFeedback(val);break;
case "feedback-tool":case "feedback-color":case "feedback-undo":case "feedback-remove":case "feedback-add":case "feedback-jump":case "feedback-send":case "feedback-play":feedbackAction(act,val);break;
case "annotation-open":await openAnnotations(val);break;
case "annotation-tool":if(annotationState){annotationState.kind=val;annotationState.draft=null;document.querySelectorAll(".annotation-tools .chip").forEach(x=>x.classList.toggle("active",x.dataset.val===val));redrawAnnotations()}break;
case "annotation-undo":if(annotationState){annotationState.draft=null;redrawAnnotations()}break;
case "annotation-save":{const st=annotationState;if(!st?.draft)throw Error("Mark the image first");const comment=$("#annotation-comment").value.trim();const r=await googleCall({action:"annotation",op:"create",attachment_id:st.id,id:uid(),...st.draft,comment});if(annotationState===st){st.rows.push(r.annotation);st.draft=null;$("#annotation-comment").value="";redrawAnnotations()}break}
case "annotation-remove":{const st=annotationState;if(!st)break;await googleCall({action:"annotation",op:"delete",attachment_id:st.id,id:val});if(annotationState===st){st.rows=st.rows.filter(x=>x.id!==val);redrawAnnotations()}break}
case "chat-search-current":searchModal(false,true);break;

case "demo":if(state.roster.length)startLocal(state.roster.includes(state.me)?state.me:state.roster[0]);else{if($("#join-form")?.dataset.mode!=="admin")joinPage("admin")}break;
case "existing":closeModal();joinPage("existing");break;
case "connect":if(!isAdmin()||!started)throw Error("Only the workspace admin can configure the shared office connection.");connectionForm();break;
case "page":if(page==="Chat"&&val!=="Chat"){stopTyping();clearBatchDraft($("#chat-form"))}if(val==="Chat"&&page!=="Chat"){mobileChatOpen=false;chatInfo=false;}if(val==="Work"&&page!=="Work")mobileWorkOpen=false;page=val;selectedPerson=null;render();if(cloud&&(["Chat","Calendar","Attendance"].includes(val)))pull();if(val==="Chat")queueReceipts();break;
case "new-task":selectedPerson=null;taskForm(null,page==="Work"&&mobileWorkOpen&&workMember!=="All team"?workMember:me());break;
case "assign-person":if(!taskPeople().some(p=>p.name===val))throw Error("This pinboard is private.");taskForm(null,val);break;
case "person-note":personNote(val);break;
case "task":taskDetail(val);break;
case "edit-task":taskForm(tasks.find(t=>t.id===val));break;
case "close":if(!allowClose())break;closeModal();selectedPerson=null;render();break;
case "my-work":page="Work";mobileWorkOpen=true;workTab="My tasks";workMember=me();workPriority="All priorities";workSearch="";render();break;
case "work-tab":workTab=val;workSearch="";render();break;
case "work-member":if(val!=="All team"&&!taskPeople().some(p=>p.name===val))throw Error("This pinboard is private.");workMember=val;mobileWorkOpen=true;workTab="All tasks";workSearch="";workPriority="All priorities";render();break;
case "work-board":mobileWorkOpen=false;render();break;
case "reassign":reassignForm(val);break;
case "invite":inviteForm();break;
case "local-preview-invite":inviteForm(true);break;
case "copy-invite":await copyInvitation();break;
case "login-role":if(!loginBusy&&val!==loginMode){loginMode=val==="admin"?"admin":"employee";forceWorkspaceField=false;memberLoginPage()}break;
case "login-change-url":if(!loginBusy&&loginMode==="admin"){forceWorkspaceField=true;memberLoginPage()}break;
case "workspace-code":workspaceCodeForm();break;
case "export-connected":if(!isAdmin()||!cloud||!window.nativeExportWorkspace)throw Error("Connect the shared office first.");{let path=await window.nativeExportWorkspace(JSON.stringify({url:cloud.url,key:cloud.key||"",provider:cloud.provider||"supabase"}));modal(titlebar("Connected EXE exported")+'<p>Upload this file to Drive and use that download link in invitations. This copy contains the public workspace connection, not any private passwords.</p><div class="callout">'+esc(path)+'</div><div class="actions"><button class="button primary" data-act="close">Done</button></div>',true)}break;
case "generate-password":{let arr=crypto.getRandomValues(new Uint8Array(15));let p=Array.from(arr,x=>"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@"[x%58]).join("");let input=b.closest("form").elements.password;input.value=p+"A1!";input.type="text";break}
case "reset-pass":resetPasswordForm(val);break;
case "account-access":{let op=b.dataset.operation;modal(titlebar(op==="remove"?"Remove employee?":op==="suspend"?"Suspend employee?":"Restore employee?")+'<p>'+esc(op==="remove"?"This permanently blocks this account from the workspace. Existing work history remains.":op==="suspend"?"The employee loses workspace access until you restore it.":"The employee can sign in again using their current password.")+'</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button '+(op==="resume"?"primary":"danger")+'" data-act="confirm-access" data-val="'+esc(val)+'" data-operation="'+esc(op)+'">Confirm</button></div>',true);break}
case "confirm-access":await changeAccount(b.dataset.operation,val);break;
case "role-change":{if(!supportsV06()||!isAdmin())throw Error("Only an administrator can change admin roles.");const op=b.dataset.operation,target=cloudProfiles.find(x=>x.username===val);if(!target||target.owner||target.username===cloud?.username)throw Error("Choose an employee.");modal(titlebar(op==="promote"?"Make administrator?":"Make employee?")+'<p>'+esc(target.name)+(op==="promote"?" will manage team accounts and tasks.":" will lose admin permissions.")+' They will need to sign in again.</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button primary" data-act="confirm-role" data-val="'+esc(val)+'" data-operation="'+esc(op)+'">Confirm</button></div>',true);break}
case "confirm-role":if(!isAdmin())throw Error("Only an administrator can change roles.");await changeAccount(b.dataset.operation,val);toast("Admin role updated");break;
case "calendar-month":{calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+Number(val),1);calendarDay=dateKey(calendarMonth);render();break}
case "calendar-today":calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);calendarDay=addDays(0);render();break;
case "calendar-day":if(e.shiftKey||calendarRangeMode){calendarRangeEnd=val;calendarRangeMode=false;}else{calendarDay=val;calendarRangeEnd="";}render();break;
case "calendar-new":calendarForm(val);break;
case "calendar-context":calendarDay=val;dateMenu();break;
case "calendar-rule":calendarRuleForm(val);break;
case "calendar-rules":calendarRulesModal();break;
case "calendar-rule-delete":await v08Call({action:"calendarRule",op:"delete",id:val});calendarRulesModal();break;
case "calendar-action":{if(!supportsV07())throw Error("Update your backend first.");b.disabled=true;try{await calendarSend({op:b.dataset.operation,id:val});toast("Calendar updated")}finally{b.disabled=false}break}
case "retry-message":{let item=outbox.get(val);if(item?.status==="failed"){if(item.files&&item.uploaded.filter(Boolean).length<item.files.length)scheduleBatch(item);else transmitMessage(item);}break}
case "discard-message":{if(outbox.get(val)?.status==="failed"){const item=outbox.get(val);outbox.delete(val);if(item.files&&item.session===cloud)abortBatchUploads(item);refreshChat()}break}
case "chat-options":conversationOptions(val);break;
case "clear-chat":case "exit-group":{
 const leave=act==="exit-group";
 const last=messages.filter(x=>messageChannel(x)===val).sort((x,y)=>y.created_at.localeCompare(x.created_at))[0];
 const text=leave?"You will leave this group and cancel your scheduled messages here. An admin must add you back.":"Remove the current messages, pins and attachments from your view on all devices. The conversation stays in your list. Others keep their copies. This cannot be undone in your view.";
 modal(titlebar(leave?"Exit group?":"Clear chat for me?")+'<p><b>'+esc(channelName(val))+'</b></p><p>'+text+'</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button danger" data-act="'+(leave?'exit-confirm':'clear-confirm')+'" data-val="'+esc(val)+'" data-last="'+esc(last?.id||"")+'">'+(leave?'Exit group':'Clear chat')+'</button></div>',true);break}
case "clear-confirm":case "exit-confirm":{
 const leave=act==="exit-confirm";
 stopTyping();replyTo="";
 await v08Call(leave?{action:"leaveGroup",id:val}:{action:"clearChat",channel:val,last:b.dataset.last});
 closeModal();chatInfo=false;
 if(leave){chatWith=channels().find(n=>!hiddenChats.has(n))||"Team";mobileChatOpen=false}
 render();toast(leave?"You left the group":"Chat cleared for you");break}
case "delete-for-me":modal(titlebar("Delete message for me?")+'<p>Only your copy will disappear.</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button danger" data-act="delete-mine-confirm" data-val="'+esc(val)+'">Delete for me</button></div>',true);break;
case "delete-mine-confirm":closeModal();await fastMessageAction({action:"deleteForMe",id:val});break;
case "chat-info":showChatFlyout(b,chatWith);break;
case "info-tab":infoTab=val;infoSearch="";refreshChat();break;
case "group-create":groupForm();break;
case "group-edit":groupForm(groupFor(val));break;

case "message-reply":quickReply(val);break;
case "reply-clear":replyTo="";refreshChat();break;
case "message-edit":messageEdit(val);$("#message-edit-form textarea")?.focus();break;
case "message-delete":modal(titlebar("Delete message?")+'<p>This removes the message for everyone in this conversation.</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button danger" data-act="message-delete-confirm" data-val="'+esc(val)+'">Delete</button></div>',true);break;
case "message-delete-confirm":closeModal();await fastMessageAction({action:"chatAction",op:"delete",id:val});break;
case "message-star":closeModal();await fastMessageAction({action:"chatAction",op:"star",id:val,active:!stars.has(val)});break;
case "message-pin":if(!messages.find(m=>m.id===val)?.pinned){pinMenu(val);break}closeModal();await fastMessageAction({action:"chatAction",op:"pin",id:val,active:false});break;
case "message-forward":forwardForm(val);break;
case "starred-all":searchModal(true);break;
case "chat-search":searchModal(false);break;
case "older-messages":loadEarlier();break;
case "jump-message":await jumpMessage(val);break;
case "mention-insert":insertMention(val);break;
case "attach-menu":{let menu=b.parentElement.querySelector(".attach-menu");menu.hidden=!menu.hidden;break}
case "attach-type":{let input=b.closest(".media-picker").querySelector("input");input.dataset.document=val==="document"?"yes":"no";input.accept=val==="document"?"*/*":"image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime";b.closest(".attach-menu").hidden=true;input.click();break}
case "media-download":await downloadMedia(val);break;
case "media-cancel":cancelUpload=true;break;
case "media-inline":await playInline(b.closest(".chat-media"));break;
case "media-unavailable":toast("Ask your admin to update the Google workspace backend.");break;
case "query-new":await queryForm();break;
case "query-open":queryDetail(val);break;
case "query-filter":queryFilter=val;render();break;
case "query-status":await sendQuery({op:b.dataset.operation,id:val});queryDetail(val);break;
case "media-open":await viewMedia(val);break;
case "media-remove":{const form=b.closest("form");if(supportsV09()&&form?.id==="chat-form"){clearBatchDraft(form);break}if(form?.elements.media){form.elements.media.value="";resetMediaLabel(form)}break}
case "welcome":welcome();break;
case "admin-page":if($("#join-form")?.dataset.mode!=="admin")joinPage("admin");break;
case "join-page":case "member-login":closeModal();memberLoginPage();break;
case "remove-photo":await updatePhoto("");break;
case "new-chat":modal(titlebar("New chat")+channels().filter(n=>!pendingDeletes.has(n)).map(n=>'<button class="contact" data-act="channel" data-val="'+esc(n)+'">'+channelAvatar(n)+'<span>'+esc(channelName(n))+'</span></button>').join(""),true);break;
case "hidden-list":modal(titlebar("Hidden chats")+channels().filter(n=>hiddenChats.has(n)&&!deletedChats.has(n)).map(n=>'<button class="contact" data-act="unhide-chat" data-val="'+esc(n)+'">'+channelAvatar(n)+'<span>'+esc(channelName(n))+' · Restore</span></button>').join(""),true);break;
case "hide-chat":case "delete-chat":case "delete-group":{
 const group=!!groupFor(val);
 if(!isAdmin())throw Error("Only admins can delete chats.");
 if(act==="delete-group"&&!group)throw Error("Only a group admin can delete the group.");
 modal(titlebar(group?"Permanently delete group?":"Permanently delete chat?")+'<p><b>'+esc(channelName(val))+'</b></p><p>'+(group?"This removes the group and its messages for everyone. Shared tasks remain assigned to their teammates.":"This permanently deletes this conversation’s messages for everyone. A new message starts a fresh conversation.")+'</p><div class="actions"><button class="button" data-act="close">Cancel</button><button class="button danger" data-act="delete-conversation-confirm" data-scope="'+(group?"group":"everyone")+'" data-val="'+esc(val)+'">Permanently delete</button></div>',true);break}
case "delete-conversation-confirm":await deleteConversation(val,b.dataset.scope);break;
case "hide-confirm":case "unhide-chat":{
 const hide=b.dataset.act==="hide-confirm";
 const last=messages.filter(x=>messageChannel(x)===val).sort((x,y)=>y.created_at.localeCompare(x.created_at))[0];
 await v08Call({action:"hideChat",channel:val,hidden:hide,last:last?.id||""});
 closeModal();chatInfo=false;replyTo="";chatWith=hide?(channels().find(n=>!hiddenChats.has(n))||val):val;mobileChatOpen=!hide;render();if(!hide)focusComposer();break}
case "channel":if(activeModal)closeModal();stopTyping();chatWith=val;replyTo="";chatInfo=false;typingNames=[];mobileChatOpen=true;render();queueReceipts();focusComposer();break;
case "chat-back":chatInfo=false;mobileChatOpen=false;render();break;
case "theme-toggle":animateCampusTheme(themeMode()==="dark"?"light":"dark",b);break;
case "theme-set":animateCampusTheme(val,b);break;
case "profile-tab":profileTab=val;render();break;
case "pin-color":pinColorForm();break;
case "pin-swatch":setPinSelection(val);break;
case "profile-settings":page="Profile";profileTab="Preferences";render();break;
case "notifications":showNotifications();break;
case "clear-notifications":notifications=[];if(!cloud){state.notifications=state.notifications.filter(n=>n.recipient!==me());save()}showNotifications();render();break;
case "notification-open":{let n=notifications.find(x=>x.id===val);if(n?.route)openRoute(n.route);break}
case "test-notify":notify("Workspace notification","Notifications are ready. Click to view your activity.",{type:"notifications"});render();break;
case "select-all":{let all=[...overlay.querySelectorAll('input[name="assignee"]')],checked=all.every(x=>x.checked);all.forEach(x=>x.checked=!checked);break}
case "complete":{let t=tasks.find(x=>x.id===val);if(!t||!canUpdate(t))throw Error("You cannot edit this task.");if(supportsV09()&&t.status!=="Done"){taskSubmitForm(val);break}await mutate("tasks","PATCH",{status:t.status==="Done"?"To do":"Done"},val);taskDetail(val);render();if(t.status!=="Done"){overlay.querySelector(".status[data-s=Done]")?.classList.add("complete-pop");toast({title:"Task approved",body:t.title,route:{type:"task",id:val}})}else toast("Task reopened");break}
case "review":{if(!isAdmin())throw Error("Only admins can request changes.");let t=tasks.find(x=>x.id===val);if(!t||!canUpdate(t))throw Error("You cannot edit this task.");if(supportsV09()&&t.approval?.status==="Pending"){taskSubmitForm(val,"changes");break}await mutate("tasks","PATCH",{status:"Changes"},val);taskDetail(val);render();toast("Changes requested — add revision items below.");overlay.querySelector('.checklist-add input')?.focus();break}
case "delete-task":{let t=tasks.find(x=>x.id===val);if(!t||!canManage(t))throw Error("You cannot delete this task.");modal(titlebar("Delete this task?")+'<p>This removes the task and its comments.</p><div class="actions"><button class="button" data-act="task" data-val="'+val+'">Cancel</button><button class="button danger" data-act="confirm-delete" data-val="'+val+'">Delete permanently</button></div>',true);break}
case "confirm-delete":{closeModal();await mutate("tasks","DELETE",null,val);render();toast("Task deleted");break}
case "open-link":{const url=externalURL(val);if(!url)throw Error("Invalid link");window.open(url,"_blank","noopener,noreferrer");break}
case "signout":if(cloud){modal(titlebar("Sign out?")+'<p>'+(cloud.anonymous?"Your invitation account is linked to this device. Signing out may require administrator recovery and a new invitation.":"You can sign in again with your office credentials.")+'</p><div class="actions"><button class="button" data-act="close">Stay signed in</button><button class="button danger" data-act="confirm-signout">Sign out</button></div>',true)}else modal(titlebar("Local profiles")+'<div class="callout">Switch between profiles on this PC. Local mode is only a preview of the multi-user workspace.</div><div class="tasklist">'+employees.map(p=>'<button class="contact" data-act="switch-person" data-val="'+esc(p.name)+'">'+avatar(p.name)+'<div><b>'+esc(p.name)+'</b><small>'+esc(p.role)+'</small></div></button>').join("")+'</div><div class="actions"><button class="button primary" data-act="local-join">Employee sign in</button></div>',true);break;
case "confirm-signout":if(cloud?.provider==="google")try{await googleCall({action:"logout"})}catch(e){if(e.code!=="unauthorized")throw e}clearChatPrivate();calendarEntries=[];clearInterval(timer);cloud=null;cloudHealthy=false;queries=[];apiVersion=5;notifications=[];if(window.nativeSaveSession)await window.nativeSaveSession("");localData();closeModal();memberLoginPage();break;
case "switch-person":startLocal(val);break;
case "local-join":closeModal();memberLoginPage();break;
}}catch(err){toast(err.message||String(err))}});
document.addEventListener("submit",async e=>{let f=e.target;if(!["pin-color-form","task-form","task-update","comment-form","chat-form","connect-form","reassign-form","invite-form","join-form","member-login-form","reset-password-form","workspace-code-form","query-form","query-reply-form","calendar-form","group-form","message-edit-form","message-forward-form","calendar-rule-form","task-approval-form","task-transfer-form","task-share-form"].includes(f.id))return;e.preventDefault();let btn=f.querySelector('button:not([type="button"])');if(btn){btn.disabled=true;btn.setAttribute("aria-busy","true")}try{let fd=new FormData(f),id=f.dataset.id;
if(f.id==="task-approval-form"){const op=f.dataset.operation,link=String(fd.get("link")||"").trim(),comment=String(fd.get("comment")||"").trim();if(!validLink(link))throw Error("Enter a valid work link");const attachment_id=op==="submit"&&f.elements.media?.files.length?await uploadMedia(f):undefined;const result=await showTaskSaving(id,()=>v08Call({action:"taskAction",op,id,event_id:uid(),link,comment,attachment_id}));render();if(op==="submit"){const task=result?.task||tasks.find(t=>t.id===id);if(task?.approval?.by===me())approvalNotice(task,"sent")}else toast("Approval updated");return}
if(f.id==="task-transfer-form"){const assignees=fd.getAll("assignee");if(!assignees.length)throw Error("Choose at least one employee");await v08Call({action:"taskAction",op:"transfer",id,assignees});taskDetail(id);render();toast("Task transferred");return}
if(f.id==="task-share-form"){const t=tasks.find(t=>t.id===id);if(!t)throw Error("Task unavailable");queueMessage({id:uid(),sender:me(),recipient:String(fd.get("recipient")),body:t.title,task_id:id,created_at:now()});closeModal();toast("Task shared in chat");return}
if(f.id==="group-form"){let g=groupFor(id),photo=f.elements.photo.files[0]?await readPhoto(f.elements.photo.files[0],true):g?.photo||"";if(photo.length>36000)throw Error("Choose a smaller group photo");let gid=id||"group:"+uid();await v08Call({action:"group",op:id?"update":"create",id:gid,name:String(fd.get("name")),description:String(fd.get("description")||""),members:fd.getAll("member"),photo});closeModal();chatWith=gid;mobileChatOpen=true;chatInfo=false;render();return}
if(f.id==="message-edit-form"){await fastMessageAction({action:"chatAction",op:"edit",id,body:String(fd.get("body")||"").trim()});if(f.isConnected)closeModal();return}
if(f.id==="message-forward-form"){const recipients=fd.getAll("recipient").filter(n=>channels().includes(n));if(!recipients.length)throw Error("Choose at least one conversation.");for(const to of recipients)forwardMessageTo(id,to);closeModal();toast("Forwarding to "+recipients.length+" conversation"+(recipients.length===1?"":"s"));return}
if(f.id==="calendar-rule-form"){const mode=String(fd.get("mode")),start=String(fd.get("start")),end=mode==="exception"?start:String(fd.get("end")||"")||null;await v08Call({action:"calendarRule",op:"create",id:uid(),name:String(fd.get("name")),mode,weekday:Number(fd.get("weekday")),start,end});closeModal();render();toast("Calendar rule saved");return}
if(f.id==="connect-form"){await connect(f);return}
if(f.id==="join-form"){await redeemInvitation(fd,f.dataset.mode);return}
if(f.id==="invite-form"){await generateInvitation(fd);return}
if(f.id==="member-login-form"){if(loginBusy)return;loginBusy=true;try{await memberSignIn(fd)}finally{loginBusy=false}return}
if(f.id==="pin-color-form"){await savePinColor(String(fd.get("hex")||""));return}
if(f.id==="reset-password-form"){await changeAccount("reset",id,String(fd.get("password")));return}
if(f.id==="workspace-code-form"){let raw=String(fd.get("code")).trim();let info=isGoogleURL(raw)?{provider:"google",url:raw,key:""}:raw.startsWith("SKOOL-WORKSPACE-")?b64decode(raw.slice(16)):null;if(!info)throw Error("Paste a valid Google workspace /exec URL.");validateProject(info.url,info.key||"");state.cloud={...state.cloud,url:info.url,key:info.key||"",provider:isGoogleURL(info.url)?"google":"supabase"};save();closeModal();memberLoginPage();return}
if(f.id==="reassign-form"){let t=tasks.find(x=>x.id===id),names=fd.getAll("assignee");if(!t||!canManage(t)||!names.length)throw Error("Choose at least one permitted assignee.");await mutate("tasks","PATCH",{assignees:names},id);taskDetail(id);render();toast("Task reassigned");return}
if(f.id==="query-form"||f.id==="query-reply-form"){if(f.id==="query-form"&&!queryTasks().some(t=>t.id===fd.get("task_id")))throw Error("Choose an available task.");let body=String(fd.get("body")||"").trim(),attachment_id=await uploadMedia(f);if(!body&&!attachment_id)throw Error("Enter a question or attach media.");let qid=f.id==="query-form"?uid():id;await sendQuery({op:f.id==="query-form"?"create":"reply",id:qid,task_id:String(fd.get("task_id")||""),body,attachment_id});queryDetail(qid);render();toast("Query sent");return}
if(f.id==="calendar-form"){const start=String(fd.get("start")),end=String(fd.get("end"));if(!start||!end||end<start)throw Error("Choose a valid date range.");await calendarSend({op:"create",id:uid(),kind:f.dataset.kind,time:fd.get("time"),assigned:fd.get("assigned"),start,end,title:String(fd.get("title")||""),reason:String(fd.get("reason")||"")});calendarDay=start;calendarMonth=new Date(start+"T12:00:00");calendarMonth.setDate(1);closeModal();render();toast(f.dataset.kind==="leave"?"Leave request sent":"Office event added");return}
if(f.id==="task-form"){let names=fd.getAll("assignee");if(!names.length&&!fd.get("groupId"))throw Error("Choose at least one employee.");let row={groupId:fd.get("groupId")||"",title:String(fd.get("title")).trim(),description:String(fd.get("description")).trim(),kind:tasks.find(t=>t.id===id)?.kind||f.dataset.kind||"Task",brand:String(fd.get("brand")||"").trim(),priority:tasks.find(t=>t.id===id)?.priority||f.dataset.priority||"This week",assignees:names,due:fd.get("due")||null,status:String(fd.get("status")),link:fd.getAll("links").map(x=>String(x).trim()).filter(Boolean)[0]||"",references:fd.getAll("references").map(x=>String(x).trim()).filter(Boolean),links:fd.getAll("links").map(x=>String(x).trim()).filter(Boolean)};if(!supportsV10()){delete row.references;delete row.links;}if(!row.title)throw Error("Enter a task title.");if(!validLink(row.link)||[...(row.links||[]),...(row.references||[])].some(x=>!validLink(x)))throw Error("Enter a valid work link.");const bulk=String(fd.get("bulk_titles")||"").split(/\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const [title,brand,due,people,...extra]=line.split("|").map(x=>x.trim());const assignees=people?people.split(",").map(x=>x.trim()):row.assignees;if(extra.length||!title||title.length>140||(brand||"").length>80||(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due))||assignees.some(n=>!employees.some(p=>p.name===n)))throw Error("Invalid bulk task: "+title);return {...row,title,brand:brand||row.brand,due:due||row.due,assignees}});if(bulk.length>20)throw Error("Maximum 20 additional tasks");if(id){let t=tasks.find(x=>x.id===id);if(!canManage(t))throw Error("Task is unavailable.");await saveTaskFormFast(f,()=>mutate("tasks","PATCH",row,id))}else {id=uid();const attachment_id=await uploadMedia(f);if(!bulk.length)await saveTaskFormFast(f,()=>mutate("tasks","POST",{...row,attachment_id,id,created_by:me(),created_at:now()}));else{await mutate("tasks","POST",{...row,attachment_id,id,created_by:me(),created_at:now()});for(const item of bulk){await mutate("tasks","POST",{...item,id:uid(),created_by:me(),created_at:now()})}if(f.isConnected)closeModal()}}render();toast("Task saved");return}
if(f.id==="task-update"){let status=String(fd.get("status")),link=String(fd.get("link")).trim();if(!validLink(link))throw Error("Enter a valid link");if(status==="Done"&&(tasks.find(t=>t.id===id)?.checklist||[]).some(x=>!x.done))throw Error("Finish every checklist item before approval.");await showTaskSaving(id,()=>mutate("tasks","PATCH",{status,link},id));render();toast("Task updated");return}
if(f.id==="comment-form"){let body=String(fd.get("body")).trim();let attachment_id=await uploadMedia(f);if(!body&&!attachment_id)throw Error("Write a comment or attach media.");await mutate("task_comments","POST",{id:uid(),task_id:id,author:me(),body,attachment_id,created_at:now()});taskDetail(id);toast("Comment added");return}
if(f.id==="chat-form"&&supportsV09()){
 const body=String(fd.get("body")||"").trim(),d=batchFiles.get(f),files=d?.files||[...(f.elements.media?.files||[])],mode=d?.mode||(f.elements.media?.dataset.document==="yes"?"document":"media"),recipient=chatWith;
 if(!body&&!files.length)return;
 const row={id:uid(),sender:me(),recipient,body,reply_id:replyTo||undefined,created_at:now()};
 if(files.length){if(files.length>100)throw Error("Choose up to 100 files at once.");files.forEach(x=>validateMedia(x,mode==="document"))}
 // Clear the composer before sending; attachment references are already captured.
 replyTo="";clearBatchDraft(f);f.reset();stopTyping(files.length>0);updateHTML($(".reply-draft"),"");$("#chat-form textarea[name=body]")?.focus();
 if(files.length){let part=[],size=0,first=true;for(const file of files){if(part.length&&(part.length===8||size+file.size>batchLimit)){queueBatch(first?row:{...row,id:uid(),body:"",reply_id:undefined},part,mode);first=false;part=[];size=0}part.push(file);size+=file.size}if(part.length)queueBatch(first?row:{...row,id:uid(),body:"",reply_id:undefined},part,mode)}else queueMessage(row);
 return;
}
if(f.id==="chat-form"){let body=String(fd.get("body")).trim(),recipient=chatWith,session=cloud,files=[...(f.elements.media?.files||[])],reply=replyTo;if(!body&&!files.length)return;
 const doc=f.elements.media?.dataset.document==="yes";if(files.length>8)throw Error("Choose up to 8 attachments at once.");
 if(files.length){let sent=sentBatchFiles.get(f)||new Set();sentBatchFiles.set(f,sent);for(let i=0;i<files.length;i++){const file=files[i];if(sent.has(file))continue;const attachment_id=await uploadMedia(f,file,doc);if(cloud!==session)return;const uploaded=formMedia.get(f);queueMessage({id:uid(),sender:me(),recipient,body:i===0?body:"",attachment_id,attachment:uploaded?.attachment,reply_id:i===0?reply:undefined,created_at:now()});sent.add(file);formMedia.delete(f)}}else queueMessage({id:uid(),sender:me(),recipient,body,reply_id:reply||undefined,created_at:now()});
 replyTo="";f.reset();formMedia.delete(f);sentBatchFiles.delete(f);resetMediaLabel(f);stopTyping();refreshChat();$(".composer textarea[name=body]")?.focus()}

}catch(err){if(f.id==="join-form"&&$("#join-error"))$("#join-error").textContent=err.message;else if(f.id==="member-login-form"&&$("#member-error"))$("#member-error").textContent=err.message;else if(f.id==="invite-form"&&$("#invite-error"))$("#invite-error").textContent=err.message;else if(f.id==="workspace-code-form"&&$("#workspace-code-error"))$("#workspace-code-error").textContent=err.message;else if(f.id==="connect-form"&&$("#connection-error"))$("#connection-error").textContent=err.message;else toast(err.message||String(err))}finally{if(btn){btn.disabled=f.id==="query-form"&&!queryTasks().length;btn.removeAttribute("aria-busy")}}});
document.addEventListener("change",async e=>{try{if(e.target.name==="media"){const f=e.target.closest("form");if(supportsV09()&&f?.id==="chat-form"){showBatchDraft(f,e.target.files,e.target.dataset.document==="yes"?"document":undefined);return}formMedia.delete(f);sentBatchFiles.delete(f);resetMediaLabel(f);if(e.target.files[0])try{[...e.target.files].forEach(file=>validateMedia(file,e.target.dataset.document==="yes"))}catch(err){e.target.value="";resetMediaLabel(f);throw err}}if(e.target.name==="start"&&e.target.closest("#calendar-form")&&e.target.form.elements.end.value<e.target.value)e.target.form.elements.end.value=e.target.value;if(e.target.id==="work-priority"){workPriority=e.target.value;render()}if(e.target.name==="priority"&&e.target.closest("#task-form")){e.target.form.elements.due.value=addDays(priorities.find(x=>x.name===e.target.value)?.days||0)}if(e.target.id==="join-photo"&&e.target.files[0]){const file=e.target.files[0];e.target.value="";const chosen=await chooseProfileCrop(file,e.target);if(chosen&&$("#join-avatar")){joinPhoto=chosen.photo;$("#join-avatar").innerHTML='<img src="'+joinPhoto+'" alt="Profile photo">'}}if(e.target.id==="profile-photo"&&e.target.files[0]){const file=e.target.files[0],session=cloud,name=me();e.target.value="";if(photoSaving)throw Error("Photo is already being updated.");const chosen=await chooseProfileCrop(file,e.target);if(chosen&&cloud===session&&me()===name)await updatePhoto(chosen.photo,file,chosen.crop);}}catch(err){toast(err.message)}if(e.target.dataset.pref){state.prefs[e.target.dataset.pref]=e.target.checked;save();applyPrefs()}});
document.addEventListener("input",e=>{if(e.target.id==="work-search"){workSearch=e.target.value;let start=e.target.selectionStart;render();let inp=$("#work-search");inp.focus();inp.setSelectionRange(start,start)}});

const particleCount=isMobile?44:16;for(let i=0;i<particleCount;i++){let d=document.createElement("i"),star=i%7===0;d.className=star?"dust star":"dust";let size=1+i%3,duration=12+(i*7%9);d.style.cssText="--size:"+size+"px;--travel:"+((i*13%65)-32)+"px;left:"+((i*37.31+7)%99)+"%;bottom:-10px;animation-duration:"+duration+"s;animation-delay:-"+((i*1.73)%duration)+"s;--alpha:"+(.15+(i%6)*.05)+";--pulse:"+(3+i%3)+"s";$("#particles").append(d)}
document.addEventListener("pointerover",e=>{const b=e.target.closest(".button,.nav button,.chip,.contact,.icon-btn,.task-card,.profile-tabs button");if(b){b.style.setProperty("--cursor-x","50%");b.style.setProperty("--cursor-y","50%") }},{passive:true});


const MEDIA_TYPES=["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","video/quicktime","audio/webm","audio/mp4","audio/ogg","application/octet-stream"];
function mediaPicker(compact=false){if(!supportsV06())return compact?'<button type="button" class="icon-btn" data-act="media-unavailable" aria-label="Attach media">'+icon("paperclip")+'</button>':'<small class="sub">Update the workspace backend to attach images and videos.</small>';const picker=supportsV08()&&compact?'<button type="button" class="button media-label" data-act="attach-menu" title="Attach file">'+icon("paperclip")+'</button><div class="attach-menu" hidden><button type="button" data-act="attach-type" data-val="document">'+icon("file")+' Document</button><button type="button" data-act="attach-type" data-val="media">'+icon("image")+' Photos &amp; videos</button></div><input type="file" name="media" multiple hidden>':'<label class="button media-label" title="Attach an image or video">'+icon("paperclip")+(compact?"":" Attach image / video")+'<input type="file" name="media" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"></label>';return '<div class="media-picker '+(compact?"compact":"")+'">'+picker+'<span class="media-filename" aria-live="polite"></span><button type="button" class="icon-btn media-remove" data-act="media-remove" aria-label="Remove attachment" hidden>'+icon("close")+'</button><small class="media-progress" aria-live="polite"></small><button type="button" class="button small transfer-cancel" data-act="media-cancel" hidden>Cancel</button></div>'}
function fileMime(f){const fallback={jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime"};return MEDIA_TYPES.includes(f.type.split(";")[0])?f.type.split(";")[0]:fallback[f.name.split(".").pop().toLowerCase()]||""}
function validateMedia(f,doc=false){let mime=supportsV08()&&(doc||!fileMime(f))?"application/octet-stream":fileMime(f);if(!mime||!f.size||f.size>batchLimit)throw Error("Choose a supported image, video or document up to 1 GB.");return mime}
function resetMediaLabel(form){if(!form)return;let file=form.elements.media?.files[0],label=form.querySelector(".media-filename"),remove=form.querySelector(".media-remove"),progress=form.querySelector(".media-progress");if(label)label.textContent=file?(form.elements.media.files.length>1?form.elements.media.files.length+" files":file.name):"";if(remove)remove.hidden=!file;if(progress)progress.textContent=""}
const bytes64=bytes=>{let raw="";for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw)}
function decodeBytes(data){let raw=atob(data),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);return bytes}
async function mediaCall(packet){for(let i=0;;i++){try{return await googleCall({action:"media",...packet})}catch(e){if(i>=3||!(["busy","network"].includes(e.code)||e.name==="TypeError"||e.name==="SyntaxError"))throw e;await new Promise(r=>setTimeout(r,700*(i+1)))}}}
const sentBatchFiles=new WeakMap(),uploadResume=new WeakMap();let cancelUpload=false;
async function uploadMedia(form,file=null,doc=false){
 const f=file||form?.elements.media?.files[0];if(!f)return undefined;
 if(!supportsV06())throw Error("Ask your admin to update the workspace backend.");
 if(mediaLoading)throw Error("Another media transfer is in progress.");
 const mime=validateMedia(f,doc),cached=formMedia.get(form);if(cached?.file===f)return cached.id;
 const session=cloud,prior=uploadResume.get(form),id=prior?.file===f&&prior.session===session?prior.id:uid();
 if(prior&&prior.id!==id&&prior.session===session)capturedMedia(session,{op:"abort",id:prior.id}).catch(()=>{});
 uploadResume.set(form,{file:f,id,session});const progress=form.querySelector(".media-progress");mediaLoading=true;cancelUpload=false;
 const cancel=form.querySelector(".transfer-cancel");if(cancel)cancel.hidden=false;
 const show=t=>{if(progress)progress.textContent=t};
 const check=()=>{if(cloud!==session||cancelUpload)throw Error(cancelUpload?"Upload cancelled":"Session changed.")};
 try{
  show("Preparing upload…");
  const attachment=await uploadFileParts(f,mime,id,p=>capturedMedia(session,p),check,n=>show(form?.id==="v10-brand-form"&&n===0?"Starting upload…":"Uploading "+Math.round(n/f.size*100)+"%"));
  formMedia.set(form,{file:f,id,attachment});uploadResume.delete(form);
  if(f.size<=48*1024*1024)try{cacheMedia(id,new Blob([f],{type:mime}))}catch{}
  show("Uploaded");return id;
 }catch(e){
  if(cancelUpload&&cloud===session){uploadResume.delete(form);try{await capturedMedia(session,{op:"abort",id})}catch{}}
  show(cancelUpload?"Upload cancelled":"Upload paused — retry to resume");throw e;
 }finally{mediaLoading=false;if(cancel)cancel.hidden=true}
}
function attachmentHTML(a){if(!a||!a.id)return "";return '<button type="button" class="attachment-card" data-act="media-open" data-val="'+esc(a.id)+'">'+icon(a.mime?.startsWith("video/")?"work":"link")+'<span><b>'+esc(a.name)+'</b><small>'+ (Number(a.size)/1048576).toFixed(1)+' MB · '+(a.mime==="application/octet-stream"?"Document":a.mime?.startsWith("video/")?"Video":"Image")+'</small></span>'+icon("arrow")+'</button>'}
function findAttachment(id){return [...tasks,...comments,...messages,...[...outbox.values()].map(x=>x.row),...queries,...queries.flatMap(q=>q.events||[])].flatMap(attachmentsOf).concat(brands.flatMap(b=>[...(b.logos||[]),...(b.fields||[]).map(f=>f.asset).filter(Boolean)])).find(x=>x?.id===id)}
function safeThumb(a){return typeof a?.preview==="string"&&a.preview.length<=12000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(a.preview)?a.preview:""}
function makeMediaThumb(file,mime){return new Promise(resolve=>{
 let url="",element,settled=false,timer;const finish=(value="")=>{if(settled)return;settled=true;clearTimeout(timer);element?.removeAttribute("src");if(url)URL.revokeObjectURL(url);resolve(value)};
 try{
  url=URL.createObjectURL(file);element=document.createElement(mime.startsWith("video/")?"video":"img");
  function draw(){try{
   const w=element.videoWidth||element.naturalWidth,h=element.videoHeight||element.naturalHeight;if(!w||!h)return finish();
   const c=document.createElement("canvas");for(const edge of [560,448,336,256,192,144]){
    const scale=Math.min(1,edge/Math.max(w,h));c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(element,0,0,c.width,c.height);
    for(const q of [.86,.72,.60]){const jpeg=c.toDataURL("image/jpeg",q);if(jpeg.length<=12000)return finish(jpeg)}
   }
   finish();
  }catch{finish()}}
  element.onerror=()=>finish();if(element.tagName==="VIDEO"){element.muted=true;element.playsInline=true;element.preload="auto";element.onloadeddata=draw;}else element.onload=draw;timer=setTimeout(()=>finish(),2500);element.src=url;
 }catch{finish()}
})}
function chatAttachment(a){if(!a?.id)return "";if(a.mime?.startsWith("audio/"))return '<button class="button" data-act="voice-play" data-val="'+esc(a.id)+'">▶ Voice message · '+esc(a.name)+'</button>';if(a.mime==="application/octet-stream")return '<button type="button" class="attachment-card document-card" data-act="media-download" data-val="'+esc(a.id)+'">'+icon("file")+'<span><b>'+esc(a.name)+'</b><small>'+(a.size/1048576).toFixed(1)+' MB · Document</small></span>'+icon("download")+'</button>';const video=a.mime?.startsWith("video/"),thumb=safeThumb(a)||thumbCache.get(a.id),cached=mediaCache.get(a.id);return '<div class="chat-media '+(video?"video-media":"image-media")+'" data-media-id="'+esc(a.id)+'" data-kind="'+(video?"video":"image")+'"><button type="button" class="media-tile" data-act="'+(video?"media-inline":"media-open")+'" data-val="'+esc(a.id)+'" aria-label="'+(video?"Play video":"Open image")+'">'+(thumb||(!video&&cached)?'<img draggable="false" src="'+esc(!video&&cached?cached.url:thumb)+'" alt="'+esc(a.name)+'" loading="lazy">':'<div class="media-placeholder">'+icon(video?"play":"link")+'</div>')+(video?'<span class="media-play">'+icon("play")+'</span>':"")+'<span class="media-tile-name">'+esc(a.name)+'</span></button><small class="inline-media-status" aria-live="polite"></small></div>'}
function clearChatPrivate(){closePhotoCrop(false);closeMemberProfile(false);syncTicket="";for(const n of notifications)if(n.route?.messageId)window.nativeDismissNotification?.(n.route.messageId);resetSyncHealth();fastEpoch++;fastLocks.clear();clearTimeout(sendSyncTimer);deletedChats.clear();pendingDeletes.clear();attendancePerson=attendanceMonth=attendanceDay="";attendanceCache.clear();attendanceLoading.clear();clockPending=null;historyIDs=new Set();remoteOlder={};historyLoading=false;syncSnapshot="";syncBaseline=null;lastFullSync=0;clearTimeout(receiptTimer);receiptTimer=null;campus={};boardTab=0;hiddenChats=new Set();thumbCache.clear();brands=[];scheduled=[];receiptPending.clear();clearBatchDraft($("#chat-form"));presence={};annotationState=null;for(const item of outbox.values())if(item.files)item.aborted=true;chatIndexSource=null;historyChannel="";historyLimit=0;groups=[];stars.clear();calendarRules=[];typingNames=[];chatInfo=false;replyTo="";chatSearch="";clearTimeout(typingTimer);outbox.clear();for(const x of mediaCache.values())URL.revokeObjectURL(x.url);mediaCache.clear();mediaRequests.clear();autoMediaObserver?.disconnect()}
function cacheMedia(id,blob){
 if(mediaCache.has(id)){URL.revokeObjectURL(mediaCache.get(id).url);mediaCache.delete(id)}
 let size=[...mediaCache.values()].reduce((n,x)=>n+x.blob.size,0);
 while(mediaCache.size>=20||size+blob.size>48*1024*1024){const old=[...mediaCache].find(([key])=>!document.querySelector('[data-media-id="'+key+'"] video:not([paused])'));if(!old)break;URL.revokeObjectURL(old[1].url);size-=old[1].blob.size;mediaCache.delete(old[0])}
 mediaCache.set(id,{blob,url:URL.createObjectURL(blob)})
}
async function loadMediaBlob(a){
 if(mediaCache.has(a.id)){const entry=mediaCache.get(a.id);mediaCache.delete(a.id);mediaCache.set(a.id,entry);return entry.blob;}if(mediaRequests.has(a.id))return mediaRequests.get(a.id);
 const session=cloud;const request=(async()=>{let parts=[],total=1;for(let i=0;i<total;){if(cloud!==session)throw Error("Session changed.");if(supportsV07()){let x=await mediaCall({op:"getBatch",id:a.id,index:i,count:4});if(!Array.isArray(x.data)||!x.data.length||x.data.length>4||x.index!==i||!Number.isInteger(x.total)||x.total<1||x.total>512||i+x.data.length>x.total)throw Error("Invalid media response");total=x.total;parts.push(...x.data.map(decodeBytes));i+=x.data.length;}else{let x=await mediaCall({op:"get",id:a.id,index:i});if(!Number.isInteger(x.total)||x.total<1||x.total>512||x.index!==i)throw Error("Invalid media response");total=x.total;parts.push(decodeBytes(x.data));i++}}
 if(cloud!==session)throw Error("Session changed.");const blob=new Blob(parts,{type:a.mime});if(blob.size!==a.size)throw Error("Incomplete media download.");cacheMedia(a.id,blob);return blob;})();
 mediaRequests.set(a.id,request);try{return await request}finally{if(mediaRequests.get(a.id)===request)mediaRequests.delete(a.id)}
}
const LARGE_PREVIEW=32*1024*1024;
function mediaURL(a,download=false){return "/api/workspace?media="+encodeURIComponent(a.id)+(download?"&download=1":"")}
async function* mediaByteChunks(a,session=cloud){
 const step=2*1024*1024;
 for(let offset=0;offset<a.size;){
  if(cloud!==session)throw Error("Session changed");
  const end=Math.min(a.size-1,offset+step-1);let bytes;
  for(let attempt=0;;attempt++){
   try{
    const r=await fetch(mediaURL(a),{headers:{Range:"bytes="+offset+"-"+end},cache:"no-store",credentials:"same-origin"});
    if(r.status===401||r.status===403)throw Object.assign(Error("Attachment access denied"),{permanent:true});
    if(r.status!==206||r.headers.get("content-range")!=="bytes "+offset+"-"+end+"/"+a.size)throw Error("Invalid media range");
    bytes=new Uint8Array(await r.arrayBuffer());if(bytes.length!==end-offset+1)throw Error("Incomplete media range");break;
   }catch(e){if(e.permanent||attempt>=3||cloud!==session)throw e;await new Promise(r=>setTimeout(r,500*(attempt+1)))}
  }
  if(cloud!==session)throw Error("Session changed");
  yield bytes;offset=end+1;
 }
}
async function saveLargeMedia(a){
 const session=cloud;
 if(typeof window.showSaveFilePicker!=="function"){
  // Fallback uses a browser download (no JavaScript whole-file base64 allocation).
  const link=document.createElement("a");link.href=mediaURL(a,true);link.download=a.name;document.body.append(link);link.click();link.remove();toast("Download requested");return;
 }
 let handle;try{handle=await window.showSaveFilePicker({suggestedName:a.name})}catch(e){if(e.name==="AbortError")return;throw e}
 const writer=await handle.createWritable(),progress=document.createElement("div");progress.className="zip-progress";document.body.append(progress);let written=0;
 try{for await(const bytes of mediaByteChunks(a,session)){await writer.write(bytes);written+=bytes.length;progress.textContent="Downloading "+Math.round(written/a.size*100)+"%"}await writer.close();toast("Saved "+a.name)}
 catch(e){await writer.abort().catch(()=>{});throw e}finally{progress.remove()}
}
let autoMediaBusy=false;
const thumbCache=new Map();
function observeChatMedia(){
 if(document.hidden||typeof IntersectionObserver==="undefined")return;
 if(!autoMediaObserver)autoMediaObserver=new IntersectionObserver(entries=>{
  for(const e of entries){
   const tile=e.target;if(!e.isIntersecting||autoMediaBusy||mediaLoading||!tile.isConnected)continue;
   autoMediaObserver.unobserve(tile);
   const id=tile.dataset.mediaId,a=findAttachment(id);if(!a||!a.mime?.startsWith("image/"))continue;
   const session=cloud,label=tile.querySelector(".inline-media-status");if(!label)continue;
   autoMediaBusy=true;
   if(!tile.querySelector("img"))label.textContent="Loading preview…";
   (async()=>{
    const large=a.size>LARGE_PREVIEW;
    if(!large)await loadMediaBlob(a);
    const original=large?mediaURL(a):mediaCache.get(id)?.url;if(cloud!==session||!original||!tile.isConnected)return;
    const img=tile.querySelector(".media-tile img")||document.createElement("img");
    img.alt=a.name;img.decoding="async";
    if(large){label.textContent="Loading full-quality image…";img.onload=()=>{label.textContent="";tile.dataset.originalReady="yes";img.onload=img.onerror=null};img.onerror=()=>{label.textContent="Tap to open original";tile.dataset.originalReady="failed";img.onload=img.onerror=null};tile.dataset.originalReady="loading";}
    img.src=original;if(!large){tile.dataset.originalReady="yes";label.textContent=""}
    tile.querySelector(".media-placeholder")?.replaceWith(img);
   })().catch(()=>{if(tile.isConnected&&cloud===session){tile.dataset.originalReady="failed";label.textContent="Tap to open"}})
    .finally(()=>{autoMediaBusy=false;autoMediaObserver.disconnect();setTimeout(observeChatMedia,150)});
   break;
  }
 },{root:null,rootMargin:"0px"});
 document.querySelectorAll('.chat-media[data-kind="image"]').forEach(tile=>{
  if(tile.dataset.originalReady)return;
  const cached=mediaCache.get(tile.dataset.mediaId),img=tile.querySelector(".media-tile img");
  if(cached&&img?.getAttribute("src")===cached.url){tile.dataset.originalReady="yes";return}
  autoMediaObserver.observe(tile);
 });
}
async function playInline(tile){if(!tile)return;let a=findAttachment(tile.dataset.mediaId),label=tile.querySelector(".inline-media-status");if(!a)return;if(tile.querySelector("video"))return;label.textContent="Loading video…";try{if(a.size<=LARGE_PREVIEW)await loadMediaBlob(a);if(!tile.isConnected)return;let v=document.createElement("video");v.controls=true;v.playsInline=true;v.preload="metadata";v.src=a.size>LARGE_PREVIEW?mediaURL(a):mediaCache.get(a.id).url;if(safeThumb(a))v.poster=safeThumb(a);v.onerror=()=>label.textContent="This device cannot play this video format.";tile.querySelector(".media-tile")?.replaceWith(v);label.textContent="";v.play()?.catch(()=>{});if(supportsV10()){const b=document.createElement("button");b.className="button small";b.textContent="Video feedback";b.onclick=()=>videoFeedback(a.id,v.currentTime);tile.append(b)}}catch(e){if(tile.isConnected)label.textContent="Could not load. Tap to retry."}}
async function viewMedia(id){let a=findAttachment(id);if(a?.mime==="application/octet-stream")return downloadMedia(id);if(!a||!MEDIA_TYPES.includes(a.mime))throw Error("Attachment not found.");modal(titlebar(a.name)+'<div class="callout" id="media-loading">Loading attachment…</div>',true);let marker=$("#media-loading");try{const large=a.size>LARGE_PREVIEW;let blob=large?null:await loadMediaBlob(a);if(!marker?.isConnected)return;if(blob)mediaPreviewURL=URL.createObjectURL(blob);marker.replaceChildren();marker.className="media-viewer";marker.dataset.mediaId=a.id;const el=document.createElement(a.mime.startsWith("image/")?"img":"video");el.src=large?mediaURL(a):mediaPreviewURL;if(el.tagName==="VIDEO"){el.controls=true;el.playsInline=true;el.preload="metadata"}else el.alt=a.name;el.onerror=()=>{if(marker.isConnected)marker.textContent="This device cannot display this media format."};marker.append(el);if(a.mime.startsWith("image/"))installImageZoom(marker,el);const actionBar=document.createElement("div");actionBar.className="qol-media-actions";marker.append(actionBar);if(a.mime.startsWith("image/")){const copy=document.createElement("button");copy.className="button";copy.dataset.act="qol-copy-image";copy.dataset.val=a.id;copy.textContent="Copy image";actionBar.append(copy)}if(supportsV08()){const dl=document.createElement("button");dl.className="button";dl.dataset.act="media-download";dl.dataset.val=a.id;dl.textContent="Download original";actionBar.append(dl);const source=messages.find(m=>!m.deleted&&messageChannel(m)===chatWith&&attachmentsOf(m).some(x=>x.id===a.id));if(supportsV10()&&source&&/^(image|video)\//.test(a.mime)){const ab=document.createElement("button");ab.className="button primary";ab.dataset.act="feedback-create";ab.dataset.val=source.id;ab.dataset.asset=a.id;ab.textContent="Add annotations / comments";actionBar.append(ab)}else if(supportsV09()&&a.mime.startsWith("image/")&&a.size<=LARGE_PREVIEW){const ab=document.createElement("button");ab.className="button primary";ab.dataset.act="annotation-open";ab.dataset.val=a.id;ab.textContent="Annotate image";actionBar.append(ab)}}}catch(e){if(marker?.isConnected)marker.textContent=e.message}}
function queriesHome(){if(!supportsV06())return '<div class="section-head"><h2>Queries</h2></div><div class="blank">Update the Google backend to enable task queries and attachments.</div>';let pending=queries.filter(q=>q.status==="Pending").length,list=queries.filter(q=>queryFilter==="All"||q.status===queryFilter);return '<div class="section-head between"><div><h2>Queries</h2><p class="sub">'+pending+' pending · Questions about assigned work</p></div><button class="button primary small" data-act="query-new">'+icon("plus")+' New query</button></div><div class="tabs query-tabs">'+["Pending","Resolved","All"].map(x=>'<button class="chip '+(x===queryFilter?"active":"")+'" data-act="query-filter" data-val="'+x+'">'+x+'</button>').join("")+'</div><div class="query-list">'+(list.length?list.map(q=>'<button class="query-card" data-act="query-open" data-val="'+esc(q.id)+'"><div><b>'+esc(q.task_title)+'</b><small>'+esc(q.author)+(q.brand?" · "+esc(q.brand):"")+'</small><p>'+esc(q.body||q.attachment?.name||"Attachment")+'</p></div><span class="query-status">'+esc(q.status)+'</span></button>').join(""):'<div class="blank">No '+(queryFilter==="All"?"":queryFilter.toLowerCase()+" ")+'queries</div>')+'</div>'}
function queryTasks(){return taskOrder(tasks.filter(t=>canUpdate(t)))}
function queryTaskOptions(list){return list.length?'<option value="">Choose a task</option>'+list.map(t=>'<option value="'+esc(t.id)+'">'+esc((t.brand?t.brand+" · ":"")+t.title+" · "+statusLabel(t.status))+'</option>').join(""):'<option value="">No tasks available</option>'}
function refreshQueryTasks(){
 const el=document.querySelector("#query-form select[name=task_id]");if(!el)return;
 const list=queryTasks(),html=queryTaskOptions(list),selected=el.value;
 if(el.innerHTML!==html){
  if(campusPicker?.el===el)closeCampusPicker(false);
  el.innerHTML=html;el.value=list.some(t=>t.id===selected)?selected:"";
 }
 el.disabled=!list.length;el.dispatchEvent(new Event("change"));const button=el.form.querySelector('button[type=submit],button:not([type])');if(button&&!button.hasAttribute("aria-busy"))button.disabled=!list.length;
}
async function queryForm(){if(!supportsV06())throw Error("Update the workspace backend first.");let mine=queryTasks();modal(titlebar("Ask a task query")+'<form id="query-form"><div class="field"><label>Task</label><select name="task_id" required '+(!mine.length?"disabled":"")+'>'+queryTaskOptions(mine)+'</select></div><div class="field"><label>Your question</label><textarea name="body" maxlength="2000" placeholder="What do you need help with?"></textarea></div>'+mediaPicker()+'<p class="sub">Workspace admins will be notified.</p><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary" '+(!mine.length?"disabled":"")+'>Send query</button></div></form>',true);
 const session=cloud,form=$("#query-form");
 // Use the same authoritative task snapshot as Work. Do not overwrite an active local write.
 while(cloud===session&&form?.isConnected&&(syncing||activeWrites||historyLoading))await new Promise(r=>setTimeout(r,80));
 if(cloud!==session||!form?.isConnected)return;
 await pull(false,null,true);
 if(cloud===session&&form.isConnected)refreshQueryTasks();
}
function queryDetail(id){let q=queries.find(x=>x.id===id);if(!q)throw Error("Query is unavailable.");modal(titlebar(q.task_title)+'<div class="row wrap"><span class="query-status">'+esc(q.status)+'</span><small class="sub">'+esc(q.author)+(q.brand?" · "+esc(q.brand):"")+'</small></div><div class="comment"><small>'+esc(q.author)+'</small>'+messageText(q.body)+attachmentHTML(q.attachment)+'</div>'+q.events.map(e=>'<div class="comment"><small>'+esc(e.author)+' · '+formatTime(e.created_at)+'</small>'+messageText(e.kind==="reply"?e.body:e.kind==="resolve"?"Resolved the query":"Reopened the query")+attachmentHTML(e.attachment)+'</div>').join("")+(q.status==="Pending"?'<form id="query-reply-form" data-id="'+esc(q.id)+'"><div class="field"><textarea name="body" maxlength="1200" placeholder="Add a reply…"></textarea></div>'+mediaPicker()+'<button class="button primary small">Send reply</button></form>':"")+(isAdmin()?'<div class="actions"><button class="button" data-act="query-status" data-val="'+esc(q.id)+'" data-operation="'+(q.status==="Resolved"?"reopen":"resolve")+'">'+(q.status==="Resolved"?"Reopen query":"Resolve query")+'</button></div>':""),true)}
async function writeAndReconcile(packet,accept){
 const session=cloud;fastEpoch++;activeWrites++;
 try{
  const result=await googleCall(packet);
  if(cloud!==session)throw Error("Session changed before confirmation");
  if(accept(result)){scheduleSendSync();return result}
  // Compatibility fallback for an older server that doesn't return the saved record.
  activeWrites=Math.max(0,activeWrites-1);
  try{while(syncing&&cloud===session)await new Promise(r=>setTimeout(r,60));if(cloud!==session)throw Error("Session changed before confirmation");await pull();return result}
  finally{activeWrites++}
 }finally{activeWrites=Math.max(0,activeWrites-1)}
}
function replaceSavedRow(rows,row){return [...rows.filter(x=>x.id!==row.id),row]}
async function sendQuery(packet){
 if(!supportsV06())throw Error("Update the workspace backend first.");
 return writeAndReconcile({action:"query",...packet},result=>{
  if(!result.query)return false;
  queries=replaceSavedRow(queries,result.query).sort((a,b)=>b.updated_at.localeCompare(a.updated_at));return true
 })
}
const dateKey=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function calendarLabel(x){return x.kind==="leave"?x.author+" · Leave":x.title+(x.time?" · "+formatClock12(x.time)+" IST"+(x.assigned?" · "+x.assigned:""):"")}
function calendarClass(x){return x.kind==="holiday"?"holiday":x.kind==="closure"?"closure":x.status.toLowerCase()}
function calendarPage(){
 if(!supportsV07())return '<div class="heading"><h1>Calendar</h1><p>Office holidays and leave requests</p></div><div class="blank">Your admin needs to deploy workspace backend v0.7 before using the calendar.</div>';
 const month=calendarMonth.getMonth(),year=calendarMonth.getFullYear(),first=new Date(year,month,1),start=new Date(year,month,1-first.getDay()),todayKey=addDays(0),active=calendarEntries.concat(birthdayRows(year)).filter(x=>!["Rejected","Cancelled"].includes(x.status)),pending=calendarEntries.filter(x=>x.kind==="leave"&&x.status==="Pending"),mine=calendarEntries.filter(x=>x.kind==="leave"&&x.author===me());
 const dayCells=Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const key=dateKey(d),events=active.filter(x=>key>=x.start&&key<=x.end).concat(recurringFor(key));return '<button class="calendar-cell '+(d.getMonth()!==month?"outside ":"")+(rangeHas(key)?"selected ":"")+(key===todayKey?"today":"")+'" data-act="calendar-day" data-val="'+key+'"><b>'+d.getDate()+'</b><div class="calendar-marks">'+events.slice(0,3).map(x=>'<span class="calendar-mark '+calendarClass(x)+'"><i></i><span>'+esc(calendarLabel(x))+'</span></span>').join("")+(events.length>3?'<small>+'+(events.length-3)+'</small>':"")+'</div></button>'}).join("");
 const selected=active.filter(x=>!["Rejected","Cancelled"].includes(x.status)&&calendarDay>=x.start&&calendarDay<=x.end).concat(recurringFor(calendarDay));
 const rows=events=>events.length?events.map(calendarRow).join(""):'<div class="blank compact">Nothing scheduled</div>';
 return '<div class="heading between calendar-heading"><div><h1>Calendar</h1><p>Events, birthdays and office holidays</p></div><div class="row wrap"><button class="button primary" data-act="calendar-new" data-val="event">'+icon("plus")+' Add event</button>'+(isAdmin()?'<button class="button" data-act="calendar-new" data-val="holiday">'+icon("plus")+' Holiday</button><button class="button" data-act="calendar-new" data-val="closure">'+icon("plus")+' Office closure</button>'+(supportsV10()?'<button class="button" data-act="calendar-new" data-val="meeting">Meeting</button>':"")+ (supportsV08()?'<button class="button" data-act="calendar-rules">Recurring holidays</button>':"")+'':"")+'</div></div><div class="calendar-layout"><section class="panel calendar-panel"><div class="calendar-toolbar"><button class="icon-btn" data-act="calendar-month" data-val="-1" aria-label="Previous month">'+icon("left")+'</button><h2>'+first.toLocaleDateString("en-IN",{month:"long",year:"numeric"})+'</h2><button class="icon-btn" data-act="calendar-month" data-val="1" aria-label="Next month">'+icon("arrow")+'</button><button class="button small" data-act="calendar-today">Today</button><button class="button small" data-act="calendar-range">Select range</button></div><div class="calendar-grid">'+["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(x=>'<div class="calendar-weekday">'+x+'</div>').join("")+dayCells+'</div><div class="calendar-legend"><span><i class="holiday"></i>Holiday</span><span><i class="closure"></i>Office closure</span><span>Birthdays</span></div></section><aside class="panel calendar-agenda"><h2>'+formatDate(calendarDay)+'</h2>'+rows(selected)+'</aside></div>'+birthdayPanel();
}
function calendarRow(x){let actions="";const btn=(op,label)=>'<button class="button small" data-act="calendar-action" data-operation="'+op+'" data-val="'+esc(x.id)+'">'+label+'</button>';if(isAdmin()&&x.kind==="leave"&&x.status==="Pending")actions+=btn("approve","Approve")+btn("reject","Reject");if(x.kind==="leave"&&x.author===me()&&["Pending","Approved"].includes(x.status))actions+=btn("cancel","Cancel");if(isAdmin()&&x.kind==="leave"&&x.status==="Approved"&&x.author!==me()&&supportsV08())actions+=btn("cancel","Cancel approved leave");if(isAdmin()&&x.kind!=="leave"&&!x.recurring)actions+=btn("delete","Remove");return '<article class="calendar-event"><div><b>'+esc(calendarLabel(x))+'</b><small>'+formatDate(x.start)+(x.end!==x.start?" – "+formatDate(x.end):"")+'</small>'+(x.reason?'<p>'+esc(x.reason)+'</p>':"")+'</div><span class="calendar-status '+calendarClass(x)+'">'+esc(x.kind==="leave"?x.status:x.kind==="holiday"?"Holiday":x.kind==="closure"?"Closed":x.kind)+'</span>'+(actions?'<div class="calendar-event-actions">'+actions+'</div>':"")+'</article>'}
function calendarForm(kind){if(!supportsV07()||!["leave","holiday","closure","meeting","event"].includes(kind)||kind==="leave"||kind!=="event"&&!isAdmin())throw Error("Not permitted.");modal(titlebar(kind==="leave"?"Request leave":kind==="holiday"?"Add festive holiday":kind==="closure"?"Add office closure":"Add "+kind)+'<form id="calendar-form" data-kind="'+kind+'">'+(kind!=="leave"?'<div class="field"><label>Name</label><input name="title" required maxlength="100" placeholder="Enter a name"></div>':"")+''+eventInputs(kind)+'<div class="formgrid"><div class="field"><label>Start date</label><input type="date" name="start" required value="'+esc(rangeBounds()[0])+'"></div><div class="field"><label>End date</label><input type="date" name="end" required value="'+esc(rangeBounds()[1])+'"></div></div><div class="field"><label>'+(kind==="leave"?"Reason (optional · private to admins)":"Details (optional)")+'</label><textarea name="reason" maxlength="500" placeholder="Add details…"></textarea></div><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">'+(kind==="leave"?"Submit request":"Add to calendar")+'</button></div></form>',true)}
async function calendarSend(packet){
 if(!supportsV07())throw Error("Update the Google backend first.");
 await writeAndReconcile({action:"calendar",...packet},result=>{
  if(packet.op==="delete"){calendarEntries=calendarEntries.filter(x=>x.id!==packet.id);return true}
  if(!result.entry)return false;
  calendarEntries=replaceSavedRow(calendarEntries,result.entry).sort((a,b)=>a.start.localeCompare(b.start));return true
 });render()
}
// V0.8 conversation tools, recurring calendar, and notification routing.
Object.assign(iconPaths,{
 star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
 more:'<path d="M12 5h.01M12 12h.01M12 19h.01"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8m-8 4h8"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
});
let notificationAudio=null;
function playNotificationSound(){try{if(!notificationAudio){notificationAudio=new Audio("notification.wav");notificationAudio.preload="auto"}notificationAudio.currentTime=0;notificationAudio.play()?.catch(()=>{})}catch{}}
async function deliverNotification(n){
 const browserMode=!!document.documentElement.dataset.workspaceMode;
 let foreground=!document.hidden;
 // In the browser, display immediately without waiting for a host bridge call.
 if(!browserMode)try{if(window.nativeForeground)foreground=await window.nativeForeground()}catch{}
 if(n.route?.messageId&&!notifications.some(x=>x.id===n.id))return;
 if(foreground){toast(n);playNotificationSound();return}
 if(window.nativeNotify)try{await window.nativeNotify(n.title,n.body,JSON.stringify(n.route||{}),n.sender||"",safePhoto(member(n.sender||"").photo))}catch{}
}
window.skoolNativeVisibility=hidden=>document.body.classList.toggle("app-hidden",!!hidden||document.hidden);
document.addEventListener("visibilitychange",()=>{document.body.classList.toggle("app-hidden",document.hidden);if(!document.hidden&&started&&cloud)pull()});
async function v08Call(packet){
 if(!supportsV08())throw Error("Deploy the V0.8 Google workspace backend first.");
 if(packet.action==="taskAction"&&packet.id&&packet.op!=="checklist"){
  const before=tasks.find(t=>t.id===packet.id);if(!before)throw Error("Task unavailable");
  const next={...before};
  if(packet.op==="transfer"){next.assignees=packet.assignees;next.groupId="";delete next.groupName;delete next.direct}
  if(packet.op==="focus")next.focus=!!packet.active;
  if(packet.op==="submit"){next.status="Review";next.approval={status:"Pending",by:me(),at:now(),event_id:packet.event_id,previousStatus:before.status};if(packet.link)next.link=packet.link}
  if(["approve","reject","changes","withdraw"].includes(packet.op)){
   next.status=packet.op==="approve"?"Done":packet.op==="withdraw"?(before.approval?.previousStatus||"In progress"):"Changes";
   next.approval={...before.approval,status:({approve:"Approved",reject:"Rejected",changes:"Changes requested",withdraw:"Withdrawn"})[packet.op],decided_by:me(),decided_at:now()}
  }
  return fastTransaction("task:"+packet.id,()=>putLocalTask(packet.id,next),()=>googleCall(packet),
   result=>{if(result.task)putLocalTask(packet.id,result.task)},()=>putLocalTask(packet.id,before));
 }
 const result=await googleCall(packet);while(syncing)await new Promise(r=>setTimeout(r,60));await pull();return result;
}
function pinnedHTML(){if(!supportsV08())return "";return thread(chatWith).filter(x=>x.pinned&&!x.deleted).reverse().map(m=>'<button type="button" class="pinned-message" data-act="jump-message" data-val="'+esc(m.id)+'">Pinned · '+esc((m.body||m.attachment?.name||"Attachment").slice(0,90))+'</button>').join('')}
function replyHTML(){const m=messages.find(x=>x.id===replyTo&&messageChannel(x)===chatWith&&!x.deleted);return m?'<div class="reply-banner"><div><b>Reply to '+esc(m.sender)+'</b><small>'+esc((m.body||m.attachment?.name||"Attachment").slice(0,120))+'</small></div><button type="button" class="icon-btn" data-act="reply-clear" title="Cancel reply">'+icon("close")+'</button></div>':""}
function typewriter(el){
 const caption=el.querySelector(".message-caption");if(!caption||caption.children.length||window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)return;
 const original=caption.textContent,chars=Array.from(original);if(chars.length>240||chars.length<3)return;
 caption.style.display="grid";const sizing=document.createElement("span"),reveal=document.createElement("span");
 sizing.textContent=original;sizing.setAttribute("aria-hidden","true");sizing.style.cssText="grid-area:1/1;visibility:hidden";
 reveal.textContent="";reveal.setAttribute("aria-label",original);reveal.style.gridArea="1 / 1";caption.replaceChildren(sizing,reveal);
 const duration=Math.min(850,chars.length*20);let start=null;
 function frame(time){if(!el.isConnected)return;if(start===null)start=time;const count=Math.min(chars.length,Math.ceil((time-start)/duration*chars.length));reveal.textContent=chars.slice(0,count).join("");if(count<chars.length)requestAnimationFrame(frame);else caption.textContent=original}
 requestAnimationFrame(frame);
}
function updateTyping(){const el=$("#chat-typing");if(!el)return;const line=chatHeaderStatus(chatWith,groupFor(chatWith),typingNames);if(el.textContent!==line.text)el.textContent=line.text;el.classList.toggle("chat-custom-status",line.custom);if(line.custom){if(el.title!==line.text)el.title=line.text}else if(el.hasAttribute("title"))el.removeAttribute("title")}
function stopTyping(notifyServer=true){clearTimeout(typingTimer);if(supportsV08()&&typingLast){typingLast=0;if(notifyServer!==false)googleCall({action:"typing",channel:chatWith,active:false}).catch(()=>{})}}
function typingActivity(){if(!supportsV08()||chatWith===me())return;const n=Date.now();if(n-typingLast>=5500){typingLast=n;googleCall({action:"typing",channel:chatWith,active:true}).catch(()=>{})}clearTimeout(typingTimer);typingTimer=setTimeout(stopTyping,4500)}
function conversationOptions(n){
 const btn=(act,label)=>'<button type="button" class="button" data-act="'+act+'" data-val="'+esc(n)+'">'+label+'</button>';
 modal(titlebar(channelName(n))+'<div class="message-action-list">'+cp("conversation-pin",isConversationPinned(n)?"Unpin conversation":"Pin conversation",n)+(hiddenChats.has(n)?btn("unhide-chat","Restore hidden chat"):"")+(isAdmin()?btn("delete-chat","Delete Chat"):"")+(groupFor(n)?btn("exit-group","Exit group"):"")+'</div>',true)
}
async function deleteConversation(channel,scope){
 if(!isAdmin())throw Error("Only admins can delete chats.");
 if(!cloud||cloud.provider!=="google"||!supportsV10())throw Error("Connect to the updated Campus server first.");
 if([...outbox.values()].some(x=>messageChannel(x.row)===channel))throw Error("Finish sending or discard pending messages before deleting this chat.");
 if(pendingDeletes.has(channel))return;
 const session=cloud;pendingDeletes.add(channel);fastEpoch++;activeWrites++;stopTyping();replyTo="";chatInfo=false;closeModal();
 if(chatWith===channel){chatWith=channels().find(n=>n!==channel&&!hiddenChats.has(n)&&!deletedChats.has(n)&&!pendingDeletes.has(n))||"Team";mobileChatOpen=false}
 render();toast("Deleting conversation…");
 try{
  if(cloud!==session)return;
  const result=await googleCall({action:"deleteConversation",channel,scope});
  if(cloud!==session)return;
  const removed=messages.filter(m=>messageChannel(m)===channel&&(scope==="group"||scope==="everyone"));
  const ids=new Set(removed.map(m=>m.id));messages=messages.filter(m=>!ids.has(m.id));
  for(const id of ids){stars.delete(id);historyIDs.delete(id)}
  // Revoke removed attachments only if they are not still referenced elsewhere.
  const accessible=new Set([...tasks,...comments,...messages,...queries,...queries.flatMap(q=>q.events||[]),...[...outbox.values()].map(x=>x.row)].flatMap(attachmentsOf).map(a=>a.id));
  for(const a of removed.flatMap(attachmentsOf)){if(!accessible.has(a.id)&&mediaCache.has(a.id)){URL.revokeObjectURL(mediaCache.get(a.id).url);mediaCache.delete(a.id)}}
  hiddenChats.delete(channel);campus.pinnedChats=(campus.pinnedChats||[]).filter(n=>n!==channel);
  if(scope==="group")groups=groups.filter(g=>g.id!==channel);else deletedChats.add(channel);
  chatIndexSource=null;googleRevision=null;syncSnapshot="";syncBaseline=null;toast("Conversation permanently deleted");
 }finally{
  if(cloud===session){pendingDeletes.delete(channel);activeWrites=Math.max(0,activeWrites-1);render();scheduleSendSync()}
 }
}
function messageMenu(id){const m=messages.find(x=>x.id===id&&!x.deleted);if(!m)throw Error("Message not available");const btn=(act,label)=>'<button class="button" data-act="'+act+'" data-val="'+esc(id)+'">'+label+'</button>';modal(titlebar("Message actions")+'<div class="message-action-list">'+(supportsV09()?btn("reaction-menu","React"):"")+feedbackMenuHTML(m)+attachmentsOf(m).filter(a=>a.mime?.startsWith("image/")).map(a=>'<button type="button" class="button" data-act="qol-copy-image" data-val="'+esc(a.id)+'">Copy image · '+esc(a.name)+'</button>').join("")+btn("message-reply","Reply")+btn("message-forward","Forward")+btn("message-star",stars.has(id)?"Unstar":"Star message")+btn("message-pin",m.pinned?"Unpin":"Pin message")+btn("delete-for-me","Delete for me")+(m.sender===me()?btn("message-edit","Edit message")+btn("message-delete","Delete for everyone"):"")+'</div>',true)}
function messageEdit(id){const m=messages.find(x=>x.id===id&&x.sender===me()&&!x.deleted);if(!m)throw Error("Cannot edit this message");modal(titlebar("Edit message")+'<form id="message-edit-form" data-id="'+esc(id)+'"><div class="field"><textarea name="body" maxlength="4000">'+esc(m.body)+'</textarea></div><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Save changes</button></div></form>',true)}
function forwardForm(id){modal(titlebar("Forward message")+'<form id="message-forward-form" data-id="'+esc(id)+'"><div class="field"><label>Select conversations</label><input id="forward-search" placeholder="Search people or groups" autocomplete="off"></div><div class="forward-grid">'+channels().map(n=>'<label class="forward-contact" data-name="'+esc(channelName(n).toLowerCase())+'"><input type="checkbox" name="recipient" value="'+esc(n)+'">'+channelAvatar(n)+'<span>'+esc(channelName(n))+'</span></label>').join("")+'</div><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Forward</button></div></form>',true)}
function groupForm(g){if(!isAdmin())throw Error("Only admins can manage groups.");if(!supportsV08())throw Error("Update the backend first");if(g&&!g.members.includes(me()))throw Error("Only the group admin can edit members");modal(titlebar(g?"Edit client group":"Create client group")+'<form id="group-form" data-id="'+esc(g?.id||"")+'"><div class="field"><label>Group name</label><input name="name" maxlength="80" required value="'+esc(g?.name||"")+'" placeholder="Client or brand"></div><div class="field"><label>Description</label><textarea name="description" maxlength="300">'+esc(g?.description||"")+'</textarea></div><div class="field"><label>Full group logo (optional)</label><input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></div><div class="field"><label>Members</label><div class="assigns">'+employees.filter(p=>p.name!==me()).map(p=>'<label class="assign"><input type="checkbox" name="member" value="'+esc(p.name)+'" '+(g?.members.includes(p.name)?"checked":"")+'>'+avatar(p.name,"mini",false)+esc(p.name)+'</label>').join("")+'</div></div><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Save group</button></div></form>',true)}
function resultRows(items){return items.length?items.map(m=>'<button class="search-message-row" data-act="jump-message" data-val="'+esc(m.id)+'"><div><b>'+esc(channelName(messageChannel(m)))+' · '+esc(m.sender)+'</b><small>'+esc((m.body||m.attachment?.name||"Attachment").slice(0,200))+'</small></div><span class="sub">'+formatDate(m.created_at)+'</span></button>').join(""):'<div class="blank">No matching messages</div>'}
function searchModal(starred,current=false){modal(titlebar(starred?"Starred messages":current?"Search "+channelName(chatWith):"Search all conversations")+'<div class="field"><input id="chat-search-input" data-current="'+(current?"yes":"no")+'" data-starred="'+(starred?"yes":"no")+'" placeholder="Search messages, names and files"></div><div id="chat-search-results" class="chat-search-results">'+searchResults("",starred,current)+'</div>',true);$("#chat-search-input")?.focus()}
function searchResults(q,starred,current=false){q=q.trim().toLowerCase();return resultRows(messages.filter(m=>!m.deleted&&(!starred||stars.has(m.id))&&(!current||messageChannel(m)===chatWith)&&[m.body,m.sender,attachmentNames(m),channelName(messageChannel(m))].join(" ").toLowerCase().includes(q)).slice(0,100))}
async function jumpMessage(id){let m=messages.find(x=>x.id===id);if(!m){if(activeWrites)return toast("Syncing changes. Try again shortly.");const session=cloud,epoch=fastEpoch;const result=await googleCall({action:"messageSearch",id});if(cloud!==session||epoch!==fastEpoch)return;m=result.messages[0];if(!m)throw Error("Message unavailable");if(historyIDs.size>=1800)throw Error("Refresh the website before loading more history");historyIDs.add(m.id);seenIDs.add(m.id);messages=[m,...messages];googleRevision=null;scheduleSendSync()}closeModal();chatWith=messageChannel(m);chatInfo=false;mobileChatOpen=true;page="Chat";historyChannel=chatWith;const all=thread(chatWith);historyLimit=Math.max(historyBatch(),historyChannel===renderedChannel?historyLimit:0,all.length-all.findIndex(x=>x.id===id));render();requestAnimationFrame(()=>{const el=document.querySelector('[data-message-id="'+id+'"]');if(el){el.scrollIntoView?.({block:"center",behavior:"instant"});queueReceipts();el.classList.add("jump-highlight");setTimeout(()=>el.classList.remove("jump-highlight"),2200)}})}
function infoHTML(){
 if(!supportsV08())return "";const g=groupFor(chatWith),items=thread(chatWith).filter(m=>!m.deleted&&(!infoSearch||[m.body,attachmentNames(m),m.sender].join(" ").toLowerCase().includes(infoSearch.toLowerCase()))),tabs=["Overview","Media","Links","Starred"];let body="";
 if(infoTab==="Overview"){const names=g?g.members:chatWith==="Team"?employees.map(x=>x.name):[chatWith];body='<div class="info-profile">'+profileLogo(g)+'<h2>'+esc(channelName(chatWith))+'</h2>'+(g?.description?'<p>'+esc(g.description)+'</p>':"")+(g&&isAdmin()&&(!g.admin||g.admin===me())?'<button class="button small" data-act="group-edit" data-val="'+esc(g.id)+'">Manage group</button>':"")+'</div><div class="info-members">'+names.map(n=>'<div class="row">'+avatar(n,"mini")+'<span>'+esc(n)+'</span>'+(g?.admin===n?'<span class="mini-role">Group admin</span>':"")+'</div>').join("")+'</div>'}
 else if(infoTab==="Media"){const ms=items.flatMap(attachmentsOf);body='<button class="button primary" data-act="conversation-zip" data-val="'+esc(chatWith)+'">Download All as ZIP</button>'+(ms.length?'<div class="info-media-grid">'+ms.map(chatAttachment).join("")+'</div>':'<div class="blank">No recent shared media</div>')}
 else if(infoTab==="Documents"){const ms=items.flatMap(attachmentsOf).filter(a=>a.mime==="application/octet-stream");body=ms.length?ms.map(chatAttachment).join(""):'<div class="blank">No shared documents</div>'}
 else if(infoTab==="Links"){const links=items.flatMap(m=>[...(m.body||"").matchAll(/https?:\/\/[^\s<>]+/g)].map(a=>a[0]));body=links.length?links.map(l=>externalLinkHTML(l,"shared-link",icon("link")+'<span>'+esc(l)+'</span>')).join(""):'<div class="blank">No shared links</div>'}
 else body=resultRows(items.filter(m=>stars.has(m.id)));
 return '<div class="between info-heading"><b>Conversation info</b><button class="icon-btn" data-act="chat-info" title="Close information">'+icon("close")+'</button></div><div class="info-tabs">'+tabs.map(t=>'<button class="chip '+(infoTab===t?"active":"")+'" data-act="info-tab" data-val="'+t+'">'+t+'</button>').join("")+'</div>'+(infoTab!=="Overview"?'<div class="field"><input id="info-search" placeholder="Search shared items" value="'+esc(infoSearch)+'"></div>':"")+'<div class="info-content">'+body+'</div>';
}
function insertMention(n){const input=$(".composer textarea[name=body]");if(!input)return;const start=input.selectionStart??input.value.length,pre=input.value.slice(0,start),match=pre.match(/@[^\s@]*$/);if(match){input.value=pre.slice(0,-match[0].length)+"@"+n+" "+input.value.slice(start);input.focus();input.setSelectionRange(pre.length-match[0].length+n.length+2,pre.length-match[0].length+n.length+2)}if($(".mention-menu"))$(".mention-menu").hidden=true}
document.addEventListener("input",e=>{
 if(e.target.id==="info-search"){infoSearch=e.target.value;let tmp=document.createElement("div");tmp.innerHTML=infoHTML();updateHTML($(".info-content"),tmp.querySelector(".info-content").innerHTML);return}
 if(e.target.id==="chat-search-input"){const node=$("#chat-search-results");if(node)updateHTML(node,searchResults(e.target.value,e.target.dataset.starred==="yes",e.target.dataset.current==="yes"));return}
 if(e.target.matches("#chat-form textarea[name=body]")){typingActivity();const menu=$(".mention-menu"),pre=e.target.value.slice(0,e.target.selectionStart??e.target.value.length),mt=pre.match(/@([^\s@]*)$/);if(!menu)return;let names=mentionNames(chatWith,mt?.[1]);menu.hidden=!names.length;menu.innerHTML=names.map(n=>'<button type="button" data-act="mention-insert" data-val="'+esc(n)+'">'+avatar(n,"mini",false)+' @'+esc(n)+'</button>').join("")}
});
async function downloadMedia(id){
 const a=findAttachment(id);if(!a)throw Error("Attachment unavailable");
 const cached=mediaCache.get(id);
 if(!cached&&a.size>LARGE_PREVIEW)return saveLargeMedia(a);
 const link=document.createElement("a"),url=cached?URL.createObjectURL(cached.blob):mediaURL(a,true);
 link.href=url;link.download=a.name;document.body.append(link);link.click();link.remove();
 if(cached)setTimeout(()=>URL.revokeObjectURL(url),30000);
 toast("Download requested");
}
function recurringFor(key){
 if(!supportsV08())return [];
 const date=new Date(key+"T12:00:00"),weekday=date.getDay(),nth=Math.ceil(date.getDate()/7);
 if(calendarRules.some(r=>r.mode==="exception"&&r.start===key))return [];
 return calendarRules.filter(r=>r.mode!=="exception"&&key>=r.start&&(!r.end||key<=r.end)&&weekday===r.weekday&&(r.mode==="weekly"||r.mode==="first-third"&&[1,3].includes(nth)||r.mode==="second-fourth"&&[2,4].includes(nth)||r.mode==="alternate"&&Math.floor((Date.parse(key)-Date.parse(r.start))/86400000/7)%2===0)).map(r=>({id:r.id,kind:"holiday",title:r.name,start:key,end:key,status:"Approved",recurring:true}));
}
function dateMenu(){modal(titlebar("Calendar · "+formatDate(calendarDay))+'<div class="message-action-list"><button class="button primary" data-act="calendar-new" data-val="event">Add event</button>'+(isAdmin()?'<button class="button" data-act="calendar-new" data-val="holiday">Add holiday</button><button class="button" data-act="calendar-new" data-val="closure">Office closure</button>'+(supportsV08()?'<button class="button" data-act="calendar-rule" data-val="exception">Mark as working day</button><button class="button" data-act="calendar-rules">Recurring holidays</button>':""):"")+'</div>',true)}
function calendarRulesModal(){if(!isAdmin()||!supportsV08())throw Error("Only admins can manage recurring holidays");modal(titlebar("Recurring office holidays")+'<div class="actions"><button class="button primary" data-act="calendar-rule" data-val="weekly">'+icon("plus")+' Add rule</button></div>'+ (calendarRules.length?calendarRules.map(r=>'<div class="calendar-event"><div><b>'+esc(r.name)+'</b><small>'+esc(r.mode)+" · "+["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][r.weekday]+" · "+formatDate(r.start)+(r.end?" – "+formatDate(r.end):" onward")+'</small></div><button class="button danger small" data-act="calendar-rule-delete" data-val="'+esc(r.id)+'">Remove</button></div>').join(""):'<div class="blank">No recurring rules</div>'),true)}
function calendarRuleForm(mode){if(!isAdmin()||!supportsV08())throw Error("Admin access required");const exception=mode==="exception";modal(titlebar(exception?"Working-day exception":"Recurring holiday rule")+'<form id="calendar-rule-form"><div class="field"><label>Label</label><input name="name" required maxlength="100" value="'+(exception?"Working day":"Office holiday")+'"></div><div class="field"><label>Repeat</label><select name="mode">'+[["weekly","Every week"],["first-third","First and third"],["second-fourth","Second and fourth"],["alternate","Alternate weeks"],["exception","Working-day exception"]].map(([v,l])=>'<option value="'+v+'" '+(v===mode?"selected":"")+'>'+l+'</option>').join("")+'</select></div><div class="field"><label>Weekday</label><select name="weekday">'+["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((n,i)=>'<option value="'+i+'" '+(i===6?"selected":"")+'>'+n+'</option>').join("")+'</select></div><div class="formgrid"><div class="field"><label>Start / anchor date</label><input name="start" type="date" required value="'+esc(calendarDay)+'"></div><div class="field"><label>End (optional)</label><input name="end" type="date"></div></div><p class="sub">Alternate weeks repeat from the selected start week. A working-day exception overrides recurring holidays for one date.</p><div class="actions"><button type="button" class="button" data-act="close">Cancel</button><button class="button primary">Save rule</button></div></form>',true)}
let longPress=null;
function messageTarget(el){
 const row=el.closest(".chat-messages [data-message-id]");
 if(!row||!supportsV08())return null;
 const m=messages.find(x=>x.id===row.dataset.messageId);
 return m&&!m.deleted&&(!m.delivery||["sent","delivered","seen"].includes(m.delivery))?row:null
}
let touchHandled=null;
document.addEventListener("click",e=>{
 if(touchHandled&&touchHandled.row.contains(e.target)&&Date.now()<touchHandled.until){
   e.preventDefault();e.stopImmediatePropagation();touchHandled=null
 }
},true);


document.addEventListener("dragover",e=>{if(!e.dataTransfer?.types?.includes("Files"))return;e.preventDefault();if(supportsV09()&&page==="Chat"&&e.target.closest(".chat-right"))$(".chat-right")?.classList.add("drop-ready")});
document.addEventListener("dragleave",e=>{const pane=$(".chat-right");if(pane&&!pane.contains(e.relatedTarget))pane.classList.remove("drop-ready")});
document.addEventListener("drop",e=>{if(!e.dataTransfer?.files?.length)return;e.preventDefault();$(".chat-right")?.classList.remove("drop-ready");if(!supportsV09()||page!=="Chat"||!e.target.closest(".chat-right"))return;try{const f=$("#chat-form"),old=batchFiles.get(f);showBatchDraft(f,[...(old?.files||[]),...e.dataTransfer.files],old?.mode)}catch(err){toast(err.message)}});

document.addEventListener("contextmenu",e=>{const date=e.target.closest(".calendar-cell"),msg=messageTarget(e.target),task=e.target.closest('[data-act="task"]');if(task&&supportsV09()){e.preventDefault();taskActionMenu(task.dataset.val)}else if(date){e.preventDefault();calendarDay=date.dataset.val;dateMenu()}else if(msg){e.preventDefault();if(longPress){clearTimeout(longPress.timer);longPress=null}if(!activeModal)messageMenu(msg.dataset.messageId)}});
document.addEventListener("pointerdown",e=>{const cell=e.target.closest(".calendar-cell"),task=e.target.closest('[data-act="task"]');if(e.pointerType==="touch"&&task&&supportsV09()){const x=e.clientX,y=e.clientY;longPress={x,y,timer:setTimeout(()=>{taskActionMenu(task.dataset.val);longPress=null},550)};return}if(e.pointerType==="touch"){
 const row=messageTarget(e.target);
 if(row){
  const x=e.clientX,y=e.clientY;
  if(longPress)clearTimeout(longPress.timer);
  longPress={x,y,timer:setTimeout(()=>{
    longPress=null;
    if(!row.isConnected||activeModal||!messageTarget(row))return;
    touchHandled={row,until:Date.now()+850};messageMenu(row.dataset.messageId)
  },520)};return
 }
}
if(e.pointerType==="touch"&&cell){const x=e.clientX,y=e.clientY;longPress={x,y,timer:setTimeout(()=>{calendarDay=cell.dataset.val;dateMenu();longPress=null},550)}}});
for(const name of ["pointerup","pointercancel","pointermove"])document.addEventListener(name,e=>{if(longPress&&(name!=="pointermove"||Math.abs(e.clientX-longPress.x)+Math.abs(e.clientY-longPress.y)>12)){clearTimeout(longPress.timer);longPress=null}},{passive:true});

// V1.0 shared client additions.
let brands=[],scheduled=[],calendarRangeEnd="",calendarRangeMode=false;
const supportsV10=()=>apiVersion>=10&&cloud?.provider==="google";
const rangeBounds=()=>[calendarDay,calendarRangeEnd||calendarDay].sort();
function rangeHas(day){const [a,b]=rangeBounds();return day>=a&&day<=b}
async function v10Write(packet){if(!supportsV10())throw Error("Update the workspace backend to v1.0 first.");const result=await googleCall(packet);while(syncing)await new Promise(r=>setTimeout(r,60));await pull();return result}
function taskLinkInputs(t){return ["references","links"].map(k=>(t?.[k]||(k==="links"&&t?.link?[t.link]:[])).map(v=>taskLinkRow(k,v)).join("")).join("")}
function taskLinkRow(k,v=""){return '<div class="field v10-link-row" data-kind="'+k+'"><label>'+(k==="references"?"Reference":"Link")+'</label><div class="row"><input type="url" name="'+k+'" value="'+esc(v)+'" placeholder="https://…" /><button class="button small" type="button" data-act="task-link-remove">Remove</button></div></div>'}
function renumberLinks(){for(const k of ["references","links"]){const rows=[...document.querySelectorAll('.v10-link-row[data-kind="'+k+'"]')];rows.forEach((r,i)=>r.querySelector("label").textContent=(k==="references"?"Reference":"Link")+(rows.length>1?" "+(i+1):""))}}
function addTaskLink(k){if(!["references","links"].includes(k))return;$(".v10-links").insertAdjacentHTML("beforeend",taskLinkRow(k));renumberLinks();$(".v10-links .v10-link-row:last-child input").focus()}
function taskLinkDisplay(t){return ["references","links"].map(k=>(t[k]||[]).map((url,i)=>'<p>'+externalLinkHTML(url,"link",(k==="references"?"Reference":"Link")+((t[k]||[]).length>1?" "+(i+1):"")+' · '+esc(url))+'</p>').join("")).join("")}
function brandLibrary(){if(!supportsV10())return toast("Update backend to v1.0 first");modal(titlebar("Brand Library")+'<div class="row"><input id="brand-search" placeholder="Search brands"><button class="button primary" data-act="brand-edit">+ Add details</button></div><div id="brand-results">'+brandRows("")+'</div>');observeChatMedia()}
function brandRows(q){
 let letter="";
 return [...brands].filter(b=>b.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name)).map(b=>{
  const next=b.name[0].toUpperCase(),heading=next!==letter?'<h3 class="brand-letter">'+esc(next)+'</h3>':"";letter=next;
  return heading+'<section class="panel brand-card"><header class="between"><div><h3>'+esc(b.name)+'</h3>'+(b.guide?.description?'<p class="sub cpDescription">'+esc(b.guide.description)+'</p>':"")+'</div><div class="row">'+((isAdmin()||b.owner===cloud?.username)?'<button class="icon-btn" title="Edit brand" aria-label="Edit brand" data-act="brand-edit" data-val="'+esc(b.id)+'">'+icon("edit")+'</button><button class="icon-btn danger" title="Remove brand" aria-label="Remove brand" data-act="brand-delete" data-val="'+esc(b.id)+'">'+icon("trash")+'</button>':"")+'</div></header><div class="brand-identity"><div><h4>Logos</h4>'+((b.logos||[]).map(a=>brandAsset(a,"Image","Logo",true)).join("")||'<p class="sub">No logos uploaded</p>')+'</div><div><h4>Brand colours</h4><div class="brand-swatches">'+((b.colors||[]).map(c=>'<button class="v10-color" title="Copy '+esc(c)+'" data-act="copy-color" data-val="'+esc(c)+'"><i style="background:'+esc(c)+'"></i><span>'+esc(c)+'</span>'+icon("copy")+'</button>').join("")||'<p class="sub">No colours added</p>')+'</div></div></div>'+brandGuide(b)+'</section>';
 }).join("")||'<div class="blank">No brands found</div>'
}
function brandEditor(id){
 if(!supportsV10())return toast("Update backend first");
 const b=brands.find(x=>x.id===id);
 modal(titlebar(b?"Edit brand":"Add brand details")+'<form id="v10-brand-form" data-id="'+esc(id||uid())+'"><div class="field"><label>Brand name</label><input name="name" required maxlength="100" value="'+esc(b?.name||"")+'"></div><div class="field"><label>Description</label><textarea rows="3" name="guide_description" maxlength="2500" placeholder="About the brand and how to work with it">'+esc(b?.guide?.description)+'</textarea></div><div class="field"><label>Logo files (up to 4)</label><input type="file" name="logos" multiple accept="image/png,image/jpeg,image/webp,image/gif">'+(b?.logos||[]).map(a=>'<label class="brand-existing"><input type="checkbox" name="remove_logo" value="'+esc(a.id)+'"> Remove '+esc(a.name)+'</label>').join("")+'</div><div class="field"><label>HEX colours</label><textarea name="colors" id="brand-colors" rows="2" placeholder="#49B4AD">'+esc((b?.colors||[]).join("\n"))+'</textarea><div class="brand-color-tool"><input type="color" id="brand-color-picker" value="#49b4ad" aria-label="Choose a colour"><span class="sub">Pick a colour or enter a HEX code above</span></div></div>'+customEditor(b)+'<small class="media-progress" role="status" aria-live="polite"></small><div class="actions"><button class="button primary">Save brand</button></div></form>');
}
function globalSearch(){if(!started)return;modal(titlebar("Search workspace")+'<div class="field"><input id="global-search-v10" placeholder="Tasks, people, messages, media, brands"></div><div id="global-results">'+globalResults("")+'</div>');$("#global-search-v10").focus()}
function globalResults(q){q=q.toLowerCase().trim();if(!q)return '<div class="blank">Type to search your synced workspace</div>';let match=x=>String(x||"").toLowerCase().includes(q);return '<h3>Tasks</h3>'+listTasks(tasks.filter(t=>match([t.title,t.brand,t.description,...(t.links||[]),...(t.references||[])].join(" "))).slice(0,30))+'<h3>People</h3>'+taskPeople().filter(p=>match(p.name)).map(p=>'<button class="button" data-act="person-note" data-val="'+esc(p.name)+'">'+esc(p.name)+'</button>').join("")+'<h3>Brands</h3>'+brandRows(q)+'<h3>Messages &amp; files</h3><div id="global-message-results">'+searchResults(q,false)+'</div>' }
function scheduleList(){if(!supportsV10())return toast("Update backend first");modal(titlebar("Scheduled messages")+'<button class="button primary" data-act="schedule-edit">+ Schedule message</button>'+scheduled.map(x=>'<div class="panel"><b>'+esc(channelName(x.recipient))+'</b><p>'+esc(x.body)+'</p><small>'+esc(new Date(x.at).toLocaleString())+(x.failed?' · Failed':"")+'</small><div class="row"><button class="button small" data-act="schedule-edit" data-val="'+esc(x.id)+'">Edit</button><button class="button small" data-act="schedule-cancel" data-val="'+esc(x.id)+'">Cancel</button></div></div>').join(""),true)}
function scheduleEditor(id){if(!supportsV10())return toast("Update backend first");const r=scheduled.find(x=>x.id===id),d=new Date(r?.at||Date.now()+3600000),local=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);modal(titlebar("Schedule message")+'<form id="v10-schedule-form" data-id="'+esc(id||uid())+'"><div class="field"><label>Conversation</label><select name="recipient">'+channels().map(n=>'<option value="'+esc(n)+'" '+(n===(r?.recipient||chatWith)?"selected":"")+'>'+esc(channelName(n))+'</option>').join("")+'</select></div><div class="field"><label>Message</label><textarea required name="body" maxlength="4000">'+esc(r?.body||$("#chat-form textarea[name=body]")?.value||"")+'</textarea></div><div class="field"><label>Send time (local)</label><input type="datetime-local" name="at" required value="'+local+'"></div><p class="sub">Server checks once per minute; delivery may be delayed by Google quotas.</p><button class="button primary">Schedule</button></form>',true)}
const receiptPending=new Set();
function queueReceipts(){
 if(!supportsV10())return;
 const visible=visibleMessages();for(const m of messages)if(page==="Chat"&&(!isMobile||mobileChatOpen)&&messageChannel(m)===chatWith&&visible.has(m.id)&&!m.deleted&&m.sender!==me()&&!(m.seen_by||[]).includes(me()))receiptPending.add(m.id);
 pruneReadMessageNotifications([...receiptPending]);if(receiptPending.size){badgeRefresh();if(page==="Chat")updateHTML($(".chat-left"),contactHTML())}
 if(receiptRunning||receiptTimer||(!receiptPending.size&&!messages.some(m=>!m.deleted&&m.sender!==me()&&!(m.delivered_to||[]).includes(me()))))return;const session=cloud;
 receiptTimer=setTimeout(async()=>{
 receiptTimer=null;if(session!==cloud||receiptRunning||!started)return;receiptRunning=true;let failed=false;
 try{
  const visibleIds=visibleMessages(),list=messages.filter(m=>!m.deleted&&m.sender!==me()),seen=list.filter(m=>(receiptPending.has(m.id)||(page==="Chat"&&(!isMobile||mobileChatOpen)&&messageChannel(m)===chatWith&&visibleIds.has(m.id)))&&!(m.seen_by||[]).includes(me())).map(m=>m.id).slice(0,100);
  for(const id of seen)receiptPending.add(id);pruneReadMessageNotifications(seen);badgeRefresh();
  const selected=new Set(seen),delivered=list.filter(m=>!selected.has(m.id)&&!(m.delivered_to||[]).includes(me())).map(m=>m.id).slice(0,100);
  if(!seen.length&&!delivered.length)return;
  await googleCall({action:"receipt",op:"combined",seen,delivered});
  if(session!==cloud)return;for(const id of seen)receiptPending.delete(id);const deliveredSet=new Set([...seen,...delivered]);
  for(const m of messages)if(deliveredSet.has(m.id)){m.delivered_to=[...new Set([...(m.delivered_to||[]),me()])];if(selected.has(m.id))m.seen_by=[...new Set([...(m.seen_by||[]),me()])]}
  badgeRefresh();if(page==="Chat")refreshChat();
 }catch{failed=true}finally{receiptRunning=false;if(session===cloud&&(receiptPending.size||messages.some(m=>!m.deleted&&m.sender!==me()&&!(m.delivered_to||[]).includes(me()))))setTimeout(queueReceipts,failed?750:0)}
 },0)
}
function receiptHTML(m){if(!supportsV10()||m.sender!==me()||m.deleted||m.delivery&&m.delivery!=="sent")return "";let seen=m.seen_by?.length,del=m.delivered_to?.length;return '<span class="receipt '+(seen?"seen":"")+'" title="'+(seen?"Seen by "+esc(m.seen_by.join(", ")):del?"Delivered to "+esc(m.delivered_to.join(", ")):"Sent to server")+'"> '+(seen||del?"✓✓":"✓")+'</span>'}
function linkPreviewHTML(body){const match=String(body||"").match(/https?:\/\/[^\s<>]+/);if(!match)return "";try{const u=new URL(match[0]);return externalLinkHTML(u.href,"v10-link-preview",'<b>'+esc(u.hostname)+'</b><small>'+esc(u.pathname.slice(0,100))+'</small>Open website ↗')}catch{return ""}}
let flyout=null,holdTimer;
function closeFlyout(){flyout?.remove();flyout=null}
function showChatFlyout(anchor,channel){
 closeFlyout();let box=document.createElement("div");box.className="v10-flyout";
 const options=[["profile","Profile"],["media","Media"],["links","Links"],["starred","Starred"],["pin",isConversationPinned(channel)?"Unpin conversation":"Pin conversation"],...(isAdmin()?[["delete-chat","Delete Chat"]]:[]),...(groupFor(channel)?[["exit-group","Exit group"]]:[])];
 box.innerHTML=options.map(([op,label])=>'<button class="button" type="button" data-option="'+op+'">'+esc(label)+'</button>').join("");
 document.body.append(box);let r=anchor.getBoundingClientRect();box.style.left=Math.max(8,Math.min(r.right+8,innerWidth-box.offsetWidth-8))+"px";box.style.top=Math.max(8,Math.min(r.top,innerHeight-box.offsetHeight-8))+"px";flyout=box;
 for(const btn of box.children)btn.onclick=async()=>{const op=btn.dataset.option;closeFlyout();
 if(op==="pin"){try{await toggleConversationPin(channel)}catch(e){toast(e.message)}return}
 if(["delete-chat","delete-group","exit-group"].includes(op)){const b=document.createElement("button");b.dataset.act=op;b.dataset.val=channel;b.hidden=true;document.body.append(b);b.click();b.remove();return}
 chatWith=channel;mobileChatOpen=true;page="Chat";infoTab=({profile:"Overview",media:"Media",links:"Links",starred:"Starred"})[op];infoSearch="";chatInfo=false;render();const tmp=document.createElement("div");tmp.innerHTML=infoHTML();modal(titlebar(op==="profile"?"Profile":infoTab)+(tmp.querySelector(".info-content")?.innerHTML||""),true);observeChatMedia()
 }
}
document.addEventListener("pointerdown",e=>{if(!flyout?.contains(e.target))closeFlyout();const b=e.target.closest(".contact");if(b)holdTimer=setTimeout(()=>showChatFlyout(b,b.dataset.val),500)});
for(const ev of ["pointerup","pointercancel","pointermove"])document.addEventListener(ev,()=>clearTimeout(holdTimer));
document.addEventListener("contextmenu",e=>{const b=e.target.closest(".contact");if(b){e.preventDefault();showChatFlyout(b,b.dataset.val)}},true);
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"&&started){e.preventDefault();globalSearch()}if(e.key==="Escape")closeFlyout()});
document.addEventListener("paste",e=>{if(page!=="Chat"||activeModal||!supportsV09()||e.target.closest?.("input:not([type=file]),[contenteditable=true]"))return;const form=$("#chat-form");const files=clipboardFiles(e.clipboardData);if(!files.length)return;e.preventDefault();try{let old=batchFiles.get(form);showBatchDraft(form,[...(old?.files||[]),...files],old?.mode)}catch(err){toast(err.message)}});
document.addEventListener("contextmenu",e=>{if(e.target.closest('#chat-form button[aria-label="Send message"]')){e.preventDefault();scheduleEditor("")}});
document.addEventListener("input",e=>{if(e.target.id==="brand-search"){$("#brand-results").innerHTML=brandRows(e.target.value);observeChatMedia()}if(e.target.id==="global-search-v10"){$("#global-results").innerHTML=globalResults(e.target.value);observeChatMedia()}});
document.addEventListener("change",e=>{
 if(e.target.id!=="brand-color-picker")return;
 const el=$("#brand-colors"),value=e.target.value.toUpperCase(),current=el.value.split(/[\s,]+/).filter(Boolean);
 if(!current.includes(value))el.value=[...current,value].join("\n");
 el.dispatchEvent(new Event("input",{bubbles:true}));
});
document.addEventListener("submit",async e=>{const f=e.target;if(!["v10-brand-form","v10-schedule-form","v10-video-form"].includes(f.id))return;e.preventDefault();const btn=f.querySelector('button:not([type="button"])');if(btn)btn.disabled=true;try{const fd=new FormData(f);if(f.id==="v10-brand-form"){const colors=String(fd.get("colors")).split(/[\s,]+/).filter(Boolean).map(x=>x.toUpperCase());if(colors.some(x=>!/^#[0-9A-F]{6}$/.test(x)))throw Error("Use six-digit HEX codes, e.g. #49B4AD");const old=brands.find(b=>b.id===f.dataset.id),files=[...f.elements.logos.files],remove_ids=fd.getAll("remove_logo"),logo_ids=[];if((old?.logos||[]).filter(a=>!remove_ids.includes(a.id)).length+files.length>4)throw Error("Maximum four logos per brand");for(const file of files){if(!fileMime(file).startsWith("image/"))throw Error("Select image logos");logo_ids.push(await uploadMedia(f,file))}const custom=await fieldData(f),progress=f.querySelector(".media-progress");if(progress)progress.textContent="Saving brand…";await v10Write({action:"brand",op:"save",id:f.dataset.id,name:String(fd.get("name")),colors,logo_ids,remove_ids,...custom});brandLibrary();observeChatMedia()}else if(f.id==="v10-schedule-form"){await v10Write({action:"schedule",op:"save",id:f.dataset.id,recipient:String(fd.get("recipient")),body:String(fd.get("body")),at:new Date(String(fd.get("at"))).toISOString()});scheduleList()}else{const v=$("#v10-video");await v10Write({action:"videoFeedback",op:"add",id:uid(),media:f.dataset.media,seconds:v.currentTime,body:String(fd.get("body"))});f.reset();await loadVideoFeedback(f.dataset.media)}}catch(err){if(f.id==="v10-brand-form"){const progress=f.querySelector(".media-progress");if(progress?.textContent==="Saving brand…")progress.textContent="Save failed — try again"}toast(err.message)}finally{if(btn?.isConnected)btn.disabled=false}});
async function recordVoice(){if(!supportsV10())return toast("Update backend first");if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast("Microphone recording is unavailable on this device. Attach an audio file instead.");const session=cloud,stream=await navigator.mediaDevices.getUserMedia({audio:true});const r=new MediaRecorder(stream),parts=[];r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};r.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(cloud!==session||!parts.length)return;const mime=r.mimeType.split(";")[0],ext=mime.includes("mp4")?"m4a":mime.includes("ogg")?"ogg":"webm";const f=$("#chat-form");if(f){try{showBatchDraft(f,[new File(parts,"Voice-"+Date.now()+"."+ext,{type:mime})],"media")}catch(e){toast(e.message)}}};r.start();const b=$('[data-act="voice-record"]');b.textContent="■";b.dataset.act="voice-stop";const stop=()=>{if(r.state!=="inactive")r.stop();b.textContent="🎙";b.dataset.act="voice-record";b.onclick=null};b.onclick=stop;setTimeout(stop,120000);toast("Recording… tap stop to preview")}
async function playVoice(id){const a=findAttachment(id);if(!a)return;modal(titlebar("Voice message")+'<div id="voice-player">Loading…</div>',true);const marker=$("#voice-player");const blob=a.size>LARGE_PREVIEW?null:await loadMediaBlob(a);if(!marker.isConnected)return;if(blob)mediaPreviewURL=URL.createObjectURL(blob);let audio=document.createElement("audio");audio.controls=true;audio.src=blob?mediaPreviewURL:mediaURL(a);marker.replaceChildren(audio);const rate=document.createElement("select");for(const n of [1,1.5,2])rate.add(new Option(n+"x",n));rate.onchange=()=>audio.playbackRate=Number(rate.value);marker.append(rate)}
async function videoFeedback(id,seconds){const a=findAttachment(id);if(!a)return;modal(titlebar("Video feedback")+'<video id="v10-video" controls playsinline style="width:100%"></video><form id="v10-video-form" data-media="'+esc(id)+'"><input name="body" required maxlength="1000" placeholder="Comment at the current time"><button class="button primary">Add feedback</button></form><div id="video-feedback-rows"></div>');const v=$("#v10-video");const blob=a.size>LARGE_PREVIEW?null:await loadMediaBlob(a);if(!v.isConnected)return;if(blob)mediaPreviewURL=URL.createObjectURL(blob);v.src=blob?mediaPreviewURL:mediaURL(a);v.onloadedmetadata=()=>v.currentTime=seconds||0;await loadVideoFeedback(id)}
async function loadVideoFeedback(id){const result=await googleCall({action:"videoFeedback",op:"list",media:id}),el=$("#video-feedback-rows");if(el)el.innerHTML=result.rows.map(r=>'<div class="comment"><button class="button small" data-act="video-jump" data-val="'+r.seconds+'">'+Math.floor(r.seconds/60)+":"+String(Math.floor(r.seconds%60)).padStart(2,"0")+'</button> '+esc(r.author)+' · '+esc(r.body)+(r.resolved?' · Resolved':'')+((isAdmin()||r.author===me())?'<button class="button small" data-act="video-resolve" data-media="'+esc(id)+'" data-val="'+esc(r.id)+'" data-resolved="'+(r.resolved?"no":"yes")+'">'+(r.resolved?"Reopen":"Resolve")+'</button>':"")+'</div>').join("")}

(async()=>{try{let raw=window.nativeLoad?await window.nativeLoad():localStorage.getItem("skool-workspace-v3");if(raw){let data=JSON.parse(raw);if(data.version!==3)throw Error("Wrong workspace version");state={...clean(),...data,roster:Array.isArray(data.roster)?data.roster:[],profiles:data.profiles||{},prefs:{...clean().prefs,...data.prefs},cloud:{...clean().cloud,...data.cloud}};state.accounts=Array.isArray(data.accounts)?data.accounts:[];state.tasks=state.tasks.map(t=>({...t,priority:priorityOf(t).name}))}}catch(e){toast("Saved data could not be loaded.")}applyPrefs();try{if(window.nativeWorkspaceConfig){let raw=await window.nativeWorkspaceConfig();if(raw){let info=JSON.parse(raw);validateProject(info.url,info.key||"");embeddedWorkspace=info}}}catch{} localData();if(await restoreCloud())return;memberLoginPage();})();

window.skoolMobileBack=()=>{if(activeModal){dismissCampus();return true}if(started&&page==="Chat"&&chatInfo){chatInfo=false;refreshChat();return true}if(started&&page==="Chat"&&mobileChatOpen){mobileChatOpen=false;render();return true}if(started&&page==="Work"&&mobileWorkOpen){mobileWorkOpen=false;render();return true}if(started&&page!=="Home"){page="Home";render();return true}return false};
window.skoolMobileResume=()=>{if(cloud&&started)pull()};

// Browser chat references use the same composer and conversation list.
let webSlashIndex=0, webSlashItems=[];
function webSlashInput(input){
 const menu=$(".mention-menu");if(!menu)return;
 const match=input.value.slice(0,input.selectionStart??input.value.length).match(/(?:^|\s)\/([\p{L}\p{N}_.-]*)$/u);
 webSlashItems=[];webSlashIndex=-1;
 if(!match){if(menu.querySelector("[data-web-slash]"))menu.hidden=true;return}
 const query=match[1].toLowerCase(),first=[],other=[];
 for(const g of groups){
  const slug=webChatSlug(g.id,g.name).toLowerCase();
  if(slug.startsWith(query))first.push(g.id);else if(slug.includes(query))other.push(g.id)
 }
 webSlashItems=first.concat(other);
 webSlashRender(menu)
}
function webSlashRender(menu){menu.scrollTop=0;
 menu.hidden=!webSlashItems.length;
 const lookup=new Map(groups.map(g=>[g.id,g]));menu.innerHTML=webSlashItems.map((n,i)=>'<button type="button" class="'+(i===webSlashIndex?'active':'')+'" data-web-slash="'+esc(n)+'">'+channelAvatar(n,lookup.get(n))+'<span><b>'+esc(lookup.get(n).name)+'</b><small>/'+esc(webChatSlug(n,lookup.get(n).name))+'</small></span></button>').join("");
 menu.querySelector(".active")?.scrollIntoView({block:"nearest"})
}
function webSlashInsert(n){const input=$("#chat-form textarea[name=body]"),menu=$(".mention-menu");if(!input)return;const pos=input.selectionStart??input.value.length,before=input.value.slice(0,pos),match=before.match(/\/[\p{L}\p{N}_.-]*$/u);if(!match)return;const replacement="/"+webChatSlug(n)+" ";input.value=before.slice(0,-match[0].length)+replacement+input.value.slice(pos);const end=pos-match[0].length+replacement.length;input.focus();input.setSelectionRange(end,end);webSlashItems=[];if(menu)menu.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}))}
document.addEventListener("input",e=>{if(e.target.matches("#chat-form textarea[name=body]"))webSlashInput(e.target);if(e.target.id==="forward-search"){let q=e.target.value.toLowerCase();document.querySelectorAll(".forward-contact").forEach(el=>el.hidden=!el.dataset.name.includes(q))}});
document.addEventListener("keydown",e=>{if(!e.target.matches("#chat-form textarea[name=body]")||!webSlashItems.length||e.isComposing||(e.key==="Enter"&&e.shiftKey)||!$(".mention-menu [data-web-slash]")||$(".mention-menu")?.hidden)return;if(["ArrowDown","ArrowUp","Tab","Enter","Escape"].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(e.key==="Escape"){$(".mention-menu").hidden=true;webSlashItems=[]}else if(e.key==="Tab"||e.key==="Enter")webSlashInsert(webSlashItems[Math.max(0,webSlashIndex)]);else{webSlashIndex=((webSlashIndex<0&&e.key==="ArrowUp"?0:webSlashIndex)+(e.key==="ArrowDown"?1:-1)+webSlashItems.length)%webSlashItems.length;const menu=$(".mention-menu");menu.querySelector(".active")?.classList.remove("active");const selected=menu.children[webSlashIndex];selected?.classList.add("active");selected?.scrollIntoView({block:"nearest"})}}},true);
function resizeComposer(input){if(!input)return;input.style.height="36px";input.style.height=Math.max(36,Math.min(120,input.scrollHeight))+"px"}
function composerKeydown(e){
 if(!e.target.matches("#chat-form textarea[name=body]")||e.defaultPrevented||e.isComposing||e.keyCode===229||e.key!=="Enter"||e.shiftKey)return;
 e.preventDefault();if(!e.repeat)e.target.form?.requestSubmit();
}
document.addEventListener("keydown",composerKeydown);
document.addEventListener("input",e=>{if(e.target.matches("#chat-form textarea[name=body]"))resizeComposer(e.target)});
document.addEventListener("reset",e=>{if(e.target.id==="chat-form")queueMicrotask(()=>resizeComposer(e.target.elements.body))});
document.addEventListener("click",e=>{const option=e.target.closest("[data-web-slash]");if(option){webSlashInsert(option.dataset.webSlash);return}const link=e.target.closest("[data-web-chat]");if(link&&groups.some(g=>g.id===link.dataset.webChat)){stopTyping();closeModal();chatWith=link.dataset.webChat;chatInfo=false;replyTo="";typingNames=[];mobileChatOpen=true;page="Chat";render();focusComposer();queueReceipts()}});

document.addEventListener("click",async e=>{if(e.target.closest("[data-web-notifications]")){try{let ok=await window.nativeEnableNotifications();toast(ok?"Browser notifications enabled":"Notifications not allowed by this browser.")}catch{toast("Browser notifications unavailable.")}}});
window.skoolNotificationOpen=route=>{try{openRoute(typeof route==="string"?JSON.parse(route):route)}catch{}};

document.addEventListener("click",e=>{const b=e.target.closest("#login-visibility");if(!b)return;const input=$("#login-password");if(!input)return;const show=input.type==="password";input.type=show?"text":"password";b.textContent=show?"Hide":"Show";b.setAttribute("aria-label",show?"Hide password":"Show password");b.title=b.getAttribute("aria-label")});
window.addEventListener("hashchange",()=>{if(!started && !loginBusy && document.getElementById("member-login-form"))memberLoginPage()});

// Campus controls
function cp(action,label,id="",extra=""){return '<button type="button" class="button small '+extra+'" data-cp="'+action+'" data-id="'+esc(id)+'">'+label+'</button>'}
function assigned(t,n){return t.assignees.includes(n)||n===me()&&!!t.sharedGroup}
function completed(t){return Date.parse(t.completedAt||t.approval?.decided_at||t.created_at)}
function recentTask(t){return taskIsActive(t)||Date.now()-completed(t)<259200000}
function taskIsActive(t){return t.status!=="Done"||t.approval?.status==="Pending"}
function groupChoice(t){
 const opts=(t?.groupId&&!groups.some(g=>g.id===t.groupId&&g.members.includes(me()))?'<option value="'+esc(t.groupId)+'" selected>Current group assignment</option>':"")+groups.filter(g=>g.members.includes(me())&&(isAdmin()||!g.members.some(n=>member(n).role==="Admin"))).map(g=>'<option value="'+esc(g.id)+'" '+(g.id===t?.groupId?'selected':'')+'>'+esc(g.name)+'</option>').join("")
 return opts?'<label>Group (optional)<select name="groupId"><option value="">Individual assignments only</option>'+opts+'</select></label>':""
}
function monthOf(t){const n=typeof t==="number"?t:Date.parse(t);return Number.isFinite(n)?new Date(n+19800000).toISOString().slice(0,7):""}
function boardMetrics(){
 const all=tasks.filter(t=>assigned(t,me())),month=monthOf(Date.now()),last=new Date(month+"-01T00:00:00Z");last.setUTCMonth(last.getUTCMonth()-1);
 const previous=last.toISOString().slice(0,7),feedback=all.filter(t=>t.status==="Review"||t.approval?.status==="Pending"),active=all.filter(t=>taskIsActive(t)&&!feedback.includes(t)),done=all.filter(t=>!taskIsActive(t)&&monthOf(completed(t))===month);
 const startedNow=all.filter(t=>monthOf(t.created_at)===month).length,startedPrev=all.filter(t=>monthOf(t.created_at)===previous).length,donePrev=all.filter(t=>t.status==="Done"&&monthOf(completed(t))===previous).length,diff=startedNow-startedPrev;
 const brandCount=new Set(feedback.map(t=>(t.brand||t.groupName||"Uncategorized").trim().toLowerCase())).size;
 const change=donePrev?((done.length-donePrev)/donePrev*100).toFixed(0):null;
 return [{name:"Active projects",list:active,caption:(diff>0?"+":"")+diff+" new vs last month",icon:"file"},{name:"Awaiting feedback",list:feedback,caption:"Across "+brandCount+" brand"+(brandCount===1?"":"s"),icon:"clock"},{name:"Completed this month",list:done,caption:change===null?(done.length?done.length+" more vs last month":"No completions last month"):(Number(change)>0?"+":"")+change+"% vs last month",icon:"check"}]
}
function boardTabs(metrics=boardMetrics()){
 return '<div class="cpMetrics">'+metrics.map((card,i)=>'<button type="button" class="cpMetric '+(i===boardTab?"selected":"")+'" data-cp="tab" data-id="'+i+'" aria-pressed="'+(i===boardTab)+'"><div class="metric-top"><span class="metric-icon">'+icon(card.icon)+'</span><span class="metric-label">'+card.name+'</span></div><strong>'+String(card.list.length).padStart(2,"0")+'</strong><small>'+esc(card.caption)+'</small></button>').join("")+'</div>'
}
function boardSummary(){
 const metrics=boardMetrics(),selected=metrics[boardTab]||metrics[0];
 return '<section class="cpDashboard">'+boardTabs(metrics)+'<section class="panel cpSummary"><div class="between cpSummaryTitle"><h3>'+selected.name+'</h3><span class="sub">'+selected.list.length+' task'+(selected.list.length===1?"":"s")+'</span></div>'+(boardTab===2?taskTiles(selected.list):listTasks(selected.list))+'</section></section>'
}

function clockPanel(){
 const shift=clockPending?.shift||campus.shifts?.find(x=>!x.end)||campus.shifts?.[0],working=shift&&!shift.end;
 return '<section class="cpClock panel"><div class="clock-info"><span class="clock-mark">'+icon("clock")+'</span><div><div class="clock-label"><span class="clock-dot '+(working?"live":"")+'"></span>'+(working?"Clocked in":"Clocked out")+'</div><small class="sub">'+(shift?(working?"Started ":"Last shift ended ")+esc(new Date(shift.end||shift.start).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"})):"Ready when you are")+'</small></div></div><div class="clock-elapsed"><small>'+ (working?"Current shift":"Last shift")+'</small><strong data-clock-start="'+esc(shift?.start||"")+'" data-clock-end="'+esc(shift?.end||"")+'">'+shiftDuration(shift)+'</strong></div><div class="clock-actions">'+(clockPending?'<button class="button small primary" disabled>Saving…</button>':cp(working?"out":"in",icon(working?"logout":"clock")+" "+(working?"Clock out":"Clock in"),working?shift.id:"","primary"))+cp("history","My shifts")+(isAdmin()?cp("team-attendance","Team attendance"):"")+'</div></section>'
}
function eventInputs(kind){
 return !["event","meeting"].includes(kind)?"":'<div class="formgrid"><label>Time (IST)<input name="time" type="time" required></label>'+(kind==="event"?'<label>Assign to<select name="assigned" required>'+employees.map(x=>'<option '+(x.name===me()?'selected':'')+'>'+esc(x.name)+'</option>').join("")+'</select></label>':"")+'</div>' 
}
function birthdayDate(day,year){
 if(typeof day!=="string"||!/^\d{2}-\d{2}$/.test(day))return "";
 const valid=new Date("2000-"+day+"T00:00:00Z");
 if(!Number.isFinite(valid.getTime())||valid.toISOString().slice(5,10)!==day)return "";
 const leap=year%4===0&&(year%100!==0||year%400===0);
 return year+"-"+(day==="02-29"&&!leap?"02-28":day);
}
function birthdayLabel(name){
 const day=campus.birthdays?.find(b=>b.name===name)?.day;
 return birthdayDate(day,2000)?new Date("2000-"+day+"T12:00:00Z").toLocaleDateString("en-IN",{month:"long",day:"numeric",timeZone:"UTC"}):"Not set";
}
function birthdayBadge(name){
 const today=istDay(Date.now()),day=campus.birthdays?.find(b=>b.name===name)?.day;
 return birthdayDate(day,Number(today.slice(0,4)))===today?'<span title="Birthday today" aria-label="Birthday today" style="position:absolute;right:-5px;top:-6px;font-size:14px;line-height:1;z-index:1">🎂</span>':"";
}
// Stable daily shuffle: reloading a tab cannot change the reminder's time or message.
function clockOutNoticePlan(time){
 const office=new Date(time+19800000),day=office.toISOString().slice(0,10),weekday=office.getUTCDay(),week=Math.ceil(office.getUTCDate()/7);
 if(weekday===0||weekday===6&&[1,3].includes(week))return null;
 const hash=value=>{let n=2166136261;for(const ch of value)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0};
 const start=Date.parse(day+"T19:00:00+05:30"),at=start+hash(day+":time")%601*1000;
 return {day,at,until:start+660000,message:["Ctrl + S, Alt + F4, Good Night.","Clock out karo, main haath jodta hoon. 🙏"][hash(day+":message")%2]};
}
function checkClockOutNotice(time=Date.now()){
 if(!started||!cloud||!cloudHealthy||!supportsV10()||!state.prefs.notifications||clockPending||!campus.shifts?.some(s=>s.start&&!s.end))return;
 const plan=clockOutNoticePlan(time);
 if(!plan||time<plan.at||time>=plan.until)return;
 // Browser tabs share the existing persistent per-account notification dedupe.
 const key="campus-clock-out:"+encodeURIComponent(cloud.url||"")+":"+encodeURIComponent(cloud.username||me())+":"+plan.day;
 if(onceNotice(key))notify("Campus by Skool Co.",plan.message);
}
function checkBirthdays(today=istDay(Date.now())){
 if(started&&cloud&&supportsV10())birthdayConfetti(today);
 if(!cloud||!supportsV10()||!state.prefs.notifications)return;
 const year=Number(today.slice(0,4));let changed=false;
 for(const b of campus.birthdays||[]){
  if(birthdayDate(b.day,year)!==today||!employees.some(x=>x.name===b.name))continue;
  if(!onceNotice("campus-birthday:"+encodeURIComponent(cloud.username||me())+":"+today+":"+encodeURIComponent(b.name)))continue;
  notify("🎂 Happy birthday!",b.name===me()?"Wishing you a wonderful birthday!":"Today is "+b.name+"'s birthday.",{type:"calendar",date:today},b.name);changed=true;
 }
 if(changed&&started&&!activeModal)render();
}
function birthdayRows(year){
 return (campus.birthdays||[]).flatMap(b=>[year-1,year,year+1].map(y=>birthdayDate(b.day,y)).filter(Boolean).map(day=>({kind:"birthday",recurring:true,title:"🎂 Birthday · "+b.name,status:"Approved",start:day,end:day})))
}
function birthdayPanel(){
 const today=istDay(Date.now()),year=Number(today.slice(0,4));
 const upcoming=(campus.birthdays||[]).map(b=>{let date=birthdayDate(b.day,year);if(date&&date<today)date=birthdayDate(b.day,year+1);return {...b,date}}).filter(b=>b.date).sort((a,b)=>a.date.localeCompare(b.date));
 return '<section class="panel cpBlock"><div class="between"><h2>Team birthdays</h2>'+cp("birthday","My birthday")+'</div>'+upcoming.map(b=>'<p>'+esc(b.name)+' · '+esc(birthdayLabel(b.name))+(b.date===today?' 🎂 Today':'')+'</p>').join("")+(upcoming.length?"":'<p class="sub">No birthdays added yet.</p>')+'</section>'
}
function invoicePage(){
 if(!isAdmin())return ""
 if(!invoiceMonth)invoiceMonth=dateKey(new Date()).slice(0,7)
 const all=(campus.invoices||[]).filter(i=>i.date.startsWith(invoiceMonth)).sort((a,b)=>b.date.localeCompare(a.date))
 const money=n=>(n/100).toLocaleString("en-IN",{style:"currency",currency:"INR"})
 const summary=["All","Pending","Cleared"].map(s=>{
  const rows=all.filter(i=>s==="All"||i.status===s)
  return '<button class="panel cpStat '+(invoiceFilter===s?'current':'')+'" data-cp="filter" data-id="'+s+'">'+(s==="All"?"Total invoices":s)+' · '+rows.length+'<strong>'+money(rows.reduce((n,i)=>n+i.paise,0))+'</strong></button>'
 }).join("")
 return '<div class="heading between wrap"><h1>Invoices</h1>'+cp("invoice","+ Add invoice","","primary")+'</div><div class="row"><label>Invoice month <input type="month" id="cpMonth" value="'+esc(invoiceMonth)+'"></label></div><div class="cpStats">'+summary+'</div><section class="panel cpBlock">'+(all.filter(i=>invoiceFilter==="All"||i.status===invoiceFilter).map(i=>'<article class="cpInvoice"><div><b>'+esc(i.client)+'</b><div class="sub">'+esc(i.number)+' · '+formatDate(i.date)+'</div></div><strong>'+money(i.paise)+'</strong><span class="cpStatus">'+i.status+'</span>'+cp("invoice","Edit",i.id)+cp("delete","Delete",i.id,"danger")+'</article>').join("")||'<div class="blank">No invoices in this view</div>')+'</section>'
}
function editInvoice(id){
 const i=campus.invoices?.find(x=>x.id===id)||{}
 modal(titlebar(id?"Edit invoice":"Add invoice")+'<form id="cpInvoice" data-version="'+esc(i.updated)+'" data-id="'+esc(id||uid())+'"><label>Invoice number<input name="number" required maxlength="48" value="'+esc(i.number)+'"></label><label>Client<input name="client" required maxlength="120" value="'+esc(i.client)+'"></label><div class="formgrid"><label>Date<input type="date" name="date" required value="'+esc(i.date||(invoiceMonth===addDays(0).slice(0,7)?addDays(0):invoiceMonth+'-01'))+'"></label><label>Amount (INR)<input type="number" min=".01" step=".01" name="amount" required value="'+(i.paise?i.paise/100:"")+'"></label></div><label>Status<select name="status"><option>Pending</option><option '+(i.status==="Cleared"?"selected":"")+'>Cleared</option></select></label><button class="button primary">Save invoice</button></form>',true)
}
function profileLogo(g){
 if(!g||g.admin!==me())return channelAvatar(chatWith)
 return '<label class="cpPhoto" title="Change group picture">'+channelAvatar(g.id)+'<input hidden type="file" id="cpPhoto" data-id="'+esc(g.id)+'" accept="image/jpeg,image/png,image/webp"><small>Change picture</small></label>'
}
function pinMenu(id){
 modal(titlebar("Pin message for")+'<div class="message-action-list">'+Object.entries({week:"7 days",month:"1 month",year:"1 year",forever:"Lifetime"}).map(([k,v])=>cp("pin",v,id+"|"+k)).join("")+'</div>',true)
}
function countBadge(n){
 const amount=messages.filter(m=>!m.deleted&&m.sender!==me()&&!hiddenChats.has(messageChannel(m))&&(!n||messageChannel(m)===n)&&!(m.seen_by||[]).includes(me())&&!receiptPending.has(m.id)).length
 return amount?'<span class="cpUnread" aria-label="'+amount+' unread">'+amount+'</span>':""
}
function badgeRefresh(){const b=$('.nav [data-val="Chat"]');if(b){b.querySelector(".cpUnread")?.remove();b.insertAdjacentHTML("beforeend",countBadge())}}
function visibleMessages(){
 const found=new Set(),pane=$(".chat-messages")
 if(!pane||activeModal||memberProfileView||document.hidden||!document.hasFocus())return found
 const bounds=pane.getBoundingClientRect()
 pane.querySelectorAll("[data-message-id]").forEach(el=>{const r=el.getBoundingClientRect();if(r.height&&r.bottom>bounds.top&&r.top<bounds.bottom)found.add(el.dataset.messageId)})
 return found
}
let readTimer,lastHistoryLoad=0;
document.addEventListener("scroll",e=>{if(e.target?.matches?.(".chat-messages")){clearTimeout(readTimer);readTimer=setTimeout(queueReceipts,150);if(e.target.scrollTop<28&&e.target.querySelector(".chat-older")&&Date.now()-lastHistoryLoad>450){lastHistoryLoad=Date.now();loadEarlier()}}},true)
window.addEventListener("focus",()=>{if(started){if(page==="Chat")queueReceipts();if(!syncing&&!activeWrites&&Date.now()-lastSyncAttempt>250)pull()}});window.addEventListener("online",()=>{if(started&&!syncing)pull()})
setInterval(()=>{
 if(!started)return
 checkClockOutNotice();
 if(memberProfileView)refreshMemberProfile();const statusPanel=$("#custom-status-panel");if(statusPanel)updateHTML(statusPanel,customStatusPanelHTML());if(page==="Chat")updateTyping();
 if(page==="Home"&&!activeModal&&tasks.some(t=>t.status==="Done"&&Math.abs(Date.now()-completed(t)-259200000)<1100))render()
 let changed=false
 for(const m of messages)if(m.pinned&&m.pinUntil&&m.pinUntil<=Date.now()){m.pinned=false;changed=true}
 if(changed&&page==="Chat")refreshChat()
},1000)
function allowClose(){return !overlay.querySelector('[data-dirty="yes"]')||confirm("Discard unsaved changes?")}
function dismissCampus(){if(activeModal&&allowClose()){closeModal();selectedPerson=null;if(started)render()}}
function markDirty(e){const f=e.target.closest?.("#overlay form");if(f)f.dataset.dirty="yes"}
overlay.addEventListener("input",markDirty,true);overlay.addEventListener("change",markDirty,true)
overlay.addEventListener("click",e=>{if(e.target.matches(".modal-backdrop"))dismissCampus()})
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&activeModal&&!e.defaultPrevented&&!flyout)dismissCampus()},true)

const guidelines={description:"Description & editing guidelines",style:"Editing style",typography:"Typography",transitions:"Transitions",music:"Music preferences"}
function brandFields(b){
 const existing=b?.fields||[];
 return [...existing,...Object.entries(guidelines).filter(([k])=>k!=="description"&&b?.guide?.[k]).map(([k,title])=>({type:"Text",title,value:b.guide[k]}))];
}
function fieldRow(f={}){
 const type=f.type||"Text",simple=["Text","Link"].includes(type),accept=({Image:"image/*",Video:"video/*",Audio:"audio/*",PDF:".pdf"})[type]||""
 return '<section class="cpField" data-key="'+esc(f.asset?.id)+'" data-original="'+esc(type)+'"><div class="row wrap"><input aria-label="Field title" placeholder="Field title" required maxlength="100" value="'+esc(f.title)+'"><select aria-label="Field type">'+["Text","Link","Image","Video","Audio","PDF","Document","File"].map(x=>'<option '+(x===type?'selected':'')+'>'+x+'</option>').join("")+'</select></div><textarea '+(simple?"":"hidden")+' placeholder="Text or https:// link">'+esc(f.value)+'</textarea><input type="file" accept="'+accept+'" '+(simple?"hidden":"")+'><small>'+esc(f.asset?.name)+'</small><div class="row">'+cp("up","↑ Move")+cp("down","↓ Move")+cp("remove","Remove","","danger")+'</div></section>'
}
function customEditor(b){return '<h3>Custom fields</h3><div id="cpFields">'+brandFields(b).map(fieldRow).join("")+'</div>'+cp("add","+ Add field")}
async function fieldData(form){
 const guide={},fields=[]
 guide.description=form.elements.guide_description.value.trim()
 for(const row of form.querySelectorAll(".cpField")){
  let type=row.querySelector("select").value,title=row.querySelector("input").value.trim(),f={type,title}
  if(!title)throw Error("Name each field")
  if(["Text","Link"].includes(type)){
   f.value=row.querySelector("textarea").value.trim()
   if(!f.value||type==="Link"&&!/^https?:\/\/\S+$/i.test(f.value))throw Error("Check "+title)
  }else{
   const file=row.querySelector('[type=file]').files[0]
   if(file){
    if(type==="PDF"&&!/\.pdf$/i.test(file.name)||["Image","Video","Audio"].includes(type)&&!file.type.startsWith(type.toLowerCase()+"/"))throw Error("Choose a "+type+" file")
    f.id=await uploadMedia(form,file,!fileMime(file)||["Document","PDF","File"].includes(type))
   }else if(row.dataset.key&&type===row.dataset.original)f.id=row.dataset.key
   else throw Error("Choose a file for "+title)
  }
  fields.push(f)
 }
 return {guide,fields}
}
function brandAsset(a,type,title,logo=false){
 const clickable=type==="Image",thumb=safeThumb(a)||thumbCache.get(a.id),cached=mediaCache.get(a.id);
 const preview=clickable?'<div class="brand-logo-preview chat-media image-media" data-media-id="'+esc(a.id)+'" data-kind="image"><button type="button" class="media-tile" data-act="media-open" data-val="'+esc(a.id)+'" aria-label="View '+esc(a.name)+'">'+(cached||thumb?'<img src="'+esc(cached?.url||thumb)+'" alt="'+esc(a.name)+'">':'<span class="media-placeholder">'+icon("image")+'</span>')+'</button><small class="inline-media-status" aria-live="polite"></small></div>':'<div class="brand-file-icon">'+icon(type==="Video"?"play":type==="Audio"?"micWeb":"file")+'</div>';
 return '<div class="brand-asset">'+preview+'<div class="brand-asset-text"><b>'+esc(title==="Logo"?a.name:title)+'</b><small>'+esc(title==="Logo"?"Logo":a.name)+' · '+(a.size/1048576).toFixed(2)+' MB</small></div><div class="brand-asset-actions">'+(!clickable?'<button type="button" class="icon-btn" title="Preview" aria-label="Preview '+esc(a.name)+'" data-cp="preview" data-id="'+esc(a.id)+'">'+icon("play")+'</button>':"")+'<button type="button" class="icon-btn brand-download" title="Download" aria-label="Download '+esc(a.name)+'" data-cp="download" data-id="'+esc(a.id)+'">'+icon("download")+'</button></div><div class="cpPreview"></div></div>'
}
function brandGuide(b){
 const fields=brandFields(b);
 return fields.length?'<section class="brand-fields"><h4>Assets &amp; custom fields</h4>'+fields.map(f=>f.asset?brandAsset(f.asset,f.type,f.title):'<div class="brand-text-field"><b>'+esc(f.title)+'</b>'+(f.type==="Link"&&/^https?:\/\//i.test(f.value)?'<a href="'+esc(f.value)+'" target="_blank" rel="noopener noreferrer">'+esc(f.value)+' '+icon("arrow")+'</a>':'<p>'+esc(f.value)+'</p>')+'</div>').join("")+'</section>':"";
}
async function assetPreview(b,id){
 const el=b.closest(".brand-asset")?.querySelector(".cpPreview")||b.parentNode.querySelector(".cpPreview"),a=findAttachment(id)
 if(el.childNodes.length){el.replaceChildren();return}
 const f=brands.flatMap(x=>x.fields||[]).find(f=>f.asset?.id===id);
 if(a.size>LARGE_PREVIEW){
  const tag={Image:"img",Audio:"audio",Video:"video"}[f?.type];
  if(!tag||a.mime==="application/octet-stream"){el.textContent="Large attachment — download to open this file.";return}
  const node=document.createElement(tag);node.controls=true;node.src=mediaURL(a);el.append(node);return;
 }
 const blob=await loadMediaBlob(a)
 const tag={Image:"img",Audio:"audio",Video:"video",PDF:"iframe"}[f?.type||"Image"]
 if(!tag){
  if(/\.(txt|csv|md)$/i.test(a.name))el.textContent=await blob.slice(0,100000).text()
  else el.textContent=a.name+" · "+Math.ceil(a.size/1024)+" KB · Download to open this file."
  return
 }
 const node=document.createElement(tag)
 if(tag==="iframe")node.title=a.name
 const mime=f.type==="PDF"?"application/pdf":f.type==="Audio"&&a.mime==="application/octet-stream"?(/\.wav$/i.test(a.name)?"audio/wav":"audio/mpeg"):""
 const url=URL.createObjectURL(mime?new Blob([blob],{type:mime}):blob)
 node.controls=true;node.src=url;el.append(node)
 const observer=new MutationObserver(()=>{if(!node.isConnected){URL.revokeObjectURL(url);observer.disconnect()}})
 observer.observe(overlay,{childList:true,subtree:true})
}
async function campusWrite(data){
 if(!supportsV10())throw Error("Update the workspace backend first.");
 await writeAndReconcile({action:"campus",...data},result=>{if(!result.campus)return false;campus=result.campus;return true});closeModal();render()
}
document.addEventListener("change",async e=>{
 const el=e.target
 if(el.id==="cpMonth"&&el.value){invoiceMonth=el.value;render()}
 if(el.matches(".cpField select")){
  const row=el.closest(".cpField"),simple=["Text","Link"].includes(el.value)
  row.querySelector("textarea").hidden=!simple;row.querySelector("[type=file]").hidden=simple;row.querySelector("[type=file]").accept=({Image:"image/*",Video:"video/*",Audio:"audio/*",PDF:".pdf"})[el.value]||""
 }
 if(el.name==="groupId"&&el.value&&!el.closest("form").dataset.id){const boxes=el.closest("form").querySelectorAll("[name=assignee]:checked");if(boxes.length===1&&boxes[0].value===me())boxes[0].checked=false}
 if(el.id==="cpPhoto"&&el.files[0])try{
  const photo=await readPhoto(el.files[0],true)
  await v08Call({action:"group",op:"photo",id:el.dataset.id,photo})
  closeModal();render();toast("Group picture updated")
 }catch(err){toast(err.message)}
})
document.addEventListener("click",async e=>{
 const b=e.target.closest("[data-cp]");if(!b||b.disabled)return
 const {cp:op,id}=b.dataset
 const row=b.closest(".cpField")
 if(row||op==="add")markDirty(e)
 b.disabled=true
 try{
  switch(op){
   case "tab":boardTab=Number(id);render();break
   case "conversation-pin":await toggleConversationPin(id);closeModal();render();break
   case "in":case "out":await clockChange(op,id);break
   case "team-attendance":if(isAdmin()){page="Attendance";attendancePerson="";render();pull()}break
   case "attendance-person":attendancePerson=id;attendanceMonth=istDay(Date.now()).slice(0,7);attendanceDay=istDay(Date.now());render();loadAttendanceMonth();break
   case "attendance-back":attendancePerson="";render();break
   case "attendance-month":{const d=new Date(attendanceMonth+"-01T12:00:00Z");d.setUTCMonth(d.getUTCMonth()+Number(id));const next=d.toISOString().slice(0,7);if(next>istDay(Date.now()).slice(0,7)||next<"2000-01")break;attendanceMonth=next;attendanceDay=next===istDay(Date.now()).slice(0,7)?istDay(Date.now()):next+"-01";render();loadAttendanceMonth();break}
   case "attendance-day":attendanceDay=id;render();break
   case "attendance-retry":loadAttendanceMonth();break
   case "history":shiftHistory();break;case "filter":invoiceFilter=id;render();break
   case "invoice":editInvoice(id);break
   case "delete":{let i=campus.invoices.find(x=>x.id===id);if(confirm("Delete invoice "+i.number+"?"))await campusWrite({op,id,version:i.updated});break}
   case "birthday":{let day=campus.birthdays?.find(b=>b.name===me())?.day||"";modal(titlebar("My birthday")+'<form id="cpBirthday"><label>Month and day (MM-DD)<input placeholder="03-25" pattern="[0-9]{2}-[0-9]{2}" value="'+esc(day)+'" name="day"></label><p class="sub">Visible to teammates. Clear to remove.</p><button class="button primary">Save</button></form>',true);break}
   case "pin":{const [key,duration]=id.split("|");closeModal();await fastMessageAction({action:"chatAction",op:"pin",id:key,active:true,duration});break}
   case "add":$("#cpFields").insertAdjacentHTML("beforeend",fieldRow());$("#cpFields").lastElementChild.querySelector("input").focus();break
   case "up":row.previousElementSibling?.before(row);break
   case "down":row.nextElementSibling?.after(row);break
   case "remove":row.remove();break
   case "preview":await assetPreview(b,id);break
   case "download":await downloadMedia(id);break
  }
 }catch(err){toast(err.message)}finally{b.disabled=false}
})
document.addEventListener("submit",async e=>{
 const f=e.target;if(!["cpInvoice","cpBirthday"].includes(f.id))return
 e.preventDefault();const fields=Object.fromEntries(new FormData(f)),btn=f.querySelector('button:not([type="button"])');btn.disabled=true
 try{
  if(f.id==="cpBirthday"){await campusWrite({op:"birthday",day:fields.day});checkBirthdays();toast("Birthday saved")}
  else{
   await campusWrite({...fields,op:"save",id:f.dataset.id,version:f.dataset.version,paise:Math.round(Number(fields.amount)*100)})
   invoiceMonth=fields.date.slice(0,7);invoiceFilter="All";render()
  }
 }catch(err){toast(err.message)}finally{btn.disabled=false}
})

function assembleSnapshot(j){
 const skip=new Set(["ok","apiVersion","revision","typing","presence","snapshot","delta","base","changes","messagePatch","syncTicket"]);
 if(j.delta===true){
  if(!syncBaseline||j.base!==syncSnapshot)throw Error("Sync snapshot changed");
  const base={...syncBaseline,...j.changes};
  if(j.messagePatch){const map=new Map(base.messages.map(m=>[m.id,m]));for(const id of j.messagePatch.remove)map.delete(id);for(const m of j.messagePatch.upsert)map.set(m.id,m);base.messages=[...map.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id))}
  syncBaseline=base;syncSnapshot=j.snapshot||"";
  // Keep the baseline isolated from the local optimistic message/receipt state.
  return {...structuredClone(base),...j}
 }
 syncBaseline=Object.fromEntries(Object.entries(j).filter(([key])=>!skip.has(key)));
 syncBaseline=structuredClone(syncBaseline);syncSnapshot=j.snapshot||"";
 return j
}
function deadlineForm(t){
 if(!canUpdate(t))return "";
 return '<form id="cpDeadline" data-id="'+esc(t.id)+'" data-previous="'+esc(t.due||"")+'"><div class="cpDeadline"><label for="cpDeadlineDate">Deadline<input id="cpDeadlineDate" type="date" name="due" min="2020-01-01" max="2100-12-31" value="'+esc(t.due||"")+'"></label><button type="submit" class="button small">Save deadline</button></div></form>'
}
document.addEventListener("submit",async e=>{
 const f=e.target;if(f.id!=="cpDeadline")return;e.preventDefault();
 const id=f.dataset.id,due=f.elements.due.value||null,previous=f.dataset.previous||null,btn=f.querySelector('button:not([type="button"])');
 if(due===previous){toast("Deadline unchanged");return}
 if([...overlay.querySelectorAll('form[data-dirty="yes"]')].some(other=>other!==f)&&!confirm("Save the deadline and discard the other unsaved changes?"))return;
 const current=cloud;btn.disabled=true;
 try{
  if(current?.provider==="google"){
   const before=tasks.find(t=>t.id===id);if(!before)throw Error("Task unavailable");
   await showTaskSaving(id,()=>fastTransaction("task:"+id,()=>putLocalTask(id,{...before,due}),()=>googleCall({action:"taskAction",op:"deadline",id,due,previous}),
    result=>{if(result.task)putLocalTask(id,result.task)},()=>putLocalTask(id,before)));
   if(cloud!==current)return;
   f.removeAttribute("data-dirty");if(f.isConnected)taskDetail(id);render();toast("Deadline updated");scheduleSendSync()
  }else{await mutate("tasks","PATCH",{due},id);taskDetail(id);render()}
 }catch(err){if(err.code==="conflict")scheduleSendSync();toast(err.message)}
 finally{btn.disabled=false}
});
iconPaths.pin='<path d="m16 3 5 5-4 1-3 5 1 3-4 1-5-5 1-4 3 1 5-3zM10 14l-7 7"/>';
function isConversationPinned(channel){return (campus.pinnedChats||[]).includes(channel)}
function sortedChannels(){
 const pins=campus.pinnedChats||[],rank=new Map(pins.map((n,i)=>[n,i]));
 return channels().sort((a,b)=>{
  const aRank=rank.get(a),bRank=rank.get(b);
  if(aRank!==undefined||bRank!==undefined)return (aRank??Infinity)-(bRank??Infinity);
  const x=thread(a).at(-1)?.created_at||"",y=thread(b).at(-1)?.created_at||"";
  return y.localeCompare(x)
 })
}
async function toggleConversationPin(channel){
 const active=!isConversationPinned(channel),session=cloud;
 if(!session||session.provider!=="google")throw Error("Connect the office workspace to sync pins");
 const before=[...(campus.pinnedChats||[])],next=active?[channel,...before.filter(x=>x!==channel)]:before.filter(x=>x!==channel);
 await fastTransaction("conversationPins",()=>{campus={...campus,pinnedChats:next}},()=>googleCall({action:"conversationPin",channel,active}),
  result=>{campus={...campus,pinnedChats:result.pinnedChats}},()=>{campus={...campus,pinnedChats:before}});
 if(session===cloud)toast(active?"Conversation pinned":"Conversation unpinned")
}

let archiveSearchTimer;
document.addEventListener("input",e=>{
 const input=e.target;if(!["chat-search-input","global-search-v10"].includes(input.id)||cloud?.provider!=="google")return;
 clearTimeout(archiveSearchTimer);const query=input.value.trim(),session=cloud,current=input.dataset.current==="yes"?chatWith:"",starred=input.dataset.starred==="yes";
 if(!query)return;
 archiveSearchTimer=setTimeout(async()=>{
  try{const result=await googleCall({action:"messageSearch",query:query.slice(0,240),channel:current,starred});
   if(cloud!==session||!input.isConnected||input.value.trim()!==query)return;
   const target=$(input.id==="chat-search-input"?"#chat-search-results":"#global-message-results");
   if(target)updateHTML(target,resultRows(result.messages))
  }catch(err){/* Keep the instant local search results available if offline. */}
 },400)
});

// Campus 3: shared revisions, attendance and a single radial theme reveal.
iconPaths.chevron='<path d="m6 9 6 6 6-6"/>';
iconPaths.copy='<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>';
iconPaths.trash='<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>';
iconPaths.up='<path d="m6 14 6-6 6 6"/>';
iconPaths.down='<path d="m6 10 6 6 6-6"/>';
function checklistHTML(t){
 const list=t.checklist||[],done=list.filter(x=>x.done).length,can=canUpdate(t)&&t.status!=="Done";
 return '<div class="checklist-head between"><div><h3>Revision checklist</h3><small class="sub">'+done+' of '+list.length+' completed</small></div><span class="checklist-count">'+(list.length?Math.round(done/list.length*100):0)+'%</span></div><progress max="'+Math.max(1,list.length)+'" value="'+done+'" aria-label="Checklist progress"></progress><div class="checklist-items">'+(list.map((item,i)=>'<article class="checklist-item '+(item.done?"checked":"")+'"><button type="button" class="checklist-check" data-check="toggle" data-item="'+esc(item.id)+'" aria-pressed="'+!!item.done+'" aria-label="'+(item.done?"Mark undone":"Mark done")+'" '+(!can?"disabled":"")+'>'+(item.done?icon("check"):"")+'</button><div class="checklist-text"><b>'+esc(item.text)+'</b>'+(item.done&&item.doneBy?'<small>Completed by '+esc(item.doneBy)+'</small>':"")+'</div>'+(can?'<div class="checklist-tools">'+[["edit","edit","Edit"],["up","up","Move up"],["down","down","Move down"],["delete","trash","Remove"]].map(([op,ico,label])=>'<button type="button" class="icon-btn" title="'+label+'" aria-label="'+label+'" data-check="'+op+'" data-item="'+esc(item.id)+'" '+(op==="up"&&i===0||op==="down"&&i===list.length-1?"disabled":"")+'>'+icon(ico)+'</button>').join("")+'</div>':"")+'</article>').join("")||'<div class="checklist-empty">No revision items yet.</div>')+'</div>'+(can?'<form class="checklist-add" data-version="'+(t.checklistVersion||0)+'"><input name="revision" required maxlength="500" placeholder="Add a change, e.g. Correct the colour grade"><button type="submit" class="button primary">'+icon("plus")+' Add</button></form>':"");
}
function refreshChecklist(){
 const panel=$(".revision-checklist");if(!panel)return;
 const task=tasks.find(t=>t.id===panel.dataset.task);if(!task){closeModal();return;}
 const signature=JSON.stringify([task.checklistVersion||0,task.status,canUpdate(task),task.checklist]);
 if(panel.dataset.signature===signature)return;
 const field=panel.querySelector('.checklist-add [name=revision]'),draft=field?.value||"",focused=field===document.activeElement,edit=panel.querySelector(".checklist-edit"),editText=edit?.elements.revision.value||"";
 panel.innerHTML=checklistHTML(task);panel.dataset.signature=signature;
 const fresh=panel.querySelector('.checklist-add [name=revision]');if(fresh&&draft){fresh.value=draft;fresh.form.dataset.dirty="yes";if(focused)fresh.focus()}
 if(edit&&editText&&task.checklist?.some(x=>x.id===edit.dataset.item)&&!checklistBusy){
  const editItem=[...panel.querySelectorAll('[data-check="edit"]')].find(b=>b.dataset.item===edit.dataset.item);
  if(editItem){editItem.click();const input=panel.querySelector(".checklist-edit input");if(input){input.value=editText;input.form.dataset.dirty="yes"}}
 }
}
function optimisticChecklist(t,payload){
 const items=(t.checklist||[]).map(x=>({...x})),i=items.findIndex(x=>x.id===payload.item);
 if(payload.command==="add")items.push({id:payload.item,text:payload.text,done:false,by:me(),at:now()});
 else if(i>=0){
  if(payload.command==="toggle"){items[i].done=payload.done;items[i].doneBy=payload.done?me():"";items[i].doneAt=payload.done?now():""}
  if(payload.command==="edit"){items[i].text=payload.text;items[i].done=false;items[i].doneBy="";items[i].doneAt=""}
  if(payload.command==="delete")items.splice(i,1);
  const target=i+(payload.command==="up"?-1:1);if(["up","down"].includes(payload.command)&&target>=0&&target<items.length)[items[i],items[target]]=[items[target],items[i]];
 }
 return items
}
let checklistBusy=false;
const checklistQueues=new Map();
function queueChecklist(t,payload){
 const id=t.id,key="task:"+id,session=cloud;
 let q=checklistQueues.get(id);
 if(q&&q.session!==session){checklistQueues.delete(id);q=null}
 if(!q){
  if(fastLocks.has(key))throw Error("Task is still saving. Try again shortly.");
  q={session,base:t,commands:[],lock:{}};checklistQueues.set(id,q);fastLocks.set(key,q.lock);activeWrites++;
 }
 const first=!q.commands.length;
 q.commands.push(payload);fastEpoch++;
 putLocalTask(id,{...t,checklist:optimisticChecklist(t,payload),checklistVersion:(t.checklistVersion||0)+1});
 refreshChecklist();refreshQueryTasks();
 if(first)void flushChecklist(id,q);
 return true;
}
async function flushChecklist(id,q){
 try{
  while(q.commands.length&&cloud===q.session){
   const payload=q.commands[0];
   const result=await googleCall({action:"taskAction",op:"checklist",id,version:q.base.checklistVersion||0,...payload});
   if(cloud!==q.session)return;
   q.base=result.task||{...q.base,checklist:optimisticChecklist(q.base,payload),checklistVersion:(q.base.checklistVersion||0)+1};
   q.commands.shift();
   let visible=q.base;
   for(const pending of q.commands)visible={...visible,checklist:optimisticChecklist(visible,pending),checklistVersion:(visible.checklistVersion||0)+1};
   putLocalTask(id,visible);refreshChecklist();
  }
 }catch(e){if(cloud===q.session){putLocalTask(id,q.base);refreshChecklist();toast("Checklist could not be saved: "+e.message)}}
 finally{
  if(checklistQueues.get(id)===q)checklistQueues.delete(id);
  if(fastLocks.get("task:"+id)===q.lock)fastLocks.delete("task:"+id);
  activeWrites=Math.max(0,activeWrites-1);
  if(cloud===q.session){redrawFast();scheduleSendSync()}
 }
}
async function sendChecklist(panel,payload){
 if(checklistBusy)return false;
 const id=panel.dataset.task,t=tasks.find(x=>x.id===id);if(!t||!canUpdate(t))return false;
 if(cloud?.provider==="google"){try{return queueChecklist(t,payload)}catch(e){toast(e.message);return false}}
 checklistBusy=true;panel.setAttribute("aria-busy","true");
 try{
  if(!cloud){
   const items=(t.checklist||[]).map(x=>({...x})),i=items.findIndex(x=>x.id===payload.item);
   if(payload.command==="add")items.push({id:payload.item,text:payload.text,done:false});
   else if(i>=0){
    if(payload.command==="toggle"){items[i].done=payload.done;items[i].doneBy=payload.done?me():""}
    if(payload.command==="edit"){items[i].text=payload.text;items[i].done=false}
    if(payload.command==="delete")items.splice(i,1);
    const target=i+(payload.command==="up"?-1:1);if(["up","down"].includes(payload.command)&&target>=0&&target<items.length)[items[i],items[target]]=[items[target],items[i]];
   }
   if(items.length>50)throw Error("Maximum 50 items.");
   await mutate("tasks","PATCH",{checklist:items,checklistVersion:(t.checklistVersion||0)+1},id)
  }else throw Error("Connect the Google workspace to use shared checklists.");
  refreshChecklist();return true;
 }catch(err){toast(err.message);if(cloud) scheduleSendSync();return false}
 finally{checklistBusy=false;panel.removeAttribute("aria-busy")}
}
document.addEventListener("submit",async e=>{
 const form=e.target;if(!form.matches?.(".checklist-add,.checklist-edit"))return;e.preventDefault();
 const text=form.elements.revision.value.trim();if(!text)return;
 const panel=form.closest(".revision-checklist"),editing=form.matches(".checklist-edit");
 if(await sendChecklist(panel,{command:editing?"edit":"add",item:editing?form.dataset.item:uid(),text})){
  const next=$(".revision-checklist")?.querySelector(".checklist-add");if(next&&!editing){next.elements.revision.value="";delete next.dataset.dirty;next.elements.revision.focus()}
 }
});
document.addEventListener("click",async e=>{
 const b=e.target.closest?.("[data-check]");if(!b||b.disabled||checklistBusy)return;
 const panel=b.closest(".revision-checklist"),t=tasks.find(x=>x.id===panel.dataset.task),item=t?.checklist?.find(x=>x.id===b.dataset.item);if(!item)return;
 const command=b.dataset.check;
 if(command==="edit"){
  const row=b.closest(".checklist-item");if(row.querySelector("form"))return;
  row.querySelector(".checklist-text").innerHTML='<form class="checklist-edit" data-item="'+esc(item.id)+'"><input name="revision" required maxlength="500" aria-label="Edit change" value="'+esc(item.text)+'"><button class="button small primary">Save</button><button type="button" class="button small" data-check="cancel" data-item="'+esc(item.id)+'">Cancel</button></form>';
  row.querySelector("input").focus();return
 }
 if(command==="cancel"){b.closest("form")?.remove();delete panel.dataset.signature;refreshChecklist();return}
 if(command==="delete"&&!confirm("Remove this checklist item?"))return;
 await sendChecklist(panel,{command,item:item.id,...(command==="toggle"?{done:!item.done}:{})})
});
function durationText(ms,seconds=true){
 const n=Math.max(0,Math.floor((ms||0)/1000)),h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;
 return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+(seconds?":"+String(s).padStart(2,"0"):"")
}
function shiftDuration(s){return s?.start?durationText((s.end?Date.parse(s.end):Date.now())-Date.parse(s.start)):"00:00:00"}
function shiftHistory(){
 const shifts=campus.shifts||[],month=campus.attendanceMonth||{},total=(month.closedMs||0)+(month.openStart?Math.max(0,Date.now()-Date.parse(month.openStart)):0);
 const ym=month.month||monthOf(Date.now()),label=new Date(ym+"-01T12:00:00").toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 const fmt=date=>new Date(date).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
 modal(titlebar("My shifts")+'<div class="shift-month"><div><small>'+esc(label)+'</small><strong data-month-ms="'+(month.closedMs||0)+'" data-month-open="'+esc(month.openStart||"")+'">'+durationText(total,false)+'</strong><span class="sub">Hours logged</span></div><div><small>Shifts started</small><strong>'+String(month.count||0).padStart(2,"0")+'</strong></div></div><div class="shift-table"><div class="shift-grid shift-thead"><span>Date</span><span>Clock in</span><span>Clock out</span><span>Duration</span></div>'+(shifts.map(x=>'<div class="shift-grid"><span><b>'+new Date(x.start).toLocaleDateString("en-IN",{day:"numeric",month:"short"})+'</b><small>'+new Date(x.start).toLocaleDateString("en-IN",{weekday:"short"})+'</small></span><span>'+fmt(x.start)+'</span><span>'+(x.end?fmt(x.end):'<span class="clock-label"><i class="clock-dot live"></i> Active</span>')+'</span><strong data-clock-start="'+esc(x.start)+'" data-clock-end="'+esc(x.end||"")+'">'+shiftDuration(x)+'</strong></div>').join("")||'<div class="blank">No shifts recorded yet.</div>')+'</div><p class="sub">Times shown in your local time zone. Up to 31 recent shifts.</p>');
}
setInterval(()=>{
 document.querySelectorAll("[data-clock-start]").forEach(el=>{if(el.dataset.clockStart&&!el.dataset.clockEnd)el.textContent=shiftDuration({start:el.dataset.clockStart})});
 document.querySelectorAll("[data-month-open]").forEach(el=>{if(el.dataset.monthOpen)el.textContent=durationText(Number(el.dataset.monthMs)+Date.now()-Date.parse(el.dataset.monthOpen),false)});
},1000);
function animateCampusTheme(mode){
 if(mode===themeMode())return;
 const root=document.documentElement;root.classList.add("theme-instant");setTheme(mode);
 // Flush new theme while CSS transitions are disabled.
 void root.offsetWidth;requestAnimationFrame(()=>root.classList.remove("theme-instant"));
}

// Native form elements remain the submission source of truth. The accessible
// Campus controls replace their desktop browser menus, including date and time.
let campusPicker=null;
function clockParts(value){
 const match=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(value||"");
 const h=match?Number(match[1]):9;
 return {hour:h%12||12,minute:match?Number(match[2]):0,period:h>=12?"PM":"AM"};
}
function clock24(hour,minute,period){
 if(!Number.isInteger(hour)||hour<1||hour>12||!Number.isInteger(minute)||minute<0||minute>59||!["AM","PM"].includes(period))return "";
 return String(hour%12+(period==="PM"?12:0)).padStart(2,"0")+":"+String(minute).padStart(2,"0");
}
function formatClock12(value){
 const p=clockParts(value);return p.hour+":"+String(p.minute).padStart(2,"0")+" "+p.period;
}
const clockWheelValues={hour:Array.from({length:12},(_,i)=>i+1),minute:Array.from({length:60},(_,i)=>i),period:["AM","PM"]};
function clockPickerHTML(value){
 const p=clockParts(value);
 return '<div class="clock-picker"><div class="clock-picker-summary"><div class="clock-picker-readout" aria-live="polite">'+formatClock12(value)+'</div></div><div class="clock-wheels">'+Object.entries(clockWheelValues).map(([key,values])=>'<div><div class="clock-picker-label">'+({hour:"Hour",minute:"Minute",period:"AM / PM"}[key])+'</div><div class="clock-wheel" data-wheel="'+key+'" aria-label="'+key+'">'+values.map(n=>'<button type="button" data-clock-'+key+'="'+n+'" aria-pressed="'+(p[key]===n)+'">'+(key==="minute"?String(n).padStart(2,"0"):n)+'</button>').join("")+'</div></div>').join("")+'</div><button type="button" class="button primary picker-apply" data-cal="apply">Apply time</button></div>';
}
function clockWheelTime(pop,fallback){
 const p=clockParts(fallback);
 for(const w of pop.querySelectorAll("[data-wheel]")){const key=w.dataset.wheel,values=clockWheelValues[key];p[key]=values[Math.max(0,Math.min(values.length-1,Math.round(w.scrollTop/42)))]}
 return clock24(p.hour,p.minute,p.period);
}
function controlLabel(el){
 const value=el.value,type=el.type;if(el.tagName==="SELECT")return el.selectedOptions[0]?.textContent||"Select an option";
 if(!value)return ({date:"Choose date",month:"Choose month",time:"Choose time","datetime-local":"Choose date and time"})[type];
 if(type==="time")return formatClock12(value);
 const d=new Date((type==="month"?value+"-01":value)+(type==="datetime-local"?"":"T12:00:00"));
 if(!Number.isFinite(+d))return value;
 return d.toLocaleDateString("en-IN",type==="month"?{month:"long",year:"numeric"}:{day:"numeric",month:"short",year:"numeric"})+(type==="datetime-local"?" · "+formatClock12(value.split("T")[1]):"")
}
function enhanceCampusControls(){
 if(!document.body)return;
 document.querySelectorAll('select:not([multiple]),input[type=date],input[type=month],input[type=time],input[type=datetime-local]').forEach(el=>{
  if(el.classList.contains("campus-source")||el.hasAttribute("data-native-control"))return;
  const wrap=document.createElement("span");wrap.className="campus-control";
  if(el.matches(".cpField select"))wrap.classList.add("campus-field-type");
  el.before(wrap);wrap.append(el);el.classList.add("campus-source");el.tabIndex=-1;el.setAttribute("aria-hidden","true");
  const btn=document.createElement("button");btn.type="button";btn.className="campus-control-btn";btn.setAttribute("aria-haspopup",el.tagName==="SELECT"?"listbox":"dialog");btn.setAttribute("aria-expanded","false");
  const label=el.getAttribute("aria-label")||el.labels?.[0]?.textContent?.trim()||el.parentElement.parentElement.querySelector("label")?.textContent?.trim()||el.name||"Choose";
  btn.setAttribute("aria-label",label+": "+controlLabel(el));
  const sync=()=>{btn.innerHTML='<span>'+esc(controlLabel(el))+'</span>'+icon(el.tagName==="SELECT"?"chevron":el.type==="time"?"clock":"calendar");btn.disabled=el.disabled;btn.classList.remove("invalid");btn.setAttribute("aria-label",label+": "+controlLabel(el))};
  sync();wrap.append(btn);
  btn.addEventListener("click",()=>{if(campusPicker?.el===el){closeCampusPicker(true);return}openCampusPicker(el,btn)});
  el.addEventListener("change",sync);el.addEventListener("input",sync);
  el.addEventListener("invalid",()=>{btn.focus();btn.classList.add("invalid")});
 })
 if(campusPicker&&!campusPicker.el.isConnected)closeCampusPicker(false)
}
function closeCampusPicker(focus=false){
 if(!campusPicker)return;const {pop,button}=campusPicker;campusPicker=null;pop.remove();button.setAttribute("aria-expanded","false");if(focus&&button.isConnected)button.focus()
}
function placeCampusPicker(){
 if(!campusPicker)return;
 const {pop,button}=campusPicker,r=button.getBoundingClientRect(),width=Math.min(innerWidth-24,Math.max(r.width,pop.classList.contains("clock-enabled")?340:pop.classList.contains("calendar-picker")?280:200));
 pop.style.width=width+"px";pop.style.left=Math.max(12,Math.min(r.left,innerWidth-width-12))+"px";
 const height=Math.min(pop.scrollHeight+4,Math.max(130,innerHeight-28));
 const below=innerHeight-r.bottom-12,above=r.top-12,space=below>=height||below>=above?below:above;
 pop.style.maxHeight=Math.max(110,Math.min(height,space))+"px";
 pop.style.top=(space===below?r.bottom+6:Math.max(8,r.top-Math.min(height,space)-6))+"px";
}
function commitCampusControl(value){
 if(!campusPicker)return;const {el}=campusPicker,previous=el.value;el.value=value;
 if(el.value!==value||!el.checkValidity()){el.value=previous;toast("Choose a valid value");return}
 closeCampusPicker(true);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));
}
function openCampusPicker(el,button){
 closeCampusPicker();
 const pop=document.createElement("div");pop.className="campus-picker"+(el.tagName==="SELECT"?"":" calendar-picker");if(["time","datetime-local"].includes(el.type))pop.classList.add("clock-enabled");pop.setAttribute("role",el.tagName==="SELECT"?"listbox":"dialog");pop.setAttribute("aria-label",button.getAttribute("aria-label"));
 document.body.append(pop);button.setAttribute("aria-expanded","true");
 const date=new Date((el.value||addDays(0)).slice(0,10)+(el.type==="month"?"-01":"")+"T12:00:00"),base=Number.isFinite(+date)?date:new Date();
 campusPicker={el,button,pop,year:base.getFullYear(),month:base.getMonth(),chosen:el.value.slice(0,10)||addDays(0),time:el.type==="time"?el.value||"09:00":el.value.split("T")[1]||"09:00"};
 if(el.tagName==="SELECT"){
  pop.innerHTML=[...el.options].map((o,i)=>'<button type="button" role="option" data-choice="'+i+'" aria-selected="'+o.selected+'" '+(o.disabled||o.parentElement.disabled?"disabled":"")+'><span>'+esc(o.textContent)+'</span>'+(o.selected?icon("check"):"")+'</button>').join("");
  pop.addEventListener("click",e=>{const b=e.target.closest("[data-choice]");if(b)commitCampusControl(el.options[Number(b.dataset.choice)].value)});
 }else renderCampusCalendar();
 placeCampusPicker();(pop.querySelector('[aria-selected=true]:not([disabled])')||pop.querySelector('[aria-pressed=true]')||pop.querySelector("button:not([disabled]),input"))?.focus({preventScroll:true});
}
function renderCampusCalendar(){
 const p=campusPicker;if(!p)return;const {pop,el,year,month}=p,type=el.type,monthKey=year+"-"+String(month+1).padStart(2,"0");
 const format=new Date(year,month,1).toLocaleDateString("en-IN",{month:"long",year:"numeric"});
 const header='<div class="picker-heading"><button type="button" data-cal="prev" aria-label="Previous '+(type==="month"?"year":"month")+'">'+icon("left")+'</button><b>'+(type==="month"?year:format)+'</b><button type="button" data-cal="next" aria-label="Next '+(type==="month"?"year":"month")+'">'+icon("arrow")+'</button></div>';
 const time=clockPickerHTML(p.time);
 if(type==="time"){pop.innerHTML=time}
 else if(type==="month"){
  pop.innerHTML=header+'<div class="picker-months">'+Array.from({length:12},(_,i)=>{const key=year+"-"+String(i+1).padStart(2,"0");return '<button type="button" data-date="'+key+'" aria-selected="'+(el.value===key)+'">'+new Date(year,i,1).toLocaleDateString("en-IN",{month:"short"})+'</button>'}).join("")+'</div>';
 }else{
  const first=new Date(year,month,1).getDay(),count=new Date(year,month+1,0).getDate();
  pop.innerHTML=header+'<div class="picker-days">'+["Su","Mo","Tu","We","Th","Fr","Sa"].map(x=>'<small>'+x+'</small>').join("")+"<span></span>".repeat(first)+Array.from({length:count},(_,i)=>{const key=monthKey+"-"+String(i+1).padStart(2,"0"),disabled=el.min&&key<el.min.slice(0,10)||el.max&&key>el.max.slice(0,10);return '<button type="button" data-date="'+key+'" aria-selected="'+((type==="datetime-local"?p.chosen:el.value)===key)+'" class="'+(key===addDays(0)?"today":"")+'" '+(disabled?"disabled":"")+'>'+ (i+1)+'</button>'}).join("")+'</div>'+(type==="datetime-local"?time:"");
 }
 if(!el.required)pop.insertAdjacentHTML("beforeend",'<button type="button" data-cal="clear" class="picker-clear">Clear</button>');
 pop.onclick=e=>{
  const b=e.target.closest("button");if(!b)return;
  if(b.hasAttribute("data-clock-hour")||b.hasAttribute("data-clock-minute")||b.hasAttribute("data-clock-period")){
   const current=clockParts(clockWheelTime(pop,p.time));
   p.time=clock24(b.dataset.clockHour?Number(b.dataset.clockHour):current.hour,b.dataset.clockMinute!==undefined?Number(b.dataset.clockMinute):current.minute,b.dataset.clockPeriod||current.period);
   syncClockPicker(pop,p.time,true);return;
  }
  if(b.dataset.date){if(type==="datetime-local"){p.chosen=b.dataset.date;renderCampusCalendar();pop.querySelector('[data-date="'+p.chosen+'"]')?.focus()}else commitCampusControl(b.dataset.date);return}
  const command=b.dataset.cal;
  if(command==="prev"||command==="next"){
   const d=new Date(p.year,p.month+(type==="month"?0:command==="prev"?-1:1),1);p.year=d.getFullYear()+(type==="month"?(command==="prev"?-1:1):0);p.month=d.getMonth();renderCampusCalendar();placeCampusPicker();pop.querySelector('[data-cal="'+command+'"]')?.focus()
  }else if(command==="clear")commitCampusControl("");
  else if(command==="apply"){
   const value=clockWheelTime(pop,p.time);
   commitCampusControl(type==="time"?value:p.chosen+"T"+value)
  }
 };
 pop.oninput=null;
 syncClockPicker(pop,p.time,true);
 for(const w of pop.querySelectorAll("[data-wheel]")){
  w.onscroll=()=>{if(campusPicker!==p)return;p.time=clockWheelTime(pop,p.time);syncClockPicker(pop,p.time,false)};
  w.onkeydown=e=>{if(!["ArrowUp","ArrowDown","Home","End"].includes(e.key))return;e.preventDefault();const values=clockWheelValues[w.dataset.wheel],i=Math.round(w.scrollTop/42);w.scrollTop=42*Math.max(0,Math.min(values.length-1,e.key==="Home"?0:e.key==="End"?values.length-1:i+(e.key==="ArrowUp"?-1:1)));p.time=clockWheelTime(pop,p.time);syncClockPicker(pop,p.time,false);w.children[Math.round(w.scrollTop/42)]?.focus({preventScroll:true})};
 }
}
function syncClockPicker(pop,value,scroll){
 const p=clockParts(value),readout=pop.querySelector(".clock-picker-readout");
 if(readout)readout.textContent=formatClock12(value);
 for(const b of pop.querySelectorAll("[data-clock-hour],[data-clock-minute],[data-clock-period]"))b.setAttribute("aria-pressed",String(b.dataset.clockHour!==undefined?Number(b.dataset.clockHour)===p.hour:b.dataset.clockMinute!==undefined?Number(b.dataset.clockMinute)===p.minute:b.dataset.clockPeriod===p.period));
 if(scroll)for(const w of pop.querySelectorAll("[data-wheel]"))w.scrollTop=clockWheelValues[w.dataset.wheel].indexOf(p[w.dataset.wheel])*42;
}
if(typeof MutationObserver!=="undefined"&&document.body){
 let pending=false;
 const observer=new MutationObserver(()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;enhanceCampusControls()})});
 observer.observe(document.body,{childList:true,subtree:true});enhanceCampusControls();
 window.addEventListener("keydown",e=>{
  if(!campusPicker)return;
  if(e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();closeCampusPicker(true)}
  else if(["ArrowDown","ArrowUp","Home","End"].includes(e.key)&&campusPicker.el.tagName==="SELECT"){
   const opts=[...campusPicker.pop.querySelectorAll("button:not([disabled])")],i=opts.indexOf(document.activeElement);
   const next=e.key==="Home"?0:e.key==="End"?opts.length-1:Math.max(0,Math.min(opts.length-1,i+(e.key==="ArrowDown"?1:-1)));e.preventDefault();opts[next]?.focus()
  }else if(e.key==="Tab"&&campusPicker.el.tagName==="SELECT")closeCampusPicker(false)
 },true);
 document.addEventListener("focusin",e=>{if(campusPicker&&!campusPicker.pop.contains(e.target)&&!campusPicker.button.contains(e.target))closeCampusPicker(false)});
 document.addEventListener("pointerdown",e=>{if(campusPicker&&!campusPicker.pop.contains(e.target)&&!campusPicker.button.contains(e.target))closeCampusPicker(false)},true);
 window.addEventListener("resize",()=>closeCampusPicker(false));
 document.addEventListener("scroll",e=>{if(campusPicker&&!campusPicker.pop.contains(e.target))closeCampusPicker(false)},true);
}

// Attendance uses the office time zone, including clients traveling abroad.
function istDay(t){return new Date((typeof t==="number"?t:Date.parse(t))+19800000).toISOString().slice(0,10)}
const attendanceTime=t=>t?new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit"}).format(new Date(t)):"—";
const attendanceLabel=d=>new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(new Date(d+"T12:00:00Z"));
function attendanceRange(day){const start=Date.parse(day+"T00:00:00+05:30");return [start,start+86400000]}
function attendanceDayRows(shifts,day){const [start,end]=attendanceRange(day);return shifts.filter(s=>Date.parse(s.start)<end&&(!s.end||Date.parse(s.end)>start))}
function dayDuration(shifts,day){const [start,end]=attendanceRange(day);return shifts.reduce((total,s)=>total+Math.max(0,Math.min(end,s.end?Date.parse(s.end):Date.now())-Math.max(start,Date.parse(s.start))),0)}
function attendanceState(person,day,shifts){
 if(day>istDay(Date.now()))return {type:"future",label:"Upcoming"};
 const rows=attendanceDayRows(shifts,day),today=day===istDay(Date.now());
 if(rows.length)return {type:rows.some(x=>!x.end)&&today?"working":"present",label:rows.some(x=>!x.end)&&today?"Clocked in":today?"Clocked out":"Present"};
 const events=calendarEntries.filter(x=>day>=x.start&&day<=x.end);
 if(events.some(x=>x.kind==="leave"&&x.status==="Approved"&&x.author===person.name))return {type:"leave",label:"On leave"};
 const holiday=events.find(x=>["holiday","closure"].includes(x.kind))||recurringFor(day)[0];
 if(holiday)return {type:"off",label:holiday.title||"Holiday"};
 const d=new Date(day+"T12:00:00Z"),exception=calendarRules.some(x=>x.mode==="exception"&&x.start===day);
 if(!exception&&(d.getUTCDay()===0||d.getUTCDay()===6&&[1,3].includes(Math.ceil(d.getUTCDate()/7))))return {type:"off",label:"Day off"};
 return {type:"absent",label:today?"Not clocked in":"No record"};
}
function attendanceRows(person,month){
 const current=campus.teamAttendance;
 if(month===current?.month){const rows=[...(person.shifts||[])];if(person.open&&!rows.some(x=>x.start===person.open.start))rows.unshift({start:person.open.start,end:""});return rows}
 return attendanceCache.get(person.username+"|"+month);
}
async function loadAttendanceMonth(){
 const person=campus.teamAttendance?.people?.find(p=>p.username===attendancePerson),month=attendanceMonth;
 if(!person||!isAdmin()||attendanceRows(person,month))return;
 const key=person.username+"|"+month;
 if(attendanceLoading.get(key)==="loading")return;
 const session=cloud;attendanceLoading.set(key,"loading");if(page==="Attendance")render();
 try{const result=await googleCall({action:"attendanceMonth",user:person.username,month});if(cloud!==session||!isAdmin())return;attendanceCache.set(key,result.shifts||[]);attendanceLoading.delete(key)}
 catch(e){if(cloud!==session)return;attendanceLoading.set(key,"error");toast(e.message)}
 finally{if(cloud===session&&page==="Attendance"&&!activeModal)render()}
}
function attendancePage(){
 if(!isAdmin())return "";
 const data=campus.teamAttendance,day=data?.today||istDay(Date.now()),people=data?.people||[];
 const person=people.find(p=>p.username===attendancePerson);
 if(!data)return '<div class="heading"><h1>Team attendance</h1><p>Loading team attendance…</p></div>';
 if(!person){
  const stats=people.map(p=>({p,rows:attendanceRows(p,data.month)||[]})).map(x=>({...x,state:attendanceState(x.p,day,x.rows),todayRows:attendanceDayRows(x.rows,day)}));
  const count=type=>stats.filter(x=>x.state.type===type).length;
  return '<div class="heading"><h1>Team attendance</h1><p>'+esc(attendanceLabel(day))+' · IST</p></div><div class="att-summary">'+[["Clocked in",count("working"),"working"],["Clocked out",count("present"),"present"],["Not clocked in",count("absent"),"absent"],["On leave / off",count("leave")+count("off"),"leave"]].map(x=>'<div class="att-stat panel"><span class="att-state '+x[2]+'"><i></i>'+x[0]+'</span><strong>'+x[1]+'</strong></div>').join("")+'</div><div class="section-head"><h2>Today</h2><span class="sub">Open a teammate to view their monthly calendar.</span></div><div class="att-cards">'+stats.map(({p,state,todayRows})=>{
   const first=todayRows[0],last=todayRows.at(-1);
   return '<button class="att-card panel" data-cp="attendance-person" data-id="'+esc(p.username)+'"><div class="between"><div class="row">'+avatar(p.name)+'<div><b>'+esc(p.name)+'</b><small class="sub">'+esc(member(p.name).role)+'</small></div></div><span class="att-state '+state.type+'"><i></i>'+esc(state.label)+'</span></div><div class="att-times"><div><small>Clock in</small><b>'+attendanceTime(first?.start)+'</b></div><div><small>Clock out</small><b>'+attendanceTime(last?.end)+'</b></div><div><small>Today</small><b>'+durationText(dayDuration(todayRows,day),false)+'</b></div></div><div class="between att-footer"><span>View monthly attendance</span>'+icon("arrow")+'</div></button>'
  }).join("")+'</div>';
 }
 const month=attendanceMonth||data.month,selected=attendanceDay||day,rows=attendanceRows(person,month),loading=attendanceLoading.get(person.username+"|"+month);
 const year=Number(month.slice(0,4)),m=Number(month.slice(5)),first=new Date(Date.UTC(year,m-1,1)),n=new Date(Date.UTC(year,m,0)).getUTCDate(),label=first.toLocaleDateString("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}),offset=(first.getUTCDay()+6)%7;
 const days=Array.from({length:n},(_,i)=>month+"-"+String(i+1).padStart(2,"0"));
 const detail=rows?attendanceDayRows(rows,selected):[],state=rows?attendanceState(person,selected,rows):null;
 const counts=rows?days.filter(d=>d<=day).map(d=>attendanceState(person,d,rows).type):[];
 const count=types=>counts.filter(x=>types.includes(x)).length;
 return '<button class="button small back-button" data-cp="attendance-back">'+icon("left")+' Team attendance</button><div class="heading row">'+avatar(person.name,"big")+'<div><h1>'+esc(person.name)+'</h1><p>Monthly attendance · IST</p></div></div><div class="att-summary">'+[["Days present",count(["present","working"]),"present"],["No record",count(["absent"]),"absent"],["Leave",count(["leave"]),"leave"],["Days off",count(["off"]),"off"]].map(x=>'<div class="att-stat panel"><span class="att-state '+x[2]+'"><i></i>'+x[0]+'</span><strong>'+(rows?x[1]:"—")+'</strong></div>').join("")+'</div><section class="panel att-calendar"><div class="between att-calendar-head">'+cp("attendance-month",icon("left"),"-1")+'<h2>'+esc(label)+'</h2>'+(month<data.month?cp("attendance-month",icon("arrow"),"1"):'<button class="button small" disabled>'+icon("arrow")+'</button>')+'</div>'+
 (rows?'<div class="att-calendar-grid">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>'<span class="att-weekday">'+d+'</span>').join("")+Array.from({length:offset},()=>'<span></span>').join("")+days.map(d=>{const status=attendanceState(person,d,rows);return '<button class="att-day '+status.type+(d===selected?" selected":"")+(d===day?" today":"")+'" data-cp="attendance-day" data-id="'+d+'" aria-label="'+esc(attendanceLabel(d)+": "+status.label)+'"><b>'+Number(d.slice(-2))+'</b><i></i><small>'+esc(status.label)+'</small></button>'}).join("")+'</div><div class="att-legend">'+[["working","Clocked in"],["present","Present"],["absent","No record"],["leave","Leave"],["off","Day off"],["future","Upcoming"]].map(x=>'<span class="att-state '+x[0]+'"><i></i>'+x[1]+'</span>').join("")+'</div>':'<div class="blank">'+(loading==="error"?'Could not load this month. '+cp("attendance-retry","Retry"):'Loading attendance…')+'</div>')+'</section>'+
 (rows?'<section class="panel att-detail"><div class="between"><h2>'+esc(attendanceLabel(selected))+'</h2><span class="att-state '+state.type+'"><i></i>'+esc(state.label)+'</span></div>'+(detail.length?'<div class="shift-table"><div class="shift-grid shift-thead"><span>Shift</span><span>Clock in</span><span>Clock out</span><span>Duration today</span></div>'+detail.map((x,i)=>'<div class="shift-grid"><span>Shift '+(i+1)+'</span><span>'+attendanceTime(x.start)+'</span><span>'+(x.end?attendanceTime(x.end):'Active')+'</span><strong>'+durationText(dayDuration([x],selected),false)+'</strong></div>').join("")+'</div>':'<p class="sub">No shifts logged on this date.</p>')+'</section>':"");
}
async function clockChange(op,id){
 if(clockPending)return;
 if(!cloud||!supportsV10())throw Error("Connect to the updated Campus server to clock in or out.");
 const session=cloud,open=campus.shifts?.find(x=>!x.end),requestID=op==="in"?uid():id;
 if(op==="out"&&(!open||open.id!==id))throw Error("Clock status changed. Refresh and try again.");
 clockPending={shift:op==="in"?{id:requestID,start:now()}:{...open,end:now()}};
 fastEpoch++;activeWrites++;render();
 try{
  if(cloud!==session)return;
  const result=await googleCall({action:"campus",op,id:requestID});
  if(cloud!==session)return;
  if(result.campus)campus=result.campus;
  googleRevision=null;toast(op==="in"?"Clocked in":"Clocked out");
 }finally{if(cloud===session){clockPending=null;activeWrites=Math.max(0,activeWrites-1);render();scheduleSendSync()}}
}

// Campus QoL: input shortcuts, attachment actions and permission-checked drag/drop.
function qolMessageAvailable(m){return !!m&&!m.deleted&&(!m.delivery||["sent","delivered","seen"].includes(m.delivery))}
function quickMessageHTML(m){
 if(!supportsV08()||!qolMessageAvailable(m))return "";
 const button=(act,label,ic)=>'<button type="button" class="icon-btn" data-act="'+act+'" data-val="'+esc(m.id)+'" aria-label="'+label+'" title="'+label+'">'+icon(ic)+'</button>';
 return '<div class="qol-message-tools">'+button("message-reply","Reply","chat")+(supportsV09()?button("reaction-menu","React","smileWeb"):"")+button("message-forward","Forward","arrow")+'</div>';
}
function quickReply(id){
 const m=messages.find(x=>x.id===id);
 if(!qolMessageAvailable(m)||messageChannel(m)!==chatWith)return;
 replyTo=id;closeModal();refreshChat();focusComposer();
}
function lastEditableMessage(list,who){
 return [...list].reverse().find(m=>m.sender===who&&qolMessageAvailable(m)&&typeof m.body==="string"&&m.body.trim());
}
function forwardMessageTo(id,to){
 const m=messages.find(x=>x.id===id);
 if(!qolMessageAvailable(m)||!channels().includes(to))throw Error("Message or conversation unavailable.");
 queueMessage({id:uid(),sender:me(),recipient:to,body:m.body,forward_id:id,attachment:m.attachment,attachments:m.attachments,task_id:m.task_id,created_at:now()});
}
function clipboardFiles(data){
 const files=[...(data?.files||[])];
 if(files.length)return files;
 return [...(data?.items||[])].filter(i=>i.kind==="file").map(i=>i.getAsFile()).filter(Boolean);
}
function attachmentRename(file,name){
 const clean=String(name||"").trim().replace(/[\/\\\x00-\x1f]/g,"_").slice(0,160);
 if(!clean||clean==="."||clean==="..")throw Error("Enter a valid file name.");
 // Retain the source extension if the user only enters a base name.
 const extension=file.name.match(/\.[^.]+$/)?.[0]||"";
 const final=extension&&!/\.[^.]+$/.test(clean)?clean.slice(0,160-extension.length)+extension:clean;
 return new File([file],final,{type:file.type,lastModified:file.lastModified});
}
function renameDraftFile(index){
 const form=$("#chat-form"),draft=batchFiles.get(form),file=draft?.files[index];if(!file)return;
 const name=prompt("Rename attachment",file.name);if(name===null||name===file.name)return;
 const files=[...draft.files];files[index]=attachmentRename(file,name);showBatchDraft(form,files,draft.mode);
}
function mentionNames(channel,query){
 if(query===undefined)return [];
 const names=groupFor(channel)?.members||employees.map(p=>p.name);
 return names.filter(n=>n!==me()&&n.toLowerCase().includes(query.toLowerCase())).slice(0,25);
}
function duplicateDraft(t){
 const allowedGroup=groupFor(t.groupId),groupId=allowedGroup?.members.includes(me())?t.groupId:"";
 return {title:("Copy of "+t.title).slice(0,140),brand:t.brand,description:t.description,due:t.due,kind:t.kind,priority:t.priority,status:"To do",direct:((groupId?t.direct:null)||t.assignees||[]).filter(n=>taskPeople().some(p=>p.name===n)),assignees:[],groupId,links:t.links,references:t.references,link:t.link};
}
function duplicateTask(id){
 const t=tasks.find(x=>x.id===id);if(!canManage(t))throw Error("Task is unavailable.");
 taskForm(duplicateDraft(t),me(),true);
}
function taskDragAllowed(t){return canManage(t)&&t.approval?.status!=="Pending"}
let qolDrag=null,qolDropPanel=null,qolTaskPress=null,qolDragGhost=null,qolSuppressClick=0;
const QOL_TASK_SELECTOR='[data-qol-task],[data-qol-draggable="true"][data-act="task"]';
function qolTaskId(el){return el?.dataset.qolTask||el?.dataset.val||""}
function clearQolDrag(){
 const press=qolTaskPress;
 qolTaskPress=null;qolDrag=null;qolDropPanel?.remove();qolDropPanel=null;
 qolDragGhost?.remove();qolDragGhost=null;
 if(press){press.source?.classList.remove("qol-task-drag-source");try{if(document.body.hasPointerCapture?.(press.pointerId))document.body.releasePointerCapture(press.pointerId)}catch{}}
 document.querySelectorAll(".qol-task-drag-source,.qol-drop-ready").forEach(el=>{el.classList.remove("qol-task-drag-source");el.classList.remove("qol-drop-ready")});
 document.body.classList.remove("qol-task-dragging");
}
function taskSourceOwner(el){return el?.closest?.(".note[data-qol-assignee]")?.dataset.qolAssignee||""}
function refreshTaskDragSource(){
 const press=qolTaskPress;
 if(!press||qolDrag?.kind!=="task")return;
 if(!press.source?.isConnected){
  const copies=[...document.querySelectorAll(QOL_TASK_SELECTOR)].filter(el=>qolTaskId(el)===press.id);
  press.source=copies.find(el=>taskSourceOwner(el)===press.owner&&el.tagName===press.tag)||copies.find(el=>taskSourceOwner(el)===press.owner)||copies[0]||null;
 }
 press.source?.classList.add("qol-task-drag-source");
}
function showTaskDropPanel(t){
 const panel=document.createElement("section");panel.className="qol-task-drop";panel.setAttribute("aria-label","Drop onto a team member to reassign");
 panel.innerHTML='<div class="between"><b>Reassign task</b><span class="sub">Drop on a teammate</span></div><p>'+esc(t.title)+'</p><div class="qol-drop-people">'+taskPeople().map(p=>'<div class="qol-drop-person" data-qol-assignee="'+esc(p.name)+'">'+avatar(p.name,"mini",false)+'<span>'+esc(p.name+(p.name===me()?" (You)":""))+'</span></div>').join("")+'</div>';
 document.body.append(panel);qolDropPanel=panel;
}
function qolDropTarget(target){
 if(qolDrag?.kind==="task"){const el=target?.closest("[data-qol-assignee]");return el&&taskPeople().some(p=>p.name===el.dataset.qolAssignee)?el:null}
 return qolDrag?.kind==="message"?target?.closest(".chat-left .contact[data-val]"):null;
}
function highlightQolTarget(target){
 document.querySelectorAll(".qol-drop-ready").forEach(el=>{if(el!==target)el.classList.remove("qol-drop-ready")});
 target?.classList.add("qol-drop-ready");
}
function dragReachedThreshold(x,y,startX,startY){return Math.hypot(x-startX,y-startY)>=7}
function createTaskDragGhost(press,t,x,y){
 const rect=press.rect,ghost=document.createElement("div");
 ghost.className="qol-task-ghost";ghost.setAttribute("aria-hidden","true");ghost.inert=true;
 // Reuse the actual task card markup rather than showing a second, unrelated row.
 const card=document.createElement("div");card.className="qol-ghost-card";
 if(press.copy)card.append(press.copy);else card.textContent=t.title;
 card.style.width=rect.width+"px";card.style.height=rect.height+"px";
 ghost.append(card);
 const glyph=document.createElement("span");glyph.className="qol-ghost-icon";
 glyph.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="qol-trim-outline" pathLength="1" d="M8 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3M8 3h8v4H8z"/><path class="qol-trim-check" pathLength="1" d="m7 14 3 3 7-7"/></svg>';
 ghost.append(glyph);
 Object.assign(ghost.style,{left:(rect.left+rect.width/2)+"px",top:(rect.top+rect.height/2)+"px",width:rect.width+"px",height:rect.height+"px",background:press.background||""});
 document.body.append(ghost);qolDragGhost=ghost;
 // Transform the detached source in place; pointer tracking never restarts the morph.
 ghost.getBoundingClientRect();ghost.classList.add("qol-ghost-square");moveTaskGhost(x,y);
 setTimeout(()=>{if(qolDragGhost===ghost)ghost.classList.add("qol-ghost-tracking")},110);
}
function moveTaskGhost(x,y){if(qolDragGhost){qolDragGhost.style.left=x+"px";qolDragGhost.style.top=y+"px"}}
function settleTaskGhost(target,returning=false){
 const ghost=qolDragGhost;if(!ghost)return;
 qolDragGhost=null;
 const rect=target?.getBoundingClientRect?.();
 if(rect){ghost.style.left=(rect.left+rect.width/2)+"px";ghost.style.top=(rect.top+rect.height/2)+"px"}
 ghost.classList.remove("qol-ghost-tracking");
 if(returning&&rect){
  ghost.classList.remove("qol-ghost-square");ghost.classList.add("qol-ghost-return");
  ghost.style.width=rect.width+"px";ghost.style.height=rect.height+"px";
 }else ghost.classList.add("qol-ghost-settle");
 setTimeout(()=>ghost.remove(),270);
}
function cancelTaskPointer(){
 if(qolDrag?.kind==="task"){qolSuppressClick=Date.now()+250;settleTaskGhost(qolTaskPress?.source?.isConnected?qolTaskPress.source:null,true)}
 if(qolTaskPress||qolDrag?.kind==="task")clearQolDrag();
}
async function transferDroppedTask(drag,name){
 const t=tasks.find(x=>x.id===drag.id);
 if(cloud!==drag.session||!taskDragAllowed(t)||!taskPeople().some(p=>p.name===name))throw Error("Task is unavailable.");
 if(!t.groupId&&t.assignees?.length===1&&t.assignees[0]===name)return;
 const refreshNote=()=>{if(drag.notePerson&&cloud===drag.session&&document.querySelector?.("[data-person-note]")?.dataset.personNote===drag.notePerson&&taskPeople().some(p=>p.name===drag.notePerson))personNote(drag.notePerson)};
 const request=v08Call({action:"taskAction",op:"transfer",id:t.id,assignees:[name]});
 refreshNote(); // The optimistic reassignment must also update an open teammate note.
 try{await request;if(cloud===drag.session){render();toast("Task reassigned to "+name)}}
 finally{refreshNote()}

}
document.addEventListener("pointerdown",e=>{
 if(!started||e.button!==0||e.pointerType==="touch"||e.isPrimary===false||qolDrag||e.target.closest("input,textarea,select,a,[contenteditable=true]"))return;
 const source=e.target.closest(QOL_TASK_SELECTOR),id=qolTaskId(source),t=tasks.find(x=>x.id===id);
 if(!source||!taskDragAllowed(t))return;
 const rect=source.getBoundingClientRect(),copy=source.cloneNode?.(true);
 if(copy){copy.removeAttribute("id");for(const el of [copy,...copy.querySelectorAll("[id],[data-act],[data-val],[data-qol-task],[data-qol-draggable],[data-qol-assignee],[tabindex]")])for(const attr of ["id","data-act","data-val","data-qol-task","data-qol-draggable","data-qol-assignee","tabindex"])el.removeAttribute(attr)}
 const style=typeof getComputedStyle==="function"?getComputedStyle(source):null;
 if(copy&&style){copy.style.color=style.color;copy.style.font=style.font;copy.style.setProperty("--note-ink",style.color)}
 const note=source.closest?.(".note"),paper=note&&typeof getComputedStyle==="function"?getComputedStyle(note):null;
 qolTaskPress={source,copy,rect,background:paper?.backgroundImage&&paper.backgroundImage!=="none"?paper.backgroundImage:style?.backgroundColor,owner:taskSourceOwner(source),tag:source.tagName,notePerson:source.closest?.(".modal")?.querySelector("[data-person-note]")?.dataset.personNote,id,pointerId:e.pointerId,x:e.clientX,y:e.clientY,session:cloud,page,identity:me()};
},true);
document.addEventListener("pointermove",e=>{
 const press=qolTaskPress;if(!press||press.pointerId!==e.pointerId)return;
 if(cloud!==press.session||page!==press.page||me()!==press.identity||e.buttons===0){cancelTaskPointer();return}
 if(!qolDrag){
  if(!dragReachedThreshold(e.clientX,e.clientY,press.x,press.y))return;
  const t=tasks.find(x=>x.id===press.id);
  if(!taskDragAllowed(t)){cancelTaskPointer();return}
  // The original card may disappear during polling; the saved geometry and copy remain valid.
  qolDrag={kind:"task",id:t.id,session:cloud,notePerson:press.notePerson};
  // Capture on the stable body: polling is free to replace the task tile while dragging.
  try{document.body.setPointerCapture?.(press.pointerId)}catch{}
  window.getSelection?.()?.removeAllRanges();
  document.body.classList.add("qol-task-dragging");refreshTaskDragSource();
  showTaskDropPanel(t);createTaskDragGhost(press,t,e.clientX,e.clientY);
 }
 e.preventDefault();refreshTaskDragSource();moveTaskGhost(e.clientX,e.clientY);
 highlightQolTarget(qolDropTarget(document.elementFromPoint(e.clientX,e.clientY)));
},true);
document.addEventListener("pointerup",e=>{
 const press=qolTaskPress;if(!press||e.pointerId!==press.pointerId)return;
 if(qolDrag?.kind!=="task"){qolTaskPress=null;return}
 e.preventDefault();e.stopImmediatePropagation();qolSuppressClick=Date.now()+250;
 const drag=qolDrag,target=qolDropTarget(document.elementFromPoint(e.clientX,e.clientY)),name=target?.dataset.qolAssignee;
 const source=press.source?.isConnected?press.source:null;
 settleTaskGhost(name?target:source,!name);clearQolDrag();
 if(name&&cloud===drag.session)transferDroppedTask(drag,name).catch(error=>toast(error.message));
},true);
document.addEventListener("pointercancel",e=>{if(qolTaskPress?.pointerId===e.pointerId)cancelTaskPointer()},true);
document.addEventListener("lostpointercapture",e=>{if(e.target===document.body&&qolTaskPress?.pointerId===e.pointerId)cancelTaskPointer()},true);
window.addEventListener("blur",cancelTaskPointer);
document.addEventListener("click",e=>{if(qolSuppressClick&&Date.now()<=qolSuppressClick){qolSuppressClick=0;e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener("dragstart",e=>{
 if(!started||!e.dataTransfer||e.target.closest("input,textarea,select,.qol-message-tools"))return;
 if(e.target.closest(QOL_TASK_SELECTOR)){e.preventDefault();return}
 const bubble=e.target.closest(".chat-messages .bubble[draggable=true]");
 if(bubble&&supportsV08()){const row=messageTarget(bubble);if(!row||e.target.closest("button,a,video,audio,img")){e.preventDefault();return}clearQolDrag();qolDrag={kind:"message",id:row.dataset.messageId,session:cloud};e.dataTransfer.effectAllowed="copy";e.dataTransfer.setData("application/x-campus-message",qolDrag.id)}
});
document.addEventListener("dragover",e=>{
 if(qolDrag?.kind!=="message")return;
 const target=qolDropTarget(e.target);highlightQolTarget(target);
 if(target){e.preventDefault();e.dataTransfer.dropEffect="copy"}
});
document.addEventListener("drop",e=>{
 if(qolDrag?.kind!=="message")return;
 const drag=qolDrag,target=qolDropTarget(e.target);e.preventDefault();e.stopImmediatePropagation();clearQolDrag();
 if(!target||cloud!==drag.session)return;
 try{forwardMessageTo(drag.id,target.dataset.val);toast("Forwarding message")}catch(error){toast(error.message)}
},true);
document.addEventListener("dragend",()=>{if(qolDrag?.kind==="message")clearQolDrag()});
document.addEventListener("dblclick",e=>{
 if(page!=="Chat"||activeModal||e.target.closest("a,button,input,textarea,video,audio,.chat-media,.qol-message-tools"))return;
 const row=messageTarget(e.target);if(row){e.preventDefault();window.getSelection?.()?.removeAllRanges();quickReply(row.dataset.messageId)}
});
document.addEventListener("pointerover",e=>{
 const row=e.target.closest(".chat-messages .message");
 if(!row||row.contains(e.relatedTarget))return;
 const tools=row.querySelector(".qol-message-tools"),pane=row.closest(".chat-messages");if(!tools||!pane)return;
 const box=row.getBoundingClientRect(),edge=pane.getBoundingClientRect(),space=row.classList.contains("own")?box.left-edge.left:edge.right-box.right;
 row.classList.remove("qol-tools-above","qol-tools-below");
 if(space<tools.offsetWidth+14)row.classList.add(box.top-edge.top>=tools.offsetHeight+10?"qol-tools-above":"qol-tools-below");
});
function visibleShortcutVideo(){
 const modalVideo=$(".media-viewer video")||$(".feedback-stage video");
 if(modalVideo&&modalVideo.getClientRects().length)return modalVideo;
 if(activeModal)return null;
 const focused=document.activeElement?.closest?.("video");if(focused)return focused;
 if(page!=="Chat")return null;
 const visible=[...document.querySelectorAll(".chat-messages video")].filter(v=>v.getClientRects().length);
 return visible.find(v=>!v.paused)|| (visible.length===1?visible[0]:null);
}
document.addEventListener("keydown",e=>{
 if(!started||e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||photoCropDialog||$("#campus-member-layer"))return;
 if(e.key==="Escape"){
  if(qolDrag){if(qolDrag.kind==="task")cancelTaskPointer();else clearQolDrag();e.preventDefault();return}
  if(activeModal)return; // existing modal handler handles Esc, including media and edits
  if(page==="Chat"&&replyTo){replyTo="";refreshChat();focusComposer();e.preventDefault();return}
 }
 if(e.target.matches?.("#chat-form textarea[name=body]")){
  const mentions=$(".mention-menu");if(mentions&&!mentions.hidden&&mentions.querySelector('[data-act="mention-insert"]')&&["ArrowUp","ArrowDown","Enter","Tab","Escape"].includes(e.key)&&!(e.key==="Enter"&&e.shiftKey)){
   const results=[...mentions.querySelectorAll('[data-act="mention-insert"]')],current=results.findIndex(b=>b.classList.contains("active"));e.preventDefault();e.stopImmediatePropagation();
   if(e.key==="Escape"){mentions.hidden=true;return}
   if(e.key==="Enter"||e.key==="Tab"){insertMention(results[Math.max(0,current)].dataset.val);return}
   const next=(current<0?(e.key==="ArrowDown"?0:results.length-1):(current+(e.key==="ArrowDown"?1:-1)+results.length)%results.length);
   results.forEach((b,i)=>b.classList.toggle("active",i===next));results[next]?.scrollIntoView({block:"nearest"});return;
  }
  if(!activeModal&&e.key==="ArrowUp"&&!e.shiftKey&&!e.target.value&&!replyTo&&supportsV08()){
   const last=lastEditableMessage(thread(chatWith),me());if(last){e.preventDefault();e.stopImmediatePropagation();messageEdit(last.id);$("#message-edit-form textarea")?.focus()}
  }
  return;
 }
 if(e.code==="Space"&&!e.repeat&&!e.target.closest?.("input,textarea,select,button,a,[contenteditable=true]")){
  const video=visibleShortcutVideo();if(video){e.preventDefault();video.paused?video.play().catch(()=>{}):video.pause()}
 }
},true);
function installImageZoom(marker,img){
 img.classList.add("qol-zoomable");let zoom=1;
 const apply=()=>{img.style.width=zoom===1?"":Math.round(zoom*100)+"%";img.style.maxWidth=zoom===1?"":"none";img.style.maxHeight=zoom===1?"":"none";img.classList.toggle("qol-zoomed",zoom>1)};
 const set=n=>{zoom=Math.max(1,Math.min(4,n));apply()};
 const wrapper=document.createElement("div");wrapper.className="qol-image-scroll";img.replaceWith(wrapper);wrapper.append(img);
 wrapper.addEventListener("wheel",e=>{if(!e.ctrlKey&&zoom===1)return;e.preventDefault();set(zoom*Math.exp(-e.deltaY*.0015))},{passive:false});
 const toolbar=document.createElement("div");toolbar.className="qol-image-tools";
 for(const [label,action] of [["−",()=>set(zoom/1.25)],["Reset",()=>set(1)],["+",()=>set(zoom*1.25)]]){const b=document.createElement("button");b.type="button";b.className="button small";b.textContent=label;b.setAttribute("aria-label",label==="−"?"Zoom out":label==="+"?"Zoom in":"Reset zoom");b.addEventListener("click",action);toolbar.append(b)}
 wrapper.after(toolbar);
}
// Circular magnifier over the existing image, without opening a dialog or changing the image size.
var qolLens=null;
function magnifierGeometry(rect,nw,nh,fit,x,y,zoom=2.5){
 if(!rect.width||!rect.height||!nw||!nh)return null;
 let width=rect.width,height=rect.height;
 if(fit==="cover"||fit==="contain"||fit==="scale-down"||fit==="none"){
  const z=fit==="cover"?Math.max(width/nw,height/nh):fit==="none"?1:Math.min(width/nw,height/nh,fit==="scale-down"?1:Infinity);
  width=nw*z;height=nh*z;
 }
 const left=rect.left+(rect.width-width)/2,top=rect.top+(rect.height-height)/2;
 if(x<Math.max(left,rect.left)||x>Math.min(left+width,rect.right)||y<Math.max(top,rect.top)||y>Math.min(top+height,rect.bottom))return null;
 return {width:width*zoom,height:height*zoom,offsetX:(x-left)*zoom,offsetY:(y-top)*zoom};
}
function closeQolLens(){const lens=qolLens;qolLens=null;if(lens){lens.node.classList.add("qol-lens-close");setTimeout(()=>lens.node.remove(),140)}}
function moveQolLens(x,y){
 const lens=qolLens;if(!lens)return;
 if(cloud!==lens.session||!lens.source.isConnected||!lens.source.getClientRects().length){closeQolLens();return}
 const hit=document.elementFromPoint(x,y);if(hit!==lens.source){closeQolLens();return}
 const img=lens.source,rect=img.getBoundingClientRect(),data=magnifierGeometry(rect,img.naturalWidth,img.naturalHeight,getComputedStyle(img).objectFit,x,y,lens.zoom);
 if(!data){closeQolLens();return}
 const size=lens.node.clientWidth||162,radius=size/2;
 Object.assign(lens.node.style,{left:x+"px",top:y+"px"});
 Object.assign(lens.image.style,{width:data.width+"px",height:data.height+"px",left:(radius-data.offsetX)+"px",top:(radius-data.offsetY)+"px"});
}
function startQolLens(img,x,y){
 closeQolLens();if(!img.complete||!img.naturalWidth)return;
 const node=document.createElement("div"),image=document.createElement("img");
 node.className="qol-image-lens";node.setAttribute("aria-hidden","true");image.alt="";image.src=img.currentSrc||img.src;node.append(image);document.body.append(node);
 const lens={node,image,source:img,session:cloud,zoom:2.5};qolLens=lens;moveQolLens(x,y);
 // If the chat tile is still showing its thumbnail, upgrade the lens to the authorized original.
 const tile=img.closest(".chat-media"),a=tile&&findAttachment(tile.dataset.mediaId);
 if(a?.mime?.startsWith("image/")&&qolLens===lens){
  const original=mediaCache.get(a.id)?.url;
  if(original)image.src=original;
  else if(isGoogleURL(cloud?.url||"")){
   const hd=new Image();hd.onload=()=>{if(qolLens===lens&&cloud===lens.session)image.src=hd.src};hd.onerror=()=>{};hd.src=mediaURL(a);
  }
 }
}
document.addEventListener("contextmenu",e=>{
 const img=e.target.closest(".image-media img,.media-viewer img,.brand-logo-preview .media-tile img,.member-full-photo,.member-photo-frame .crop-original");
 if(!img||!img.naturalWidth)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(qolLens?.source===img)closeQolLens();else startQolLens(img,e.clientX,e.clientY);
},true);
document.addEventListener("pointermove",e=>{if(qolLens)moveQolLens(e.clientX,e.clientY)},{passive:true,capture:true});
document.addEventListener("pointerdown",e=>{if(qolLens&&e.button===0)closeQolLens()},true);
document.addEventListener("scroll",closeQolLens,true);
window.addEventListener("blur",closeQolLens);
window.addEventListener("keydown",e=>{
 if(e.key!=="Escape")return;
 if(qolLens){closeQolLens();e.preventDefault();e.stopImmediatePropagation()}
 else if(qolDrag?.kind==="task"){cancelTaskPointer();e.preventDefault();e.stopImmediatePropagation()}
},true);
async function imageClipboardBlob(a,session){
 let blob;
 if(a.size>LARGE_PREVIEW){const res=await fetch(mediaURL(a),{credentials:"same-origin"});if(!res.ok)throw Error("Could not load the original image.");blob=await res.blob()}
 else blob=await loadMediaBlob(a);
 if(cloud!==session||blob.size!==a.size)throw Error("Image unavailable.");
 if(a.mime==="image/png")return blob;
 const url=URL.createObjectURL(blob);
 try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;canvas.getContext("2d").drawImage(img,0,0);return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Image could not be copied.")),"image/png"))}
 finally{URL.revokeObjectURL(url)}
}
async function copyOriginalImage(id){
 const a=findAttachment(id);if(!a?.mime?.startsWith("image/"))throw Error("Image unavailable.");
 if(!navigator.clipboard?.write||typeof ClipboardItem==="undefined")throw Error("This browser does not support copying images directly.");
 await navigator.clipboard.write([new ClipboardItem({"image/png":imageClipboardBlob(a,cloud)})]);toast("Image copied");
}
async function saveProfilePhotoPacket(session,packet){
 for(let i=0;;i++){
  if(cloud!==session)throw Error("Session changed.");
  try{return await googleCall(packet)}
  catch(e){if(i>=4||!["busy","network"].includes(e.code)&&e.name!=="TypeError")throw e;await new Promise(r=>setTimeout(r,Math.min(2000,250*2**i)))}
 }
}
function birthdayConfetti(today){
 const own=campus.birthdays?.find(b=>b.name===me());
 if(!own||birthdayDate(own.day,Number(today.slice(0,4)))!==today)return;
 if(!onceNotice("campus-confetti:"+encodeURIComponent(cloud.username||me())+":"+today))return;
 if(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)return;
 const el=document.createElement("div");el.className="qol-confetti";el.setAttribute("aria-hidden","true");
 for(let i=0;i<60;i++){const piece=document.createElement("i");piece.style.setProperty("--x",Math.round(Math.random()*100)+"%");piece.style.setProperty("--spin",Math.round(Math.random()*1080-540)+"deg");piece.style.setProperty("--delay",(Math.random()*.6).toFixed(2)+"s");piece.style.setProperty("--drift",Math.round(Math.random()*240-120)+"px");piece.style.background=["#52b9a8","#eed17d","#d6b3ed","#ef9c9c","#8ec5f1"][i%5];el.append(piece)}
 document.body.append(el);setTimeout(()=>el.remove(),3500);
}
