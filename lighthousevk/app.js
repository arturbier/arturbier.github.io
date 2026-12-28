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
 return {id,s:{rows:layouts[id].slice(),tray:'',pairs:0},history:[],free:true,credit:0,finish:false,day:nowDay(),attempt:1,
  undo:1,hints:0,rescued:false,lost:'',left:config(id).seconds*1000,started:false}
}
function locked(s,i,c=config()){return i===s.rows.length-1&&s.pairs<c.lock}
function moves(s){return s.pairs*2+s.tray.length}
function complete(s,c){return c.limit?!s.tray.includes('H')&&!s.rows.some(x=>x.includes('H')):!s.rows.some(Boolean)}
function legal(s,id=run().id){
 const c=config(id);
 if(c.limit&&moves(s)>=c.limit)return [];
 return s.rows.flatMap((v,i)=>v&&!locked(s,i,c)&&(s.tray.length<c.cap||s.tray.includes(v[0]))?[i]:[])
}
function moveState(s,i,id){
 const rows=s.rows.slice(),a=rows[i][0];rows[i]=rows[i].slice(1);
 if(!s.tray.includes(a))return {rows,tray:s.tray+a,pairs:s.pairs};
 const pairs=s.pairs+1,{tide}=config(id);
 if(tide&&pairs%tide===0)rows.forEach((v,j)=>rows[j]=[...v].reverse().join(''));
 return {rows,tray:s.tray.replace(a,''),pairs}
}
function solve(s,id,bad=new Set()){
 if(complete(s,config(id)))return -2;
 const key=s.rows.join('/')+':'+[...s.tray].sort().join('');
 if(bad.has(key))return -1;
 const score=i=>(config(id).limit&&s.rows[i][0]==='H'?2:0)+(s.tray.includes(s.rows[i][0])?1:0);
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
  animate($('captain').querySelector('img'),[{transform:'translateY(0)'},{transform:'translateY(-13rem) rotate(4deg)'},{transform:'none'}],440);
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
 actions(btn('wind',t('Ещё раз','Play again'),'reset','green'),btn('shop',t('Лавка','Shop'),'book'),btn('close',t('К полю','Back'),'back')));
 if(won){sfx('win');particle(innerWidth/2,innerHeight*.45,true)}
}

let tickAt=performance.now(),sinceAd=0,clearCount=0,autosaveAt=0;
function tick(){
 const now=performance.now(),delta=Math.max(0,now-tickAt);tickAt=now;
 if(!playing||!ready||!run()||flight||festival)return;
 const r=run();if(r.lost||r.finish)return;
 if(r.started&&!rehearsal)sinceAd+=delta;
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
  const wire=document.createElement('div');wire.id='garland';
  wire.innerHTML=Array.from({length:28},(_,i)=>'<i style="top:'+(3+12*Math.sin(Math.PI*(i%9)/9))+'rem;animation-delay:-'+i*.27+'s"></i>').join('');
  if(f.palette===0&&!reduced)wire.innerHTML+=Array.from({length:19},(_,i)=>'<b style="left:'+(i*31%100)+'%;animation-delay:-'+i*.65+'s">❄</b>').join('');
  $('sky').append(wire);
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
  '<p>'+t('Письмо дня','Daily mail')+' · '+modeName(config(60+today%28))+' · '+(played?t('Выполнено','Done'):t('Награда +8','Reward +8'))+'</p>'+
  actions(btn('shop',t('Лавка','Shop')),btn('startDay',played?t('Повторить','Replay'):t('Начать','Play'),'play','green')));
 document.querySelector('[data-a="claim"]').disabled=!done||q.claimed
}
const looks=[['Морская волна','Sea breeze'],['Кораллы','Coral'],['Полярная ночь','Polar night'],['Изумруд','Emerald']];
const prices=[0,25,55,100];
function shop(){
 popup('shop',t('Лавка капитана','Captain’s shop'),'<p>'+t('Расцветки поля · Монеты ','Board styles · Coins ')+data.coins+'</p>'+
 looks.map((x,i)=>'<div class="task"><span><i class="swatch skin'+i+'"></i>'+tr(x)+'</span>'+btn('buy'+i,data.skin===i?t('Выбрано','Equipped'):data.owned.includes(i)?t('Выбрать','Equip'):t('Купить · ','Buy · ')+prices[i],'',data.skin===i?'green':'gold')+'</div>').join('')+
 actions(btn('day',t('Задания','Tasks'),'back')));
 for(let i=0;i<4;i++)document.querySelector('[data-a="buy'+i+'"]').disabled=data.skin===i||(!data.owned.includes(i)&&prices[i]>data.coins)
}

