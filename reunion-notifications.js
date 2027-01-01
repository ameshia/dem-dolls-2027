(() => {
  'use strict';
  const enable=document.getElementById('push-enable'), disable=document.getElementById('push-disable'), status=document.getElementById('push-status'), install=document.getElementById('ios-install');
  const key='dem-dolls-2027-push-consent';
  const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  let sdk=null,loading=false;
  const readConsent=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
  const saveConsent=(yes)=>{try{if(yes)localStorage.setItem(key,'yes');else localStorage.removeItem(key)}catch{}};
  const setStatus=(text)=>{status.textContent=text};
  if(ios&&!standalone){install.hidden=false;enable.hidden=true;setStatus('Add the reunion website to your Home Screen first.');return;}
  if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){enable.hidden=true;setStatus('This browser does not support website notifications. You can still check this page for updates.');return;}
  const render=()=>{
    if(!sdk)return;
    const opted=sdk.User.PushSubscription.optedIn===true;
    const id=sdk.User.PushSubscription.id;
    if(opted&&id){enable.hidden=true;disable.hidden=false;setStatus('Notifications are enabled on this device.');saveConsent(true)}
    else {enable.hidden=false;enable.disabled=false;disable.hidden=true;enable.textContent='Allow notifications';
      setStatus(Notification.permission==='denied'?'Notifications are blocked. You can allow them in your browser or device settings.':'Tap Allow notifications to choose whether to receive reunion updates.');}
  };
  const fail=()=>{loading=false;enable.disabled=false;enable.textContent='Try again';setStatus('Notifications could not load. Please try again later. The website itself still works.');};
  function begin(){
    if(loading||sdk)return;
    loading=true;enable.disabled=true;setStatus('Getting notifications ready…');
    window.OneSignalDeferred=window.OneSignalDeferred||[];
    window.OneSignalDeferred.push(async function(OneSignal){
      try{
        await OneSignal.init({appId:'6e3e582a-aed0-485a-84fa-790d7926c123',
          serviceWorkerPath:'dem-dolls-2027/OneSignalSDKWorker.js',serviceWorkerParam:{scope:'/dem-dolls-2027/'},
          promptOptions:{slidedown:{prompts:[{type:'push',autoPrompt:false}]}},
          notifyButton:{enable:false},welcomeNotification:{disable:true},autoResubscribe:false,
          notificationClickHandlerMatch:'exact',notificationClickHandlerAction:'navigate'});
        if(!OneSignal.Notifications.isPushSupported()){loading=false;enable.hidden=true;setStatus('Notifications are not supported in this browser. You can still visit the reunion website.');return;}
        sdk=OneSignal;loading=false;
        OneSignal.Notifications.setDefaultUrl('https://ameshia.github.io/dem-dolls-2027/#updates');
        OneSignal.Notifications.setDefaultTitle('Dem Dolls 2027');
        OneSignal.User.PushSubscription.addEventListener('change',render);
        OneSignal.Notifications.addEventListener('permissionChange',render);
        render();
      }catch(err){console.warn('Reunion notification setup error',err);sdk=null;fail()}
    });
    const tag=document.createElement('script');tag.src='https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';tag.async=true;tag.onerror=fail;document.head.appendChild(tag);
  }
  enable.addEventListener('click',async()=>{
    if(!sdk){saveConsent(true);begin();return}
    try{enable.disabled=true;
      if(Notification.permission==='granted'){await sdk.User.PushSubscription.optIn()}
      else if(Notification.permission==='default'){await sdk.Notifications.requestPermission()}
      render();
    }catch(err){console.warn('Reunion notification permission error',err);enable.disabled=false;setStatus('Unable to enable notifications. Please check your browser settings and try again.')}
  });
  disable.addEventListener('click',async()=>{if(!sdk)return;try{await sdk.User.PushSubscription.optOut();saveConsent(false);render();setStatus('Notifications are turned off on this device.')}catch(err){setStatus('Unable to turn notifications off. You can also turn them off in your browser settings.')}})
  if(readConsent())begin();
})();
