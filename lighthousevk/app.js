'use strict';
// Local assets, UI text and identifiers
const $=id=>document.getElementById(id), host=window.MailHost;
const icons={
map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
book:'M5 19V5a2 2 0 0 1 2-2h13v15H7a2 2 0 0 0 0 4h13M10 3v9l3-2 3 2V3',
day:'M2 5h20v14H2zM2 6l10 8L22 6M2 19l7-7m13 7-7-7',
pause:'M8 5v14M16 5v14M6 5h4v14H6zM14 5h4v14h-4z',
undo:'M9 5l-6 6 6 6M4 11h10q7 0 7 8',
hint:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 22h4M9 9l3 3 3-3M12 12v5',
reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
wave:'M2 8q3-4 7 0t7 0q3-4 6 0M2 13q3-4 7 0t7 0q3-4 6 0M2 18q3-4 7 0t7 0q3-4 6 0',
close:'M5 5l14 14M19 5L5 19',back:'M19 12H5M12 5l-7 7 7 7',play:'M6 3v18l15-9z',
next:'M4 12h16M13 5l7 7-7 7',check:'M3 12l6 6L21 5', lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2'
};
const svg=k=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
const names=[['Тихая бухта','Quiet Bay'],['Медный мыс','Copper Cape'],['Лунный риф','Moon Reef'],['Море туманов','Misty Sea'],['Сосновый порт','Pine Harbour'],['Остров зари','Dawn Island']];
const letters=[['У причала пахнет лимонами. Первое письмо уже дома!','The pier smells of lemons. Our first letter is home!'],['Осень раскрасила мыс. В конверте для тебя кленовый лист.','Autumn has painted the cape. I tucked a maple leaf in your letter.'],['Волны здесь светятся даже ночью. Попробуй поймать одну!','Even at night the waves glow here. Try catching one!'],['За туманом услышал колокол. Это наш маяк встречает почту!','I heard a bell in the mist. Our lighthouse is welcoming the mail!'],['Утром гора заглянула в воду. Вышло сразу две вершины!','The mountain looked into the water this morning. Now there are two peaks!'],['Все шесть огней видны с моря. Спасибо, капитан! Твой Мурч.','I can see all six lights from the sea. Thank you, Captain! Yours, Purr.']];
const things=[['Звезда','Star'],['Рыбка','Fish'],['Якорь','Anchor'],['Месяц','Moon'],['Парусник','Boat'],['Сердце','Heart'],['Ракушка','Shell'],['Письмо','Letter']];
const colors=['#ffde87','#93f3d9','#a3daff','#e1b4ff','#ffc599','#ffb8cb','#cefa99','#ffdebd'];
let ready=false,playing=false,first=false,ad=false,blurred=false,dialog='',busy=false,sel=0,tip='',mark=-1,noticeTimer,scene=-1,portrait=false;
let data={version:2,coins:0,stars:{},combos:{},owned:[0],skin:0,streak:0,lang:'',wins:0,stamp:0,last:-1,music:true,sound:true,slot:null,daily:null,mode:'slot'};
if(host.saved)Object.assign(data,host.saved);
const en=()=>data.lang==='en', t=(ru,eng)=>en()?eng:ru, tr=arr=>arr[+en()];
// Old saves mix automatic and manual languages. Only explicit choices override the host.
function selectLanguage(locale){
 const automatic=/^ru(?:[-_]|$)/i.test(String(locale??'').trim())?'ru':'en';
 data.lang=['ru','en'].includes(data.languageOverride)?data.languageOverride:automatic
}
const nowDay=()=>Math.floor(Date.now()/86400000);
let saveError=false;
function save(){
 host.save(JSON.stringify(data),()=>{
  if(saveError)return;
  saveError=true;
  notice(t('Сохранение недоступно. Прогресс останется до закрытия.','Saving unavailable. Progress lasts until you close the game.'))
 })
}
const daily=()=>!rehearsal&&data.mode==='daily',run=()=>rehearsal||data[data.mode],state=()=>run().s,island=()=>daily()?Math.min(5,Math.floor(data.wins/10)):Math.floor(run().id/10);
const config=(id=run().id)=>rules[id];
function fresh(id){
 return {id,order:id===1&&data.wins===1?data.firstOrder:null,s:newBoard(id),history:[],free:true,credit:0,finish:false,day:nowDay(),attempt:1,
  undo:1,hints:0,rescued:false,lost:'',left:config(id).seconds*1000,started:false}
}
// Special parcels occupy a real row position but never use a hold slot.
// Only fresh trips receive new obstacles, keeping existing saved runs valid.
const chains={9:'B2',11:'D2',16:'E1',21:'B3',26:'D1',31:'H2',36:'D1',41:'B3',46:'C1',51:'G2',56:'B1',61:'F3',68:'C2',75:'C3',82:'D2'};
function newBoard(id){
 const n=id+1,c=config(id),s={rows:layouts[id].slice(),tray:'',pairs:0};
 if(n<=3)return s;
 const gate=chains[n];
 if(gate){s.gate={key:gate[0],lane:+gate[1]};s.chainLevel=true}
 if([8,15,19,25,29,34,35,39,45,49,55,59,64,71,78,85].includes(n))s.fog=true;
 s.payload=gate||c.lock?'barrel':s.fog?'lamp':c.limit?'wind':c.cap===2?'crate':'rocket';
 // Place the barrel in an open row. The first rocket is one tap away.
 const lane=n===4?0:(n*5+1)%(s.rows.length-1);
 const at=n<11?1:n%3===0?2:1;
 const row=s.rows[lane];s.rows[lane]=row.slice(0,at)+'!'+row.slice(at);
 return s
}
const holdSize=(s,c)=>c.cap+Number(s.power==='crate');
const moveLimit=(s,c)=>c.limit+(s.power==='wind'?2:0);
const iceLeft=(s,c)=>s.chainLevel||s.power==='barrel'?0:Math.max(0,c.lock-s.pairs);
const fogLeft=s=>s.fog&&s.power!=='lamp'?Math.max(0,2-s.pairs):0;
function locked(s,i,c=config()){
 return i===s.gate?.lane||(i===s.rows.length-1&&iceLeft(s,c)>0)
}
function moves(s){return s.pairs*2+s.tray.length}
function complete(s,c){return c.limit?!s.tray.includes('H')&&!s.rows.some(x=>x.includes('H')):!s.rows.some(v=>v.replace('!',''))}
function legal(s,id=run().id){
 const c=config(id);
 if(c.limit&&moves(s)>=moveLimit(s,c))return [];
 return s.rows.flatMap((v,i)=>v&&!locked(s,i,c)&&(v[0]==='!'||s.tray.length<holdSize(s,c)||s.tray.includes(v[0]))?[i]:[])
}
function pairDone(next,c,a){
 next.pairs++;
 if(next.gate?.key===a)delete next.gate;
 if(c.tide&&next.pairs%c.tide===0)next.rows=next.rows.map(v=>[...v].reverse().join(''));
 return next
}
function rocketPaths(s,id,one=false){
 // Among duplicates use the deepest partner. Only offer routes with a solution.
 const out=[],c=config(id);
 for(let i=0;i<s.rows.length;i++){
  if(locked(s,i,c))continue;
  const line=s.rows[i];
  for(let j=line.length-1;j>=0;j--){
   const item=line[j];if(item==='!')continue;
   const hit=s.tray.includes(item),rows=s.rows.map(v=>v.replace('!',''));
   const col=j-Number(line.slice(0,j).includes('!'));
   rows[i]=rows[i].slice(0,col)+rows[i].slice(col+1);
   let other=null;
   if(!hit){
    for(let k=0;k<rows.length;k++){
     if(locked(s,k,c))continue;
     const l=rows[k].lastIndexOf(item);
     if(l<0)continue;
     let original=l+Number(i===k&&l>=col);
     const bang=s.rows[k].indexOf('!');
     if(bang>=0&&original>=bang)original++;
     other=[k,original];rows[k]=rows[k].slice(0,l)+rows[k].slice(l+1);break
    }
    if(!other)continue
   }
   const next=pairDone({rows,pairs:s.pairs,tray:s.tray.replace(item,''),power:'rocket',payload:'rocket'},c,item);
   if(solve(next,id)===-1)continue;
   out.push({i,j,item,other,next});if(one)return out
  }
 }
 return out
}
function moveState(s,i,id,aim=null){
 const c=config(id),rows=s.rows.slice(),a=rows[i][0];rows[i]=rows[i].slice(1);
 const next={rows,tray:s.tray,pairs:s.pairs};
 for(const k of ['power','chainLevel','gate','fog','payload'])if(s[k])next[k]=s[k];
 if(a==='!'){
  if(s.payload==='rocket'){
   const path=aim||rocketPaths(s,id,true)[0];if(path)return path.next
  }
  next.power=s.payload;
  if(s.payload==='barrel')delete next.gate;
  if(s.payload==='rocket'||s.payload==='barrel'&&!s.gate&&!iceLeft(s,c)||s.payload==='lamp'&&!fogLeft(s))next.power='crate';
  return next
 }
 if(!s.tray.includes(a)){next.tray+=a;return next}
 next.tray=s.tray.replace(a,'');
 return pairDone(next,c,a)
}
function solve(s,id,bad=new Set()){
 if(complete(s,config(id)))return -2;
 const key=s.rows.join('/')+':'+[...s.tray].sort().join('')+':'+(s.gate?.key||'');
 if(bad.has(key))return -1;
 const score=i=>s.rows[i][0]==='!'?4:(config(id).limit&&s.rows[i][0]==='H'?2:0)+(s.tray.includes(s.rows[i][0])?1:0);
 for(const i of legal(s,id).sort((a,b)=>score(b)-score(a)))if(solve(moveState(s,i,id),id,bad)!==-1)return i;
 bad.add(key);return -1
}
function modeName(c=config()){
 return tr({learn:['Первые рейсы','First trips'],mail:['Экспресс','Express'],small:['Малый трюм','Small hold'],ice:['Ледокол','Icebreaker'],storm:['Шторм','Storm'],race:['Гонка','Race'],tide:['Прилив','Tide']}[c.kind])
}
// Captain's tactics. Changes are local to the current run.
let flight=null;
function captain(){
 const r=run(),c=config(),taken=r.skill,extra=c.seconds?t('Запас времени +10 с','Extra time +10 s'):t('Ещё одна отмена','One more undo');
 const title=t('Капитан Мурч','Captain Purr');
 popup('crew',title,
 '<div class="crewline"><img src="cat.webp" alt=""><p>'+(taken?t('Приём использован. В следующем рейсе выберем новый!','Tactic used. Pick a new one on the next run!'):t('Один приём на рейс. Меняем порядок посылок или берём запас?','One tactic per run. Turn a row around or take a reserve?'))+'</p></div>'+
 (!taken?actions(btn('chooseRow',t('Развернуть ряд','Flip a row'),'undo','green'),btn('reserve',extra,'','gold')):'')+
 '<p>'+t('Две пары за четыре хода дают комбо. Первое комбо на уровне приносит 2 монеты при победе.','Two pairs in four moves make a combo. The first combo win per level earns two coins.')+'</p>'+
 actions(btn('wind',t('Мини-игра','Mini-game'),'day'),btn('day',t('Задания','Daily tasks'),'book'),btn('close',t('К полю','Back'),'play')));
}
function chooseRow(){
 const r=run();if(r.skill)return;
 popup('choose',t('Какой ряд развернуть?','Which row to flip?'),
 '<p>'+t('Выбери ряд. Последняя посылка станет первой.','Pick a row. Its last parcel comes to the front.')+'</p>'+
 r.s.rows.map((v,i)=>'<button data-a="flip'+i+'" class="turnline" '+(locked(r.s,i)||v.length<2||v===[...v].reverse().join('')?'disabled':'')+'><b>'+(i+1)+'</b>'+[...v].map(c=>tile(c)).join('')+svg(locked(r.s,i)?'lock':'undo')+'</button>').join('')+
 actions(btn('captain',t('Назад','Back'),'back')),'captain')
}
function tactic(a){
 const r=run(),s=state();if(r.skill)return;
 let lane=-1;
 if(a==='reserve'){
  if(config().seconds)r.left+=10000;else r.undo++;
  r.skill='reserve';tip=t('Есть запас! Следи за трюмом.','Reserve ready! Keep an eye on the hold.')
 }else{
  lane=Number(a.slice(4));
  if(!s.rows[lane]||locked(s,lane)||s.rows[lane].length<2)return;
  const rows=s.rows.slice();rows[lane]=[...rows[lane]].reverse().join('');
  const next={...s,rows};
  if(!legal(next).length||solve(next,r.id)<0){
   notice(t('Так мы застрянем! Попробуй другой ряд.','That leads to a dead end! Try another row.'));return
  }
  if(guided())data.guideDone=true;
  r.history.push(s);r.s=next;r.skill='flip';mark=-1;delete r.highlight;
  tip=t('Ряд развёрнут. Новая посылка уже слева!','Row flipped! A new parcel is on the left.')
 }
 save();dismiss();paint();sfx('tide');event('tactic',{action:r.skill});
 if(lane>=0)animate($('shelves').children[lane],[{transform:'scaleX(.2)'},{transform:'scaleX(1)'}],310)
}
function chain(r,old,match){
 const m=moves(r.s);
 r.s.recent=(old.recent||[]).filter(k=>m-k<4);
 if(match)r.s.recent.push(m);
 r.s.combo=Math.max(old.combo||0,r.s.recent.length);
 if(match&&r.s.recent.length>=2){
  const pos=$('progress').getBoundingClientRect();particle(pos.x+pos.width/2,pos.y);
  const el=document.createElement('span');el.className='combo';
  el.textContent=t('КОМБО ×','COMBO ×')+r.s.recent.length;
  el.style.left=pos.x+pos.width/2+'px';el.style.top=pos.y+'px';$('fx').append(el);
  animate(el,[{opacity:0,transform:'translate(-50%,35%) scale(.6)'},{opacity:1,transform:'translate(-50%,-52%) scale(1.09)',offset:.28},{opacity:1,transform:'translate(-50%,-55%)',offset:.74},{opacity:0,transform:'translate(-50%,-105%)'}],910);
  setTimeout(()=>el.remove(),920);

  event('combo',{count:r.s.recent.length})
 }
}
function windMenu(){
 flight=null;
 const q=tasks().q;
 const offer=(n,prize)=>btn('fly'+n,n+t(' писем',' letters')+' · '+(q['fly'+n]?t('Получено','Claimed'):'+'+prize),'day',n===5?'green':'gold');
 popup('wind',t('Почта по ветру','Wind mail'),
 '<div class="crewline"><img src="cat.webp" alt=""><p>'+t('Ветер унёс почту! Лови конверты, пропускай якоря. За якорь потеряешь 2 секунды.','The wind took our mail! Tap letters and skip anchors. An anchor costs two seconds.')+'</p></div>'+
 '<p>'+t('Выбери цель на 15 секунд. Монеты за каждую цель можно получить раз в день.','Pick a 15-second challenge. Earn coins once per goal each day.')+'</p>'+
 actions(offer(5,5),offer(10,12))+actions(btn('close',t('К полю','Back to board'),'back')))
}
function fly(n){
 flight={goal:n,caught:0,elapsed:0,penalty:0,items:[],seq:0,last:performance.now(),next:0,hold:false};
 popup('flying',t('Почта по ветру','Wind mail'),'<div id="windbar"><span id="hits">0 / '+n+'</span><span id="seconds">15</span></div><div id="windsea"></div>'+
 actions(btn('freeze',t('Пауза','Pause'),'pause'),btn('leave',t('Выйти','Leave'),'back')),null);
 event('flight_start',{goal:n});requestAnimationFrame(flightFrame)
}
function flightFrame(){
 const f=flight;if(!f||dialog!=='flying')return;
 const now=performance.now(),dt=Math.min(100,now-f.last);f.last=now;
 if(!paused()&&!f.hold){
  f.elapsed+=dt;
  const remaining=15000-f.elapsed-f.penalty;
  $('seconds').textContent=Math.max(0,Math.ceil(remaining/1000))+t(' с',' s');
  if(remaining<=0){flightEnd(false);return}
  if(f.elapsed>=f.next){
   const j=f.seq++,anchor=j%4===2||j%9===7,lane=(j*3+Math.floor(j/4))%4;
   const node=document.createElement('button');node.className='cargo';node.dataset.a='catch'+j;
   node.setAttribute('aria-label',tr(things[anchor?2:parcelIndex('H')]));node.innerHTML=anchor?tile('C',null,true,0):tile('H');
   node.style.top=(lane*24+2)+'%';$('windsea').append(node);
   f.items.push({j,node,anchor,start:f.elapsed,direction:lane%2,span:2150+Math.random()*490});
   f.next+=600
  }
  f.items=f.items.filter(v=>{
   const p=(f.elapsed-v.start)/v.span;
   if(p>1){v.node.remove();return false}
   v.node.style.left=(-12+125*(v.direction?1-p:p))+'%';
   v.node.style.transform='translateY('+Math.sin(p*7)*4+'rem) rotate('+(Math.sin(p*9)*9)+'deg)';return true
  })
 }
 requestAnimationFrame(flightFrame)
}
function captureItem(j){
 const f=flight;if(!f||f.hold||paused())return;
 const item=f.items.find(x=>x.j===j);if(!item)return;
 f.items=f.items.filter(x=>x!==item);
 const pos=item.node.getBoundingClientRect();item.node.remove();
 if(item.anchor){
  f.penalty+=2000;sfx('undo');
  animate($('windsea'),[{transform:'translateX(-7rem)'},{transform:'translateX(7rem)'},{transform:'none'}],225);
  notice(t('Якорь! −2 с','Anchor! −2 s'))
 }else{
  f.caught++;$('hits').textContent=f.caught+' / '+f.goal;sfx('match');particle(pos.x+pos.width/2,pos.y+pos.height/2);
  if(f.caught===f.goal)flightEnd(true)
 }
}
function flightPause(){
 if(!flight)return;
 flight.hold=!flight.hold;
 $('windsea').classList.toggle('covered',flight.hold);
 document.querySelector('[data-a="freeze"]').textContent=flight.hold?t('Продолжить','Resume'):t('Пауза','Pause');
 sync()
}
function flightEnd(won){
 const f=flight,q=tasks().q,key='fly'+f.goal;
 const prize=won&&!q[key]?(f.goal===5?5:12):0;
 if(prize){q[key]=true;data.coins+=prize;save()}
 flight=null;event('flight_end',{won,prize,goal:f.goal});
 popup('flightEnd',won?t('Почта спасена!','Mail rescued!'):t('Ветер утих','Time’s up'),
 '<div class="crewline"><img src="cat.webp" alt=""><p>'+t('Поймано писем ','Letters caught ')+f.caught+' / '+f.goal+'<br>'+t('Монеты +','Coins +')+prize+'</p></div>'+
 (f.bonus?actions(btn('returnWin',t('К маршруту','Back to route'),'next','green')):
 actions(btn('wind',t('Ещё раз','Play again'),'reset','green'),btn('shop',t('Лавка','Shop'),'book'),btn('close',t('К полю','Back'),'back'))));
 if(won){sfx('win');particle(innerWidth/2,innerHeight*.45,true)}
}

let tickAt=performance.now(),sinceAd=0,clearCount=0,autosaveAt=0;
function tick(){
 const now=performance.now(),delta=Math.max(0,now-tickAt);tickAt=now;
 if(!playing||!ready||!run()||flight||festival||paused())return;
 const r=run();if(r.lost||r.finish)return;
 if(r.started&&!rehearsal)sinceAd+=Math.min(delta,500);
 if(!config().seconds||!r.started)return;
 r.left=Math.max(0,r.left-delta);
 if(!r.left&&!busy){fail('time');lossDialog();return}
 clockText();
 if(now>autosaveAt){save();autosaveAt=now+1000}
}
function clockText(){
 if(!$('clock'))return;
 const r=run(),left=Math.ceil(r.left/1000);
 $('clock').textContent=left+t(' с',' s');$('clock').classList.toggle('danger',left<10)
}
setInterval(tick,120);
setInterval(()=>{if(ready&&!busy&&!dialog&&!ad&&seasonDate!==nowDay())paint()},15000);
window.addEventListener('pagehide',()=>{if(ready){save();host.send('flush')}});
function tasks(){
 const day=nowDay();
 if(data.quests?.day!==day)data.quests={day,levels:[],best:0,clean:0,claimed:false};
 const q=data.quests;
 const events=[
 [t('Выиграй без подсказок','Win without hints'),q.clean,1],
 [t('Собери пар за рейс','Pairs in one run'),q.best,5+day%2],
 [t('Пройди разные уровни','Clear different levels'),q.levels.length,2+day%2],
 [t('Доставь письмо дня','Deliver daily mail'),+(data.last===day),1]
 ];
 const list=[events[day%2],events[2],events[3]];
 return {list,q,done:list.every(([,a,b])=>a>=b)}
}
// Month/day (or movable date), lead days, days after, palette, game, parcel pool, titles.
const feasts=[
 [101,17,8,0,0,[27,23,24,26,36,46,25,41],'Новый год','New Year'],
 [107,4,3,0,2,[18,0,27,23,41,26],'Рождество','Christmas'],
 [114,3,1,0,1,[46,26,0,36,24,27],'Старый Новый год','Old New Year'],
 [214,7,1,1,0,[5,29,44,15,12,10],'День влюблённых','Valentine’s Day'],
 [223,5,1,2,2,[0,35,40,4,2,19],'23 февраля','February 23'],
 [308,6,1,1,1,[5,16,10,7,29,44],'8 Марта','March 8'],
 [401,3,0,4,1,[30,31,14,39,42,38],'День смеха','April Fools’ Day'],
 [412,5,0,2,2,[3,0,30,20,23,42],'День космонавтики','Space Day'],
 [501,5,1,3,0,[27,42,32,1,4,8],'Праздник весны','Spring Festival'],
 [509,3,0,2,2,[7,0,4,18,8,5],'9 Мая','May 9'],
 [601,5,1,3,1,[42,4,39,14,1,17],'День защиты детей','Children’s Day'],
 [612,4,1,2,0,[4,19,45,2,35,18],'День России','Russia Day'],
 [708,4,1,1,2,[5,42,32,4,44,17],'День семьи','Family Day'],
 [625,5,1,2,1,[4,35,40,19,2,1],'День моряка','Sailor’s Day'],
 [819,4,1,4,0,[11,10,42,38,33,8],'Яблочный Спас','Apple Feast'],
 [901,7,1,4,2,[8,43,9,38,12,11],'День знаний','School Day'],
 [927,4,1,3,1,[40,32,4,19,35,37],'День туризма','Tourism Day'],
 [1005,4,0,4,0,[8,12,9,11,43,10],'День учителя','Teachers’ Day'],
 [1009,3,1,2,2,[7,43,44,45,46,47],'День почты','World Post Day'],
 [1031,9,1,5,0,[33,22,3,31,20,21],'Хэллоуин','Halloween'],
 [1104,3,1,2,1,[4,18,7,2,35,19],'День единства','Unity Day'],
 ['mother',5,1,1,0,[5,16,12,29,44,10],'День матери','Mother’s Day'],
 [1225,6,1,0,1,[27,18,0,25,24,41],'Рождество 25 декабря','Christmas Day'],
 ['spring',6,0,4,1,[42,18,12,8,27,0],'Масленица','Maslenitsa'],
 ['easter',6,1,3,0,[18,42,27,5,46,0],'Пасха','Orthodox Easter']
];
const festNames=[['Секретные подарки','Secret gifts'],['Срочный заказ','Special delivery'],['По памяти','Memory lane']];
const festColors=[['#14795d','#073a53','#ffdf6c'],['#ea5682','#872957','#ffdfec'],['#267aca','#222361','#a7ebff'],['#56b467','#0b586c','#fff693'],['#e78a36','#953449','#fff097'],['#7543aa','#312556','#ffa047']];
let festival=null,seasonDate=-1,seasonList=[];
const dayUTC=(y,m,d)=>Date.UTC(y,m-1,d)/86400000;
function festDate(y,n){
 if(n==='mother'){const nov=dayUTC(y,11,30);return nov-(nov+4)%7}
 if(n==='spring'||n==='easter'){
  const d=(19*(y%19)+15)%30,e=(2*(y%4)+4*(y%7)-d+34)%7;
  const offset=Math.floor(y/100)-Math.floor(y/400)-2;
  return dayUTC(y,3,22+d+e+offset)-(n==='spring'?49:0)
 }
 return dayUTC(y,Math.floor(n/100),n%100)
}
function schedule(today=nowDay()){
 const y=new Date(today*86400000).getUTCFullYear(),all=[];
 for(const year of [y-1,y,y+1])feasts.forEach(([date,before,after,palette,game,pool,ru,eng],id)=>{
  const at=festDate(year,date),start=at-before,end=at+after;
  if(today<=end&&start<=today+366)all.push({id,key:id+'-'+year,palette,game,pool,name:[ru,eng],at,start,end,live:start<=today})
 });
 return all.sort((a,b)=>Number(b.live)-Number(a.live)||(a.live?Math.abs(a.at-today)-Math.abs(b.at-today):a.start-b.start))
}
function dateLabel(n){return new Date(n*86400000).toISOString().slice(5,10).split('-').reverse().join('.')}
function festPic(j){return '<img alt="'+tr(things[j])+'" src="i'+j+'.webp">'}
function season(){
 const today=nowDay();if(seasonDate===today)return;
 seasonDate=today;seasonList=schedule(today);
 const f=seasonList[0],active=f.live;
 $('garland')?.remove();delete document.body.dataset.fest;
 if(active){
  document.body.dataset.fest=f.palette;
  festColors[f.palette].forEach((c,i)=>document.body.style.setProperty('--fest'+i,c))
 }
}
function giftButton(){
 season();
 const active=seasonList.filter(f=>f.live),f=active[0];
 return '<button class="round calendar '+(active.some(x=>data.holidays?.[x.key]?.last!==seasonDate)?'on':'')+'" data-a="calendar" aria-label="'+(f?tr(f.name):t('Календарь','Calendar'))+'">'+(f?festPic(f.pool[0]):festPic(37))+'</button>'
}
function calendar(){
 season();festival=null;
 const live=seasonList.filter(x=>x.live),next=seasonList.filter(x=>!x.live).slice(0,3);
 const row=f=>'<button class="festRow" data-a="openFest'+f.id+'">'+festPic(f.pool[0])+'<span>'+tr(f.name)+'<small>'+dateLabel(f.start)+' – '+dateLabel(f.end)+' · '+tr(festNames[f.game])+'</small></span><b>'+(data.holidays?.[f.key]?.last===seasonDate?'✓':t('Играть','Play'))+'</b></button>';
 popup('calendar',t('Праздничная почта','Holiday mail'),
 live.map(row).join('')+'<h2>'+t('Скоро на маяке','Coming soon')+'</h2>'+
 next.map(f=>'<div class="nextFest">'+festPic(f.pool[0])+tr(f.name)+'<b>'+dateLabel(f.start)+'</b></div>').join('')+
 actions(btn('stamps',t('Марки праздников','Holiday stamps'),'book'),btn('trial',t('Проба Нового года','Try New Year'),'','gold'))+
 '<small>'+t('Смена дня в 00:00 UTC. В пробной игре нет наград.','Resets at 00:00 UTC. Practice is just for fun.')+'</small>')
}
function festStamps(){
 const ids=feasts.map((_,i)=>i).filter(i=>Object.values(data.holidays||{}).some(h=>h.id===i));
 popup('festBook',t('Марки праздников','Holiday stamps'),'<h2>'+ids.length+' / '+feasts.length+'</h2><p>'+t('Первая победа в каждом празднике приносит марку.','Win each holiday game to earn its stamp.')+'</p><div class="festBookGrid">'+ids.map(i=>'<div>'+festPic(feasts[i][5][0])+'<small>'+t(feasts[i][6],feasts[i][7])+'</small></div>').join('')+'</div>'+actions(btn('calendar',t('Календарь','Calendar'),'back')),'calendar')
}
function shuffle(a){
 const list=a.slice();for(let j=list.length-1;j>0;j--){const i=Math.floor(Math.random()*(j+1));[list[i],list[j]]=[list[j],list[i]]}return list
}
function startFest(id,trial=false){
 season();const f=seasonList.find(x=>x.id===id&&(x.live||trial));
 if(!f){calendar();return}
 const items=shuffle(f.pool).slice(0,6),goal=f.game===1?6:4,seq=shuffle(items).slice(0,goal);
 festival={f,trial,items:f.game?items:shuffle(seq.concat(seq)),seq,goal,done:0,open:[],taken:[],peek:f.game===2,lock:false};
 drawFest();event('festival_start',{holiday:f.id,trial});sfx('tip')
}
function drawFest(msg=''){
 const r=festival,{f,goal,done,items,seq,taken,open,peek}=r;
 const memory=f.game===0,find=f.game===1,seen=data.holidays?.[f.key]?.last===nowDay();
 const prompt=memory?t('Открывай по два подарка. Найди все пары!','Open two gifts at a time. Find all the pairs!'):find?t('Найди посылку как в заказе.','Find the parcel shown above.'):peek?t('Запомни порядок четырёх посылок.','Remember these four parcels in order.'):t('Теперь повтори по порядку.','Now repeat in order.');
 const track=memory?'':find?festPic(seq[done]):seq.map((j,i)=>peek||i<done?festPic(j):'<b>?</b>').join('');
 const cells=items.map((j,i)=>{
  const locked=taken.includes(i),covered=memory&&!locked&&!open.includes(i);
  return '<button data-a="gift'+i+'" class="parcel '+(covered?'wrapped':'')+'" '+(locked||peek?'disabled':'')+' aria-label="'+(covered?t('Подарок ','Gift ')+(i+1):tr(things[j]))+'">'+(covered?'<span></span>':festPic(j))+'</button>'
 }).join('');
 popup('festival',tr(f.name),'<div class="festPanel" style="--fa:'+festColors[f.palette][0]+';--fb:'+festColors[f.palette][1]+'"><div class="festTag">'+tr(festNames[f.game])+' · '+done+'/'+goal+'</div>'+
 (track?'<div class="order">'+track+'</div>':'')+'<p role="status">'+(msg||prompt)+'</p><div class="giftGrid '+(memory?'':'six')+'">'+cells+'</div></div>'+
 (peek?actions(btn('memorized',t('Запомнил!','Ready!'),'','green')):'')+
 '<p>'+(r.trial?t('Пробная игра без награды','Practice without rewards'):dateLabel(f.start)+' – '+dateLabel(f.end)+' · '+(seen?t('Награда уже получена','Reward collected'):t('За победу +5 монет','Win +5 coins')))+'</p>','calendar');
 $('modal').getAnimations().forEach(a=>a.finish())
}
function openGift(i){
 const r=festival;if(!r||r.peek||r.lock||r.taken.includes(i)||r.open.includes(i))return;
 const {items,seq,f}=r;
 if(f.game===0){
  r.open.push(i);sfx('tip');drawFest();
  if(r.open.length===1)return;
  r.lock=true;
  const same=items[r.open[0]]===items[i];
  setTimeout(()=>{
   if(festival!==r||dialog!=='festival')return;
   r.lock=false;
   if(same){r.taken.push(...r.open);r.done++;confirmation()}else sfx('undo');
   r.open=[];if(r.done===r.goal)winFest();else drawFest(same?t('Пара найдена!','A match!'):t('Запомни их места и попробуй ещё.','Remember their spots and try again.'))
  },same?350:870);return
 }
 if(items[i]!==seq[r.done]){
  sfx('undo');
  if(f.game===2){r.peek=true;r.done=0;r.taken=[]}
  drawFest(r.peek?t('Ещё разок! Запомни порядок.','Try again! Remember the order.'):t('Сверься с заказом вверху.','Check the order above.'));return
 }
 r.done++;confirmation();
 if(r.done===r.goal){winFest();return}
 if(f.game===1)r.items=shuffle(items);else r.taken.push(i);
 drawFest()
}
function winFest(){
 const {f,trial}=festival,today=nowDay();
 const paid=!trial&&today>=f.start&&today<=f.end&&data.holidays?.[f.key]?.last!==today;
 let stamp=false;
 if(paid){
  data.holidays??={};stamp=!Object.values(data.holidays).some(x=>x.id===f.id);
  data.holidays[f.key]={id:f.id,last:today};data.coins+=5;save()
 }
 festival=null;event('festival_win',{holiday:f.id,paid,trial});paint();
 popup('festWin',t('Праздничная почта доставлена!','Holiday mail delivered!'),'<div class="souvenir">'+festPic(f.pool[0])+tr(f.name)+'</div><h2>'+(paid?t('+5 монет','+5 coins')+(stamp?t(' и новая марка!',' and a new stamp!'):''):trial?t('Тренировка пройдена!','Practice complete!'):today>f.end?t('Событие завершилось','Event ended'):t('Награда уже получена','Reward already collected'))+'</h2>'+
 actions(btn(trial?'trial':'openFest'+f.id,t('Ещё раз','Replay')),btn('close',t('К рейсу','Back to trip'),'play','green')),'calendar');
 particle(innerWidth/2,innerHeight*.38,true);sfx('win')
}