// Session, analytics and audio
let timer=0,elapsed=0;
function event(name,extra={}){
 const params={version:'2.3.2',practice:!!rehearsal,lang:data.lang,level:run()?.id+1,attempt:run()?.attempt,device:host.id,seconds:Math.round((elapsed+(playing?performance.now()-timer:0))/1000),...extra};
 host.send('event',name,params);
 window.dispatchEvent(new CustomEvent('lighthouse-event',{detail:{name,params}}))
}
const song=new Audio('theme.mp3'),sea=new Audio('sea.mp3');song.loop=sea.loop=true;song.volume=.33;sea.volume=.32;
let ctx,unlocked=false;
function unlock(){
 if(unlocked)return;unlocked=true;
 try{ctx=new(window.AudioContext||window.webkitAudioContext)()}catch{}
 mix()
}
function paused(){return host.paused||blurred||document.hidden||ad}
function mix(){
 const mute=host.muted||paused()||dialog==='pause'||flight?.hold;
 if(!unlocked)return;
 for(const [a,enabled] of [[song,data.music],[sea,data.sound]]){
  if(mute||!enabled)a.pause();else if(a.paused)a.play().catch(()=>{})
 }
 if(ctx){if(mute||!data.sound)ctx.suspend().catch(()=>{});else if(ctx.state!=='running')ctx.resume().catch(()=>{})}
}
function sync(){
 const active=ready&&!paused()&&(dialog==='festival'||(dialog==='flying'?!!flight&&!flight.hold:!dialog&&!run().finish&&!run().lost&&legal(state()).length>0));
 if(active!==playing){tickAt=performance.now();
  if(active)timer=performance.now();else elapsed+=performance.now()-timer;
  playing=active;
  host.send('play',active,run())
 }
 document.body.classList.toggle('paused',paused()||dialog==='pause');mix()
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
 const f=560*[1,1.12,.92,1.25,1.06,.87,1.18,1.32][c.charCodeAt(0)-65];
 tone(f,.23,.235,0,f*1.42);
 tone(f*.46,.155,.14,.012,f*.22);
 tone(f*1.52,.21,.084,.045,f*1.8)
}
function confirmation(){
 const f=560*1.3;
 tone(f,.48,.15);
 tone(f*1.5,.48,.124,.092);
 tone(190,.22,.106,0,65)
}
function weather(k){
 $('coastSky')?.remove();
 if(reduced||!k)return;
 const sky=document.createElement('div');sky.id='coastSky';
 for(let i=0;i<13;i++){
  const shape=document.createElement('span');
  shape.textContent=k===4?'❄':'';
  shape.style.cssText='left:'+(i*37%99)+'%;animation-duration:'+(7+i%5*2)+'s;animation-delay:-'+(3+i*11%17)+'s';
  sky.append(shape)
 }
 $('sky').append(sky)
}
// The first delivery uses the real board. Rehearsals never replace a saved trip.
let rehearsal=null,previousTime=0;
function guided(){return !!rehearsal||(!data.guideDone&&!data.wins&&!daily()&&run().id===0&&!run().finish&&!run().lost)}
function coach(){
 const s=state(), choices=legal(s), match=choices.find(i=>s.tray.includes(s.rows[i][0]));
 const row=match??choices[0], letter=s.rows[row]?.[0];
 let line;
 if(!s.tray&&!s.pairs)line=t('Мяу, я Мурч! Ветер разбросал почту. Нажми на звезду слева!','I’m Purr! The wind scattered our mail. Tap a star on the left!');
 else if(s.tray.length===3)line=t('Трюм полон! Бери только то, что уже есть внизу.','Full hold! Pick a parcel that matches one below.');
 else if(s.tray.length===2)line=t('Осталось одно место! Найди пару для посылки в трюме.','One slot left! Match a parcel in the hold.');
 else if(!s.tray&&s.pairs===1)line=t('Первая пара на пути к маяку! Теперь собери двух рыбок.','First pair sent! Now catch both fish.');
 else if(!s.tray)line=t('Мур-р-р! Последняя пара твоя. Сможешь без подсветки?','Purr-fect! One last pair. Can you do it without the glow?');
 else if(letter==='A')line=t('Звезда в трюме! Нажми на вторую, и пара отправится на маяк.','A star in the hold! Tap the other star to send the pair.');
 else if(letter==='B')line=t('Рыбка ищет друга! Бери только крайние посылки слева.','Find its fishy friend! Take only the first parcel on the left.');
 else line=t('Якорь за борт? Лучше найди ему пару!','Drop anchor? Better find its twin!');
 return {row,line,letter}
}
const paw='<svg aria-hidden="true" viewBox="0 0 86 104" class="guidePaw"><path fill="#f3a133" stroke="#74361e" stroke-width="4" d="M37 96 24 68Q5 55 6 46Q9 35 25 43L24 15C24 0 43 0 44 14L45 31Q56 24 62 34Q75 32 77 44Q84 50 77 68L69 82Z"/><path fill="#fff5da" d="M35 77Q35 61 19 54Q3 41 16 42L29 50 27 15C27 3 41 5 41 15L43 46Q45 27 56 34L59 48Q58 33 71 40L74 52Q84 44 72 69L64 78Z"/><rect x="30" y="75" width="47" height="22" rx="8" fill="#148eb6" stroke="#713624" stroke-width="4"/><circle cx="65" cy="86" r="4" fill="#ffe080"/></svg>';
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
 if(!target.querySelector('.guidePaw'))target.insertAdjacentHTML('beforeend',paw);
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
 const j=parcelIndex(c,k),tag=i==null?'span':'button',key=i==null?'':' aria-label="'+tr(things[j])+' '+(i+1)+'" data-row="'+i+'"'+(ok?'':' disabled');
 return '<'+tag+key+' class="tile'+(c==='H'&&config().limit?' mail':'')+(i!=null&&i===mark?' mark':'')+'" style="--base:'+colors[j]+';--edge:#ae7548"><img alt="'+tr(things[j])+'" src="i'+j+'.webp"></'+tag+'>'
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
 if(run()){background();layout()}
}
function layout(){
 const rows=layouts[run().id],wide=Math.max(...rows.map(x=>x.length));
 const size=portrait?Math.min(rows.length>3?55:rows.length===3?69:88,Math.floor(332/wide)-3):Math.min(rows.length>3?79:rows.length===3?103:134,Math.floor(570/wide)-6);
 const gap=portrait?3:7;
 $('shelves').style.cssText='--tile:'+size+'rem;--gap:'+gap+'rem;--rack:'+((wide+.64)*size+gap*(wide-1))+'rem'
}
function say(){
 const r=run(),s=state(),c=config();
 if(mark>=0)return t('Возьми подсвеченную посылку.','Take the glowing parcel.');
 if(tip)return tip;
 if(r.id===1&&!r.started&&!r.skill)return t('Нажми на меня! Выбери тактику или поймай почту на ветру.','Tap me! Choose a tactic or catch flying mail.');
 if(r.id===0&&!s.pairs&&!s.tray&&!r.skill)return t('Привет! Я Мурч. Нажми на две звезды слева.','Hi, I’m Purr! Tap the two stars on the left.');
 if(r.id===0)return t('Собери все пары. Бери крайние слева.','Match every pair. Take from the left.');
 if(c.seconds&&!r.started)return t('Гонка! Время пойдёт с первого хода.','Race! The clock starts on your first move.');
 if(c.limit)return t('Забери два конверта до конца ходов. Остальные можно оставить!','Collect both letters before moves run out. Leave the rest!');
 if(s.pairs<c.lock)return t('Собери пары, чтобы разбить лёд. Осталось ','Break the ice by matching pairs. Left to go — ')+(c.lock-s.pairs);
 if(s.tray.length===c.cap)return t('Трюм полон. Выбирай только совпадения.','The hold is full. Only matches fit!');
 if(s.tray.length===c.cap-1&&!legal(s).some(i=>s.tray.includes(s.rows[i][0])))return t('Последнее место! Проверь следующий знак или нажми на меня.','Last slot! Check the next symbol or tap me.');
 if(!r.rescued&&s.recent?.length>=2&&s.recent.at(-1)===moves(s))return t('Отличная серия! Ещё пару?','Great combo! Can you keep it going?');
 if(c.cap===2)return t('Всего два места. Смотри, что за первой посылкой!','Only two slots. Look behind the first parcel!');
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
  const snow=row.querySelector('.snow');
  if(snow){
   if(locked(s,i,c))snow.lastChild.textContent=c.lock-s.pairs;
   else{snow.remove();row.classList.remove('frozen')}
  }
  if(v===old.rows[i])return;
  // A move only removes or reverses parcels, so the row never grows.
  while(row.children.length>v.length+(row.classList.contains('frozen')?1:0))row.lastElementChild.remove();
  for(let n=0;n<v.length;n++){
   if(v[n]===old.rows[i][n])continue;
   const node=row.children[n],img=node.querySelector('img'),j=parcelIndex(v[n]);
   node.style.setProperty('--base',colors[j]);
   node.classList.toggle('mail',v[n]==='H'&&!!c.limit);
   img.src=typeof assets==='undefined'?'i'+j+'.webp':assets['i'+j+'.webp'];
   img.alt=tr(things[j]);
   if(!n)button.setAttribute('aria-label',img.alt+' '+(i+1))
  }
 })
}
function paint(previous=null){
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
 $('mode').textContent=modeName();
 $('goal').innerHTML=c.seconds?'<span id="clock"></span>':c.limit?t('Ходы ','Moves ')+(c.limit-moves(s)):c.lock&&s.pairs<c.lock?t('Лёд ×','Ice ×')+(c.lock-s.pairs):t('Пары ','Pairs ')+s.pairs;
 clockText();
 $('speech').textContent=r.finish?t('Почта доставлена!','Mail delivered!'):say();
 if(previous)advanceRows(previous,s,ok,c);
 else $('shelves').innerHTML=s.rows.map((v,i)=>'<div class="row '+(v?'':'blank')+(locked(s,i)?' frozen':'')+'">'+[...v].map((x,j)=>tile(x,j?null:i,ok.includes(i))).join('')+(locked(s,i)?'<b class="snow">'+svg('lock')+(c.lock-s.pairs)+'</b>':'')+'</div>').join('');
 $('hold').innerHTML=Array.from({length:c.cap},(_,j)=>'<div class="slot">'+(s.tray[j]?tile(s.tray[j]):'')+'</div>').join('');
 $('tide').innerHTML=svg('wave')+'<span>'+t('Прилив','Tide')+'<b>'+(!c.tide?t('Штиль','Calm'):c.tide===1?t('Каждую пару','Every pair'):s.pairs%2?t('Через 1 пару','In 1 pair'):t('Через 2 пары','In 2 pairs'))+'</b></span>';
 if(!previous)$('tools').innerHTML=btn('undo',t('Отмена ','Undo ')+r.undo,'undo')+btn('hint',t('Подсказка','Hint'),'hint','gold')+btn('reset',t('Заново','Restart'),'reset');
 $('tools').firstChild.disabled=!r.history.length||!r.undo;$('tools').children[1].disabled=!ok.length;
 guidePaint();sync()
}

