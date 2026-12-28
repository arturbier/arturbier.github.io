'use strict';
(() => {
 const timeout=(task,ms)=>new Promise((resolve,reject)=>{
  const t=setTimeout(()=>reject(new Error('SDK timeout')),ms);
  Promise.resolve(task).then(result=>{clearTimeout(t);resolve(result)},error=>{clearTimeout(t);reject(error)})
 });
 const quiet=fn=>{try{Promise.resolve(fn()).catch(()=>{})}catch{}};
 const noop=()=>{};
 const h=window.MailHost={
  language:'en', saved:null, paused:false, muted:false, connected:false, writable:false,
  ready:noop, progress:noop, play:noop, event:noop, changed:noop, flush:noop,
  pause(v){this.paused=!!v;this.changed()},
  mute(v){this.muted=!!v;this.changed()},
  quiet, timeout,
  canReward(){try{return this.connected&&!!this.rewardAvailable?.()}catch{return false}},
  canBreak(){try{return this.connected&&!!this.breakAvailable?.()}catch{return false}},
  send(name,...args){quiet(()=>this[name](...args))},
  save(value,fail){
   if(!this.writable)return fail();
   try{Promise.resolve(this.write(value)).catch(fail)}catch{fail()}
  },
  request(kind,finish){
   const reward=kind!=='next';
   if(this.pending||!(reward?this.canReward():this.canBreak()))return finish(false,true);
   let cleanup,timer;
   const done=(success=false,error=false)=>{
    if(this.pending!==done)return;
    this.pending=null;
    clearTimeout(timer);
    if(cleanup)quiet(cleanup);
    finish(success===true,error);
   };
   this.pending=done;
   const arm=ms=>{if(this.pending===done){clearTimeout(timer);timer=setTimeout(()=>done(false,true),ms)}};
   const open=()=>arm(180000);
   arm(30000);
   try{
    const task=this.show(kind,done,open);
    if(typeof task==='function'){cleanup=task;if(this.pending!==done)quiet(cleanup)}
    else task?.catch?.(()=>done(false,true));
   }catch{done(false,true)}
  },
  async start(){
   try{
    await timeout(this.connect(),12000);
    this.connected=true;
   }catch{console.warn('Platform unavailable. Continuing without advertising.')}
   this.send('progress',5);
   if(this.read){
    try{
     const raw=await timeout(this.read(),6000);
     const saved=typeof raw==='string'&&raw?JSON.parse(raw):raw;
     if(saved&&(saved.version!==2||!Number.isInteger(saved.wins)||saved.wins<0||saved.wins>60))throw Error('Invalid save');
     this.saved=saved;
     this.writable=true;
    }catch{console.warn('Progress unavailable. Writes disabled to protect the existing save.')}
   }
   this.send('progress',20);
   const css=document.createElement('link');
   css.rel='stylesheet';css.href='style.css';
   const styled=new Promise((res,rej)=>{css.onload=res;css.onerror=rej});
   document.head.append(css);
   const load=src=>new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.body.append(s)
   });
   await Promise.all([styled,load('levels.js')]);
   document.body.append(document.getElementById('game-ui').content.cloneNode(true));
   this.send('progress',45);
   await load('app.js');
  }
 };
 addEventListener('DOMContentLoaded',()=>h.start().catch(()=>{
  document.body.textContent=/^ru(?:[-_]|$)/i.test(String(h.language??'').trim())?'Не удалось загрузить игру. Обновите страницу.':'Could not load the game. Please reload.'
 }),{once:true});
})();

window.MailHost.id="VK";
(h=>{
 h.local=(suffix='')=>{
  const key='lighthouse-mail-v2-'+h.id+suffix;
  h.read=()=>localStorage.getItem(key);
  h.write=value=>localStorage.setItem(key,value)
 };
 h.local()
})(window.MailHost);
(h=>{
 const b=window.vkBridge,params=new URLSearchParams(location.search);
 const lang=params.get('vk_language')||params.get('language');
 // The legacy numeric VK launch parameter uses 0 for Russian.
 h.language=lang==='0'?'ru':(lang||'en');
 h.local('-'+(params.get('vk_app_id')||'app')+'-'+(params.get('vk_user_id')||'guest'));
 h.connect=async()=>{
  if(!b||b.isEmbedded?.()===false)throw Error('Outside VK Mini Apps');
  b.subscribe(({detail})=>{
   if(detail?.type==='VKWebAppViewHide')h.pause(true);
   if(detail?.type==='VKWebAppViewRestore')h.pause(false)
  });
  await b.send('VKWebAppInit');
  h.rewardAvailable=h.breakAvailable=()=>true;
  h.show=async(kind,done,open)=>{
   const opts=kind==='next'?{ad_format:'interstitial'}:{ad_format:'reward',use_waterfall:true};
   const available=await h.timeout(b.send('VKWebAppCheckNativeAds',opts),5000);
   if(available?.result!==true)return done(false,true);
   open();
   const result=await b.send('VKWebAppShowNativeAds',opts);
   done(result?.result===true)
  }
 }
})(window.MailHost);