function stars(n){return '<span class="stars">'+[1,2,3].map(i=>'<b class="'+(n<i?'dim':'')+'">★</b>').join('')+'</span>'}
function dayView(){
 const {list,q,done}=tasks(),today=nowDay(),played=data.last===today;
 const summary=list.map(([name,a,b])=>'<div class="task '+(a>=b?'met':'')+'"><span>'+name+'</span><b>'+Math.min(a,b)+' / '+b+'</b></div>').join('');
 popup('day',t('Почта дня','Daily post'),
  '<div class="wallet">'+t('Серия дней','Day streak')+' <b>'+(today-data.last<=1?data.streak:0)+'</b> · '+t('Монеты','Coins')+' <b>'+data.coins+'</b></div>'+
  '<p>'+t('Задания обновляются в 00:00 UTC. Семь писем подряд дают 25 монет.','Resets at 00:00 UTC. Every seven consecutive days earn 25 coins.')+'</p>'+
  summary+
  actions(btn('claim',q.claimed?t('Сундук открыт','Chest opened'):t('Сундук +15','Chest +15'),'','gold'))+
  '<p>'+t('Письмо дня','Daily mail')+' · '+(chains[61+today%28]?t('Цепь','Chain'):modeName(config(60+today%28)))+' · '+(played?t('Выполнено','Done'):t('Награда +8','Reward +8'))+'</p>'+
  actions(btn('shop',t('Лавка','Shop')),btn('startDay',played?t('Повторить','Replay'):t('Начать','Play'),'play','green')));
 document.querySelector('[data-a="claim"]').disabled=!done||q.claimed
}
const looks=[['Морская волна','Sea breeze'],['Кораллы','Coral'],['Полярная ночь','Polar night'],['Изумруд','Emerald'],['Рассвет','Sunrise'],['Сияние','Aurora']];
const prices=[0,25,55,100];
function shop(){
 popup('shop',t('Лавка капитана','Captain’s shop'),'<p>'+t('Расцветки поля · Монеты ','Board styles · Coins ')+data.coins+'</p>'+
 looks.map((x,i)=>'<div class="task"><span><i class="swatch skin'+i+'"></i>'+tr(x)+'</span>'+btn('buy'+i,data.skin===i?t('Выбрано','Equipped'):data.owned.includes(i)?t('Выбрать','Equip'):i>=4?t('Из сундука','Treasure'):t('Купить · ','Buy · ')+prices[i],'',data.skin===i?'green':'gold')+'</div>').join('')+
 actions(btn('day',t('Задания','Tasks'),'back')));
 for(let i=0;i<looks.length;i++)document.querySelector('[data-a="buy'+i+'"]').disabled=data.skin===i||(!data.owned.includes(i)&&(i>=4||prices[i]>data.coins))
}