// Dialogs and navigation
function popup(key,title,html,close='close'){
 clearFlights();dialog=key;$('modal').className=key;$('world').inert=true;$('veil').hidden=false;
 $('modal').innerHTML=(close?'<button class="round close" aria-label="'+t('Закрыть','Close')+'" data-a="'+close+'">'+svg('close')+'</button>':'')+'<h1>'+title+'</h1>'+html;
 $('modal').scrollTop=0;animate($('modal'),[{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'scale(1)'}],180);sync()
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
function victory(){
 document.querySelectorAll('.combo').forEach(el=>el.remove());
 if(rehearsal){
  popup('win',t('Все три пары на маяке!','Three pairs delivered!'),preview(0,t('Мурч гордится тобой!','Purr is proud of you!'))+actions(btn('leaveGuide',t('Вернуться к игре','Back to the game'),'play','green')),null);
  return
 }
 const r=run(),i=island(),end=r.id===59;
 if(!daily()&&r.islandBonus)return beaconWin(r,i,end);
 const text=daily()?r.bonus?t('Новая марка в альбоме!','A new stamp for your album!'):t('Письмо доставлено!','Letter delivered!'):r.bonus?({1:t('Причал готов!','Pier restored!'),5:t('Башня готова!','Tower restored!')})[prog(i)]||t('Получен огонёк!','One light earned!'):t('Маршрут пройден','Route complete');
 popup('win',r.firstMail?t('С первым рейсом, капитан!','First delivery, captain!'):end?t('Все маяки зажжены!','Every beacon is lit!'):t('Почта доставлена!','Mail delivered!'),preview(i,r.firstMail?t('Три пары на маяке! Причал открыт.','Three pairs delivered! Pier unlocked.'):text)+'<div class="prize">'+stars(r.rating)+(r.income?' <strong>+'+r.income+' '+t('мон.','coins')+'</strong>':'')+'</div><small>'+(r.comboAward?t('Комбо +2 включено · ','Combo +2 included · '):'')+t('★ за победу, ★ без подсказки, ★ без отмены','★ Win   ★ No hints   ★ No undo')+'</small><h2>'+ (daily()?t('Марки ','Stamps ')+data.stamp+'/14':tr(names[i])+' · '+prog(i)+'/10')+'</h2>'+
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
 (!r.rescued&&host.canReward()?'<div class="lifeline"><p>'+perk+'</p>'+actions(btn('rescue',t('Реклама за спасение','Watch ad to revive'),'play','gold'))+'</div>':'')+
 (daily()?actions(btn('continue',t('К маршруту','Back to route'),'back')):''),null);
 tone(340,.32,.1,0,120)
}
function rescue(){
 const r=run();if(!r.lost||r.rescued)return;delete r.reviveCredit;
 if(r.lost!=='time'&&r.history.length)r.s=r.history.pop();
 let path=solve(r.s,r.id);
 while(path<0&&r.history.length){r.s=r.history.pop();path=solve(r.s,r.id)}
 if(config().seconds)r.left+=15000;
 r.rescued=true;r.lost='';mark=r.highlight=path;tip='';r.hints++;save();dismiss();paint();event('revive')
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
 for(const parcel of parcelsInFlight)parcel.remove();
 parcelsInFlight.clear()
}
function take(i,el){
 if(daily()&&run().day!==nowDay()){
  start(60+nowDay()%28);notice(t('Пришло новое письмо дня!','A new daily letter arrived!'));return
 }
 tick();
 if(!legal(state()).includes(i)||run().finish||run().lost)return;
 const lesson=guided();
 run().started=true;
 mark=-1;tip='';
 const r=run(),old=state(),c=old.rows[i][0],slot=old.tray.includes(c)?old.tray.indexOf(c):old.tray.length;
 const from=el.getBoundingClientRect(),to=$('hold').children[slot].getBoundingClientRect();
 const clone=el.cloneNode(true);clone.querySelector('.guidePaw')?.remove();clone.removeAttribute('data-row');clone.tabIndex=-1;clone.setAttribute('aria-hidden','true');clone.className='tile inFlight';clone.style.cssText+=';position:absolute;left:'+from.x+'px;top:'+from.y+'px;width:'+from.width+'px;height:'+from.height+'px';$('fx').append(clone);parcelsInFlight.add(clone);
 const dx=to.x+to.width/2-from.x-from.width/2,dy=to.y+to.height/2-from.y-from.height/2;
 animate(clone,[{transform:'scale(1)'},{transform:'translate('+dx*.45+'px,'+(dy*.25-24)+'px) rotate(14deg) scale(1.09)',offset:.4},{transform:'translate('+dx+'px,'+dy+'px) scale('+to.width/from.width+')'}],250);
 delete r.highlight;r.history.push(old);r.s=moveState(old,i,r.id);
 const cRule=config(),match=r.s.pairs!==old.pairs,tide=match&&cRule.tide>0&&!(r.s.pairs%cRule.tide),won=complete(r.s,cRule);
 chain(r,old,match);
 if(!first&&!rehearsal){event('first_move');first=true}
 if(match)event('pair_sent');if(tide)event('tide');if(!won&&!legal(r.s).length)event('stuck');
 if(won)finish();else if(!legal(r.s).length)fail(cRule.limit&&moves(r.s)>=cRule.limit?'moves':'stuck');else save();pickSound(c);
 // Lock only the transition out of a finished or lost run.
 busy=won||!!r.lost;
 if(tide&&!busy&&!cRule.limit&&r.s.recent.length<2)
  tip=t('Прилив развернул ряды! Снова бери слева.','The tide flipped the rows! Take from the left.');
 paint(busy?null:old);
 if(lesson){
  animate($('speech'),[{transform:'scale(.94)'},{transform:'scale(1.025)'},{transform:'scale(1)'}],275);
  if(match)animate($('captain').querySelector('img'),[{transform:'none'},{transform:'translateY(-8%) rotate(5deg)'},{transform:'none'}],405)
 }
 // Move artwork only. The new front parcel stays under the player's finger.
 if(tide&&!busy){
  for(const row of $('shelves').children){
   row.querySelectorAll('.tile img').forEach((img,j)=>{
    animate(img,[{transform:'scale(.87) rotate(-8deg)'},{transform:'translateY(-9%) scale(1.09)'},{transform:'none'}],230,j*18)
   })
  }
 }else if(!busy){
  for(const img of $('shelves').children[i].querySelectorAll('.tile img'))
   animate(img,[{transform:'translateX(19%)'},{transform:'none'}],145)
 }
 if(match)animate($('score'),[{transform:'scale(1.35)'},{transform:'scale(1)'}],300);
 else animate($('hold').children[slot],[{opacity:.45,transform:'scale(.9)'},{opacity:1,transform:'scale(1)'}],215);
 setTimeout(()=>{
  clone.remove();
  if(!parcelsInFlight.delete(clone)||run()!==r)return;
  if(match){
   islandBurst(to,island());sfx('match');
   if(lesson)mailFlight(to)
  }
  if(tide&&!won&&!cRule.limit)sfx('tide')
 },reduced?0:245);
 if(r.lost)setTimeout(()=>{busy=false;lossDialog()},reduced?0:245);
 if(won)setTimeout(()=>{
  busy=false;victory();sfx('win');
  if(r.islandBonus){tone(728,.32,.085,.48);tone(1092,.42,.074,.56)}
  particle(innerWidth/2,innerHeight*.38,true)
 },reduced?0:lesson?1095:505)
}
// One free hint, then a confirmed opt-in rewarded video
function hint(){
 const r=run(),i=solve(r.s,r.id);
 if(i<0){tip=t('Здесь нужен разворот, отмена или новый рейс.','Try a flip, undo, or restart.');paint();return}
 if(mark>=0){tip=t('Возьми подсвеченную посылку.','Take the glowing parcel.');$('speech').textContent=tip;return}
 if(!r.free&&!r.credit&&!host.canReward()){
  notice(t('Бесплатная подсказка использована. Реклама пока недоступна.','Free hint used. Ads unavailable right now.'));return
 }
 if(r.free||r.credit){
  if(r.free)r.free=false;else if(r.credit)r.credit--;
  mark=i;r.highlight=i;r.hints++;tip=t('Возьми подсвеченную посылку.','Take the glowing parcel.');save();paint();event('hint');return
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
 const eligible=(id+1)%10!==0&&r.bonus&&!r.rewardWatched&&id>=4&&clearCount>=3&&sinceAd>=120000&&host.canBreak();
 if(!eligible){start(id+1);return}
 ad=true;sync();sinceAd=0;clearCount=0;event('interstitial_request');
 host.request('next',shown=>{
  ad=false;event('interstitial_close',{shown});start(id+1)
 })
}

function action(a){
 const r=run();tip='';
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
 if(guided()&&a==='hint'){pointTo();sfx('tip');event('tutorial_help');return}
 if(a==='captain'){captain();return}
 if(a==='chooseRow'){chooseRow();return}
 if(a==='reserve'||a.startsWith('flip')){tactic(a);return}
 if(a==='wind'){windMenu();return}
 if(a==='fly5'||a==='fly10'){fly(+a.slice(3));return}
 if(a.startsWith('catch')){captureItem(+a.slice(5));return}
 if(a==='freeze'){flightPause();return}
 if(a==='leave'){flight=null;windMenu();return}
 if(a==='watch'){reward('hint');return}
 if(a==='rescue'){reward('rescue');return}
 if(a==='shop'){shop();return}
 if(a==='claim'){
  const {done,q}=tasks();if(done&&!q.claimed){q.claimed=true;data.coins+=15;save();event('chest');sfx('win');dayView()}return
 }
 if(a.startsWith('buy')){
  const k=+a.slice(3);if(!(k in prices))return;
  if(!data.owned.includes(k)){if(prices[k]>data.coins)return;data.coins-=prices[k];data.owned.push(k)}
  data.skin=k;save();paint();shop();sfx('match');return
 }
 if(a==='close'){if(r.lost){lossDialog();return}if(r.finish){victory();return}dismiss();paint()}
 else if(a==='pause')settings();
 else if(a==='music'||a==='sound'){data[a]=!data[a];save();settings()}
 else if(a==='lang'){data.languageOverride=data.lang=en()?'ru':'en';save();paint();settings()}
 else if(a==='undo'&&r.history.length&&r.undo&&!r.finish&&!r.lost){clearFlights();r.usedUndo=true;r.undo--;r.s=r.history.pop();delete r.highlight;mark=-1;save();paint();sfx('undo');event('undo');return}
 else if(a==='hint')hint();
 else if(a==='reset')start(r.id,true);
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
 if(!dialog&&e.target.closest('#speech')){captain();return}
 if(!el||el.disabled||dialog&&!el.closest('#modal')){
  const row=e.target.closest('.row');
  if(row&&!dialog){
   const b=row.querySelector('button');
   if(b&&e.clientX<b.getBoundingClientRect().left&&!b.disabled){take(+b.dataset.row,b);return}
   if(guided()){
    pointTo();sfx('tip');
    $('speech').textContent=t('Сначала бери крайние слева. Показываю лапкой!','Start at the left edge. Follow my paw!');return
   }
   tip=b?.disabled?t('В трюме нет места. Выбери совпадение.','No room left. Choose a match.'):t('Бери посылку в золотой рамке слева.','Take a gold-framed parcel on the left.');
   if(legal(state()).length)$('speech').textContent=tip;
  }
  return
 }
 if(el.hasAttribute('data-row'))take(+el.dataset.row,el);else action(el.dataset.a)
});
document.addEventListener('keydown',e=>{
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
function decorate(){
 for(let n=0;n<3;n++)$('birds').insertAdjacentHTML('beforeend','<div class="gull" style="top:'+(16+n*3)+'%;animation-delay:-'+(8+n*1.7)+'s"><svg viewBox="0 0 60 20"><path d="M0 5Q15 -4 30 11Q43 -3 60 6Q43 4 30 18Q16 3 0 5" fill="#fffdf3"/></svg></div>');
 for(let n=0;n<44;n++)$('birds').insertAdjacentHTML('beforeend','<i class="glitter" style="left:'+Math.random()*100+'%;top:'+(79+Math.random()*20)+'%;animation-delay:-'+Math.random()*5+'s"></i>')
}
async function boot(){
 host.changed=()=>{if(ready)sync()};
 selectLanguage(host.language);
 if(!data.slot)data.slot=fresh(Math.min(59,data.wins));
 if(daily()&&(!data.daily||data.daily.day!==nowDay()))data.mode='slot';
 const backpay=creditIslands();
 const old=data.slot;
 if(backpay&&old.finish&&old.bonus&&old.id+1===data.wins&&data.wins%10===0)old.islandBonus=islandPrize(data.paidIslands-1);
 mark=run().highlight??-1;size();decorate();paint();save();
 const loads=[...document.images].map(img=>img.decode()).concat(document.fonts.ready);
 let completed=0;
 await Promise.allSettled(loads.map(p=>p.finally(()=>host.send('progress',45+Math.floor(54*(++completed)/loads.length)))));
 $('wait').hidden=true;
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 ready=true;host.send('progress',100);host.send('ready');
 event('ready');if(guided())event('tutorial_start',{replay:false});
 if(backpay)catchup(backpay);else if(run().finish)victory();else if(run().lost){if(run().reviveCredit)rescue();else lossDialog()}else event('level_start');
 sync()
}
boot()
