(() => {
'use strict';
const enable=document.getElementById('push-enable'),disable=document.getElementById('push-disable'),status=document.getElementById('push-status'),install=document.getElementById('ios-install');
const key='dem-dolls-2027-push-consent',ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let sdk=null,loading=false,doing=false,wantsSubscription=false;
const say=t=>status.textContent=t;
const debug=new URLSearchParams(location.search).get('push-debug')==='1';
let diag=null;
if(debug){diag=document.createElement('pre');diag.id='reunion-push-debug';diag.style.cssText='white-space:pre-wrap;font-size:12px;overflow-wrap:anywhere';status.after(diag);}
async function inspectState(){
 if(!diag)return;
 try{
  const reg=await navigator.serviceWorker.getRegistration('/dem-dolls-2027/');
  const ps=reg?await reg.pushManager.getSubscription():null;
  diag.textContent=JSON.stringify({permission:Notification.permission,worker:reg?{scope:reg.scope,path:reg.active?new URL(reg.active.scriptURL).pathname:null,state:reg.active?.state||reg.installing?.state||'waiting'}:null,browserSubscription:!!ps,providerReady:!!sdk,providerPermission:sdk?.Notifications?.permission??null,providerToken:!!sdk?.User?.PushSubscription?.token,providerSubscriptionId:!!sdk?.User?.PushSubscription?.id,providerOptedIn:sdk?.User?.PushSubscription?.optedIn??null},null,2);
 }catch(err){diag.textContent='Registration diagnostic unavailable: '+err.name;}
}

const save=yes=>{try{yes?localStorage.setItem(key,'yes'):localStorage.removeItem(key)}catch{}};
const saved=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
if(ios&&!standalone){install.hidden=false;enable.hidden=true;say('Add the reunion website to your Home Screen first.');return}
if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){enable.hidden=true;say('This browser does not support website notifications. Check the website for updates.');return}
function subscribed(){return sdk&&sdk.User.PushSubscription.optedIn===true&&!!sdk.User.PushSubscription.id}
function render(){
 void inspectState();
 if(subscribed()){doing=false;enable.hidden=true;disable.hidden=false;say('Notifications are enabled on this device.');save(true);return}
 if(doing||loading)return;
 enable.hidden=false;enable.disabled=false;disable.hidden=true;
 if(Notification.permission==='denied'){enable.textContent='Check permission';say(ios?'Notifications are blocked. Open iPhone Settings → Notifications → Dem Dolls and allow notifications, then reopen the app.':'Notifications are blocked in this browser. Check the site notification settings.')}
 else if(Notification.permission==='granted'){enable.textContent='Finish enabling notifications';say('Permission is allowed. Tap Finish to connect this device for reunion updates.')}
 else{enable.textContent='Enable notifications';say('Tap Enable notifications, then choose Allow in the device permission prompt.')}
}
function timeout(p,ms){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(new Error('timeout')),ms)})]).finally(()=>clearTimeout(t))}
async function subscribe(){
 if(!sdk||doing)return;
 doing=true;enable.disabled=true;say('Connecting your device to reunion notifications…');
 try{await timeout(Promise.resolve(sdk.User.PushSubscription.optIn()),15000);
 if(!subscribed()){say('Permission is allowed. Waiting for the device registration to finish…');await timeout(new Promise(resolve=>{
 const listener=()=>{if(subscribed())resolve()};sdk.User.PushSubscription.addEventListener('change',listener);if(subscribed())resolve();
 }),12000)}}
 catch(err){console.warn('Reunion subscription',err);try{const reg=await navigator.serviceWorker.getRegistration('/dem-dolls-2027/');window.__demDollsWorkerState=reg&&reg.active?'active':reg?'installing':'missing'}catch{window.__demDollsWorkerState='unavailable'}}
 finally{doing=false;enable.disabled=false;render();void inspectState();if(!subscribed())say(window.__demDollsWorkerState==='missing'?'Permission is allowed, but the notification service has not registered its worker.':window.__demDollsWorkerState==='installing'?'Permission is allowed. Notification service is still starting. Tap Finish to retry.':'Permission is allowed, but the service has not confirmed this device. Tap Finish to retry.')}
}
function begin(){
 if(sdk){if(wantsSubscription)subscribe();return}
 if(loading)return;
 loading=true;enable.disabled=true;say('Permission allowed. Connecting to reunion notifications…');
 const fail=()=>{loading=false;enable.disabled=false;enable.textContent='Try again';say('The notification service could not connect. Try again in a moment.');};
 window.OneSignalDeferred=window.OneSignalDeferred||[];
 window.OneSignalDeferred.push(async OneSignal=>{
 try{await timeout(OneSignal.init({appId:'6e3e582a-aed0-485a-84fa-790d7926c123',safari_web_id:'web.onesignal.auto.00e855ed-5f66-45b8-ad03-54b1e142944e',serviceWorkerPath:'/dem-dolls-2027/OneSignalSDKWorker.js',serviceWorkerParam:{scope:'/dem-dolls-2027/'},promptOptions:{slidedown:{prompts:[{type:'push',autoPrompt:false}]}},notifyButton:{enable:false},welcomeNotification:{disable:false,title:'Welcome to Dem Dolls 2027!',message:'You’re connected to family reunion updates. Stay tuned!',url:'https://ameshia.github.io/dem-dolls-2027/#updates'},autoResubscribe:true,notificationClickHandlerMatch:'exact',notificationClickHandlerAction:'navigate'}),15000);
 if(!OneSignal.Notifications.isPushSupported()){loading=false;enable.hidden=true;say('Notifications are not supported in this browser.');return}
 sdk=OneSignal;loading=false;void inspectState();
 sdk.Notifications.setDefaultUrl('https://ameshia.github.io/dem-dolls-2027/#updates');sdk.Notifications.setDefaultTitle('Dem Dolls 2027');
 sdk.User.PushSubscription.addEventListener('change',render);sdk.Notifications.addEventListener('permissionChange',render);render();
 if(wantsSubscription&&!subscribed())subscribe();
 }catch(err){console.warn('Reunion notification setup',err);fail()}
 });
 const tag=document.createElement('script');tag.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';tag.async=true;tag.onerror=fail;document.head.appendChild(tag);
}
enable.addEventListener('click',async()=>{
 if(doing||loading)return;
 if(Notification.permission==='denied'){render();return}
 if(Notification.permission==='default'){
  doing=true;enable.disabled=true;say('Waiting for your device’s notification permission…');
  try{
   // Direct call from the tap preserves iOS transient user activation.
   const permission=await timeout(Notification.requestPermission(),15000);
   doing=false;enable.disabled=false;
   if(permission!=='granted'){save(false);render();if(permission==='default')say('No permission was granted. Tap Enable again and choose Allow when prompted.');return}
  }catch(err){doing=false;enable.disabled=false;render();say('No permission prompt opened. Check your device notification settings, reopen this app, and try again.');return}
 }
 wantsSubscription=true;save(true);begin();
});
disable.addEventListener('click',async()=>{if(!sdk)return;try{await timeout(Promise.resolve(sdk.User.PushSubscription.optOut()),12000);wantsSubscription=false;save(false);render();say('Notifications are turned off on this device.')}catch{say('Unable to turn notifications off. Use your device or browser notification settings.')}});
if(saved()&&Notification.permission==='granted')begin();else render();
if(debug){setInterval(inspectState,3000);void inspectState();}
})();