// Session, analytics and audio
let timer=0,elapsed=0;
function event(name,extra={}){
 const params={version:'2.6.0',practice:!!rehearsal,lang:data.lang,level:run()?.id+1,attempt:run()?.attempt,device:host.id,seconds:Math.round((elapsed+(playing?performance.now()-timer:0))/1000),...extra};
 host.send('event',name,params);
 window.dispatchEvent(new CustomEvent('lighthouse-event',{detail:{name,params}}))
}
const song=new Audio('theme.mp3'),sea=new Audio('sea.mp3');song.loop=sea.loop=true;song.volume=.33;sea.volume=.32;
let ctx,unlocked=false;
function unlock(){
 if(unlocked)return;unlocked=true;
 try{ctx=new(window.AudioContext||window.webkitAudioContext)();sounds.init()}catch{}
 mix()
}
function paused(){return host.paused||blurred||document.hidden||ad}
function mix(){
 const mute=host.muted||paused()||dialog==='pause'||flight?.hold;
 if(mute||!data.sound)sounds.stop();
 if(!unlocked)return;
 for(const [a,enabled] of [[song,data.music],[sea,data.sound]]){
  if(mute||!enabled)a.pause();else if(a.paused)a.play().catch(()=>{})
 }
 if(ctx){if(mute||!data.sound)ctx.suspend().catch(()=>{});else if(ctx.state!=='running')ctx.resume().catch(()=>{})}
}
let playRequested=false;
function sync(){
 const active=ready&&playRequested&&!paused()&&(dialog==='festival'||(dialog==='flying'?!!flight&&!flight.hold:!dialog&&!run().finish&&!run().lost&&legal(state()).length>0));
 if(active!==playing){tickAt=performance.now();
  if(active)timer=performance.now();else elapsed+=performance.now()-timer;
  playing=active;
  host.send('play',active,run())
 }
 document.body.classList.toggle('paused',paused()||dialog==='pause');mix();stageMotion.resume()
}
function tone(hz,len,vol,delay=0,end=hz,type='sine'){
 if(!ctx||host.muted||!data.sound||paused()||dialog==='pause')return;
 const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(end,at+len);
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+len);
 o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+len+.02)
}
things.push(
 ['Кленовый лист','Maple leaf'],['Жёлудь','Acorn'],['Виноград','Grapes'],['Груша','Pear'],['Кружка','Mug'],
 ['Коралл','Coral'],['Медуза','Jellyfish'],['Рыба-клоун','Clownfish'],['Жемчужина','Pearl'],['Черепаха','Turtle'],
 ['Колокол','Bell'],['Спасательный круг','Life ring'],['Бутылочка','Bottle'],['Зонт','Umbrella'],['Фонарь','Lantern'],
 ['Снежинка','Snowflake'],['Варежка','Mitten'],['Шишка','Pinecone'],['Шапка','Hat'],['Ёлка','Fir tree'],
 ['Корона','Crown'],['Рубин','Ruby'],['Алмаз','Diamond'],['Осьминог','Octopus'],['Пальма','Palm tree']
);
colors.push(...'ffb99b ffe184 e8c0ff d5fa94 90dcff ffaacd 8af8fc ffca87 e0c0ff abf687 ffe792 ffb9b0 89e9ff e5bfff b2f398 a8edff ffa49e ffce99 e5b3ff b0f7cf ffe691 ffaba3 9cfbff e0c1ff b2f181'.split(' ').map(h=>'#'+h));
things.push(
 ['Тыква','Pumpkin'],['Морской конёк','Seahorse'],['Штурвал','Helm'],['Санки','Sled'],['Сундук','Treasure chest'],
 ['Гриб','Mushroom'],['Краб','Crab'],['Подзорная труба','Spyglass'],['Какао','Cocoa'],['Солнце','Sun'],
 ['Осеннее письмо','Autumn letter'],['Письмо с рифа','Reef letter'],['Письмо из тумана','Mist letter'],['Снежное письмо','Snow letter'],['Письмо зари','Dawn letter']
);
colors.push(...'ffbc91 ffef99 eab986 ffcca8 ffd99a ffb4ba ffb0a9 c1f6c1 b8e7ff fffeac ffe3b0 b0fff1 ead0ff bfeeff fff5a9'.split(' ').map(h=>'#'+h));
// One-to-one mapping for all eight symbols. H always looks like an envelope.
function parcelIndex(c,k=island()){
 const j=c.charCodeAt(0)-65;
 return !k?j:j<5?8+5*(k-1)+j:33+5*(j-5)+k-1
}
const coasts=[
 ['#86f9ff','#fff193','✦'],
 ['#ffb355','#ffd981','🍁'],
 ['#6ffff9','#c9a8ff','○'],
 ['#c5ecff','#ffdb83','✧'],
 ['#ecffff','#74dfff','❄'],
 ['#ffd471','#ffe199','◆']
];
function islandBurst(box,k){
 if(reduced)return;
 const [a,b,glyph]=coasts[k],radius=Math.min(innerHeight,innerWidth)*.15;
 for(let i=0;i<7;i++){
  const q=document.createElement('span'),side=(i-3)/3;
  q.className='islandSpark';q.textContent=glyph;
  q.style.left=box.x+box.width/2+'px';q.style.top=box.y+box.height/2+'px';q.style.color=i%2?a:b;
  if(k===1){q.textContent='';q.style.background=i%2?a:'#ff8148';q.style.borderRadius='90% 0';q.style.width='17rem';q.style.height='26rem'}
  $('fx').append(q);
  const x=side*radius*(k===2?.62:1),y=radius*(.68+Math.random()*.61);
  const f=(xx,yy,r,o)=>({opacity:o,transform:'translate('+xx+'px,'+yy+'px) rotate('+r+'deg)'});
  const anim=animate(q,[f(0,0,0,0),f(.46*x,-y*.64,i*23,1),f(x,-y,i*55,1),f(x+radius*.12,k===2?-y*1.35:-y*.55,i*76,0)],k===2?930:720,i*17);
  if(anim)anim.onfinish=()=>q.remove();else q.remove()
 }
}
// Quiet Bay feedback on every coast. Pitch follows the parcel slot.
function pickSound(c){
 sounds.play('leaf',0,.54,0,1+(c.charCodeAt(0)%4)*.03);
 const f=560*[1,1.12,.92,1.25,1.06,.87,1.18,1.32][c.charCodeAt(0)-65];
 tone(f,.23,.235,0,f*1.42);
 tone(f*.46,.155,.14,.012,f*.22);
 tone(f*1.52,.21,.084,.045,f*1.8)
}
function confirmation(){
 sounds.play('land',0,.61);
 const f=560*1.3;
 tone(f,.48,.15);
 tone(f*1.5,.48,.124,.092);
 tone(190,.22,.106,0,65)
}
function weather(k){/* Drawn by decorArt. */}
// The first delivery uses the real board. Rehearsals never replace a saved trip.
let rehearsal=null,previousTime=0;
function guided(){return !!rehearsal||(!data.guideDone&&!data.wins&&!daily()&&run().id===0&&!run().finish&&!run().lost)}
function coach(){
 const s=state(), choices=legal(s), match=choices.find(i=>s.tray.includes(s.rows[i][0]));
 const row=match??choices[0], letter=s.rows[row]?.[0];
 let line;
 if(!s.tray&&!s.pairs)line=t('Я Мурч! Нажми на звезду под лапкой.','I’m Purr! Tap the star under my paw.');
 else if(s.tray.length===3)line=t('Трюм полон! Бери только то, что уже есть внизу.','Full hold! Pick a parcel that matches one below.');
 else if(s.tray.length===2)line=t('Осталось одно место! Найди пару для посылки в трюме.','One slot left! Match a parcel in the hold.');
 else if(!s.tray&&s.pairs===1)line=t('Первая пара на пути к маяку! Теперь собери двух рыбок.','First pair sent! Now catch both fish.');
 else if(!s.tray)line=t('Остались якоря. Твоя очередь!','Just the anchors left. Your turn!');
 else if(letter==='A')line=t('Теперь вторую звезду. Отправим пару!','Tap the other star. Send the pair!');
 else if(letter==='B')line=t('Рыбка ищет друга! Бери только крайние посылки слева.','Find its fishy friend! Take only the first parcel on the left.');
 else line=t('Якорь за борт? Лучше найди ему пару!','Drop anchor? Better find its twin!');
 return {row,line,letter}
}
const paw='<span aria-hidden="true" class="guidePaw" style="background-image:url('+assetURL('hud6.webp')+')"></span>';
function guidePaint(){
 const on=guided()&&!run().finish;
 document.body.classList.toggle('lesson',on);
 document.body.classList.toggle('practice',!!rehearsal);
 $('progress').querySelector('.stops')?.remove();
 if(!on)return;
 const s=state(),{line,row}=coach();
 $('speech').textContent=line;
 $('title').textContent=t('Почта для маяка','Lighthouse Mail');
 $('level').textContent=t('Первый рейс','First trip');
 $('mode').textContent=t('Обучение','Tutorial');
 $('goal').textContent=t('Пары ','Pairs ')+s.pairs+'/3';
 const stops=document.createElement('div');stops.className='stops';
 stops.innerHTML=[...'ABC'].map(c=>{
  const done=!s.tray.includes(c)&&!s.rows.some(x=>x.includes(c));
  return '<span class="'+(done?'sent':'')+'">'+tile(c)+(done?'<b>✓</b>':'')+'</span>'
 }).join('');
 $('progress').append(stops);
 $('tide').innerHTML=svg('wave')+'<span>'+t('Трюм','Hold')+'<b>'+t('Свободно ','Free slots ')+(3-s.tray.length)+'/3</b></span>';
 if($('tools').lastElementChild.dataset.a!=='skipGuide')$('tools').lastElementChild.outerHTML=btn('skipGuide',rehearsal?t('Выйти','Leave'):t('Пропустить','Skip'));
 if(s.pairs===0||mark>=0)pointTo(row);
 else if(s.pairs===1)document.querySelectorAll('.row button').forEach(el=>{
  if(s.rows[el.dataset.row][0]===s.rows[row][0])el.classList.add('lit')
 });
 if(s.tray) $('hold').children[Math.max(0,s.tray.indexOf(s.rows[row]?.[0]))].classList.add('waiting');
}
function pointTo(row=coach().row){
 const target=$('shelves').children[row]?.querySelector('button');
 if(!target)return;
 target.querySelector('.guidePaw')?.remove();target.insertAdjacentHTML('beforeend',paw);
 target.classList.add('lit');
 animate(target,[{transform:'scale(.94)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],380)
}
function mailFlight(rect){
 if(reduced)return;
 const mail=$('progress').querySelector('img').cloneNode(),x=rect.left+rect.width/2,y=rect.top+rect.height/2;
 const dest=$('glint').getBoundingClientRect(),dx=dest.left+dest.width/2-x,dy=dest.top+dest.height/2-y;
 mail.style.cssText='position:absolute;width:72rem;left:'+x+'px;top:'+y+'px;filter:drop-shadow(0 5rem 5rem #09325c88)';
 $('fx').append(mail);
 const step=(a,b,scale,rot)=>'translate(-50%,-50%) translate('+a+'px,'+b+'px) rotate('+rot+'deg) scale('+scale+')';
 const trip=animate(mail,[{transform:step(0,0,.4,14)},{transform:step(dx*.21,dy*.48,1.3,-18),offset:.36},{transform:step(dx,dy,.45,10)}],690);
 if(!trip){mail.remove();return}
 trip.onfinish=()=>{mail.remove();if(dialog||paused())return;
  particle(x+dx,y+dy);
  animate($('glint'),[{filter:'brightness(3)',opacity:1},{filter:'none'}],540);
  tone(985,.24,.055,0,1319);
 }
}
function beginLesson(){
 previousTime=elapsed;rehearsal=fresh(0);mark=-1;tip='';elapsed=0;
 dismiss();paint();event('tutorial_start',{replay:true});
}
function exitLesson(){
 if(rehearsal){rehearsal=null;elapsed=previousTime;timer=performance.now();mark=run().highlight??-1;tip=''}
 else data.guideDone=true;
 save();dismiss();paint()
}

function sfx(k){
 if(k==='match'){confirmation();return}
 if(k==='win'){[523,659,784,1047].forEach((v,i)=>tone(v,.45,.12,i*.086));tone(155,.19,.09,0,66)}
 else if(k==='tide'){tone(260,.31,.085,0,360);tone(410,.33,.06,.085,550)}
 else if(k==='tip'){tone(490,.23,.115,0,675);tone(755,.2,.095,.07,912)}
 else if(k==='undo')tone(520,.18,.1,0,210);
 else tone(450,.13,.099,0,295)
}
function notice(msg){clearTimeout(noticeTimer);$('notice').textContent=msg;noticeTimer=setTimeout(()=>$('notice').textContent='',2500)}
const btn=(a,txt,icon='',kind='')=>'<button class="btn '+kind+'" data-a="'+a+'">'+(icon?svg(icon):'')+txt+'</button>';
const round=(a,label,icon,on=false)=>'<button class="round '+(on?'on':'')+'" aria-label="'+label+'" title="'+label+'" data-a="'+a+'">'+svg(icon)+'</button>';
function tile(c,i,ok=true,k=island()){
 if(c==='!'){
  const type=state().payload,name=cargoName(type),tag=i==null?'span':'button';
  return '<'+tag+(i==null?'':' aria-label="'+name+'" data-row="'+i+'"'+(ok?'':' disabled'))+' class="tile cargoTile '+type+'" style="--base:#ffb443;--edge:#ae541a"><img data-object="'+type+'" alt="'+name+'" src="'+cargoImages[type]+'"></'+tag+'>'
 }
 const j=parcelIndex(c,k),tag=i==null?'span':'button',key=i==null?'':' aria-label="'+tr(things[j])+' '+(i+1)+'" data-row="'+i+'"'+(ok?'':' disabled');
 return '<'+tag+key+' class="tile'+(c==='H'&&config().limit?' mail':'')+(i!=null&&i===mark?' mark':'')+'" style="--base:'+colors[j]+';--edge:#ae7548"><img data-object="'+j+'" alt="'+tr(things[j])+'" src="i'+j+'.webp"></'+tag+'>'
}
// Lantern centres in the original paintings. Align the beam after object-fit cropping.
const lanterns=[[319,214],[342,170],[312,168],[320,145],[337,170],[312,176]];
function background(){
 const k=island(),img=$('scene');
 if(k!==scene){
  scene=k;document.body.dataset.coast=k;weather(k);
  img.src='isle'+k+'.webp'
 }
 const w=img.clientWidth,h=img.clientHeight,scale=Math.max(w/1672,h/941);
 const [lx,ly]=lanterns[k],dx=1672*scale-w;
 const focus=portrait?.235:.19;
 const crop=dx>0?Math.max(0,Math.min(1,(lx*scale-w*focus)/dx)):0;
 img.style.objectPosition=crop*100+'% 0%';
 const x=lx*scale-dx*crop,y=ly*scale;
 for(const id of ['beam','glint']){$(id).style.left=x+'px';$(id).style.top=y+'px'}
}
function size(){
 const w=innerWidth,h=innerHeight;portrait=w/h<1.17;
 const unit=portrait?Math.min(w/420,h/696):Math.min(w/1260,h/775);
 document.documentElement.style.fontSize=unit+'px';
 document.body.classList.toggle('portrait',portrait);document.body.classList.toggle('compact',portrait&&h/unit<747);
 if(run()){background();layout();chainKit.size()}
}
function layout(){
 const rows=layouts[run().id],wide=Math.max(...rows.map(x=>x.length))+Number(!!state().payload);
 const size=portrait?Math.min(rows.length>3?55:rows.length===3?69:88,Math.floor(332/wide)-3):Math.min(rows.length>3?79:rows.length===3?103:134,Math.floor(570/wide)-6);
 const gap=portrait?3:7;
 $('shelves').style.cssText='--tile:'+size+'rem;--gap:'+gap+'rem;--rack:'+((wide+.64)*size+gap*(wide-1))+'rem'
}
// The first trip teaches pairs. On the next trips Purr reacts to the actual board.
let idleAt=0;
function introductory(r=run()){return !daily()&&!rehearsal&&r.id<3}
function orderLive(r=run()){
 return r.id===1&&!!r.order&&!r.s.delivered&&r.s.pairs<3
}
function suggested(){
 const r=run(),s=r.s;
 if(guided())return coach().row;
 // In level 2, prefer a route to the optional order without giving up a winning path.
 if(orderLive()){
  const key=r.order;
  function route(pos){
   const distance=i=>pos.rows[i].includes(key)?pos.rows[i].indexOf(key):10;
   const choices=legal(pos,r.id).sort((a,b)=>distance(a)-distance(b));
   for(const i of choices){
    const x=pos.rows[i][0],next=moveState(pos,i,r.id);
    if(x===key&&pos.tray.includes(x)){if(solve(next,r.id)!==-1)return i}
    else if(next.pairs<3&&route(next)>=0)return i
   }
   return -1
  }
  const i=route(s);if(i>=0)return i
 }
 if(r.id===2&&config().limit){
  const i=legal(s).find(i=>s.rows[i][0]==='H'&&solve(moveState(s,i,r.id),r.id)!==-1);
  if(i!=null)return i
 }
 return solve(s,r.id)
}
function cueLine(i){
 const s=state(),item=s.rows[i]?.[0];
 if(item==='!')return cargoLine(s);
 if(!item)return t('Следуй за лапкой!','Follow my paw!');
 const position=[['верхний','top'],['второй','second'],['третий','third'],['нижний','bottom']];
 const place=i===s.rows.length-1?t('нижний','bottom'):tr(position[i]);
 return tr(things[parcelIndex(item)])+' · '+place+t(' ряд, слева!',' row, left edge!')
}
function showCue(i,kind){
 if(i<0){$('speech').textContent=t('Отмени ход или разверни ряд вместе со мной!','Undo a move or tap me to flip a row!');return}
 for(const paw of $('shelves').querySelectorAll('.guidePaw')){
  paw.parentElement.classList.remove('lit');paw.remove()
 }
 pointTo(i);
 const s=state(),slot=s.tray.indexOf(s.rows[i][0]);
 for(const node of $('hold').children)node.classList.toggle('waiting',node===($('hold').children[slot]));
 $('speech').textContent=cueLine(i);
 if(kind!=='idle')sfx('tip');
 event('coach_cue',{kind,row:i+1,move:moves(s)})
}
function idleCoach(){
 if(aiming||!idleAt||performance.now()<idleAt||!ready||paused()||busy||dialog||run().finish||run().lost)return;
 idleAt=0;
 if(mark>=0||$('shelves').querySelector('.guidePaw'))return;
 showCue(suggested(),'idle')
}
setInterval(idleCoach,250);
function onboard(){
 const r=run(),s=r.s;
 idleAt=0;
 if(r.finish||r.lost)return;
 if(mark>=0)pointTo(mark);
 if(!guided()&&introductory()&&mark<0){
  idleAt=performance.now()+4000;
  if(r.id===1&&s.rows.filter(Boolean).length===1)pointTo(s.rows.findIndex(Boolean));
  else if(r.id===1&&orderLive()&&s.tray.includes(r.order)){
   const other=legal(s).find(i=>s.rows[i][0]===r.order);
   if(other!=null)pointTo(other)
  }
  if(r.id===2&&(!moves(s)||legal(s).some(i=>s.rows[i][0]==='H'))){
   const i=suggested();if(i>=0&&s.rows[i][0]==='H')pointTo(i)
  }
  if(r.id===1&&!moves(s)&&!r.skill)pointTo(suggested())
 }else if(guided())idleAt=performance.now()+4000;
 if(r.id===1||r.id===2){
  const target=r.id===2?'H':r.order;
  if(target&&(!r.order||orderLive())){
   s.rows.forEach((v,i)=>[...v].forEach((x,j)=>{
    if(x===target)$('shelves').children[i].children[j].classList.add('wanted')
   }))
  }
  if(r.id===1&&r.order){
   const label=s.delivered?t('Заказ готов','Delivered'):orderLive()?t('Заказ Мурча','Purr’s order'):t('До сундука','Treasure');
   const value=s.delivered?t('+4 за рейс','+4 on win'):orderLive()?t('За 3 пары','By pair 3'):t('2 рейса','2 trips');
   $('tide').innerHTML='<div class="orderIcon">'+festPic(orderLive()||s.delivered?parcelIndex(r.order):37)+'</div><span>'+label+'<b>'+value+'</b></span>'
  }
  if(r.id===2){
   $('tide').innerHTML='<div class="orderIcon">'+festPic(37)+'</div><span>'+t('Сундук','Treasure')+'<b>'+t('За 2 письма','2 letters')+'</b></span>';
   if(config().limit-moves(s)<=3)$('goal').classList.add('lowMoves')
  }
 }
}
function cargoName(k){
 return tr({rocket:['Почтовая ракета','Mail rocket'],barrel:['Громовая бочка','Thunder barrel'],lamp:['Фонарь','Lantern'],crate:['Ящик','Spare crate'],wind:['Попутный ветер','Tailwind']}[k])
}
function cargoLine(s){
 const ready=s.rows.some((v,i)=>!locked(s,i)&&v[0]==='!');
 if(!ready&&s.payload==='rocket'&&run().id===3&&!moves(s)&&!run().skill)return t('Возьми рыбку сверху. За ней почтовая ракета!','Tap the top fish to uncover a mail rocket!');
 if(!ready&&s.payload==='wind')return t('Доставь два конверта. Бутылка даст ещё два хода!','Deliver both letters. The bottle adds two moves!');
 if(!ready&&s.payload!=='crate')return '';
 if((s.payload==='barrel'&&!s.gate&&!iceLeft(s,config()))||(s.payload==='lamp'&&!fogLeft(s)))return t('Путь свободен! Спецпосылка даст место в трюме.','Path clear! This parcel adds a slot.');
 return tr({
  rocket:['Запусти ракету слева. Цель выберешь сам!','Tap the rocket on the left. You pick the target!'],
  barrel:['Нажми на бочку! Взрыв освободит ряд.','Tap the barrel to blast the row open!'],
  crate:[ready?'Жми на ящик! Он добавит место в трюме.':'Доберись до ящика за лишним местом в трюме!',ready?'Tap the crate to add a slot!':'Reach the crate to expand your hold!'],
  lamp:['Зажги фонарь, чтобы рассеять туман!','Light the lantern to lift the fog!'],
  wind:['Открой бутылку и получи ещё два хода!','Open the bottle for two more moves!']
 }[s.payload])
}
let aiming=null;
function endAim(){
 if(!aiming)return;
 aiming=null;$('shelves').classList.remove('aiming');
 document.querySelectorAll('.aimTarget,.aimLaunch').forEach(el=>{
  el.classList.remove('aimTarget','aimLaunch');
  if(el.dataset.aimOnly){el.disabled=true;delete el.dataset.aimOnly}
  if(el.tagName==='SPAN'){el.removeAttribute('role');el.removeAttribute('tabindex');el.removeAttribute('aria-label')}
 })
}
function aimRocket(lane){
 const paths=rocketPaths(state(),run().id);
 if(!paths.length){take(lane,$('shelves').children[lane].firstElementChild);return}
 aiming={paths,lane};
 $('shelves').classList.add('aiming');
 $('shelves').children[lane].firstElementChild.classList.add('aimLaunch');
 for(const {i,j,item} of paths){
  const node=$('shelves').children[i].children[j];
  node.classList.add('aimTarget');
  if(node.disabled){node.dataset.aimOnly='1';node.disabled=false}
  if(node.tagName==='SPAN'){
   node.tabIndex=0;node.setAttribute('role','button');node.setAttribute('aria-label',tr(things[parcelIndex(item)]))
  }
 }
 $('speech').textContent=t('Целься в любую мишень! Ракета доставит пару.','Tap any target! The rocket delivers its pair.');
 sounds.play('aim');purr.feel('aim');event('rocket_aim',{targets:paths.length})
}
function targetClick(el){
 const {paths,lane}=aiming;
 const launch=$('shelves').children[lane].firstElementChild;
 if(el===launch){endAim();$('speech').textContent=say();sfx('undo');return}
 const path=paths.find(x=>$('shelves').children[x.i].children[x.j]===el);
 if(!path){sfx('tip');return}
 endAim();take(lane,launch,path)
}
function dispatchFx(old,next,el,aim){
 event('special_parcel',{kind:old.payload,effect:next.power});
 effects.shoot(old,next,el,aim)
}
function icePane(j,cracked){
 const crack='M17 5l14 19-4 9 16 4 9 17-11-13-19-5 5-11Z M28 28l-13-6-10 4 11-2Z M84 94 67 76l3-12-14-10 18 8-2 13Z M69 74l18-6 10-17-10 20Z';
 return '<svg class="icePane" viewBox="0 0 100 112" preserveAspectRatio="none" aria-hidden="true">'+
 '<defs><linearGradient id="glass'+j+'" x2=".35" y2="1"><stop stop-color="#f6ffff"/><stop offset=".18" stop-color="#98f1ff" stop-opacity=".73"/><stop offset=".56" stop-color="#45cffe" stop-opacity=".24"/><stop offset=".82" stop-color="#309aff" stop-opacity=".64"/><stop offset="1" stop-color="#0077c4"/></linearGradient></defs>'+
 '<path d="M4 13 14 4 82 3 96 12 99 72 89 92 79 95 73 107 67 96 24 96 17 102 12 90 2 80Z" fill="url(#glass'+j+')" stroke="#36b8ee" stroke-width="2"/>'+
 '<path fill="#d2fbff" opacity=".8" d="M3 16 17 25 12 73 23 92 6 79ZM98 18 88 25 80 78 94 80ZM10 81 28 76 43 90 55 84 78 92 26 94ZM71 96l2 11 5-12Z"/>'+
 '<path fill="#fff" opacity=".6" d="M7 68 59 14 73 12 13 79ZM46 86 91 40 90 52 54 88ZM28 16 13 35 14 42 39 15Z"/>'+
 '<path d="M2 21Q-1 6 16 4L26 6Q42 -2 58 5Q74 2 78 5Q99 4 99 18L91 17 86 35 82 17 73 19 70 27 66 16Q49 21 41 16L25 18 21 33 17 19Z" fill="#c4f6ff" stroke="#73deff" stroke-width="1.5"/>'+
 '<path d="M2 17Q5 4 24 7Q41 0 58 7Q73 3 77 7Q92 5 97 14L85 12Q74 19 58 12Q40 18 31 12Q20 18 12 13Z" fill="white"/>'+
 '<path d="M4 24 5 66M17 85l11 6h28M94 30l-1 19M14 26l2 1" stroke="#edffff" fill="none" stroke-width="3" stroke-linecap="round"/>'+
 '<path d="'+crack+'" transform="'+(j%2?'translate(100,0) scale(-1 1)':'translate(0 0)')+'" fill="#fff" opacity="'+(cracked?1:.48)+'"/>'+
 (cracked?'<path d="M4 64 28 56 39 62 57 51 63 36 95 30M42 60l-3 15-15 17M63 37l-4-10 7-14" stroke="#0f659e" stroke-width="3" fill="none"/><path d="M4 62 28 54 39 60 57 49 63 34 95 28M42 58l-3 15-15 17M63 35l-4-10 7-14" stroke="white" fill="none" stroke-width="2.5"/>':'')+'</svg>'
}
const flake='<svg viewBox="0 0 40 40" aria-hidden="true">'+[0,60,120].map(a=>'<path d="M20 2v36M13 6l7 6 7-6M13 34l7-6 7 6" transform="rotate('+a+' 20 20)" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>').join('')+'</svg>';
function drawHazards(s,c){
 for(const [i,row] of [...$('shelves').children].entries()){
  row.querySelector('.barrier')?.remove();
  const shut=locked(s,i,c),v=s.rows[i];
  row.classList.toggle('frozen',shut);
  row.classList.toggle('chainRow',shut&&!!s.gate);
  const frost=shut&&!s.gate;
  for(let j=0;j<v.length;j++){
   const el=row.children[j];
   el.classList.toggle('underIce',frost);
   el.classList.toggle('keyItem',!!s.gate&&!shut&&v[j]===s.gate.key);
   const covered=v[j]!=='!'&&fogLeft(s)>0&&j>=4-fogLeft(s);
   el.classList.toggle('mist',covered);
   el.querySelector('img').alt=covered?t('Туман','Fog'):v[j]==='!'?cargoName(s.payload):tr(things[parcelIndex(v[j])]);
   if(frost){
    const stage=iceLeft(s,c)===1&&c.lock>1?'cracked':'solid';
    if(el.dataset.ice!==stage){
     el.querySelector('.icePane')?.remove();el.dataset.ice=stage;
     el.insertAdjacentHTML('beforeend',icePane(j,stage==='cracked'))
    }
   }else if(el.dataset.ice){el.querySelector('.icePane')?.remove();delete el.dataset.ice}
  }
  if(shut){
   const b=document.createElement('div');b.className='barrier';
   row.append(b);
   if(frost)b.innerHTML='<div class="frostCount">'+flake+iceLeft(s,c)+'</div>';
   else chainKit.mount(row,b,s)
  }
 }
 if(s.gate)$('mode').textContent=t('Цепь ','Chain ')+Number(s.tray.includes(s.gate.key))+'/2';
 if(fogLeft(s))$('mode').textContent=t('Туман','Fog')+' ×'+fogLeft(s)
}
function hazardTip(s,c){
 if(s.gate){
  const name=tr(things[parcelIndex(s.gate.key)]);
  return s.tray.includes(s.gate.key)?name+t(' в трюме! Найди вторую посылку с ключом.',' in the hold! Find the other parcel with a key.'):
   t('Собери пару с ключами. ','Match two parcels with keys. ')+name+' ×2'
 }
 if(iceLeft(s,c))return t('Разбей лёд парами или бочкой! Осталось пар — ','Match pairs or blast the barrel! Pairs left — ')+iceLeft(s,c);
 if(fogLeft(s))return t('Каждая пара рассеивает туман. Фонарь уберёт его сразу!','Pairs clear the fog. A lantern clears it all at once!');
 return ''
}
function blockedParcel(row,b){
 if(row.classList.contains('frozen')){
  $('speech').textContent=hazardTip(state(),config());
  if(state().gate){chainKit.tap();return}
  animate(row.querySelector('.barrier'),[{transform:'translateX(-4%)'},{transform:'translateX(4%)'},{transform:'none'}],230);
  sfx('tip');return
 }
 if(b&&row.querySelector('.mist')&&!b.disabled&&!state().power&&fogLeft(state())){
  $('speech').textContent=hazardTip(state(),config());pointTo(+b.dataset.row);sfx('tip');return
 }
 if(!legal(state()).length)return;
 const target=b&&!b.disabled?+b.dataset.row:-1;
 if(mark<0&&!introductory()&&!guided()){
  if(target>=0){
   $('shelves').querySelectorAll('.guidePaw').forEach(p=>{p.parentElement.classList.remove('lit');p.remove()});
   pointTo(target);$('speech').textContent=t('Ряд движется влево. Бери с края!','Each row slides left. Take the first one!')
  }else if(row.classList.contains('frozen'))$('speech').textContent=t('Собери пары, чтобы разбить лёд!','Match pairs to break the ice!');
  else $('speech').textContent=t('Трюм полон. Найди пару для посылки внизу.','Hold full. Match a parcel below.');
  sfx('tip');return
 }
 const i=mark>=0?mark:suggested();
 const sameRow=target>=0&&mark<0&&!guided()&&!config().limit&&
   (run().id===1||target===i);
 const shown=sameRow?target:i;
 showCue(shown,'blocked');
 if(row.classList.contains('frozen'))$('speech').textContent=t('Для льда нужна пара. Следуй за лапкой!','Make a pair to break the ice. Follow my paw!');
 else if(state().tray.length===holdSize(state(),config())&&i>=0)$('speech').textContent=t('Трюм полон! ','Full hold! ')+cueLine(shown);
 else if(target>=0&&i>=0&&run().id===1)$('speech').textContent=t('Бери первую слева. Ряд сдвинется!','Tap the first one on the left. The row slides!');
 const button=row.querySelector('button');
 if(button)animate(button.querySelector('img'),[{transform:'translateX(15%)'},{transform:'translateX(-6%)'},{transform:'none'}],340)
}

function say(){
 const r=run(),s=state(),c=config();
 if(mark>=0)return cueLine(mark);
 if(tip)return tip;
 if(r.id===1){
  if(s.rows.filter(Boolean).length===1)return t('Один ряд! Нажимай слева, пока ряд не опустеет.','One row left! Keep tapping the leftmost parcel.');
  if(s.tray.length===holdSize(s,c))return t('Трюм полон! Бери слева пару к значку внизу.','Full hold! Match a parcel below with one on the left.');
  if(orderLive()){
   const ready=s.rows.some(v=>v[0]===r.order);
   if(ready&&s.tray.includes(r.order))return r.order==='E'?t('Забирай второй парусник!','Take the second boat!'):t('Вторая рыбка слева! Бери её!','The other fish is free! Tap it!');
   if(s.tray.includes(r.order))return t('Открой путь ко второй посылке со звёздочкой.','Clear the way to the other marked parcel.');
   if(ready)return r.order==='E'?t('Парусник у края! Нажми на него.','The boat is free! Tap it now.'):t('Бери рыбку слева и найди ей пару.','Tap the fish on the left. Find its twin!');
   return r.order==='E'?t('Убери месяц перед парусниками!','Move the moon in front of the boats!'):t('Сначала убери звёзды слева. За ними рыбки!','Take the stars on the left to reach the fish!')
  }
  if(s.delivered&&s.delivered===s.pairs)return t('Заказ собран! Закончи рейс и получи ещё 4 монеты.','Order ready! Finish the trip for 4 extra coins.');
  return t('Собери все пары. Бери только первую посылку в каждом ряду.','Match every pair. Only the first parcel in each row is free.')
 }
 if(r.id===2){
  if(!moves(s)&&!r.skill)return t('Два письма откроют сундук! Бери первый конверт.','Two letters unlock the chest! Tap the first envelope.');
  if(s.tray.includes('H')&&legal(s).some(i=>s.rows[i][0]==='H'))return t('Вот он! Бери последний конверт!','There it is! Tap the last envelope!');
  if(s.tray.includes('H'))return t('Ещё одно письмо! Освободи путь к конверту.','One more letter! Clear a path to the envelope.');
  return t('Успей взять два конверта. Другие пары можно оставить!','Grab both envelopes. You can leave the other pairs!')
 }
 if(r.id===0&&!s.pairs&&!s.tray&&!r.skill)return t('Привет! Я Мурч. Нажми на две звезды слева.','Hi, I’m Purr! Tap the two stars on the left.');
 if(r.id===0)return t('Собери все пары. Бери крайние слева.','Match every pair. Take from the left.');
 if(s.payload&&!s.power){const line=cargoLine(s);if(line)return line}
 const info=hazardTip(s,c);
 if(info)return info;
 if(c.seconds&&!r.started)return t('Гонка! Время пойдёт с первого хода.','Race! The clock starts on your first move.');
 if(c.limit)return t('Забери два конверта до конца ходов. Остальные можно оставить!','Collect both letters before moves run out. Leave the rest!');
 if(s.tray.length===holdSize(s,c))return t('Трюм полон. Выбирай только совпадения.','The hold is full. Only matches fit!');
 if(s.tray.length===holdSize(s,c)-1&&!legal(s).some(i=>s.tray.includes(s.rows[i][0])))return t('Последнее место! Проверь следующий знак или нажми на меня.','Last slot! Check the next symbol or tap me.');
 if(!r.rescued&&s.recent?.length>=2&&s.recent.at(-1)===moves(s))return t('Отличная серия! Ещё пару?','Great combo! Can you keep it going?');
 if(holdSize(s,c)===2)return t('Всего два места. Смотри, что за первой посылкой!','Only two slots. Look behind the first parcel!');
 if(c.tide===1)return t('Шторм! Ряды меняют направление после каждой пары.','Storm! Rows reverse after every pair.');
 if(!c.tide)return t('Если трюм полон и нет пары, рейс проигран. Отмена одна!','Full hold and no match? You lose. One undo!');
 return s.pairs%2?t('Ещё пара — и прилив развернёт ряды!','One more pair and the tide flips the rows!'):t('Каждые две пары прилив разворачивает ряды.','The tide reverses rows every two pairs.')
}
// Preserve each front button between taps, including while another finger is down.
function advanceRows(old,s,ok,c){
 s.rows.forEach((v,i)=>{
  const row=$('shelves').children[i],button=row.querySelector('button');
  if(!v){row.replaceChildren();row.className='row blank';return}
  button.disabled=!ok.includes(i);
  button.classList.remove('lit','mark');
  button.querySelector('.guidePaw')?.remove();
  row.querySelector('.barrier')?.remove();
  if(v===old.rows[i])return;
  // A move only removes or reverses parcels, so the row never grows.
  while(row.children.length>v.length)row.lastElementChild.remove();
  for(let n=0;n<v.length;n++){
   if(v[n]===old.rows[i][n])continue;
   const node=row.children[n],img=node.querySelector('img');
   if(old.rows[i][n]==='!')node.classList.remove('cargoTile',s.payload);
   if(v[n]==='!'){
    node.classList.add('cargoTile',s.payload);node.classList.remove('mail');
    img.dataset.object=s.payload;img.src=cargoImages[s.payload];img.alt=cargoName(s.payload);
    if(!n)button.setAttribute('aria-label',img.alt);
    continue
   }
   const j=parcelIndex(v[n]);
   node.style.setProperty('--base',colors[j]);node.style.setProperty('--edge','#ae7548');
   node.classList.toggle('mail',v[n]==='H'&&!!c.limit);
   img.dataset.object=j;img.src=assetURL('i'+j+'.webp');
   img.alt=tr(things[j]);
   if(!n)button.setAttribute('aria-label',img.alt+' '+(i+1))
  }
 })
}
function paint(previous=null){
 endAim();
 const r=run(),s=r.s,ok=legal(s),total=layouts[r.id].join('').length/2,c=config(),{q,done}=tasks();
 if(!previous){
 $('crew').firstElementChild.textContent=t('Мурч','Purr')+' ✦';$('crew').setAttribute('aria-label',t('Мурч — тактика и мини-игра','Purr — tactics and mini-game'));
 document.body.dataset.skin=data.skin;
 const emblem=parcelIndex('H');
 if($('progress').dataset.emblem!==String(emblem)){
  $('progress').dataset.emblem=emblem;
  $('progress').querySelector('img').src=typeof assets==='undefined'?'i'+emblem+'.webp':assets['i'+emblem+'.webp']
 }
 document.title=t('Почта на маяке','Lighthouse Mail');document.documentElement.lang=data.lang;
 background();layout();
 $('nav').innerHTML=giftButton()+round('map',t('Карта','Map'),'map')+round('album',t('Альбом','Album'),'book')+round('day',t('Задания дня','Daily tasks'),'day',(!q.claimed&&done)||data.last!==nowDay())+round('pause',t('Пауза','Pause'),'pause');
 $('level').textContent=daily()?t('Письмо дня','Daily mail'):t('Уровень ','Level ')+(r.id+1);
 $('title').textContent=tr(names[island()]);
 }
 const target=c.limit?2:total,value=c.limit?2-s.rows.join('').split('H').length+1:s.pairs;
 $('bar').style.width=(100*value/target)+'%';$('score').textContent=value+' / '+target;
 $('mode').textContent=s.chainLevel&&!s.gate&&c.kind==='ice'?t('Открыто','Unlocked'):modeName();
 $('goal').innerHTML=c.seconds?'<span id="clock"></span>':c.limit?t('Ходы ','Moves ')+(moveLimit(s,c)-moves(s)):iceLeft(s,c)?t('Лёд ×','Ice ×')+iceLeft(s,c):t('Пары ','Pairs ')+s.pairs;
 clockText();
 $('speech').textContent=r.finish?t('Почта доставлена!','Mail delivered!'):say();
 if(previous)advanceRows(previous,s,ok,c);
 else $('shelves').innerHTML=s.rows.map((v,i)=>'<div class="row '+(v?'':'blank')+(locked(s,i)?' frozen':'')+'">'+[...v].map((x,j)=>tile(x,j?null:i,ok.includes(i))).join('')+'</div>').join('');
 $('hold').innerHTML=Array.from({length:holdSize(s,c)},(_,j)=>'<div class="slot">'+(s.tray[j]?tile(s.tray[j]):'')+'</div>').join('');
 $('tide').innerHTML=svg('wave')+'<span>'+t('Прилив','Tide')+'<b>'+(!c.tide?t('Штиль','Calm'):c.tide===1?t('Каждую пару','Every pair'):s.pairs%2?t('Через 1 пару','In 1 pair'):t('Через 2 пары','In 2 pairs'))+'</b></span>';
 if(!previous)$('tools').innerHTML=btn('undo',t('Отмена ','Undo ')+r.undo,'undo')+btn('hint',t('Подсказка','Hint'),'hint','gold')+btn('reset',t('Заново','Restart'),'reset');
 $('tools').firstChild.disabled=!r.history.length||!r.undo;$('tools').children[1].disabled=!ok.length;
 $('goal').classList.remove('lowMoves');
 for(const el of $('shelves').querySelectorAll('.wanted'))el.classList.remove('wanted');
 if(r.id>=3)drawHazards(s,c);
 guidePaint();onboard();if(!previous){decorArt.toolbar();if(reduced)decorArt.advance(0)}badges.sync();chainKit.sync();sync()
}

// Dialogs and navigation
function popup(key,title,html,close='close'){
 endAim();
 document.querySelectorAll('.combo').forEach(el=>el.remove());
 clearFlights();dialog=key;$('modal').className=key;$('world').inert=true;$('veil').hidden=false;
 $('modal').innerHTML=(close?'<button class="round close" aria-label="'+t('Закрыть','Close')+'" data-a="'+close+'">'+svg('close')+'</button>':'')+'<h1>'+title+'</h1>'+html;
 purr.modal();$('modal').scrollTop=0;animate($('modal'),[{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1)'}],180);sync()
}
function dismiss(){festival=null;dialog='';$('world').inert=false;$('veil').hidden=true;$('modal').replaceChildren();sync()}
const actions=(...a)=>'<div class="actions">'+a.join('')+'</div>';
const islandPrize=i=>i===names.length-1?50:25;
// Campaign wins are sequential. Save the credit and its watermark in one snapshot.
function creditIslands(){
 const count=Math.min(names.length,Math.floor(data.wins/10));
 let amount=0;
 data.paidIslands??=0;
 while(data.paidIslands<count)amount+=islandPrize(data.paidIslands++);
 data.coins+=amount;
 return amount
}
const prog=i=>Math.max(0,Math.min(10,data.wins-i*10));
function phase(i){return prog(i)===10?t('Маяк зажжён','Light restored'):prog(i)>=5?t('Башня','Tower'):prog(i)>=1?t('Причал','Pier'):t('Новый маршрут','New route')}
function preview(i,label=''){return '<div class="postcard"><img src="card'+i+'.webp" alt="">'+label+'</div>'}
function mapView(album=false){
 const cards=names.map((a,i)=>{
  const unlocked=album?prog(i)===10:i*10<=data.wins;
  return '<button class="island '+(prog(i)===10?'lit':!unlocked?'lock':'')+'" data-a="'+(album?'post':'land')+i+'" '+(unlocked?'':'disabled')+'><img src="card'+i+'.webp" alt="">'+tr(a)+'<small>'+(unlocked?album?t('Читать','Read'):prog(i)+'/10 · '+phase(i):svg('lock'))+'</small></button>'
 }).join('');
 const stamps=Array.from({length:14},(_,i)=>'<span>'+(i<data.stamp?'<img src="i'+(i%8)+'.webp" alt="">':i+1)+'</span>').join('');
 popup(album?'album':'map',album?t('Альбом','Album'):t('Карта островов','Island map'),'<div class="grid">'+cards+'</div>'+(album?'<h2>'+t('Марки','Stamps')+' '+data.stamp+'/14</h2><div class="stamps">'+stamps+'</div>'+actions(data.stamp>=14?btn('special',t('Памятная открытка','Special postcard'),'day','gold'):btn('day',t('Письмо дня','Daily mail'),'day','gold')):'<p>'+t('За 10 огоньков — открытка и 25 монет. На последнем острове — 50!','Earn a postcard and 25 coins for 10 lights. The last island pays 50!')+'</p>'+actions(btn(run().finish?'route':'close',t('Продолжить','Continue'),'play','green'))))
}
function land(i){
 if(i*10>data.wins)return;
 popup('land',tr(names[i]),preview(i,phase(i)+' · '+prog(i)+'/10'+(prog(i)<10?' · +'+islandPrize(i)+t(' мон.',' coins'):''))+'<div class="collection">'+[...'ABCDEFGH'].map(c=>tile(c,null,true,i)).join('')+'</div><div class="numbers">'+Array.from({length:10},(_,j)=>{
  const n=10*i+j;
  return '<button data-a="go'+n+'" class="square '+(n<data.wins?'green':n===data.wins?'gold':'')+'" '+(n>data.wins?'disabled':'')+'>'+(n+1)+(data.stars[n]?stars(data.stars[n]):'')+'</button>'
 }).join('')+'</div>'+actions(btn('map',t('Карта','Map'),'back')),'map')
}
function settings(){
 const togg=(a,n,b)=>btn(a,n+' '+(b?t('вкл','on'):t('выкл','off')),'',b?'green':'');
 popup('pause',document.title,'<h2>'+t('Пауза','Paused')+'</h2>'+actions(togg('music',t('Музыка','Music'),data.music),togg('sound',t('Звуки','Sounds'),data.sound))+actions(btn('lang','Русский / English'),rehearsal?btn('leaveGuide',t('Выйти из обучения','Exit tutorial')):btn('lesson',t('Обучение','Tutorial'),'book'))+'<p>'+t('Бери первые посылки слева. Две одинаковые сразу отправятся. У тебя одна отмена. В экспрессе нужны два конверта. В шторм ряды меняются после каждой пары. Три звезды за победу без помощи. Спасение даёт одну звезду.','Take the leftmost parcel of any row. Matching pairs ship automatically. One undo per run. Express requires two letters. Storm flips rows every pair. Win unaided for three stars. Rescue earns one star.')+'</p>'+actions(btn('close',t('Продолжить','Resume'),'play','gold')))
}

function chest(amount,label){
 return '<div class="isleChest">'+festPic(37)+'<div>'+label+'<strong>+'+amount+' '+t('монет','coins')+'</strong></div></div>'
}
function catchup(amount){
 popup('catchup',t('Подарок от Мурча','A gift from Purr'),
  chest(amount,t('За пройденные острова','For completed islands'))+
  '<p>'+t('Зажжено маяков','Beacons lit')+' · '+data.paidIslands+'/6</p><h2>'+t('Теперь в кошельке','Your new balance')+' · '+data.coins+'</h2>'+
  actions(btn('close',t('Продолжить','Continue'),'play','green')),null)
}
function beaconWin(r,i,end){
 const next=end?t('Все открытки в альбоме!','Your postcard set is complete!'):t('Открыт остров','Island unlocked')+' · '+tr(names[i+1]);
 const photo='<div class="litPhoto"><img src="card'+i+'.webp" alt=""><b>'+tr(names[i])+' · 10/10</b></div>';
 const totals='<div class="tally">'+stars(r.rating)+'<span>'+t('За рейс','Delivery')+' +'+r.income+'</span><span>'+t('Кошелёк','Balance')+' '+data.coins+'</span></div>';
 popup('win',end?t('Все маяки зажжены!','Every beacon is lit!'):t('Маяк зажжён!','Beacon lit!'),
  photo+chest(r.islandBonus,end?t('За все 6 островов','For all 6 islands'):t('За остров','Island bonus'))+
  totals+'<p class="letter">'+tr(letters[i])+'</p><h2>'+next+'</h2>'+
  actions(btn('winMap',t('Карта','Map'),'map'),btn('continue',end?t('Альбом','Album'):t('В путь!','Set sail!'),'next','green')),null);
 $('modal').classList.add('beacon')
}
// Two treasure trails in Quiet Bay. Progress comes from first clears, never replays.
function trail(r){
 const step=r.id%3+1,first=r.id<3;
 const nodes=first?[0,r.order==='B'?1:4,7]:[2,1,6];
 const labels=first?[t('Причал','Pier'),t('Бухта','Bay'),t('Письма','Letters')]:[t('Прилив','Tide'),t('Трюм','Hold'),t('Лёд','Ice')];
 return '<div class="trail">'+nodes.map((j,i)=>'<div class="stop '+(i<step?'earned':'')+'"><div>'+festPic(j)+(i<step?'<b>✓</b>':'')+'</div>'+labels[i]+'</div>').join('')+
 '<div class="stop hoard '+(step===3?'earned':'')+'"><div>'+festPic(37)+'</div>'+t('Сундук','Chest')+'</div></div>'
}
function treasureWin(r){
 const prize='<div class="prize">'+stars(r.rating)+' <strong>+'+r.income+' '+t('мон.','coins')+'</strong></div>';
 const headings=[t('Первая доставка!','First delivery!'),r.s.delivered?t('Заказ доставлен!','Order delivered!'):t('Причал свободен!','Pier cleared!'),t('Сундук Мурча!','Purr’s treasure!'),t('Прилив позади!','Tide mastered!'),t('Всё поместилось!','Perfect fit!'),t('Лёд растаял!','Ice broken!')];
 const next=[null,t('За сундуком','Get the chest'),t('К приливу','Ride the tide'),t('Малый трюм','Small hold'),t('Разбить лёд','Break the ice'),t('Дальше','Next')];
 let body=prize+trail(r);
 if(r.id===0){
  const card=(letter,j,name)=>'<button class="contract" data-a="order'+letter+'">'+festPic(j)+'<span>'+name+'</span>'+svg('next')+'</button>';
  body+='<h2>'+t('Выбери заказ на второй рейс','Pick an order for trip 2')+'</h2><p>'+t('Собери эту пару среди первых трёх и получи ещё 4 монеты.','Match it in your first 3 pairs for 4 extra coins.')+'</p><div class="contracts">'+card('B',1,t('Рыбки','Fish'))+card('E',4,t('Парусники','Boats'))+'</div>'
 }else if(r.id===2||r.id===5){
  const available=[4,5].filter(k=>!data.owned.includes(k));
  if(!r.stylePrize&&available.length){
   body+='<h2>'+t('Новое оформление поля','New board style')+'</h2><p>'+ (available.length===2?t('Выбери одно сейчас. Второе ждёт за шестой рейс!','Pick one now. Earn the other on trip 6!'):t('Оба стиля теперь доступны в лавке.','Both styles will be in your shop.'))+'</p>'+
    '<div class="contracts">'+available.map(k=>'<button class="contract costume skin'+k+'" data-a="style'+k+'">'+festPic(k===4?42:3)+'<span>'+tr(looks[k])+'</span>'+svg('next')+'</button>').join('')+'</div>'
  }else body+='<h2>'+t('Оформление получено!','Style unlocked!')+'</h2>'+actions(btn('continue',next[r.id],'next','green'))
 }else{
  const headlines={1:t('Два письма откроют сундук','Two letters unlock the chest'),3:t('Два места или запасной ящик?','Two slots or an extra crate?'),4:t('Разбей лёд и забери второй стиль!','Break the ice to unlock your other style!')};
  const notes={1:t('Забери конверты за 8 ходов. Остальные пары не нужны.','Get both envelopes in 8 moves. Leave the other pairs.'),3:t('Или поймай 5 писем на ветру за 15 секунд.','Or catch 5 flying letters in 15 seconds.'),4:t('Собери пару или взорви бочку, чтобы расколоть лёд.','Match a pair or blast the barrel to break the ice.')};
  body+=(r.orderBonus?'<span class="bonusLine">'+t('Бонус за заказ +4 уже учтён','Includes +4 for your order')+'</span>':'')+'<h2>'+headlines[r.id]+'</h2><p>'+notes[r.id]+'</p>'+
   actions(r.id===3?btn('windBonus',t('Лови письма','Catch mail'),'day','gold'):'',btn('continue',next[r.id],'next','green'))
 }
 popup('win',headings[r.id],'<div class="treasure">'+body+'</div>',null)
}
function tripChoice(a,r){
 if(dialog!=='win'||!r.finish||!r.bonus||daily()||rehearsal)return;
 if(r.id===0&&/^order[BE]$/.test(a)){
  data.firstOrder=a.slice(-1);event('order_picked',{order:data.firstOrder});nextRoute();sfx('tip')
 }else if((r.id===2||r.id===5)&&/^style[45]$/.test(a)&&!r.stylePrize){
  const k=+a.slice(-1);if(data.owned.includes(k))return;
  data.owned.push(k);data.skin=r.stylePrize=k;save();
  event('style_unlocked',{style:k});nextRoute();sfx('win');particle(innerWidth/2,innerHeight*.45,true)
 }else if(r.id===3&&a==='windBonus'){
  fly(5);flight.bonus=true;
  $('modal').querySelector('h1').textContent=t('Лови письма, не якоря!','Tap letters, skip anchors!')
 }
}

// The last three stops reveal the coast and parcels that come next.
function horizon(i){
 const final=i===names.length-1,coast=final?i:i+1;
 const step=prog(i);
 const title=final?t('Последний маяк','Last beacon'):t('Впереди — ','Next up · ')+tr(names[coast]);
 const reward=t('Открытка и ','Postcard and ')+islandPrize(i)+t(' мон.',' coins');
 return '<div class="horizon">'+preview(coast,title)+'<div class="sampleCargo">'+[0,1,2].map(n=>festPic(parcelIndex(String.fromCharCode(65+n),coast))).join('')+'</div></div>'+
  '<div class="lights">'+Array.from({length:10},(_,n)=>'<i class="'+(n<step?'on':'')+'"></i>').join('')+'</div>'+
  '<div class="horizonText">'+(step===9?t('Ещё один рейс! ','One trip left! '):'')+reward+'</div>'
}
function victory(){
 if(rehearsal){
  popup('win',t('Все три пары на маяке!','Three pairs delivered!'),preview(0,t('Мурч гордится тобой!','Purr is proud of you!'))+actions(btn('leaveGuide',t('Вернуться к игре','Back to the game'),'play','green')),null);
  return
 }
 const r=run(),i=island(),end=r.id===59;
 if(!daily()&&r.bonus&&r.id<6)return treasureWin(r);
 if(!daily()&&r.islandBonus)return beaconWin(r,i,end);
 const nearing=!daily()&&r.bonus&&prog(i)>=7&&prog(i)<10;
 const text=daily()?r.bonus?t('Новая марка в альбоме!','A new stamp for your album!'):t('Письмо доставлено!','Letter delivered!'):r.bonus?({1:t('Причал готов!','Pier restored!'),5:t('Башня готова!','Tower restored!')})[prog(i)]||t('Получен огонёк!','One light earned!'):t('Маршрут пройден','Route complete');
 popup('win',r.firstMail?t('С первым рейсом, капитан!','First delivery, captain!'):end?t('Все маяки зажжены!','Every beacon is lit!'):t('Почта доставлена!','Mail delivered!'),(nearing?horizon(i):preview(i,r.firstMail?t('Три пары на маяке! Причал открыт.','Three pairs delivered! Pier unlocked.'):text))+'<div class="prize">'+stars(r.rating)+(r.income?' <strong>+'+r.income+' '+t('мон.','coins')+'</strong>':'')+'</div><small>'+(r.comboAward?t('Комбо +2 включено · ','Combo +2 included · '):'')+t('★ за победу, ★ без подсказки, ★ без отмены','★ Win   ★ No hints   ★ No undo')+'</small><h2>'+ (daily()?t('Марки ','Stamps ')+data.stamp+'/14':tr(names[i])+' · '+prog(i)+'/10')+'</h2>'+
 actions(btn('winMap',t('Карта','Map'),'map'),btn('day',tasks().done&&!tasks().q.claimed?t('Сундук','Chest'):t('Задания','Tasks'),'day','gold'),btn('continue',daily()?t('К маршруту','Return'):end?t('Альбом','Album'):t('Дальше','Next'),'next','green')),null)
}
function start(id,force=false){
 if(id<0||id>data.wins&&id<60||id>=layouts.length)return;
 const which=id>=60?'daily':'slot',old=data[which];
 if(force||!old||old.id!==id||old.lost||old.finish||(which==='daily'&&old.day!==nowDay())){
  const r=fresh(id);
  if(old&&old.id===id&&old.day===r.day){r.credit=old.credit;r.attempt=old.attempt+1}
  data[which]=r
 }
 clearFlights();data.mode=which;mark=run().highlight??-1;tip='';elapsed=0;timer=performance.now();save();dismiss();paint();event('level_start');
 document.querySelectorAll('.row').forEach((el,i)=>animate(el,[{opacity:0,transform:'translateX(15%)'},{opacity:1,transform:'none'}],230,60*i))
}
function finish(){
 const r=run();if(r.finish)return;
 if(guided()){
  event('tutorial_complete');r.firstMail=true;
  if(rehearsal){r.finish=true;sync();return}
  data.guideDone=true
 }
 r.finish=true;r.bonus=false;
 r.rating=r.rescued?1:1+Number(!r.hints)+Number(!r.usedUndo);
 const q=tasks().q;let income=0;
 if(!q.levels.includes(r.id))q.levels.push(r.id);
 if(!r.hints&&!r.rescued)q.clean=1;
 q.best=Math.max(q.best,r.s.pairs);
 if(daily()){
  if(data.last!==r.day&&r.day===nowDay()){
   data.streak=data.last===r.day-1?data.streak+1:1;data.last=r.day;r.bonus=data.stamp<14;data.stamp=Math.min(14,data.stamp+1);
   income=8+(data.streak%7===0?25:0)
  }
  event('daily_win')
 }else{
  if(r.id===data.wins){r.bonus=true;data.wins++;clearCount++;income=config().seconds?8:2}
  const prior=data.stars[r.id]||0;
  income+=Math.max(0,r.rating-prior);
  data.stars[r.id]=Math.max(prior,r.rating)
 }
 if(!daily()&&r.s.combo>=2&&!data.combos[r.id]){
  data.combos[r.id]=true;r.comboAward=true;income+=2
 }
 if(r.bonus&&r.id===1&&r.s.delivered){r.orderBonus=4;income+=4;event('order_delivered',{order:r.order})}
 r.income=income;data.coins+=income;
 if(!daily()&&r.bonus&&data.wins%10===0)r.islandBonus=creditIslands();
 save();
 event('level_win',{stars:r.rating,coins:income+(r.islandBonus||0),islandBonus:r.islandBonus||0,kind:config().kind});sync()
}
function fail(reason){
 const r=run();if(r.lost||r.finish)return;
 r.lost=reason;delete r.highlight;mark=-1;
 save();sync();event('level_loss',{reason,kind:config().kind})
}
function lossDialog(){
 const r=run(),timeout=r.lost==='time',urgent=r.lost==='moves';
 const why=timeout?t('Время вышло','Time’s up'):urgent?t('Почта опоздала','Missed delivery'):t('Трюм забит','Hold jammed');
 const advice=timeout?t('Начни с готовых пар. Во время паузы часы стоят.','Look for visible pairs first. Pausing stops the clock.'):urgent?t('Открой путь к двум конвертам. Все пары собирать не нужно.','Clear a path to both letters. You can leave the other pairs.'):t('Нет доступных совпадений. В следующий раз оставь одно свободное место.','No matches available. Try keeping a slot free.');
 const perk=timeout?t('Добавить 15 секунд и подсветить ход','Add 15 seconds and show one move'):t('Вернуться к решаемой позиции с подсказкой','Rewind to a solvable turn with a hint');
 popup('loss',why,'<div class="lostmark">'+svg(timeout?'wave':'lock')+'</div><p>'+advice+'</p>'+actions(btn('reset',t('Ещё раз','Try again'),'reset','green'),btn('map',t('Карта','Map'),'map'))+
 (introductory()&&!r.rescued?actions(btn('rewind',t('Вернуть ход бесплатно','Free rewind'),'undo','gold')):
 !r.rescued&&host.canReward()?'<div class="lifeline"><p>'+perk+'</p>'+actions(btn('rescue',t('Реклама за спасение','Watch ad to revive'),'play','gold'))+'</div>':'')+
 (daily()?actions(btn('continue',t('К маршруту','Back to route'),'back')):''),null);
 tone(340,.32,.1,0,120)
}
function rescue(){
 const r=run();if((!r.lost&&dialog!=='rewind')||r.rescued)return;delete r.reviveCredit;
 if(r.lost!=='time'&&r.history.length)r.s=r.history.pop();
 let path=solve(r.s,r.id);
 while(path<0&&r.history.length){r.s=r.history.pop();path=solve(r.s,r.id)}
 if(config().seconds)r.left+=15000;
 r.rescued=true;r.lost='';mark=r.highlight=introductory()?suggested():path;tip='';r.hints++;save();dismiss();paint();event('revive')
}

// Motion and particle effects
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function animate(el,frames,duration,delay=0){
 if(!el||!el.animate||reduced)return;
 const a=el.animate(frames,{duration,delay,easing:'cubic-bezier(.22,.7,.25,1)',fill:'backwards'});return a
}
function particle(x,y,big=false){
 if(reduced)return;
 const radius=big?innerHeight*.44:innerHeight*.14;
 for(let j=0;j<(big?46:13);j++){
  const q=document.createElement('i'),theta=j*2.4,r=radius*(.4+Math.random()*.6);
  q.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;width:'+(big?16:11)+'rem;height:'+(big?20:11)+'rem;background:'+['#ffbf2f','#fff8a0','#fff','#36edd6','#ff8469'][j%5]+';border-radius:'+(big?'3rem':'50%');
  $('fx').append(q);
  const a=animate(q,[{transform:'translate(0,0) scale(.5)'},{transform:'translate('+Math.sin(theta)*r+'px,'+(Math.cos(theta)*r-radius*.2)+'px) rotate(130deg)',opacity:1,offset:.6},{transform:'translate('+Math.sin(theta)*r*1.12+'px,'+(Math.cos(theta)*r+radius*.42)+'px) rotate(320deg) scale(.3)',opacity:0}],big?1150:520,j*3);
  if(a)a.onfinish=()=>q.remove();else q.remove()
 }
}
// The board is authoritative. Flights can overlap, but never commit game state.
const parcelsInFlight=new Set();
function clearFlights(){
 sounds.stop();
 for(const parcel of parcelsInFlight)parcel.remove();
 parcelsInFlight.clear();effects.clear()
}
function take(i,el,aim=null){
 if(daily()&&run().day!==nowDay()){
  start(60+nowDay()%28);notice(t('Пришло новое письмо дня!','A new daily letter arrived!'));return
 }
 tick();
 if(!legal(state()).includes(i)||run().finish||run().lost)return;
 if(!playRequested){playRequested=true;sync()}
 const lesson=guided();
 if(!run().started)event('trip_first_move',{row:i+1});
 if(mark>=0)event('hint_move',{followed:mark===i});
 run().started=true;
 mark=-1;tip='';
 const r=run(),old=state(),c=old.rows[i][0],slot=old.tray.includes(c)?old.tray.indexOf(c):old.tray.length;
 if(c==='!'&&old.payload==='rocket'&&!aim)aim=rocketPaths(old,r.id,true)[0];
 const from=el.getBoundingClientRect(),to=c==='!'?from:$('hold').children[slot].getBoundingClientRect();
 let clone;
 if(c!=='!'){
 clone=el.cloneNode(true);badges.snapshot(clone,el);clone.querySelector('.guidePaw')?.remove();clone.removeAttribute('data-row');clone.tabIndex=-1;clone.setAttribute('aria-hidden','true');clone.className='tile inFlight';clone.style.cssText+=';position:absolute;left:'+from.x+'px;top:'+from.y+'px;width:'+from.width+'px;height:'+from.height+'px';$('fx').append(clone);parcelsInFlight.add(clone);
 const dx=to.x+to.width/2-from.x-from.width/2,dy=to.y+to.height/2-from.y-from.height/2;
 animate(clone,[{transform:'scale(1)'},{transform:'translate('+dx*.45+'px,'+(dy*.25-24)+'px) rotate(14deg) scale(1.09)',offset:.4},{transform:'translate('+dx+'px,'+dy+'px) scale('+to.width/from.width+')'}],250);
 }
 delete r.highlight;r.history.push(old);r.s=moveState(old,i,r.id,aim);
 if(c==='!'){
  dispatchFx(old,r.s,el,aim);
  tip={wind:t('Попутный ветер! Ещё два хода.','Tailwind! Two extra moves.'),crate:t('Ещё одно место в трюме!','One extra slot!'),rocket:t('Ракета доставила пару на маяк!','Rocket delivery! A pair reached the lighthouse.')}[r.s.power]||''
 }
 const cRule=config(),match=r.s.pairs!==old.pairs,tide=match&&cRule.tide>0&&!(r.s.pairs%cRule.tide),won=complete(r.s,cRule);
 if(old.delivered)r.s.delivered=old.delivered;
 else if(r.order===c&&match&&r.s.pairs<=3){
  r.s.delivered=r.s.pairs;
  const badge=$('tide').getBoundingClientRect();particle(badge.x+badge.width/2,badge.y+badge.height/2);
  tone(885,.24,.085,.08,1320);tone(1320,.28,.05,.22,1480)
 }
 let opened='';
 if(old.gate&&!r.s.gate)opened='chain';
 else if(iceLeft(old,cRule)>iceLeft(r.s,cRule))opened='ice';
 else if(fogLeft(old)>fogLeft(r.s))opened='fog';
 if(opened){
  const remaining=opened==='ice'?iceLeft(r.s,cRule):fogLeft(r.s);
  effects.breakLock(opened,remaining>0,c==='!'?r.s.power:'');event('obstacle_hit',{kind:opened,remaining});
  tip=remaining?hazardTip(r.s,cRule):opened==='fog'?t('Туман рассеялся!','Fog cleared!'):opened==='ice'?t('Лёд разбит! Нижний ряд свободен.','Ice shattered! The bottom row is free.'):t('Замок открыт! Цепь снята.','Unlocked! The chain is off.')
 }
 chain(r,old,match);
 if(!first&&!rehearsal){event('first_move');first=true}
 if(match)event('pair_sent',{pair:r.s.pairs});if(tide)event('tide');if(!won&&!legal(r.s).length)event('stuck');
 if(won)finish();else if(!legal(r.s).length)fail(cRule.limit&&moves(r.s)>=moveLimit(r.s,cRule)?'moves':'stuck');else save();if(c!=='!')pickSound(c);
 // Lock only the transition out of a finished or lost run.
 busy=won||!!r.lost;
 if(c!=='!'&&tide&&!busy&&!cRule.limit&&!opened&&r.s.recent.length<2)
  tip=t('Прилив развернул ряды! Снова бери слева.','The tide flipped the rows! Take from the left.');
 paint(busy?null:old);effects.after();
 if(c!=='!')effects.picked(from,to,match,c,won);
 if(lesson){
  animate($('speech'),[{transform:'scale(.94)'},{transform:'scale(1.025)'},{transform:'scale(1)'}],275);

 }
 // Move artwork only. The new front parcel stays under the player's finger.
 if(tide&&!busy){
  for(const row of $('shelves').children){
   row.querySelectorAll('.tile .parcelArt').forEach((img,j)=>{
    animate(img,[{transform:'scale(.87) rotate(-8deg)'},{transform:'translateY(-9%) scale(1.09)'},{transform:'none'}],230,j*18)
   })
  }
 }else if(!busy){
  for(const img of $('shelves').children[i].querySelectorAll('.tile .parcelArt'))
   animate(img,[{transform:'translateX(19%)'},{transform:'none'}],145)
 }
 if(match)animate($('score'),[{transform:'scale(1.35)'},{transform:'scale(1)'}],300);
 
 else if(c!=='!')animate($('hold').children[slot],[{opacity:.45,transform:'scale(.9)'},{opacity:1,transform:'scale(1)'}],215);
 setTimeout(()=>{
  if(!clone)return;
  clone.remove();
  if(!parcelsInFlight.delete(clone)||run()!==r)return;
  if(match){
   islandBurst(to,island());sfx('match');
   if(lesson||(r.s.delivered===r.s.pairs&&r.order===c)||(c==='H'&&cRule.limit))mailFlight(to)
  }
  if(tide&&!won&&!cRule.limit)sfx('tide')
 },reduced?0:245);
 if(r.lost)setTimeout(()=>{busy=false;lossDialog()},reduced?0:245);
 if(won)setTimeout(()=>{
  busy=false;victory();sfx('win');
  if(r.islandBonus){tone(728,.32,.085,.48);tone(1092,.42,.074,.56)}
  particle(innerWidth/2,innerHeight*.38,true)
 },reduced?0:lesson?1095:c==='!'?1030:579)
}
// One free hint, then a confirmed opt-in rewarded video
function hint(){
 const r=run(),i=mark>=0?mark:suggested();
 if(i<0&&introductory()&&!r.rescued&&r.history.length){
  popup('rewind',t('Спасём письма?','Save the letters?'),'<p>'+t('Ходов не хватит. Вернёмся к последнему удачному ходу?','You’re short on moves. Go back to the last winning path?')+'</p>'+
   actions(btn('close',t('Назад','Back'),'back'),btn('rewind',t('Вернуть ход бесплатно','Free rewind'),'undo','green')));return
 }
 if(i<0){tip=t('Здесь нужен разворот, отмена или новый рейс.','Try a flip, undo, or restart.');paint();return}
 if(mark>=0){showCue(mark,'repeat');return}
 if(introductory()){
  mark=r.highlight=i;save();showCue(i,'free');event('hint',{free:true});return
 }
 if(!r.free&&!r.credit&&!host.canReward()){
  notice(t('Бесплатная подсказка использована. Реклама пока недоступна.','Free hint used. Ads unavailable right now.'));return
 }
 if(r.free||r.credit){
  if(r.free)r.free=false;else if(r.credit)r.credit--;
  mark=i;r.highlight=i;r.hints++;save();showCue(i,'hint');event('hint');return
 }
 event('ad_offer');
 popup('ad',t('Ещё подсказка?','One more hint?'),'<p>'+t('Посмотри рекламу до конца и получи одну подсказку. Можно продолжить без неё.','Watch a full video ad for one hint. You can also keep playing without it.')+'</p>'+actions(btn('close',t('Без рекламы','Keep playing')),btn('watch',t('Реклама за подсказку','Watch ad for a hint'),'play','gold')))
}
function reward(kind){
 if(ad||kind==='rescue'&&dialog!=='loss'||kind==='hint'&&dialog!=='ad')return;
 const r=run();
 if((kind==='rescue'&&(!r.lost||r.rescued))||(kind==='hint'&&r.lost))return;
 ad=true;sync();sinceAd=0;clearCount=0;event('reward_request',{kind});
 host.request(kind,(paid,error)=>{
  ad=false;
  if(paid&&run()===r){
   r.rewardWatched=true;
   if(kind==='hint')r.credit++;else r.reviveCredit=true;
   save();event('ad_reward',{kind});
   if(kind==='hint'){dismiss();hint()}else rescue();
   notice(kind==='hint'?t('Подсказка получена!','Hint unlocked!'):t('Рейс спасён!','Run saved!'))
  }else{
   if(kind==='hint')dismiss();else lossDialog();
   if(error)event('ad_error',{kind});
   notice(error?t('Реклама недоступна.','Ad unavailable.'):t('Просмотр не завершён','Ad not completed'))
  }
  sync()
 })
}
function nextRoute(){
 const r=run(),id=r.id;
 if(ad||dialog!=='win'||!r.finish||daily()||id>=59)return;
 const eligible=(id+1)%10!==0&&r.bonus&&!r.rewardWatched&&id>=6&&clearCount>=3&&sinceAd>=180000&&host.canBreak();
 if(!eligible){start(id+1);return}
 ad=true;sync();sinceAd=0;clearCount=0;event('interstitial_request');
 host.request('next',shown=>{
  ad=false;event('interstitial_close',{shown});start(id+1)
 })
}

function action(a){
 const r=run();tip='';
 if(!playRequested&&(['continue','reset','route','startDay','lesson','skipGuide','leaveGuide','trial','fly5','fly10','hint','undo','reserve','watch','rescue','rewind','windBonus'].includes(a)||
   /^(go|openFest|flip)\d+$/.test(a)||/^(order[BE]|style[45])$/.test(a)||(a==='close'&&dialog==='pause'))){
  playRequested=true;if(!dialog)sync()
 }
 if(/^(order[BE]|style[45]|windBonus)$/.test(a)){tripChoice(a,r);return}
 if(a==='rewind'&&['rewind','loss'].includes(dialog)&&introductory()&&!r.rescued){rescue();sfx('tip');event('free_rewind');return}
 if(a==='confirmReset'&&dialog==='restart'){event('restart_confirmed',{pairs:r.s.pairs});start(r.id,true);return}
 if(a==='returnWin'&&dialog==='flightEnd'){victory();return}

 if(a==='calendar'){calendar();sfx('tap');return}
 if(a==='stamps'){festStamps();return}
 if(a==='trial'){startFest(0,true);return}
 if(a.startsWith('openFest')){startFest(+a.slice(8));return}
 if(a==='memorized'&&festival){festival.peek=false;drawFest();sfx('tip');return}
 if(a.startsWith('gift')){openGift(+a.slice(4));return}
 if(a==='lesson'){beginLesson();sfx('tip');return}
 if(a==='skipGuide'||a==='leaveGuide'){
  if(!r.finish)event('tutorial_skip',{moves:moves(state())});
  exitLesson();sfx('tap');return
 }
 if(guided()&&a==='hint'){showCue(coach().row,'tutorial');event('tutorial_help');return}
 if(a==='captain'){captain();sounds.play('pet',0,.86,0,1.015);return}
 if(a==='chooseRow'){chooseRow();return}
 if(a==='reserve'||a.startsWith('flip')){tactic(a);return}
 if(a==='wind'){windMenu();return}
 if(a==='fly5'||a==='fly10'){fly(+a.slice(3));return}
 if(a.startsWith('catch')){captureItem(+a.slice(5));return}
 if(a==='freeze'){flightPause();return}
 if(a==='leave'){const bonus=flight?.bonus;flight=null;if(bonus)victory();else windMenu();return}
 if(a==='watch'){reward('hint');return}
 if(a==='rescue'){reward('rescue');return}
 if(a==='shop'){shop();return}
 if(a==='claim'){
  const {done,q}=tasks();if(done&&!q.claimed){q.claimed=true;data.coins+=15;save();event('chest');sfx('win');dayView()}return
 }
 if(a.startsWith('buy')){
  const k=+a.slice(3);if(!(k in prices)&&!data.owned.includes(k))return;
  if(!data.owned.includes(k)){if(prices[k]>data.coins)return;data.coins-=prices[k];data.owned.push(k)}
  data.skin=k;save();paint();shop();sfx('match');return
 }
 if(a==='close'){if(r.lost){lossDialog();return}if(r.finish){victory();return}dismiss();paint()}
 else if(a==='pause')settings();
 else if(a==='music'||a==='sound'){data[a]=!data[a];save();settings()}
 else if(a==='lang'){data.languageOverride=data.lang=en()?'ru':'en';save();paint();settings()}
 else if(a==='undo'&&r.history.length&&r.undo&&!r.finish&&!r.lost){clearFlights();r.usedUndo=true;r.undo--;r.s=r.history.pop();delete r.highlight;mark=-1;save();paint();sfx('undo');event('undo');return}
 else if(a==='hint'){hint();return}
 else if(a==='reset'){
  if(!dialog&&introductory()&&(moves(r.s)>0||r.skill)){
   popup('restart',t('Начать заново?','Restart this trip?'),'<p>'+t('Твои ходы в этом рейсе сбросятся.','You’ll lose your moves on this trip.')+'</p>'+
    actions(btn('confirmReset',t('Заново','Restart'),'reset'),btn('close',t('Продолжить','Keep playing'),'play','green')))
  }else if(dialog||moves(r.s)>0||!introductory())start(r.id,true);
  else{showCue(suggested(),'restart');return}
 }
 else if(a==='map'||a==='winMap')mapView();
 else if(a==='album')mapView(true);
 else if(a==='day')dayView();
 else if(a==='startDay')start(60+nowDay()%28);
 else if(a==='route')start(Math.min(59,data.wins));
 else if(a==='continue'){
  if(daily())start(data.slot?.finish?Math.min(data.wins,59):data.slot.id);
  else if(r.id===59)mapView(true);else nextRoute()
 }
 else if(a.startsWith('land'))land(+a.slice(4));
 else if(a.startsWith('go'))start(+a.slice(2));
 else if(a.startsWith('post')){
  const i=+a.slice(4);popup('post',tr(names[i]),preview(i)+'<p>'+tr(letters[i])+'</p>'+actions(btn('album',t('Альбом','Album'),'back')),'album')
 }
 else if(a==='special')popup('post',t('Почтмейстер','Postmaster'),'<img style="width:47%;margin:auto" src="cat.webp" alt=""><p>'+t('14 писем нашли дом. Теперь ты почтмейстер всех островов!','14 letters have found a home. You are now Postmaster of the Islands!')+'</p>','album');
 sfx('tap')
}
document.addEventListener('click',e=>{
 if(!ready||busy||paused())return;
 unlock();const el=e.target.closest('button');
 if(!dialog&&guided()&&e.target.closest('#puppet')){
  purr.feel('pet');sounds.play('pet',0,.8);pointTo(coach().row);return
 }
 if(!dialog&&aiming){
  if(e.target.closest('#shelves')){targetClick(e.target.closest('.tile'));return}
  endAim();$('speech').textContent=say()
 }
 if(!dialog&&el?.hasAttribute('data-row')&&el.classList.contains('rocket')&&!el.disabled){
  aimRocket(+el.dataset.row);return
 }
 if(!dialog&&e.target.closest('#speech')){
  if(introductory()||guided())showCue(mark>=0?mark:suggested(),'speech');else{captain();sounds.play('pet',0,.86)}return
 }
 if(!el||el.disabled||dialog&&!el.closest('#modal')){
  const row=e.target.closest('.row');
  if(row&&!dialog){
   const b=row.querySelector('button');
   if(b&&e.clientX<b.getBoundingClientRect().left&&!b.disabled){b.click();return}
   blockedParcel(row,b);
  }
  return
 }
 if(el.hasAttribute('data-row'))take(+el.dataset.row,el);else action(el.dataset.a)
});
document.addEventListener('keydown',e=>{
 if(aiming&&!paused()&&!busy){
  if(e.key==='Escape'){endAim();$('speech').textContent=say();return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('span.aimTarget')){e.preventDefault();targetClick(e.target);return}
 }
 if(e.key==='Escape'&&ready&&!busy&&!paused()){
  if(dialog==='flying'){flightPause();return}
  if(dialog==='festival'){calendar();return}
  if(dialog==='win'||dialog==='loss')return;
  action(dialog?'close':'pause')
 }
});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('dragstart',e=>e.preventDefault());
window.addEventListener('resize',size);
window.addEventListener('blur',()=>{blurred=true;sync();if(ready)save()});
window.addEventListener('focus',()=>{blurred=false;sync()});
document.addEventListener('visibilitychange',()=>sync());
function decorate(){decorArt.init()}
// Locally packaged atlas, portrait and sample assets. The offline HTML inlines them.
function assetURL(k){return typeof assets==='undefined'?k:assets[k]}
const cargoImages=Object.fromEntries(['rocket','crate','wind','lamp','barrel'].map(k=>[k,assetURL('b-'+k+'.webp')]));
const sounds=(()=>{
 const cues={"aim":[0.0,0.32],"rocket":[0.408,1.06],"crate":[1.556,1.01],"barrel":[2.654,0.94],"wind":[3.682,1.096],"lamp":[4.866,1.27],"ice":[6.224,0.925],"chain":[7.237,0.846],"crack":[8.171,0.482],"fog":[8.741,0.594],"pet":[9.423,0.891],"land":[10.402,0.288],"leaf":[10.778,0.258]};
 let bytes=null,buffer=null,bus=null,loading=false,generation=0;
 const playing=new Set(),pending=[];
 function prepare(){
  if(bytes)return;
  const src=assetURL('parcel.mp3');
  if(src.startsWith('data:')){
   const value=atob(src.slice(src.indexOf(',')+1)),a=new Uint8Array(value.length);
   for(let j=0;j<a.length;j++)a[j]=value.charCodeAt(j);
   bytes=Promise.resolve(a.buffer)
  }else bytes=fetch(src).then(res=>res.ok?res.arrayBuffer():null).catch(()=>null)
 }
 function init(){
  if(!ctx||loading||buffer)return;
  prepare();loading=true;
  const comp=ctx.createDynamicsCompressor();
  comp.threshold.value=-10;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.003;comp.release.value=.14;
  bus=ctx.createGain();bus.gain.value=.93;bus.connect(comp).connect(ctx.destination);
  bytes.then(buf=>{
   if(!buf){loading=false;pending.length=0;return}
   ctx.decodeAudioData(buf.slice(0),b=>{
    buffer=b;loading=false;
    for(const ev of pending.splice(0)){
     const age=(performance.now()-ev.time)/1000;
     if(age<.19&&ev.gen===generation)play(ev.k,Math.max(0,ev.delay-age),ev.gain,ev.pan,ev.pitch)
    }
   },()=>{loading=false;pending.length=0})
  }).catch(()=>{loading=false})
 }
 function stop(){
  generation++;pending.length=0;
  for(const s of playing){try{s.stop()}catch{}}
  playing.clear()
 }
 function play(k,delay=0,gain=1,pan=0,pitch=1){
  if(!ctx||host.muted||!data.sound||paused()||dialog==='pause'||!cues[k])return;
  if(!buffer){
   if(pending.length<6)pending.push({time:performance.now(),k,delay,gain,pan,pitch,gen:generation});
   init();return
  }
  if(playing.size>=10){
   let oldest=playing.values().next().value;
   try{oldest.stop()}catch{}playing.delete(oldest)
  }
  const [offset,length]=cues[k],s=ctx.createBufferSource(),g=ctx.createGain();
  s.buffer=buffer;s.playbackRate.value=pitch;g.gain.value=gain;
  s.connect(g);
  let p;
  if(ctx.createStereoPanner&&pan){p=ctx.createStereoPanner();p.pan.value=Math.max(-.55,Math.min(.55,pan));g.connect(p).connect(bus)}
  else g.connect(bus);
  playing.add(s);s.onended=()=>{playing.delete(s);s.disconnect();g.disconnect();p?.disconnect()};
  s.start(ctx.currentTime+delay,offset,length)
 }
 return {prepare,init,play,stop,get loaded(){return !!buffer},get active(){return playing.size}}
})();


// Camera-ready poses are rendered from local 3D models. Load only the set on screen.
const badges=(()=>{
 const textures=new Map(),posters=new Map();
 let actors=[],time=0,hover=null,press=null,downAt=-8,bloom=-9,activeIsland=-1;
 const spin=new Set([0,5,10,16,19,23,28,29,30,35,42]);
 const floaters=new Set([1,4,13,14,15,17,31,34,39]);
 const glitter=new Set([0,2,3,5,6,7,9,12,16,18,20,22,23,28,29,30,35,37,40,42,43,44,45,46,47]);
 const fabric=new Set([7,8,21,24,26,32,36,43,44,45,46,47]);
 const plant=new Set([8,9,10,11,13,25,27,32,33,38]);
 const tau=Math.PI*2;
 function load(k,still=false){
  const pool=still?posters:textures;
  if(!pool.has(k)){
   const img=new Image();pool.set(k,img);
   img.decoding='async';img.src=assetURL((still?(typeof k==='string'?'b-':'i'):'sp-')+k+'.webp')
  }
  return pool.get(k)
 }
 function shiny(c,x,y,sz,turn=0,col='#fffffb'){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(sz,sz);
  c.fillStyle=col;c.beginPath();c.moveTo(0,-1);c.quadraticCurveTo(.089,-.09,.77,0);c.quadraticCurveTo(.07,.08,0,1);c.quadraticCurveTo(-.09,.15,-.76,0);c.quadraticCurveTo(-.1,-.12,0,-1);c.fill();c.restore()
 }
 function glow(c,x,y,r,color='#fff9abdb',edge='#ffc31c00'){
  const g=c.createRadialGradient(x,y,.001,x,y,r);g.addColorStop(0,color);g.addColorStop(1,edge);c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function shape(c,k,x,y,size,pose=0,turn=0,sy=1,poster){
  const img=load(k),special=typeof k==='string',n=special?17:15;
  c.save();c.translate(x,y);c.rotate(turn);c.scale(1,sy);
  if(img.naturalHeight){
   const w=img.naturalWidth/n,m=Math.max(0,Math.min(n-1,(n-1)*.5*(1+pose))),a=Math.floor(m);
   c.drawImage(img,w*a,0,w,img.naturalHeight,-size*.5,-size*.5,size,size);
   if(m-a>.012&&a<n-1){
    c.globalAlpha*=m-a;
    c.drawImage(img,w*(a+1),0,w,img.naturalHeight,-size*.5,-size*.5,size,size)
   }
  }else{
   const flat=poster||load(k,true);
   if(flat?.naturalWidth)c.drawImage(flat,-size*.5,-size*.5,size,size)
  }
  c.restore()
 }
 function flame(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s*(1+.17*Math.sin(t*21)+.085*Math.sin(43*t)));
  glow(c,0,5,16,'#ffec36ce','#ff5e0000');
  c.beginPath();c.moveTo(-5,-1);c.bezierCurveTo(-6,4,-3,10,0,16);c.quadraticCurveTo(8,3,4,-1);c.closePath();
  const g=c.createLinearGradient(0,-2,0,15);g.addColorStop(0,'#fff');g.addColorStop(.31,'#fffe80');g.addColorStop(.72,'#ff8b0e');g.addColorStop(1,'#ff44260e');
  c.fillStyle=g;c.fill();c.restore()
 }
 function bubble(c,x,y,r,a){
  if(r<=0||a<=0)return;
  c.save();c.globalAlpha*=a;c.fillStyle='#57fffc70';c.strokeStyle='#fffeee';c.lineWidth=.85;
  c.beginPath();c.arc(x,y,r,0,tau);c.fill();c.stroke();c.beginPath();c.arc(x-r*.32,y-r*.38,r*.27,0,tau);c.fillStyle='white';c.fill();c.restore()
 }
 function paint(c,k,clock,phase,energy,hover,press,enter,poster,strong=false,requestedAngle=null){
  const special=typeof k==='string',f=clock+phase;
  const swim=Math.sin(3.83*f),beat=Math.sin(f*2.59),slow=Math.sin(1.95*f);
  const animal=floaters.has(k),cloth=fabric.has(k),turn=k===18||k===2||k===21;
  const pulse=hover||Math.max(0,Math.sin(clock*1.98+phase)-.61)*2.5;
  let pose=energy*(animal?swim:.74*beat)+hover*.31*slow;
  let offset=energy*(animal?2.45*beat:1.55*slow)-hover*2.3+press*2.79;
  let size=(special?99:94)*(1+.024*energy*beat+.056*hover-.05*press+.113*enter);
  let angle=energy*((turn?.099:animal?.069:plant.has(k)?.066:cloth?.078:.045)*beat)+hover*.07*slow;
  let shift=0,stretch=1;
  if(animal){
   if(k===1||k===15||k===17||k===34)shift=energy*1.72*beat;
   if(k===14||k===31)stretch+=.045*energy*swim
  }
  if(k===5)size*=1+energy*.068*(Math.max(0,Math.sin(4*f))**6+.55*Math.max(0,Math.sin(4*f-1.11))**9);
  if(k===35||k===23)angle+=.163*energy*slow;
  if(k===0)angle+=.092*energy*slow;
  if(k===12||k===41||k===4)angle*=.45;
  if(k==='rocket'){angle=.582+.061*swim;offset+=1.36*swim;shift=-1.24*swim;size*=.973}
  if(k==='crate'){pose=-.33+.386*slow+.49*hover+.322*pulse;angle=.03*slow}
  if(k==='barrel')angle=-.145+.088*swim;
  if(k==='wind'){pose=Math.min(.59,pose);angle=.31+.117*beat}
  if(k==='lamp')angle=.072*swim;
  if(strong&&special)size*=.96;
  if(requestedAngle!==null)pose=requestedAngle;
  c.save();
  let shadow=c.createRadialGradient(0,0,.001,0,0,1);
  shadow.addColorStop(0,'#3b1b2069');shadow.addColorStop(.57,'#44172235');shadow.addColorStop(1,'#4e1b2100');
  c.translate(51+shift*.6,88+offset*.29);c.scale(31+offset*1.4,5.6+press*2);c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore();
  if(special||hover>.1){
   c.save();c.globalAlpha=special?.86:hover*.35;
   glow(c,51,43,52,'#fffbc5','#ffe89c00');c.restore()
  }
  c.save();c.translate(50+shift,47+offset);c.rotate(angle);c.scale(size/100,size/100);
  if(k==='rocket')flame(c,0,34,.92+hover*.36,f);
  if(k==='lamp')glow(c,0,0,55,'#fff128ee','#ff901b00');
  shape(c,k,0,0,100,pose,0,stretch,poster);
  if(k==='lamp'){
   c.save();c.globalCompositeOperation='screen';c.globalAlpha=.61+.17*swim;
   glow(c,-1,5,31,'#fff68de8','#ff970a00');c.restore()
  }
  if(k==='barrel'){
   let x=18+pose*1.7,y=-36+1.23*slow;
   glow(c,x,y,14,'#fffb95','#ff4f0000');shiny(c,x,y,8+1.5*swim,4.2*f);
   for(let i=0;i<4;i++){let p=(clock*1.61+i*.25)%1;shiny(c,x+Math.cos(i*4.12)*p*13,y-Math.sin(i*3.47+1.57)*p*13,2.4*(1-p),i,'#fff398')}
  }
  if(k==='wind'||k===20)for(let i=0;i<3;i++){
   let u=(clock*.59+i/3)%1;
   bubble(c,19+Math.sin(u*6+i)*3,21-29*u,(1.8-i*.23)*Math.sin(u*Math.PI),.93)
  }
  if((k===1||k===15||k===14)&&energy>.4){
   for(let i=0;i<2;i++){let u=(clock*.73+phase+i*.31)%1;bubble(c,-39+2*Math.sin(u*tau),6-u*39,(3.03-i*.62)*Math.sin(Math.PI*u),Math.min(1,energy*1.2))}
  }
  if(k===4&&energy>.4){
   c.save();c.globalAlpha=Math.min(1,energy)*.71;c.strokeStyle='#f9ffff';c.lineWidth=1.6;
   for(let i=0;i<3;i++){
    let x=-30+21*i;let y=39+Math.sin(clock*3.2+i)*1.61;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y+3,x+15,y);c.stroke()
   }c.restore()
  }
  if((k===12||k===41)&&energy>.28){
   c.save();c.lineWidth=2.3;c.lineCap='round';c.strokeStyle='#fff';
   for(let j=0;j<2;j++){
    const u=(f*.61+j*.5)%1,dx=j*13-13;
    c.globalAlpha=.73*energy*Math.sin(u*Math.PI);c.beginPath();c.moveTo(dx,-21-9*u);c.bezierCurveTo(dx+5,-30-8*u,dx-7,-32-11*u,dx,-39-9*u);c.stroke()
   }c.restore()
  }
  if(special||glitter.has(k)||spin.has(k)||hover>.1){
   let u=(f*.307)%1,blink=hover>.25?.53+.41*swim:Math.max(0,1-Math.abs(u-.40)*8);
   if(blink>.02){
    let x=k==='rocket'?-6:-19,y=k==='rocket'?-20:-17;
    c.save();c.globalAlpha=Math.min(1,blink*energy);c.globalCompositeOperation='screen';
    glow(c,x,y,11,'#fffe90af');shiny(c,x,y,8.35*blink+.7,beat*.69);c.restore()
   }
  }
  c.restore()
 }
 function register(img,n,hero=false){
  const el=img.parentElement,d=img.dataset.object,k=/^\d+$/.test(d)?Number(d):d;
  if(k===undefined)return;
  const special=typeof k==='string';
  load(k);posters.set(k,img);
  let panel=el.querySelector('canvas.parcelArt');
  if(!panel){panel=document.createElement('canvas');panel.className='parcelArt';panel.setAttribute('aria-hidden','true');img.after(panel)}
  const w=hero?302:special?216:186;
  if(panel.width!==w){panel.width=w;panel.height=w}
  const c=panel.getContext('2d');if(!c)return;
  const prev=panel.actor;
  const actor={img,el,panel,c,k,hero,phase:n*.637+(special?.68:k*.31),lit:special||hero||el.matches('button:enabled,.aimTarget,.mark,.lit,.wanted'),
   frozen:el.classList.contains('underIce'),sealed:el.classList.contains('mist'),last:-9,since:prev?.k===k?prev.since:time,
   mouse:prev?.mouse||0,press:0,stamp:null};
  panel.actor=actor;actors.push(actor);
  panel.classList.toggle('covered',actor.sealed);
  if(!actor.sealed)draw(actor,.015,true)
 }
 function draw(a,dt,force=false){
  const {img,c,panel,k,phase,el,hero}=a;
  const over=hover===el&&!a.frozen,down=press===el&&time-downAt<.3;
  const lit=a.lit||el.classList.contains('aimTarget');
  const focus=over||down||a.mouse>.03||a.press>.03;
  const active=focus||hero||lit;
  if(!force){
   if(a.sealed||a.frozen||reduced)return;
   if(!active&&time-a.last<.112)return;
   if(active&&!focus&&!hero&&time-a.last<.021)return
  }
  const inFlight=!load(k).naturalWidth;
  if(inFlight&&!img.naturalWidth)return;
  a.mouse+=(+over-a.mouse)*(1-Math.exp(-dt*17));
  a.press+=(+down-a.press)*(1-Math.exp(-dt*36));
  const e=time-a.since,enter=e<.3?Math.sin(e/.3*Math.PI):0;
  let energy=hero?1:lit?.83:focus?.83:.185;
  if(a.frozen||reduced)energy=0;
  c.setTransform(panel.width*.01,0,0,panel.height*.01,0,0);
  c.clearRect(0,0,100,100);
  paint(c,k,time,phase,energy,a.mouse,a.press,reduced?0:enter,img,hero);
  a.last=time;
  if(!el.classList.contains('animatedIcon'))el.classList.add('animatedIcon')
 }
 function sync(){
  if(reduced)return;
  actors.length=0;
  for(const [j,img] of document.querySelectorAll('#shelves .tile>img[data-object],#hold .tile>img[data-object],#collection img[data-object]').entries()){
   register(img,j,!!img.closest('#collection'))
  }
  // Release decoded frames for previous islands. A transitioning particle can
  // still hold a reference until its natural end.
  if(activeIsland!==island()){
   activeIsland=island();
   const set=new Set(Array.from('ABCDEFGH').map(x=>parcelIndex(x)));
   for(const k of textures.keys())if(typeof k==='number'&&!set.has(k)){textures.delete(k);posters.delete(k)}
  }
 }
 function advance(dt){
  time+=dt;if(reduced)return;
  for(const a of actors)if(!dialog||a.hero)draw(a,dt)
 }
 function snapshot(el,source){
  const into=el.querySelector('.parcelArt'),from=source.querySelector('.parcelArt');
  if(!from||!into)return;
  into.getContext('2d').drawImage(from,0,0);el.classList.add('animatedIcon')
 }
 document.addEventListener('pointerover',e=>{hover=e.target.closest?.('.tile')||null},{passive:true});
 document.addEventListener('pointerout',e=>{if(hover&&!hover.contains(e.relatedTarget))hover=null},{passive:true});
 document.addEventListener('pointerdown',e=>{press=e.target.closest?.('.tile')||null;downAt=time},{passive:true});
 for(const type of ['pointerup','pointercancel'])document.addEventListener(type,e=>{if(e.pointerType!=='mouse')hover=null;press=null},{passive:true});
 return {sync,advance,load,shape,paint,glow,shiny,bubble,snapshot,get count(){return actors.length}}
})();


// Purr. A hierarchy in the original illustrator's 797 × 800 coordinate space.
// Each joint has a separate pivot and spring. Hands reach moving grips on the
// envelope. The face is drawn from curved eyelids, irises, jaw and tongue.
const purr=(()=>{
 let base,canvas,c,mirror,atlas,awake=false,stageW=0,stageH=0,centreX=0,centreY=0;
 let at=0,blinkAt=2.18,blinkStart=-9,earAt=1.48,flick=-9,which=1,hero=false;
 let lastLook=-8,lookX=0,lookY=0,lookNode=null,follow=null,hot=false,stillTime=0;
 let act='',acted=-9,second=-9,petAt=-8,openAt=0,smile=0,catVisible=false;
 const s={},tau=Math.PI*2;
 const path=d=>new Path2D(d);
 function bone(name,target,w,dt,damping=.82){
  let b=s[name]??={x:target,v:0};
  for(let n=Math.ceil(dt*120),i=0;i<n;i++){
   let h=dt/n;b.v+=(w*w*(target-b.x)-2*w*damping*b.v)*h;b.x+=b.v*h
  }
  return b.x
 }
 function local(x,y,r,scaleX=1,scaleY=1){
  c.save();c.translate(x,y);c.rotate(r);c.scale(scaleX,scaleY);c.translate(-x,-y)
 }
 function fill(d,color){c.fillStyle=color;c.fill(typeof d==='string'?path(d):d)}
 function line(d,color,w){
  c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.stroke(typeof d==='string'?path(d):d)
 }
 function oval(x,y,w,h,color,turn=0){
  c.beginPath();c.ellipse(x,y,w,h,turn,0,tau);c.fillStyle=color;c.fill()
 }
 function gradient(x,y,X,Y,...stops){
  let g=c.createLinearGradient(x,y,X,Y);
  stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g
 }
 function glow(x,y,r,col){
  let g=c.createRadialGradient(x,y,.1,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#fff0');oval(x,y,r,r,g)
 }
 function stamp(k){
  let a=atlas[k];c.drawImage(a.image,a.x,a.y)
 }
 function cut(k,d,x,y,w,h){
  const image=document.createElement('canvas');image.width=w;image.height=h;
  const g=image.getContext('2d');g.translate(-x,-y);g.clip(path(d));g.drawImage(base,0,0);
  atlas[k]={image,x,y}
 }
 function texture(){
  atlas={};
  // Woven jersey. The weave is attached to the torso in local space.
  let swatch=document.createElement('canvas');swatch.width=64;swatch.height=64;
  const g=swatch.getContext('2d');let seed=5721;
  for(let i=0;i<64;i++)for(let j=0;j<64;j++){
   seed=seed*16807%2147483647;
   let a=seed%31/120;
   g.fillStyle=(j+i%2)%3?'rgba(246,227,181,'+a+')':'rgba(55,19,6,'+a+')';
   g.fillRect(i,j,1,1)
  }
  atlas.weave=c.createPattern(swatch,'repeat');
  // Separate ears, cap, face, neckerchief halves, sleeves and both paws.
  cut('earL','M66 51H168L184 115Q160 156 152 183Q133 211 125 259H63Z',65,51,148,232);
  cut('earR','M516 144Q521 117 546 83L584 42L689 6L682 266L570 277L535 210Z',475,4,217,272);
  cut('head','M117 289L177 276L219 221Q396 119 498 162L551 188Q588 229 620 243L674 260L693 415L626 413Q597 413 549 439L479 455Q431 484 412 480L329 460Q265 438 242 458L170 461L97 408Z',96,110,599,374);
  cut('hat','M115 267Q129 205 152 183Q160 156 188 117L225 -14H498L544 80L535 95L517 116L514 132Q548 136 544 165L552 188L546 195Q495 158 408 181Q355 192 286 225Q242 245 213 236Q190 270 173 310L109 319Z',104,0,450,322);
  cut('knot','M239 458Q263 441 310 453Q380 472 423 478Q457 447 485 448Q532 425 549 443L547 494L496 503L485 511L420 513L359 509L306 492Q268 469 237 469Z',232,422,320,93);
  cut('silkA','M516 465Q555 414 604 415Q636 409 703 426L704 483L631 481Q595 445 535 472Z',514,402,191,83);
  cut('silkB','M528 476Q549 448 596 464Q641 479 657 528Q612 506 583 513L530 489Z',525,445,138,88);
  cut('armL','M105 618Q88 532 230 465L316 458L293 520L223 536L216 588Q157 544 109 616Z',90,453,230,167);
  cut('armR','M521 482L590 471L707 526L704 626Q666 564 591 588L565 522L498 513Z',494,470,215,160);
  cut('pawL','M88 631Q107 569 161 565Q194 563 215 580C247 586 255 601 247 620Q271 647 244 666Q250 702 222 705L212 716Q203 722 175 716L95 691Z',88,560,178,165);
  cut('pawR','M595 579Q668 556 709 642L698 721L616 728L589 711L586 701Q548 704 549 668Q527 647 551 619Q546 590 595 579Z',526,555,184,177);
  cut('mail','M211 725L219 537Q219 522 232 521L573 501Q590 500 591 518L595 727Q594 742 578 742L229 759Q209 761 211 725Z',206,499,391,265);
  cut('seal','M346 625Q370 565 408 597Q460 568 468 615Q477 647 413 695L397 694Q335 655 346 625Z',338,580,142,120);
  cut('chest','M310 488L374 505L498 490L547 487L602 538L595 714L652 800H142L192 703L202 540L250 488Z',141,480,515,320)
 }
 function eyes(i,gx,gy,blink,joy,wide,light){
  let l=i<0;
  let lidX=l?317:492,lidY=l?307:278;
  c.save();c.translate(lidX,lidY);c.rotate(-.166);
  if(!l)c.scale(.965,.985);
  // Hide the painted eye under the animated fur lid. Its curved outer edge
  // follows the brow; the gaze never exposes the original iris.
  let fur=gradient(-31,-39,18,23,l?'#ea7b20':'#ffb355','#ffc474','#ffdaa0','#fff0d3');
  const cover='M-55 20Q-60 -3 -48 -28C-25 -65 41 -59 53 -12Q57 7 45 32Q0 22 -44 30Z';
  c.save();c.shadowColor='#ffce8ffd';c.shadowBlur=6;fill(cover,fur);c.restore();
  let bottom=25-joy*8,peak=-48-wide*4,level=blink;
  let edge=11+(bottom-11)*level;
  let high=peak+(bottom-peak-joy*26-5)*level;
  let upper='M-45 '+edge+' C-48 '+high+' 36 '+(high-5*joy)+' 45 '+edge;
  const socket=upper+' Q45 '+(bottom+4)+' 39 '+(bottom+5)+' Q7 '+(bottom-7)+' -41 '+(bottom+2)+' Q-45 '+(bottom+4)+' -45 '+edge+'Z';
  if(level<.96){
   c.save();c.clip(path(socket));
   fill(socket,gradient(0,-29,0,24,'#955431','#edcea7','#fff8e4','#fff4d8'));
   const ix=(l?8:-9)+gx,iy=3+gy;
   oval(ix,iy,36.2,40,'#062b34',-.1);
   oval(ix,iy+.2,33.6,38,gradient(ix,iy-29,ix,iy+27,'#021724','#003e50','#008c98','#24e6d9'),-.1);
   for(let j=0;j<21;j++){
    const a=.27+j*.139;
    line('M'+(ix+27*Math.cos(a))+' '+(iy+28*Math.sin(a))+'l'+(5*Math.cos(a))+' '+(7*Math.sin(a)),'#8effec3b',1.72)
   }
   oval(ix,iy-3,24.5+wide*3,29+wide*3,gradient(ix,iy-18,ix,iy+23,'#031521','#031e24','#06393d'),-.07);
   const p=(l?7:-7)-gx*.28;
   oval(ix+p,iy-20,8.35,7.4,'#fffcfa',-.32);
   oval(ix+p-12,iy-12,2.77,2.83,'#fff4c9');
   oval(ix-6,iy+20,7.8,2.5,'#90fff87c');
   if(light>.001){c.globalAlpha=light;glow(ix+5,iy+9,22,'#fff992c0')}
   c.restore()
  }
  let edgeColor=gradient(-42,2,43,0,'#481b0c','#160e0a','#421509');
  line(upper,edgeColor,6.8+1.6*level);
  if(l)line('M-42 '+(edge-13*(1-level))+'q-6 -1 -11 -8',edgeColor,3);
  else line('M42 '+(edge-13*(1-level))+'q6 -1 11 -8',edgeColor,3);
  c.restore()
 }
 function mouth(open,smirk){
  // The upper muzzle is fixed to the nose. Only the jaw, fangs and tongue move.
  const shape='M350 354Q369 382 408 357Q420 353 422 341Q432 363 470 346L483 337Q462 380 453 407Q442 437 407 426Q384 419 350 354Z';
  let b=366+57*open;
  c.save();c.clip(path(shape));fill(shape,gradient(375,367,425,434,'#ffe0ba','#fff3df','#f8dec5'));
  let jaw='M348 354Q372 378 409 355Q423 353 422 339Q438 360 470 346L482 336 C464 '+(352+23*open)+' 460 '+(b+1)+' 427 '+b+' Q391 '+(b+4)+' 348 354Z';
  fill(jaw,gradient(408,352,416,b,'#49100a','#8e231b','#d94730'));
  c.clip(path(jaw));
  if(open>.18){
   oval(424+smirk*4,b-20*open,31,26*open,gradient(421,b-45*open,426,b,'#c4362c','#ff8170','#ffab89'),-.18);
   oval(412,b-22*open,12,4*open,'#ffaaaa69',-.42);
   fill('M382 364Q392 387 395 361Z M449 351Q457 378 462 349Z','#fff2da')
  }
  c.restore();
  if(open>.36)line('M363 368 Q393 '+(b+1)+' 427 '+b+' Q455 '+(b+1)+' 471 353','#c76e462e',3.3);
  line('M356 362Q369 374 397 364Q421 356 422 342Q427 353 445 354Q468 356 478 340','#712619ab',2.4)
 }
 function sparkle(x,y,r,opacity,spin=0){
  if(opacity<.01)return;
  c.save();c.globalAlpha*=opacity;c.translate(x,y);c.rotate(spin);glow(0,0,r*1.41,'#ffe155dc');
  c.scale(r,r);fill('M0 -1Q.1 -.13 .72 0Q.1 .1 0 1Q-.1 .1 -.72 0Q-.1 -.1 0 -1','#fffef4');c.restore()
 }
 const tailArt=new Image();
 // Each pose is shaded on the 3D strand-covered tail, including its silhouette.
 // Play the poses with the current spring velocity and delayed follow-through.
 function tail(phase,wave){
  if(!tailArt.naturalWidth)return;
  const swing=.70*Math.sin(phase*.84-.23)+.14*Math.sin(phase*1.64+.4)+wave*.28;
  let index=Math.min(44,Math.max(0,(swing+1)*22));
  const size=tailArt.naturalWidth/9,h=tailArt.naturalHeight/5;
  let frame=Math.floor(index);
  function pose(n){c.drawImage(tailArt,n%9*size,Math.floor(n/9)*h,size,h,-91,326,400,500)}
  c.save();
  local(240,736,.061*Math.sin(phase*.89-.9)+.083*wave);
  pose(frame);
  if(index>frame&&frame<44){c.globalAlpha=index-frame;pose(frame+1)}
  c.restore();c.restore()
 }
 function arm(l,dx,dy,a,scale){
  // The cuff follows the wrist target. Rotation takes place at the shoulder.
  const shoulder=l?[248,484]:[544,484],wrist=l?[168,597]:[637,595];
  let x=wrist[0],y=wrist[1];
  let tx=407+dx+scale*((x-407)*Math.cos(a)-(y-623)*Math.sin(a));
  let ty=623+dy+scale*((x-407)*Math.sin(a)+(y-623)*Math.cos(a));
  let u=x-shoulder[0],v=y-shoulder[1],U=tx-shoulder[0],V=ty-shoulder[1];
  let angle=.76*(Math.atan2(V,U)-Math.atan2(v,u)),length=(Math.hypot(U,V)+9)/Math.hypot(u,v);
  let bearing=Math.atan2(v,u);
  local(shoulder[0],shoulder[1],angle+bearing,length,1.067);
  c.translate(...shoulder);c.rotate(-bearing);c.translate(-shoulder[0],-shoulder[1]);
  stamp(l?'armL':'armR');c.restore()
 }
 function rig(dt){
  const age=at-acted,hover=hot||hero,fave=at-petAt;
  const good=act==='match'||act==='combo'||act==='win'||act==='pet',wow=act==='boost'||act==='aim';
  const big=act==='win'||act==='combo'||act==='pet';
  const lilt=Math.sin(at*2.15),sway=Math.sin(at*1.34+.21);
  const imp=(p,w)=>Math.exp(-((age-p)**2)/(w*w));
  const happy=good?imp(.345,.336):0,trip=wow?imp(.28,.281):0;
  const nod=act==='take'?imp(.084,.093):0;
  let cueX=lookX,cueY=lookY;
  if(follow&&at-follow.when<follow.duration){
   let u=Math.min(1,(at-follow.when)/follow.duration);
   cueX=follow.x1+(follow.x2-follow.x1)*u;
   cueY=follow.y1+(follow.y2-follow.y1)*u-55*Math.sin(u*Math.PI)
  }else if(at-lastLook>2.65){
   let dir=(Math.floor(at/3.15)+1)%4;
   cueX=centreX+(dir===0?-95:dir===1?20:340);
   cueY=centreY+(dir===1?12:dir===2?-157:196)
  }
  let vx=(cueX-centreX),vy=(cueY-centreY),l=Math.hypot(vx,vy);
  let ax=hover?0:vx/(l+65),ay=hover?0:vy/(l+105);
  if(hero){ax*=.25;ay*=.25}
  let lean=bone('lean',ax*13+sway*3,9,dt),bounce=bone('hop',nod*9-19*happy-17*trip-(big?happy*18:0)+lilt*3,17,dt,.59);
  let neck=bone('neck',.036*sway+.059*ax+.038*ay-.067*happy+.061*trip+(hover?.049:0),11,dt,.8);
  let nodY=bone('nod',13*nod+12*ay-15*trip-9*happy,18,dt,.63);
  let ears=bone('ears',happy*.85+trip*.8+.17*Math.sin(at*3.3),16,dt,.56);
  let headScale=bone('headSize',1+(hover?.031:0)+.017*trip+.009*lilt,12,dt);
  let cap=bone('capTilt',-neck*.23+nodY*.0019+.022*Math.sin(at*2.2),11.5,dt,.53);
  let capY=bone('capLag',-nodY*.37-happy*3.4,12,dt,.49);
  let mailY=bone('letter',6*lilt-26*happy-(big?10*happy:0)+nod*10-trip*14-(hover?10:0),14,dt,.72);
  let mailX=bone('wrist',-lean*.41-sway*3,12,dt);
  let mailTilt=bone('mailTilt',-.020*sway-.027*ax+.066*happy-.023*trip,11,dt);
  let ms=bone('mailSize',1+happy*.035+trip*.012,16,dt);
  let gx=bone('gx',ax*10.4,27,dt),gy=bone('gy',ay*8.4-1.6*trip,27,dt);
  let mouthOpen=bone('jaw',Math.min(1,.34+.074*lilt+.36*Number(hover)+.62*happy+.63*trip+.18*nod+.31*Math.max(0,Math.sin(.84*at+.65))),21,dt);
  if(at>earAt){flick=at;earAt=at+2.7+Math.random()*2.9;which*=-1}
  if(at>blinkAt){blinkStart=at;blinkAt=at+2.14+Math.random()*3.24}
  let t=at-blinkStart;
  let blink=t<.21?Math.sin(Math.PI*Math.min(1,t/.21))**1.15:0;
  if(t>.077&&t<.14)blink=1;
  let joy=bone('squint',good&&age<.52?Math.min(1.13,imp(.29,.215)*1.51):0,28,dt);
  let wink=act==='pet'||act==='hello'?Math.max(0,Math.min(1,(imp(.406,.163)-.19)*1.45)):0;
  let twitch=(at-flick<.5?Math.sin((at-flick)*22)*Math.exp(-(at-flick)*5):0);
  c.clearRect(-180,-190,1210,1280);
  c.save();c.translate(lean,bounce);local(399,803,lean*.0016,1+.005*lilt,1-.009*lilt);
  tail(at*2.21,trip-happy);
  // Shirt has a continuous extension so jumping cannot expose an empty cut.
  let torso=path('M246 472Q385 453 560 483Q600 594 592 697L646 861L672 935H130L197 692Q189 503 246 472Z');
  c.save();c.clip(torso);fill(torso,gradient(158,0,644,0,'#8e624e','#ffeccb','#fff7de','#ffebcb','#b77944'));
  for(let n=0;n<8;n++)line('M136 '+(459+63*n)+'q246 84 515 -1',gradient(159,0,642,0,'#003b4e','#066479','#13889b','#047388','#053f47'),32);
  fill(torso,gradient(0,464,0,783,'#54130c4f','#804b1e19','#2d140a37','#ffecb500'));
  c.globalCompositeOperation='overlay';fill(torso,atlas.weave);c.restore();
  oval(184,606,58,58,'#b44b0c');oval(626,602,56,55,'#ac540f');
  arm(true,mailX,mailY,mailTilt,ms);arm(false,mailX,mailY,mailTilt,ms);
  fill('M242 454Q326 394 549 422L583 475L410 507L269 474Z',gradient(300,441,310,496,'#9b2516','#c70c0e','#781009'));
  let flap=bone('flap',.109*Math.sin(at*3.14)+.13*happy-.145*trip,11,dt,.54);
  local(534,464,flap);stamp('silkA');c.restore();
  local(536,467,flap*.67+.078*Math.sin(at*3.14-.7));stamp('silkB');c.restore();
  // Neck -> skull -> ears, muzzle, eyes and captain's hat.
  c.save();c.translate(lean*.22,nodY);
  local(402,449,neck,headScale,headScale);
  for(const k of [-1,1]){
   const left=k<0,angle=k*(.104*ears+.04*Math.sin(at*2.22+k)+(k===which?twitch*.257:0));
   let pivot=left?[175,237]:[553,200];
   local(...pivot,angle);
   if(left)fill('M137 153Q168 92 218 123L169 263L124 221Z',gradient(144,132,195,169,'#ffb541','#d96316','#93310c'));
   else fill('M492 129L569 74L603 186L565 243L528 202Z',gradient(521,97,568,179,'#fff291','#fd9c30','#d65d13'));
   stamp(left?'earL':'earR');c.restore()
  }
  fill('M163 310Q216 164 389 120Q518 99 560 220L550 277L191 358Z','#e47117');
  stamp('head');
  for(const side of [-1,1]){
   eyes(side,gx,gy,Math.min(1,Math.max(blink,joy,side>0?wink:0)),Math.max(joy,wink),trip,happy+trip)
  }
  mouth(Math.min(1,mouthOpen),happy);
  if(happy>.03){
   c.save();c.globalAlpha=happy*.54;glow(251,364,63,'#ff4b3b');glow(554,321,57,'#ff6458');c.restore()
  }
  // The brim settles a fraction after the head. Shadow hidden below the seam.
  c.save();c.translate(0,capY);local(395,166,cap);
  fill('M440 111Q458 41 504 57Q553 90 540 125L524 136L441 127Z',gradient(441,102,546,85,'#0e122c','#27233e','#352636'));
  stamp('hat');
  let glint=(at%5.1)/5.1;
  sparkle(378,39,29,Math.max(0,1-Math.abs(glint-.16)*35),at);
  c.restore();c.restore();c.restore();c.restore();
  stamp('knot');
  c.save();c.translate(mailX,mailY);local(407,623,mailTilt,ms,ms);
  c.save();c.shadowColor='#38140599';c.shadowOffsetY=6;c.shadowBlur=6;
  fill('M231 541L565 511Q587 516 588 533L590 735L226 757Z','#cf985b');c.restore();
  // A paper backing covers the inner edge under the gripping paws.
  fill('M229 550L569 526L594 709L223 736Z','#fbd8aa');
  stamp('mail');
  let squeeze=2*Math.sin(at*3.8)+6*happy;
  for(let k of [-1,1]){
   c.save();c.translate(-k*squeeze,0);local(k<0?166:632,629,k*.012*lilt-.23*mailTilt);stamp(k<0?'pawL':'pawR');c.restore();c.restore()
  }
  if(happy>.01||trip>.01){
   let beat=1+.14*happy+.08*trip;
   local(406,638,.016*sway,beat,beat);stamp('seal');c.restore();
   sparkle(433,610,37,.9*happy+trip,at)
  }
  c.restore();c.restore();c.restore();c.restore();
  if((good||wow)&&age<1.02){
   const amount=big?4:3;
   for(let i=0;i<amount;i++){
    let u=(age-i*.072)/.73;if(u<0||u>1)continue;
    let x=(i%2?640:158)+(i%2?1:-1)*88*u,y=229+32*i-178*u;
    const power=Math.sin(Math.PI*u);
    if(act==='pet'||(good&&i===1)){
     c.save();c.translate(x,y);c.rotate((i%2?1:-1)*.23);c.scale(power,power);glow(0,0,59,'#ff9189bd');
     fill('M0 26C-65 -12 -15 -43 0 -16C19 -43 58 -8 0 26',gradient(0,-23,0,26,'#ff9586','#ff244a','#c90729'));
     line('M0 26C-65 -12 -15 -43 0 -16C19 -43 58 -8 0 26','#fff4be',4);
     oval(-13,-12,6,3,'#fff');c.restore()
    }else sparkle(x,y,25+12*i,power,at*.9)
   }
  }
 }
 function resize(){
  if(!awake)return;
  let w=base.offsetWidth,h=base.offsetHeight;if(!w||!h)return;
  let ratio=Math.min(1.02,Math.max(.35,w*Math.max(1.58,devicePixelRatio)/797));
  if(hero)ratio=1.04;
  const left=base.offsetLeft-w*126/797,top=base.offsetTop-h*131/800;
  canvas.style.cssText='left:'+left+'px;top:'+top+'px;width:'+w*1048/797+'px;height:'+h*1020/800+'px';
  canvas.width=Math.round(1048*ratio);canvas.height=Math.round(1020*ratio);
  c.setTransform(ratio,0,0,ratio,126*ratio,131*ratio);c.imageSmoothingQuality='high';
  const box=base.getBoundingClientRect();centreX=box.x+.51*box.width;centreY=box.y+.38*box.height;
  rig(0)
 }
 function init(){
  if(awake)return;
  base=$('captain').querySelector('img');if(!base?.naturalWidth)return;
  canvas=document.createElement('canvas');canvas.id='puppet';canvas.setAttribute('aria-hidden','true');
  c=canvas.getContext('2d');if(!c)return;
  texture();base.after(canvas);awake=true;
  tailArt.onload=()=>{if(awake)rig(0)};
  tailArt.src=assetURL('fur.webp');
  base.style.animation='none';base.style.opacity='0';resize();
  lookX=innerWidth*.7;lookY=innerHeight*.46;lastLook=at;
  if(!reduced){act='hello';acted=at+.4}
  for(const name of ['pointermove','pointerdown','focusin'])document.addEventListener(name,e=>{
   if(e.target?.closest?.('#captain'))hot=true;
   else if(e.type==='pointermove'||e.type==='pointerdown')hot=false;
   if(e.type==='focusin'&&e.target?.getBoundingClientRect){
    const box=e.target.getBoundingClientRect();look(box.left+box.width*.5,box.top+box.height*.5)
   }else if(Number.isFinite(e.clientX))look(e.clientX,e.clientY)
  },{passive:true});
  document.addEventListener('pointerleave',()=>hot=false);
  document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')hot=false},{passive:true});
  window.addEventListener('resize',resize)
 }
 function look(x,y){lookX=x;lookY=y;lastLook=at}
 function feel(name,from,to){
  if(reduced||!awake)return;
  if(name==='pet')petAt=at;
  if(from){
   const xy=a=>[a.left+a.width*.5,a.top+a.height*.5];
   look(...xy(from));
   if(to){
    const [x2,y2]=xy(to);
    follow={when:at,duration:name==='boost'?.48:.29,x1:lookX,y1:lookY,x2,y2};look(x2,y2)
   }
  }
  if(name==='take'&&['boost','match','combo','win'].includes(act)&&at-acted<.36)return;
  act=name;acted=at;flick=at;which*=-1;earAt=at+2
 }
 function modal(){
  mirror=null;
  const m=$('modal').querySelector('.crewline img,.purrPortrait img');
  if(!m||!awake)return;
  mirror=document.createElement('canvas');mirror.width=504;mirror.height=512;mirror.setAttribute('aria-hidden','true');
  m.replaceWith(mirror);mirror.className='purrMirror';feel('pet');drawMirror()
 }
 function drawMirror(){
  if(!mirror)return;
  let g=mirror.getContext('2d');g.clearRect(0,0,504,512);
  g.drawImage(canvas,0,0,canvas.width,canvas.height,-67,-18,622,605)
 }
 function update(dt){
  if(!awake||reduced||dialog&&!mirror?.isConnected&&!hero)return;
  at+=dt;rig(dt);if(mirror?.isConnected)drawMirror()
 }
 return {init,feel,look,resize,modal,update,get ready(){return awake},portrait(on){hero=on;resize()}}
})();


// The gate occupies its own berth. Its image is independent of every touch target.
const chainKit=(()=>{
 const art={},twopi=2*Math.PI;
 let live=null,clock=0,request=-12,first=-12;
 const {abs,sin,cos,min,max,PI}=Math;
 const sat=v=>min(1,max(0,v)),smooth=v=>sat(v)**2*(3-2*sat(v));
 function get(name){
  if(art[name])return art[name];
  const img=art[name]=new Image();
  img.onload=()=>{if(live)draw(live)};
  img.src=assetURL(name);
  return img
 }
 function prepare(){
  for(const key of ['pair','Bollard','open','Charm'])get('lock-'+key+'.webp')
 }
 function mount(row,b,s){
  prepare();
  const gate=s.gate,k=parcelIndex(gate.key),n=s.rows[gate.lane].length;
  const held=s.tray.includes(gate.key);
  row.style.setProperty('--berths',n);
  row.querySelector('.beforeLatch')?.classList.remove('beforeLatch');
  row.children[Math.ceil(n/2)-1].classList.add('beforeLatch');
  const label=hazardTip(s,config());
  b.setAttribute('role','img');b.setAttribute('aria-label',label);
  b.classList.add('brassBarrier');
  b.innerHTML='<canvas aria-hidden="true" class="seaLock"></canvas><div class="keyLock" aria-hidden="true"><img src="'+assetURL('i'+k+'.webp')+'" alt=""></div>';
  if(held&&(!live?.held||live.k!==k))first=clock;
  if(!held)first=-12;
  const cv=b.firstChild;
  const a={row,b,n,k,held,cv,c:cv.getContext('2d'),symbol:get('i'+k+'.webp'),last:-9};
  live=a;size()
 }
 function sync(){
  if(!live?.b.isConnected)live=null;
  if(live){
   const el=$('world');
   if(!el.style.getPropertyValue('--charm'))el.style.setProperty('--charm','url("'+assetURL('lock-Charm.webp')+'")');
   if(live.held){
    const j=state().tray.indexOf(state().gate.key),item=$('hold').children[j]?.firstElementChild;
    item?.classList.add('keptKey')
   }
  }else if(run().id===7)prepare()
 }
 function size(){
  if(!live?.b.isConnected)return;
  const a=live,b=a.b.getBoundingClientRect();
  if(!b.height||!b.width)return;
  const pix=min(3,max(1.65,devicePixelRatio||1));
  a.w=b.width/b.height;
  a.x=a.w*.5+(a.n%2? a.row.firstElementChild.offsetWidth*.5/b.height:0);
  a.cv.width=Math.ceil(b.width*pix);a.cv.height=Math.ceil(b.height*1.6*pix);
  a.b.lastChild.style.left=(100*a.x/a.w)+'%';
  draw(a)
 }
 function ready(a){
  return a.symbol.naturalWidth&&art['lock-open.webp'].naturalWidth&&art['lock-pair.webp'].naturalWidth&&art['lock-Bollard.webp'].naturalWidth
 }
 function draw(a){
  if(!a.c||!a.w||!ready(a))return;
  a.b.classList.add('latched');
  const c=a.c,px=a.cv.width/a.w,py=a.cv.height/1.6;
  c.setTransform(px,0,0,py,0,py*.30);c.clearRect(0,-.31,a.w,1.63);
  pose(c,a,-1,false);a.last=clock
 }
 function bead(c,x,y,rad,t){
  badges.glow(c,x,y,.164,'#49ffeeab','#0c9eb400');
  const g=c.createRadialGradient(x-.02,y-.023,.004,x,y,rad);
  g.addColorStop(0,'#ffffff');g.addColorStop(.31,'#9bffef');g.addColorStop(.79,'#05dfbc');g.addColorStop(1,'#009283');
  c.beginPath();c.arc(x,y,rad,0,twopi);c.fillStyle=g;c.fill();
  if(t>0&&t<.45)badges.shiny(c,x,y,.145*sin(t/.45*PI),t*2.7,'#fffada')
 }
 function runChain(c,x0,x1,y0,y1,dip,delta,retract,fall){
  const chain=art['lock-pair.webp'],len=x1-x0;
  const pieces=max(2,Math.round(abs(len)/.495));
  const xy=u=>({
   x:x0+len*(1-retract)*u,
   y:y0+(y1-y0)*u+4*u*(1-u)*dip+sin(2*PI*u)*delta+u*u*fall
  });
  // Reel in whole links. Crop at the fixed pin, never squash the steel.
  const steps=pieces*4,arc=[{...xy(0),d:0}];
  for(let i=1;i<=steps;i++){
   const p=arc[i-1],q=xy(i/steps);
   arc.push({...q,d:p.d+Math.hypot(q.x-p.x,q.y-p.y)})
  }
  const total=arc[steps].d;
  const pitch=retract>0?Math.hypot(len,.35)/pieces:total/pieces;
  let j=steps;
  let q=arc[j];
  for(let k=1;k<=pieces+1;k++){
   const d=max(0,total-k*pitch);
   while(j>1&&arc[j-1].d>d)j--;
   const a=arc[j-1],b=arc[j],t=(d-a.d)/max(.0001,b.d-a.d);
   const p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
   const w=Math.hypot(q.x-p.x,q.y-p.y),u=min(1,w/pitch);
   if(u>.02){
    c.save();c.translate(p.x,p.y);c.rotate(Math.atan2(q.y-p.y,q.x-p.x));
    if(q.x-p.x<0)c.scale(1,-1);
    c.drawImage(chain,chain.naturalWidth*(1-u),0,chain.naturalWidth*u,chain.naturalHeight,-.012,-.15,w+.024,.30);c.restore()
   }
   if(!d)break;
   q=p
  }
 }
 function pose(c,a,elapsed,blast){
  const opened=elapsed>=0,still=reduced?0:clock;
  const shake=still-request,glow=still-first;
  const knock=!reduced&&!opened&&shake>0&&shake<.72?Math.exp(-shake*6)*sin(30*shake):0;
  const bump=!reduced&&!opened&&glow>0&&glow<.54?Math.exp(-glow*6)*sin(18*glow):0;
  const idle=reduced?0:sin(still*2.01);
  const t=max(0,elapsed),lift=smooth(t/.215);
  const drop=sat((t-.302)/.443),r=smooth((t-(blast?.055:.13))/.366);
  const x=a.x+.074*knock,y=.448+.013*idle+.029*knock-.038*bump;
  const pin=art['lock-Bollard.webp'];
  for(const sign of [-1,1]){
   const u=sat((t-(blast?.054:.126))/.416);
   const anchor=sign===1?a.w-.163:.163;
   const near=x+.358*sign;
   c.save();
   c.globalAlpha*=1-smooth((u-.39)/.56);
   const sink=sin(PI*u)*(.32+.45*u);
   runChain(c,anchor,near,.558,y+.217,.148+.034*idle+knock*.148-.076*lift,.008*idle+.057*knock,r,sink);
   c.restore();
   c.save();c.translate(anchor,.558);c.rotate(.097*knock-sign*r*3.1);
   c.globalAlpha*=1-smooth((u-.56)/.44);const d=.341*(1-u**6);
   if(d>.001)c.drawImage(pin,-d*.5,-d*.5,d,d);c.restore()
  }
  c.save();
  const fly=drop*drop*1.26-.206*sin(PI*drop);
  c.translate(x+(blast?.32:-.143)*drop,y+fly-.105*lift);
  c.rotate(.013*idle-.127*knock+.102*bump-lift*.087+drop*drop*(blast?1.32:-.82));
  let scale=1+bump*.121+.114*lift+.06*sin(PI*lift)-.324*drop*drop;
  c.scale(scale,scale);c.globalAlpha*=1-smooth((drop-.28)/.72);
  const lock=art['lock-open.webp'],sw=lock.naturalHeight,frame=Math.round(16*sat(t/.26));
  const size=1.61;
  if(opened)badges.glow(c,0,.098,1.09,'#fff298ef','#e5801600');
  c.drawImage(lock,sw*frame,0,sw,sw,-size*.5,-size*.5,size,size);
  const center=.316;
  const icon=.581*(1+.051*bump-.054*lift);
  c.drawImage(a.symbol,-icon*.5,center-icon*.5,icon,icon);
  if(a.held||opened)bead(c,-.341,center,.059,opened?t:reduced?-1:glow);
  if(opened)bead(c,.341,center,.059,t);
  const glint=(still+.6)%3.27;
  if(!reduced&&!opened&&glint<.61){
   let u=glint/.61;
   badges.shiny(c,-.247+u*.14,-.207-.182*sin(.5*PI*u),.094*sin(u*PI),u*1.54)
  }
  c.restore()
 }
 function tap(){
  if(!live)return;
  request=clock;
  for(const el of document.querySelectorAll('.keyItem,.keptKey')){
   animate(el.querySelector('.parcelArt')||el.firstElementChild,[{transform:'scale(1)'},{transform:'scale(1.17) rotate(7deg)'},{transform:'scale(.98) rotate(-5deg)'},{transform:'none'}],519)
  }
  if(!reduced)purr.feel('aim',live.b.getBoundingClientRect());
  sounds.play('land',0,.28,-.04,1.21)
 }
 function release(){
  if(!live?.b.isConnected||!ready(live))return;
  const a=live,b=a.b.getBoundingClientRect(),d=b.height;
  const x=b.left+a.x*d,y=b.top+.61*d;
  return {x,y,r:d*.94,left:x-.47*d,top:y-.47*d,width:d*.94,height:d*.94,w:d*.94,
   draw(c,t,blast){
    c.save();c.translate(b.left,b.top);c.scale(d,d);pose(c,a,t,blast);c.restore()
   }}
 }
 function advance(dt){
  clock+=dt;
  if(!live||dialog||reduced||!live.b.isConnected)return;
  const fast=clock-request<.75||clock-first<.64;
  if(clock-live.last>(fast?.012:.052))draw(live)
 }
 return {mount,advance,release,sync,size,tap,get loaded(){return !!(live&&ready(live))}}
})();


// Effects are read-only snapshots. The actual row and its next input update immediately.
const effects=(()=>{
 let surface,g,dpr=1,calls=[],particles=[],sparkTargets=[],prev=null,w=0,h=0,stamp=0;
 const {glow,shiny,bubble,shape}=badges;
 const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos,cap=v=>Math.min(1,Math.max(0,v)),mix=(a,b,t)=>a+(b-a)*t;
 const ease=v=>1-(1-cap(v))**3,smooth=v=>cap(v)**2*(3-2*cap(v));
 const point=el=>{
  const b=el.getBoundingClientRect();return {x:b.x+b.width*.5,y:b.y+b.height*.5,r:b.height,w:b.width,left:b.left,top:b.top,width:b.width,height:b.height}
 };
 const arc=(a,b,t,v=0,u=0)=>({x:mix(a.x,b.x,t)+u*4*t*(1-t),y:mix(a.y,b.y,t)-v*4*t*(1-t)});
 function ensure(){
  if(!surface){
   surface=document.createElement('canvas');surface.id='parcelFx';surface.setAttribute('aria-hidden','true');
   document.body.insertBefore(surface,$('veil'));g=surface.getContext('2d')
  }
  if(w!==innerWidth||h!==innerHeight){
   w=innerWidth;h=innerHeight;dpr=Math.max(.85,Math.min(devicePixelRatio||1,2,Math.sqrt(2350000/(w*h))));
   surface.width=Math.round(w*dpr);surface.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0)
  }
 }
 function paint(r,c){g.fillStyle=c;g.fill(r)}
 function disk(x,y,s,c){g.beginPath();g.arc(x,y,Math.max(.0001,s),0,tau);g.fillStyle=c;g.fill()}
 function rim(x,y,s,width,color,a=0,b=tau){
  g.beginPath();g.arc(x,y,Math.max(.01,s),a,b);g.lineCap='round';g.lineWidth=Math.max(.01,width);g.strokeStyle=color;g.stroke()
 }
 function local(x,y,r=0,s=1){
  g.save();g.translate(x,y);g.rotate(r);g.scale(s,s)
 }
 function hatch(x,y,d,s,color='#fff9bb'){
  local(x,y,d,s);g.fillStyle=color;
  g.beginPath();g.roundRect(-.46,-.136,.92,.272,.091);g.roundRect(-.136,-.46,.272,.92,.091);g.fill();g.restore()
 }
 function sun(x,y,r,t,colour,count=14){
  local(x,y,t*.58,r);
  const c=g.createRadialGradient(0,0,.03,0,0,1);c.addColorStop(0,colour);c.addColorStop(1,'#ffb13400');
  g.fillStyle=c;g.beginPath();
  for(let i=0;i<count;i++){
   let a=tau*i/count,b=a+.118;
   g.moveTo(0,0);g.lineTo(cos(a),sin(a));g.lineTo(cos(b),sin(b));g.closePath()
  }
  g.fill();g.restore()
 }
 function burst(a,t,r,c1='#ffd642',c2='#fff9da'){
  if(t<0||t>=1)return;
  let u=ease(t),v=sin(pi*t)**.66;
  g.save();g.globalAlpha*=v*(1-t*.53);
  glow(g,a.x,a.y,r*(.66+.6*u),c1,'#ff812200');
  sun(a.x,a.y,r*(.64+.65*u),t,c2,13);
  rim(a.x,a.y,r*(.23+.72*u),r*.041*(1-t),c2);
  for(let j=0;j<4;j++)rim(a.x,a.y,r*(.23+.81*u),r*.016*(1-t),c1,1.57*j+t,1.57*j+.83+t);
  shiny(g,a.x,a.y,r*.61*(1-t),.53*t,'#ffffe8');g.restore()
 }
 function streak(fn,t,tail,r,palette){
  if(t<=0||t>1+tail)return;
  g.save();g.lineCap='round';g.lineJoin='round';
  for(let k=0;k<palette.length;k++){
   let c=palette[k];
   let f=fn(Math.max(0,t-tail));
   for(let j=1;j<=16;j++){
    const u=j/16,v=t-tail*(1-u),b=fn(cap(v));
    if(v>0&&v<=1.03){
     g.beginPath();g.moveTo(f.x,f.y);g.lineTo(b.x,b.y);
     g.lineWidth=Math.max(.25,r*(1-.38*k)*(.12+.88*u));
     g.strokeStyle=c;g.stroke()
    }
    f=b
   }
  }
  g.restore()
 }
 const fire=['#ff68115c','#ffc322','#ffffc0'],aqua=['#00fff452','#18cfee','#ebffff'],sunbeam=['#ffaa1740','#ffe273ce','#fffee1'];
 function add(duration,fn){
  if(reduced)return;
  ensure();calls.push({age:0,duration,fn});
  if(calls.length>40)calls.shift()
 }
 function moveArc(a,b,from,duration,size,kind,curvex=0,curvey=.56){
  const route=t=>arc(a,b,t,curvey*size,curvex*size);
  add(from+duration*1.35,t=>{
   let f=(t-from)/duration;if(f<=0)return;
   streak(route,f,.31,size*.125,sunbeam);
   if(f>1)return;
   let p=route(f);shape(g,kind,p.x,p.y,size*(.58+.1*sin(f*pi))*(1-.3*f),sin(f*tau),-.36*sin(pi*f));
   glow(g,p.x-size*.11,p.y-size*.105,size*.29,'#fff78d9b')
  })
 }
 function sprinkle(a,kind,n,delay=0,power=1){
  if(reduced)return;
  ensure();
  for(let j=0;j<n;j++){
   const q=Math.random(),z=Math.random(),v=Math.random(),d=a.r,theta=tau*(j+.45)/n-.72+q*.5;
   const blast=kind==='spark'||kind==='ash',lift=kind==='fog'||kind==='air',hard=kind==='ice'||kind==='wood';
   const speed=(.82+2*v)*power;
   let dx=cos(theta)*speed,dy=sin(theta)*speed;
   let size=(.028+.058*q)*(blast?1.06:hard?2.45:lift?2.07:1.04);
   if(hard)dy-=1.46;
   if(lift){dy=-1.05-z*1.63;dx*=.63}
   particles.push({x:a.x,y:a.y,r:d,dx:dx*d,dy:dy*d,spin:(q*2-1)*11,size:size*d,theta,kind,q,z,v,
    grav:(hard?9.2:lift?-.41:blast?3.5:1.7)*d,age:-delay-.06*q,life:(hard?.63:lift?.64:blast?.34:.42)+z*.26})
  }
  if(particles.length>185)particles.splice(0,particles.length-185)
 }
 function drawChip(o,t){
  const {kind,q,z,size,age,spin}=o;
  let u=age*(1-.28*t),x=o.x+o.dx*u,y=o.y+o.dy*u+.5*o.grav*age*age,d=size*(1-t**3);
  if(d<.1)return;
  g.save();g.globalAlpha*=1-smooth((t-.53)/.47);
  if(kind==='ash'){
   glow(g,x,y,d*3.1,'#ffaf4677');disk(x,y,d*.48,'#fff9b4')
  }else if(kind==='spark'){
   g.translate(x,y);g.rotate(Math.atan2(o.dy+o.grav*age,o.dx));g.scale(1.63,.37);
   disk(0,0,d,q>.44?'#ffe853':'#fff9ec')
  }else if(kind==='star'){
   if(q>.65)glow(g,x,y,d*2.7,'#ffeb6799');
   shiny(g,x,y,d*(.63+sin(t*pi)),age*spin,q>.39?'#fffbd9':'#ffce38')
  }else if(kind==='air'){
   bubble(g,x,y,d,.96)
  }else if(kind==='fog'){
   g.globalAlpha*=.78*(1-t);
   glow(g,x,y,d*(1.73+1.9*t),'#efffff','#d9faff00')
  }else{
   g.translate(x,y);g.rotate(o.theta+age*spin);g.scale(d*(.42+.58*Math.abs(cos(t*4.8+q))),d);
   if(kind==='ice'){
    let f=new Path2D('M-.56 -.69L.155 -1L.76 .38L.25 .96L-.37 .42Z');
    let grad=g.createLinearGradient(-.55,-.4,.42,.71);grad.addColorStop(0,'#2daaff');grad.addColorStop(.51,'#92ffff');grad.addColorStop(1,'#0f7adb');
    paint(f,grad);g.lineWidth=.066;g.strokeStyle='#eaffff';g.stroke(f);
    paint(new Path2D('M-.52 -.67L.135 -.95L.119 .182Z'),'#faffffca');
    paint(new Path2D('M.13 .171L.76 .38L.25 .96Z'),'#318efa')
   }else{
    g.fillStyle=q>.43?'#d04424':'#ffab2d';g.beginPath();g.roundRect(-.321,-.78,.642,1.562,.148);g.fill();g.fillStyle='#ffdc78';g.fillRect(-.308,-.77,.172,1.474)
   }
  }
  g.restore()
 }
 function contact(a,delay=0,kind='star',n=8){
  sprinkle(a,kind,n,delay,.82);add(delay+.35,t=>burst(a,(t-delay)/.35,a.r*.68))
 }
 function racket(a,b,id,kind){
  const d=a.r,f=id?-.45:1.02,off=id?.17:-.72;
  const span=.36+.065*id,start=.065+.03*id,hit=span+start;
  const route=t=>arc(a,b,t,f*d,d*(Math.abs(a.x-b.x)<d?.61:off*.46));
  add(hit+.22,t=>{
   let u=(t-start)/span;
   if(u<0)return;
   const p=route(cap(u)),q=route(Math.max(0,u-.012));
   streak(route,u,.42,d*(id?.218:.277),fire);
   if(u<=1){
    const ang=Math.atan2(p.y-q.y,p.x-q.x)+pi/2;
    local(p.x,p.y,ang,d*(.752+.226*sin(pi*u)-.206*id));
    glow(g,0,.415,.491,'#ffcc39e0','#ff6f1600');
    shape(g,'rocket',0,0,1.07,sin(8*u));g.restore()
   }
  });
  // Echo the two real target symbols briefly even if the tide reorders the board.
  add(hit+.17,t=>{
   let m=cap((t-hit)/.156);
   g.globalAlpha=1-m;
   const size=d*(.87+.081*sin(t*12));
   disk(b.x,b.y,size*.48,'#0f6264dd');rim(b.x,b.y,size*.47,d*.038,'#fffbd8');
   shape(g,kind,b.x,b.y,size*(.856+.24*m),.32*sin(t*8),m*.76);
  });
  contact(b,hit,'star',10)
 }
 function launch(a,old,aim){
  const at=([i,j])=>point($('shelves').children[i].children[j]);
  const hits=[at([aim.i,aim.j]),aim.other?at(aim.other):point($('hold').children[old.tray.indexOf(aim.item)])];
  const k=parcelIndex(aim.item),end=point($('progress').querySelector('img'));
  const cross={x:(hits[0].x+hits[1].x)*.5,y:Math.min(hits[0].y,hits[1].y)-a.r*.201,r:a.r};
  add(.242,t=>{
   let u=t/.242;
   glow(g,a.x,a.y,a.r*(.62+u*.573),'#ffdf67b8');
   if(t<.106)shape(g,'rocket',a.x,a.y+t*a.r*.6,a.r*(1.06-u),.5,.57);
   burst(a,u,a.r*.762)
  });
  sprinkle(a,'ash',14,.071);
  hits.forEach((v,j)=>{
   racket(a,v,j,k);
   moveArc(v,cross,.42+.09*j,.23-.088*j,a.r,k,j?-.36:.24,.27)
  });
  contact(cross,.65,'star',10);moveArc(cross,end,.638,.309,a.r*1.281,parcelIndex('H'),.46,.5);
  contact({...end,r:a.r*.64},.927,'star',6)
 }
 function explode(a,target){
  const d=a.r;
  add(.775,t=>{
   if(t<.219){
    let u=t/.219;
    let y=a.y-d*.34*sin(u*pi);glow(g,a.x,y,d*.911,'#ffbf5194');
    shape(g,'barrel',a.x,y,d*(.923+.34*sin(u*pi)),u*1.43-.78,-.32+u*.66);
    shiny(g,a.x+d*.23,y-d*.392,d*.179,19*t);
    return
   }
   const u=(t-.219)/.556,v=ease(u);
   g.globalAlpha=1-smooth((u-.39)/.61);
   const cx=mix(a.x,target.x,v*.32),cy=mix(a.y,target.y,v*.39),r=d*(.54+v*.913);
   for(let i=0;i<9;i++){
    let q=tau*i/9,dx=cos(q)*r*.58,dy=sin(q)*r*.43;
    glow(g,cx+dx,cy+dy,r*.514,'#fff5b4','#ff512000');
    disk(cx+dx*.9,cy+dy*.9,r*.286,i%2?'#ff8b21ad':'#ffca44ab')
   }
   burst({x:cx,y:cy},u,r,'#ffab23','#fffacc');
   for(let j=0;j<3;j++){
    let m=cap((t-.204-j*.043)/.145),end=arc(a,target,m,-d*.05,j===0?0:(j===1?-.53:.51)*d);
    if(m>0&&m<1){glow(g,end.x,end.y,d*.526,'#ffde49');shiny(g,end.x,end.y,d*.177,m)}
   }
  });
  sprinkle(a,'spark',24,.203,2.7);sprinkle(a,'wood',9,.211,1.02);sprinkle(a,'ash',18,.203,1.74)
 }
 function lantern(a,clouds){
  const d=a.r,base={x:a.x+d*.17,y:a.y-d*.57,r:d};
  add(.92,t=>{
   let u=ease(t/.245),brightness=sin(pi*cap(t/.893)),x=mix(a.x,base.x,u),y=mix(a.y,base.y,u);
   g.globalAlpha=1-smooth((t-.496)/.32);
   sun(x,y,d*(.871+brightness*1.98),t,'#fff6aca6',19);
   glow(g,x,y,d*(.75+brightness*.83),'#ffe44fe6');
   shape(g,'lamp',x,y,d*(.93+.33*u),sin(t*16),.15*sin(t*16));
   glow(g,x-d*.024,y+d*.076,d*(.24+.62*brightness),'#ffffc8ee','#ff901700');
   shiny(g,x,y,d*brightness*.31,t*2)
  });
  clouds.forEach((v,j)=>{
   const start=.115+.03*j;
   const fn=u=>arc(base,v,u,d*(j%2?.094:.43),d*(j%2?.32:-.24));
   add(start+.49,t=>{
    let u=(t-start)/.276;if(u<=0)return;
    const dest=fn(cap(u));
    g.globalAlpha=.83;
    streak(fn,u,.725,d*.147,sunbeam);
    if(u<1){glow(g,dest.x,dest.y,d*.331,'#fffa8a');shiny(g,dest.x,dest.y,.145*d,t)}
   })
  });
  sprinkle(base,'star',23,.151,1.421)
 }
 function tailwind(a,target){
  const d=a.r;
  const neck={x:a.x+.08*d,y:a.y-.64*d};
  add(.79,t=>{
   let u=ease(t/.204),v=cap((t-.157)/.612);
   const x=a.x-d*.108*u,y=a.y-d*.237*u;
   g.globalAlpha=1-smooth((t-.391)/.275);
   glow(g,x,y,d*.954,'#56ffeaab','#10ffa600');
   shape(g,'wind',x,y,d*(1+.167*u),t<.14?-.53:.84+.16*ease((t-.14)/.053),.28-.254*u+.067*sin(36*t));
   if(t>=.143){
    local(neck.x+v*d*1.57,neck.y-d*4.44*v*(1-v)+v*d*.21,4.95*v,d);
    g.fillStyle='#be5320';g.beginPath();g.roundRect(-.104,-.041,.208,.177,.04);g.fill();
    g.fillStyle='#ffae4a';g.fillRect(-.116,-.081,.232,.085);g.restore()
   }
  });
  sprinkle({...neck,r:d*.65},'air',15,.15,1.67);
  for(let j=0;j<3;j++){
   const fn=u=>{
    let p=arc(neck,target,u,d*(.603-.07*j),d*.484);
    p.x+=sin(u*pi)*d*.201*cos(u*9+j*2.091);p.y+=sin(u*pi)*d*.28*sin(u*9-j*2.092);return p
   };
   add(.88,t=>{
    let u=(t-.161-j*.073)/.383;if(u<=0)return;
    streak(fn,u,.404,d*.116,aqua);
    if(u<1){let p=fn(u);glow(g,p.x,p.y,d*.254,'#65ffe3','#12ffff00');bubble(g,p.x,p.y,d*.075,.98)}
   })
  }
  contact({...target,r:d*.827},.562,'star',12);
  add(1.304,t=>{
   if(t<.461)return;
   let u=cap((t-.46)/.844),s=cap(u*7)+.21*sin(u*15)*(1-u),y=target.y+d*(.68-.24*u);
   local(Math.min(w-d*.54,target.x),y,-.092*(1-u),d*s);
   g.globalAlpha=1-smooth((u-.59)/.41);
   glow(g,0,0,.679,'#4cfff8cc','#4bfff600');
   g.lineWidth=.117;g.strokeStyle='#003e59';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
   g.font='900 .543px Nunito, sans-serif';g.scale(.01,.01);g.font='900 57px Nunito, sans-serif';g.lineWidth=11;
   g.strokeText('+2',0,0);g.fillStyle='#f9ffac';g.fillText('+2',0,0);g.restore()
  })
 }
 function expand(a,bonus){
  const d=a.r,target=point($('hold').lastElementChild),box={x:a.x+.151*d,y:a.y-.58*d,r:d};
  const fly=u=>arc(box,target,u,d*.47,d*.732);
  add(.897,t=>{
   let u=ease(t/.19);
   let x=mix(a.x,box.x,u),y=mix(a.y,box.y,u);
   g.globalAlpha=1-smooth((t-.425)/.228);
   glow(g,x,y,d*.908,'#ffe774b7');
   if(t>.12)sun(x,y-d*.146,d*1.362,t,'#fff8ab',14);
   if(t<.127&&bonus!=='crate')shape(g,bonus,x,y,d*(1-u*.277),.22,.13);
   else shape(g,'crate',x,y,d*(.93+.34*u),-.461+1.461*smooth((t-.082)/.164),-.273*(1-u)+.073*sin(t*18));
   if(t>.14)glow(g,x,y-d*.143,d*.53,'#fff1a7ce','#ffbc1100');
  });
  sprinkle(box,'star',16,.176,.95);
  add(.807,t=>{
   let u=(t-.184)/.398;if(u<=0)return;
   streak(fly,u,.47,d*.162,sunbeam);
   if(u<1){
    const p=fly(u);glow(g,p.x,p.y,d*.461,'#ffffb6');
    local(p.x,p.y,-.35+u*.44,d*(.609+.148*sin(u*pi)));
    g.beginPath();g.roundRect(-.5,-.5,1,1,.253);g.fillStyle='#07627b';g.fill();g.strokeStyle='#ffdf55';g.lineWidth=.086;g.stroke();hatch(0,0,0,.636);g.restore()
   }
  });
  contact({...target,r:d*.93},.557,'star',12);
  const el=$('hold').lastElementChild;
  animate(el,[{opacity:.42,transform:'scale(.64)'},{opacity:1,transform:'scale(1.181)'},{transform:'none'}],331,503)
 }
 function shoot(old,next,el,aim){
  const a=point(el),k=next.power,b=$('shelves').querySelector('.barrier'),hit=old.gate?chainKit.release()||(b?point(b):null):b?point(b):null;
  const fog=[...$('shelves').querySelectorAll('.mist')].map(point);
  const pan=(a.x/innerWidth-.5)*.62;
  sounds.play(k,0,1.08,pan);purr.feel('boost',a,hit||point($('progress')));
  if(reduced)return;
  if(k==='rocket'&&aim)launch(a,old,aim);
  if(k==='wind')tailwind(a,point($('goal')));
  if(k==='crate')prev={a,bonus:old.payload};
  if(k==='lamp')lantern(a,fog);
  if(k==='barrel')explode(a,hit||a)
 }
 function after(){
  if(!prev)return;
  const {a,bonus}=prev;prev=null;expand(a,bonus)
 }
 function breakLock(kind,partial,tool){
  let at=tool==='barrel'?.295:tool==='lamp'?.38:.139;
  const ice=kind==='ice',chain=kind==='chain',mist=kind==='fog';
  if(!mist||tool!=='lamp')sounds.play(ice&&partial?'crack':kind,reduced?0:at,tool?.92:.97,.11);
  if(reduced)return;
  if(chain){
   const latch=chainKit.release();
   if(!latch)return;
   const blast=tool==='barrel';
   add(at+.775,t=>latch.draw(g,t-at,blast));
   const a={x:latch.x,y:latch.y-.436*latch.r,r:latch.r};
   sprinkle(a,'star',10,at+.096,.82);
   sprinkle(a,'spark',9,at+.169,.96);
   add(at+.59,t=>burst(a,(t-at-.11)/.469,.56*a.r,'#ffe861','#ffffbd'));
   for(let sign of [-1,1])sprinkle({x:latch.x+.48*latch.r*sign,y:latch.y+.05*latch.r,r:latch.r},'star',5,at+.23,.74);
   return
  }
  let zones=[...$('shelves').querySelectorAll(mist?'.tile.mist':'.row.frozen .tile')];
  if(mist&&partial)zones=zones.filter(el=>Array.from(el.parentElement.children).indexOf(el)===2);
  if(!zones.length)return;
  const places=zones.map(point);
  // Release the obstacle as a translucent echo. No overlay receives input.
  for(const [j,el] of zones.entries()){
   const rect=places[j],d=rect.r,wait=at+(mist?.03*j:Math.abs(j-1)*.025);
   if(!partial){
    const layer=mist?el:el.querySelector('.icePane');
    if(layer){
     const shadow=layer.cloneNode(true),b=layer.getBoundingClientRect();
     if(mist){shadow.replaceChildren();shadow.className='tile mist'}
     shadow.setAttribute('aria-hidden','true');shadow.removeAttribute('data-row');
     shadow.style.cssText='pointer-events:none;position:fixed;left:'+b.left+'px;top:'+b.top+'px;right:auto;bottom:auto;width:'+b.width+'px;height:'+b.height+'px;--tile:'+b.width+'px;z-index:2;transform:none;opacity:.82';
     shadow.classList.add('hazardEcho');shadow.inert=true;document.body.insertBefore(shadow,surface||$('veil'));
     const effect=animate(shadow,[{opacity:.78,transform:'none'},{opacity:0,transform:mist?'translateY(-46%) scale(1.35)':'scale(1.18)'}],mist?267:133,wait*1000);
     if(effect)effect.onfinish=()=>shadow.remove();else shadow.remove()
    }
   }
   {
    sprinkle(rect,mist?'fog':'ice',mist?7:partial?3:7,wait,mist?.78:1.04);
    sprinkle(rect,'star',mist?3:5,wait,.67);
    add(wait+.44,t=>{
     let u=(t-wait)/.44;
     if(u<0)return;
     burst(rect,u,d*(partial?.36:.74),mist?'#ffe77c':'#82faff',mist?'#fff5b4':'#e6ffff')
    })
   }
  }
 }
 function picked(from,to,match,key,didWin){
  purr.feel(didWin?'win':match&&state().recent?.length>1?'combo':match?'match':'take',from,to);
  if(reduced)return;
  const a={x:from.x+from.width*.5,y:from.y+from.height*.5,r:from.height};
  const b={x:to.x+to.width*.5,y:to.y+to.height*.5,r:to.height};
  const route=t=>arc(a,b,t,Math.min(16,a.r*.24),a.r*.076);
  add(.375,t=>{
   let u=1-(1-cap(t/.246))**2.48;
   g.globalAlpha=.43*(1-smooth((t-.165)/.158));streak(route,u,.25,a.r*.184,match?sunbeam:aqua)
  });
  if(match){
   moveArc(b,point($('progress')), .233,.337,b.r*.941,parcelIndex('H'),.46,.57);
   contact(b,.206,'star',9)
  }else{
   sprinkle(b,'star',5,.212,.46);
   add(.48,t=>burst(b,(t-.186)/.297,b.r*.43,'#64fafa','#fffbb9'))
  }
 }
 function tap(el){
  if(reduced||!el)return;
  const b=point(el);sprinkle({...b,r:b.r*.6},'star',6,0,.61)
 }
 function clear(){
  calls.length=0;particles.length=0;prev=null;
  document.querySelectorAll('.hazardEcho').forEach(el=>el.remove());
  if(g)g.clearRect(0,0,w,h)
 }
 function advance(dt){
  if(!calls.length&&!particles.length)return;
  ensure();g.clearRect(0,0,w,h);
  for(const t of calls){t.age+=dt;if(t.age<t.duration){g.save();t.fn(t.age);g.restore()}}
  calls=calls.filter(t=>t.age<t.duration);
  for(const o of particles){o.age+=dt;if(o.age>0&&o.age<o.life)drawChip(o,o.age/o.life)}
  particles=particles.filter(o=>o.age<o.life);
  if(!calls.length&&!particles.length)g.clearRect(0,0,w,h)
 }
 window.addEventListener('resize',clear);
 return {shoot,breakLock,after,picked,advance,clear,tap,get active(){return calls.length+particles.length}}
})();


// Cabinet and hardware. Repaint on layout changes only, at native pixel density.
const decorArt=(()=>{
 let board,sea,sky,meshTime=0,flightTime=0,inited=false,air=[],foam=[],last='';
 function deckArt(){
  const target=document.querySelector('#deck .frame');
  const unit=parseFloat(getComputedStyle(document.documentElement).fontSize);
  if(!unit)return;
  const W=portrait?390:722,H=portrait?409:589,B=portrait?7:12,S=portrait?.61:1;
  const R=portrait?27:46,margin=14*S,ww=W+2*margin,hh=H+2*margin;
  const d=Math.min(3.2,Math.max(1.6,unit*(devicePixelRatio||1)*1.13));
  if(last===[W,H,d].join('|'))return;last=[W,H,d].join('|');
  if(!board){board=document.createElement('canvas');board.id='cabinet';target.prepend(board)}
  board.width=Math.ceil(ww*d);board.height=Math.ceil(hh*d);
  board.style.cssText='width:'+ww+'rem;height:'+hh+'rem;top:'+(-B-margin)+'rem;left:'+(-B-margin)+'rem';
  const g=board.getContext('2d');g.scale(d,d);g.translate(margin,margin);
  let seed=1314;const rng=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
  function grad(x,y,u,v,...p){
   const f=g.createLinearGradient(x,y,u,v);p.forEach((v,i)=>f.addColorStop(i/(p.length-1),v));return f
  }
  function frame(inset){
   const p=new Path2D();p.roundRect(inset,inset,W-2*inset,H-2*inset,Math.max(1,R-inset));return p
  }
  function panel(inset,color){
   g.fillStyle=color;g.fill(frame(inset*S))
  }
  function line(inset,c,width=1){
   g.strokeStyle=c;g.lineWidth=width*S;g.stroke(frame(inset*S))
  }
  const metal=grad(0,0,W*.42,H,'#ffffb7','#ffa73b','#d57726','#ffe781','#b55113','#ffbd48');
  const oak=grad(0,0,0,H,'#ffb554','#cf5b22','#af431a','#bf4e19','#f88529','#a93b0f','#f78027');
  panel(-9,'#4e2116');panel(-6.3,metal);panel(-2.8,'#863513');panel(-1.3,oak);
  // Four book-matched oak rails with a curved grain at every corner.
  g.save();g.clip(frame(-1*S));
  for(let n=0;n<4;n++){
   g.save();
   if(n<2){g.translate(0,n*H);g.scale(1,n?-1:1)}
   else{g.translate((n-2)*W,0);g.rotate(Math.PI/2);g.scale(1,n===2?-1:1)}
   for(let j=0;j<46;j++){
    const y=S*(rng()*15-1),x=rng()*W-63,u=(rng()*.7+.4)*W;
    g.beginPath();g.moveTo(x,y);let wave=rng()*9;
    for(let i=1;i<=29;i++){
     g.lineTo(x+i*u/29,y+S*Math.sin(i*.26+wave)*1.7)
    }
    g.strokeStyle=j%3?'#65270933':'#ffce7541';g.lineWidth=S*(.26+1.3*rng());g.stroke()
   }
   g.restore()
  }
  g.restore();
  line(.3,'#ffdb75c4',2.4);line(7.5,'#793014aa',1.8);
  panel(10.3,grad(0,0,0,H,'#732b14','#4d1f17','#401917','#512321'));
  panel(12,metal);
  g.save();g.globalCompositeOperation='destination-out';panel(14.7,'#000');g.restore();
  line(15.3,'#163043ee',2.62);line(17.5,'#00112879',2.5);
  line(19.2,'#00213337',2.2);line(21,'#00203129',1.7);
  g.setLineDash([6*S,6*S]);line(24,'#7aeaf937',1.42);g.setLineDash([]);
  // Brass brackets cast a small bevel shadow over the wood.
  function screw(x,y,r){
   const fill=(a,b,d,f)=>{g.beginPath();g.arc(a,b,d,0,Math.PI*2);g.fillStyle=f;g.fill()};
   fill(x,y+1.7,r+1.3,'#743411');fill(x,y-.8,r+1,'#ffee9d');
   let m=g.createRadialGradient(x-.32*r,y-.5*r,.2,x,y,r);
   m.addColorStop(0,'#ffffd1');m.addColorStop(.31,'#ffdd61');m.addColorStop(.76,'#e27719');m.addColorStop(1,'#903715');
   fill(x,y,r,m);
   g.lineWidth=r*.32;g.strokeStyle='#78300b';g.lineCap='round';g.beginPath();g.moveTo(x-.39*r,y+.32*r);g.lineTo(x+.34*r,y-.39*r);g.stroke()
  }
  for(let i=0;i<4;i++){
   let flip=i%2,down=i>1;
   g.save();g.translate(flip*W,down*H);g.scale(flip?-S:S,down?-S:S);
   const p=new Path2D('M-8 71L-8 44Q-8 -8 42 -8L72 -8Q82 -4 73 13L46 14Q16 14 14 44L13 69Q6 77 -8 71Z');
   g.lineWidth=3.45;g.strokeStyle='#662707';g.stroke(p);
   g.fillStyle=grad(-9,-7,42,37,'#d67519','#ffe579','#ffffb0','#ffb42c','#ce6320','#fff18e','#b8591e');g.fill(p);
   g.beginPath();g.moveTo(-2,64);g.bezierCurveTo(-3,19,5,-4,61,-2);
   g.strokeStyle='#fffab8';g.lineWidth=2;g.stroke();
   screw(4,58,4.42);screw(59,4,4.42);screw(13.45,12.7,5.47);
   g.restore()
  }
  // An engraved compass is only visible on empty shelves.
  g.save();g.clip(frame(25*S));g.translate(.78*W,.53*H);
  g.scale(1,1);g.globalAlpha=.063;g.strokeStyle='#71eaff';g.fillStyle='#77deff';
  let r=(portrait?100:148);
  for(let i=0;i<3;i++){g.lineWidth=(i===1?2:1)*S;g.beginPath();g.arc(0,0,r*(.58+i*.088),0,Math.PI*2);g.stroke()}
  for(let i=0;i<8;i++){
   let d=r*(i%2?.65:1);g.beginPath();g.moveTo(0,-d);g.lineTo(r*.125,-r*.119);g.lineTo(0,0);g.lineTo(0,-d);g.fill();g.lineTo(-r*.125,-r*.119);g.stroke();g.rotate(Math.PI/4)
  }
  g.restore()
 }
 function toolbar(){
  for(const [id,p] of [['map','hud0'],['album','hud1'],['day','i7'],['pause','hud2'],['hint','hud3'],['undo','hud4'],['reset','hud5']]){
   const b=document.querySelector('#nav [data-a="'+id+'"],#tools [data-a="'+id+'"]');
   if(!b||b.querySelector('img'))continue;
   const a=document.createElement('img');a.src=assetURL(p+'.webp');a.alt='';a.className='porcelain';
   b.querySelector('svg')?.replaceWith(a)
  }
  const paw=document.querySelector('#shelves .guidePaw');
  if(paw)paw.style.backgroundImage='url("'+assetURL('hud6.webp')+'")'
 }
 function size(){
  if(!inited)return;
  deckArt();purr.resize();
  const w=Math.min(innerWidth,1750),s=w/innerWidth;
  sky.width=w;sky.height=Math.ceil(innerHeight*s);
  sky.getContext('2d').setTransform(s,0,0,s,0,0)
 }
 function init(){
  if(inited)return;
  sky=document.createElement('canvas');sky.id='harbour';sky.setAttribute('aria-hidden','true');$('sky').append(sky);
  for(let j=0;j<32;j++)foam.push([Math.random(),Math.random(),Math.random(),Math.random()]);
  window.addEventListener('resize',size);inited=true;size()
 }
  // A single coastal atmosphere pass, with cached sprites instead of live
 // blur, clip, shadow and colour filters on every snowflake and light.
 let art,ambientSeed=14;
 const rand=()=>{ambientSeed=ambientSeed*48271%2147483647;return ambientSeed/2147483647};
 function waterArt(){
  const sprite=(w,h,fn)=>{
   let a=document.createElement('canvas');a.width=w;a.height=h;fn(a.getContext('2d'));return a
  };
  const bulb=(shade,lit)=>sprite(72,84,g=>{
   const glow=g.createRadialGradient(36,42,1,36,42,36);
   glow.addColorStop(0,lit);glow.addColorStop(1,shade+'00');
   g.fillStyle=glow;g.fillRect(0,6,72,72);
   let bead=g.createRadialGradient(32,38,.4,35,42,11);
   bead.addColorStop(0,'#fffffc');bead.addColorStop(.28,lit);bead.addColorStop(1,shade);
   g.fillStyle=bead;g.beginPath();g.ellipse(36,42,9,12.5,0,0,Math.PI*2);g.fill();
   g.fillStyle='#492d25';g.beginPath();g.roundRect(30,26,12,7,2);g.fill();
   g.fillStyle='#ffcb53';g.fillRect(31,28,10,2);
  });
  const drift=sprite(282,81,g=>{
   const patch=(x,y,r,w,color)=>{
    g.save();g.translate(x,y);g.scale(r,w);
    let mist=g.createRadialGradient(0,0,0,0,0,1.001);mist.addColorStop(0,color);mist.addColorStop(1,'#c9edff00');
    g.fillStyle=mist;g.fillRect(-1,-1,2,2);g.restore()
   };
   patch(139,44,138,29,'#e1faff93');patch(117,34,72,31,'#eefaff88');
   patch(200,40,44,18,'#d3eeff80');patch(36,55,33,16,'#ddf5ff7f')
  });
  const flake=sprite(54,54,g=>{
   g.translate(27,27);g.strokeStyle='#fefffe';g.lineCap='round';g.lineWidth=3.7;
   for(let j=0;j<6;j++){
    g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-22);g.moveTo(-5,-17);
    g.lineTo(0,-12);g.lineTo(5,-17);g.stroke()
   }
  });
  const flash=sprite(50,50,g=>badges.shiny(g,25,25,23));
  const leaf=col=>sprite(40,40,g=>{
   g.fillStyle=col;g.beginPath();g.moveTo(2,34);g.quadraticCurveTo(3,-1,36,3);
   g.quadraticCurveTo(35,36,2,34);g.fill();
   g.strokeStyle='#ffef9f';g.lineWidth=2;g.beginPath();g.moveTo(2,34);g.lineTo(29,9);g.stroke()
  });
  const bubbles=sprite(54,54,g=>badges.bubble(g,27,27,22,.94));
  const sail=new Image();sail.src=assetURL('i4.webp');
  const motes=Array.from({length:42},(_,i)=>[rand(),rand(),rand(),rand()]);
  return {lamps:[bulb('#03becd','#beffff'),bulb('#ed9c1a','#fff097'),bulb('#f11823','#ffae72')],drift,flake,flash,motes,sail,bubbles,leaves:[leaf('#ff8715'),leaf('#e13816'),leaf('#ff9ac4')]}
 }
 function ambient(c,W,H,t){
  if(!art)art=waterArt();
  const el=document.body.dataset,fest=el.fest,coast=Number(el.coast)||0;
  let unit=portrait?Math.min(W/420,H/696):Math.min(W/1260,H/775);
  const clipped=portrait?Math.max(138,H-unit*472):H;
  c.save();
  if(coast===3){
   // Mist at sea level, kept behind the rocks rather than over the whole view.
   for(let i=0;i<5;i++){
    const [x,y,size,op]=art.motes[i];
    let xx=(x+t*(i%2?.014:.011))%1*1.52-.26;
    let yy=portrait?.265+.139*y:.52+.26*y;
    let r=W*(.25+.21*size);
    c.globalAlpha=.32+.39*op;
    c.drawImage(art.drift,xx*W-r*.51,yy*H-r*.068,r,r*.18)
   }
  }
  if(fest!=null){
   const count=portrait?19:31,r=(portrait?6.6:8.7)*unit;
   const root=i=>unit*(2.5+(1-Math.cos(i*2*Math.PI/(portrait?7:10)))*5);
   c.beginPath();c.moveTo(-2,1.2);
   for(let j=0;j<=count;j++)c.lineTo(W*((j+.5)/count),root(j));
   c.globalAlpha=.88;c.strokeStyle='#293425';c.lineWidth=Math.max(1.2,2.1*unit);c.stroke();
   for(let j=0;j<count;j++){
    let x=W*(j+.5)/count,y=root(j)+r*1.22;
    c.globalAlpha=.78+.216*Math.sin(t*2.15+j*.795);
    c.drawImage(art.lamps[j%3],x-3*r,y-3.5*r,r*6,r*7)
   }
  }
  let snow=fest==='0'||coast===4;
  const n=snow?(portrait?13:24):0;
  for(let j=0;j<n+(coast&&coast!==3&&coast!==4?10:0);j++){
   let [u,v,q,b]=art.motes[j],a=(t/(8+q*7)+v)%1;
   let x=W*(u+.067*Math.sin(t*.461+j)),y=(a*1.14-.07)*clipped;
   let tex=j<n?art.flake:coast===2?art.bubbles:art.leaves[coast===5?2:j%2];
   if(j>=n&&coast===2)y=clipped-y;
   const r=(j<n?4+q*7:7+q*6)*unit;
   if(y<-r||y>clipped+r)continue;
   c.save();c.globalAlpha=(.239+b*.397)*Math.sin(Math.PI*a);
   c.translate(x,y);c.rotate(t*(.236+.24*q)+8*b);c.drawImage(tex,-r,-r,r*2,r*2);c.restore()
  }
  if(!portrait){
   // A miniature passing mail boat on the water, with a split bow wake.
   let x=((t*.027+.37)%1-.08)*W*.72,y=H*(.943+.004*Math.sin(2.4*t));
   let r=unit*(34+2.7*Math.sin(t*1.3));
   if(art.sail.naturalWidth&&x<W*.5){
    c.globalAlpha=.9;c.strokeStyle='#b8f6ff';c.lineWidth=.85+unit;c.beginPath();c.moveTo(x+r*.31,y);
    c.quadraticCurveTo(x,y+r*.063,x-r*1.48,y+r*.127);
    c.moveTo(x-r*.16,y-r*.024);c.lineTo(x-r*1.06,y-.08*r);c.stroke();
    c.save();c.translate(x,y-r*.342);c.rotate(Math.sin(2.4*t)*.091);c.drawImage(art.sail,-r/2,-r/2,r,r);c.restore()
   }
   for(let [x,y,q,b] of art.motes){
    let xx=x*W,yy=(.789+.21*y)*H,d=4+q*10;
    if(xx>W*.4&&xx<W*.947)continue;
    let a=Math.sin(t*1.32+b*40);if(a<.67)continue;
    c.globalAlpha=(a-.67)*2.6;c.drawImage(art.flash,xx,yy,d*unit,d*unit)
   }
  }
  c.restore()
 }


 function advance(dt){
  if(!inited||dialog&&!reduced)return;
  meshTime+=dt;flightTime+=dt;
  if(flightTime<.041&&!reduced)return;flightTime=0;
  let c=sky.getContext('2d'),t=meshTime,W=innerWidth,H=innerHeight;
  c.clearRect(0,0,W,H);ambient(c,W,H,t);
  // Each gull banks with its own wing cadence instead of scaling a silhouette.
  for(let i=0;i<4;i++){
   const k=i===0?1:i===2?.71:.55;
   const x=W*((.179+.068*i+t*(.015+.002*i))%1.26-.123);
   const y=H*(.142+.024*i+.022*Math.sin(t*.62+i*.42));
   c.save();c.translate(x,y);c.rotate(.124*Math.cos(t*1.77+i*3));c.scale(k*Math.min(W,H)/690,k*Math.min(W,H)/690);
   let lift=5.1*Math.sin(t*5.61+3.1*i)+2.71,tip=lift+2.6*Math.cos(t*5.61+3.1*i);
   c.globalAlpha=.82;c.lineCap='round';
   for(let j of [-1,1]){
    c.save();c.scale(j,1);c.beginPath();c.moveTo(-1,1.3);
    c.quadraticCurveTo(6,-lift,11,-lift);c.quadraticCurveTo(15,-lift,24,-tip+1.7);
    c.bezierCurveTo(15,-tip+2,8,-lift+1.8,.4,4.4);c.closePath();
    c.fillStyle=j===1?'#fff9e6':'#fff';c.strokeStyle='#02528b6e';c.lineWidth=1.3;c.stroke();c.fill();
    c.restore()
   }
   c.restore()
  }
  // Distant whitecaps are tiny and close to the horizon.
  if(!portrait){
   c.lineCap='round';
   for(const [p,q,len,shift] of foam){
    const y=H*(.814+q*.17),x=W*((p+.02*t)%1);
    const power=Math.max(0,Math.sin(t*1.38+33*shift))**3;
    if(power<.01||x>.4*W&&x<.94*W)continue;
    c.lineWidth=.61+q*1.72;c.globalAlpha=power*.69;c.strokeStyle='#f9ffff';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*14,y+3,x+len*32+4,y-.7);c.stroke()
   }
   c.globalAlpha=1
  }
 }
 return {init,size,toolbar,advance}
})();


// One animation clock for the character, the active symbols and all short-lived effects.
const stageMotion=(()=>{
 let last=0,id=0,live=false;
 function step(dt){
  purr.update(dt);badges.advance(dt);chainKit.advance(dt);effects.advance(dt);decorArt.advance(dt)
 }
 function frame(now){
  id=0;
  if(!live||paused()||dialog==='pause'){last=0;return}
  if(!reduced){const d=last?Math.min(.20,Math.max(0,(now-last)/1000)):1/60;last=now;step(d)}
  if(!reduced)id=requestAnimationFrame(frame)
 }
 function resume(){
  if(!live||paused()||dialog==='pause'||reduced)return;
  if(!id)id=requestAnimationFrame(frame)
 }
 function begin(){
  purr.init();badges.sync();live=true;resume()
 }
 return {begin,resume,step}
})();


async function boot(){
 host.changed=()=>{if(ready)sync()};
 selectLanguage(host.language);
 if(!data.slot)data.slot=fresh(Math.min(59,data.wins));
 if(daily()&&(!data.daily||data.daily.day!==nowDay()))data.mode='slot';
 const backpay=creditIslands();
 const old=data.slot;
 // A save made before treasure trips may already be past one or both chests.
 // A pending victory still lets the player choose the next reward.
 const pending=old.finish&&old.bonus&&!old.stylePrize&&[2,5].includes(old.id)&&old.id+1===data.wins;
 const earned=Math.min(2,Math.floor(data.wins/3))-Number(pending);
 for(const skin of [4,5]){
  if(data.owned.filter(k=>k===4||k===5).length>=earned)break;
  if(!data.owned.includes(skin))data.owned.push(skin)
 }
 if(backpay&&old.finish&&old.bonus&&old.id+1===data.wins&&data.wins%10===0)old.islandBonus=islandPrize(data.paidIslands-1);
 sounds.prepare();mark=run().highlight??-1;size();decorate();paint();save();
 const loads=[...document.images].map(img=>img.decode()).concat(document.fonts.ready);
 let completed=0;
 await Promise.allSettled(loads.map(p=>p.finally(()=>host.send('progress',45+Math.floor(54*(++completed)/loads.length)))));
 stageMotion.begin();
 $('wait').hidden=true;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 ready=true;host.send('progress',100);host.send('ready');
 event('ready');if(guided())event('tutorial_start',{replay:false});
 if(backpay)catchup(backpay);else if(run().finish)victory();else if(run().lost){if(run().reviveCredit)rescue();else lossDialog()}else event('level_start');
 sync()
}
boot()
