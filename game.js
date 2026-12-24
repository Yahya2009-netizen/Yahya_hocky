'use strict';
const W=600,H=1000,PR=26,MR=48,GOAL=230,WIN=7,STEP=1/120,MAXV=1500,PREFIX='yahya-hockey-v2-';
const $=id=>document.getElementById(id);
const cv=$('c'),g=cv.getContext('2d');
let mode=null,level=1,running=false,paused=false;
let puck,me,foe,score,serveT=0,view={s:1,x:0,y:0};
let peer=null,conn=null,isHost=false,lastMsg=0,netT=0,sfxQ=[];

/* ---------- settings + languages ---------- */
let set={lang:'ar',gfx:2,vol:70,vibe:true,powers:true,music:true,crowd:true};
try{const d=JSON.parse(localStorage.getItem('yh-settings'));
  if(d)set=Object.assign(set,d);else if(localStorage.getItem('yh-mute')==='1')set.vol=0}catch(e){}
if(!['ar','fr','en'].includes(set.lang))set.lang='ar';
if(![0,1,2].includes(set.gfx))set.gfx=2;
set.vol=Number.isFinite(set.vol)?Math.min(100,Math.max(0,set.vol)):70;
const saveSet=()=>{try{localStorage.setItem('yh-settings',JSON.stringify(set))}catch(e){}};
const L={ /* Arabic is the key: [French, English] */
'ضد الذكاء الاصطناعي':['Contre l’IA','Versus AI'],'3 مستويات، بلا أنترنت':['3 niveaux, hors ligne','3 levels, offline'],
'زوج لاعبين':['Deux joueurs','Two players'],'في تيليفون واحد':['Sur un seul téléphone','On one phone'],
'أونلاين':['En ligne','Online'],'العب مع صاحبك':['Jouez avec un ami','Play with a friend'],
'يخدم في نسخة GitHub':['Dans la version GitHub','In the GitHub version'],
'المتجر':['Boutique','Shop'],'حلبات، كرات وأقراص':['Terrains, palets, maillets','Tables, pucks, paddles'],
'الإعدادات':['Réglages','Settings'],'ثبّت اللعبة':['Installer le jeu','Install the game'],
'الأول اللي يوصل لـ 7 يربح':['Premier à 7 buts','First to 7 wins'],
'الحلبات':['Terrains','Tables'],'الكرات':['Palets','Pucks'],'الأقراص':['Maillets','Paddles'],
'كود التفعيل':['Code d’activation','Activation code'],'فعّل':['Activer','Redeem'],'رجوع':['Retour','Back'],
'اختار المستوى':['Choisissez le niveau','Choose a level'],'ساهل':['Facile','Easy'],'متوسط':['Moyen','Medium'],'صعيب':['Difficile','Hard'],
'دير غرفة جديدة':['Créer un salon','Create a room'],'الكود':['CODE','CODE'],'ادخل للغرفة':['Rejoindre','Join'],
'ابعث الرابط لصاحبك':['Envoyer le lien','Send the link'],'إلغاء':['Annuler','Cancel'],
'وقفة':['Pause','Paused'],'كمّل':['Reprendre','Resume'],'القائمة الرئيسية':['Menu principal','Main menu'],
'اللغة':['Langue','Language'],'الجرافيك':['Graphismes','Graphics'],'ضعيف':['Faible','Low'],'عالي':['Élevé','High'],
'إذا اللعبة ثقيلة اختار ضعيف':['Choisissez Faible si le jeu rame','Pick Low if the game lags'],
'الصوت':['Son','Sound'],'الاهتزاز':['Vibration','Vibration'],'مفعّل':['Activé','On'],'مطفي':['Désactivé','Off'],
'البحر':['Mer','Sea'],'الثلج':['Glace','Ice'],'الصحراء':['Désert','Desert'],'الملعب':['Stade','Stadium'],'الفضاء':['Espace','Space'],'البركان':['Volcan','Volcano'],
'كلاسيك':['Classique','Classic'],'الليمون':['Citron','Lemon'],'كرة القدم':['Football','Football'],'كرة السلة':['Basket','Basketball'],'الأرض':['Terre','Earth'],'النار':['Feu','Fire'],'المكوك الفضائي':['Navette spatiale','Space shuttle'],
'ذهبي':['Doré','Gold'],'أزرق':['Bleu','Blue'],'بنفسجي':['Violet','Purple'],'النمر':['Tigre','Tiger'],'التاج':['Couronne','Crown'],'الجمجمة':['Crâne','Skull'],'الفضائي':['Alien','Alien'],
'مختار':['Choisi','Selected'],'اختار':['Choisir','Use'],
'ما عندكش دراهم كافية. اربح ماتشات!':['Pas assez de pièces. Gagnez des matchs !','Not enough coins. Win some matches!'],
'تفعّل! كلش تحل 🎉':['Activé ! Tout est débloqué 🎉','Redeemed! Everything is unlocked 🎉'],'الكود غالط':['Code incorrect','Wrong code'],
'هدف!':['BUT !','GOAL!'],'ربحت! 🏆':['Gagné ! 🏆','You win! 🏆'],'خسرت':['Perdu','You lose'],'عاود':['Rejouer','Play again'],
'ربح اللاعب لي تحت 🏆':['Le joueur du bas gagne 🏆','Bottom player wins 🏆'],'ربح اللاعب لي فوق 🏆':['Le joueur du haut gagne 🏆','Top player wins 🏆'],
'ما لقيناش هاذ الغرفة':['Salon introuvable','Room not found'],'مشكل في الاتصال، عاود جرب':['Problème de connexion, réessayez','Connection problem, try again'],
'صاحبك خرج من اللعبة':['Votre ami a quitté','Your friend left'],'لازم أنترنت باش تلعب أونلاين':['Internet requis pour jouer en ligne','You need internet to play online'],
'راني نحضر في الغرفة...':['Création du salon…','Creating the room…'],'عطي هاذ الكود لصاحبك واستنى':['Donnez ce code à votre ami','Give this code to your friend'],
'تنسخ الرابط ✓':['Lien copié ✓','Link copied ✓'],'راني ندخل للغرفة...':['Connexion au salon…','Joining the room…'],
'ما قدرناش نتصلو. جربو الزوج في نفس الويفي':['Connexion impossible. Essayez le même Wi‑Fi','Could not connect. Try the same Wi‑Fi'],
'لاعبين في تليفون واحد':['2 joueurs, 1 téléphone','2 players, 1 phone'],'اللعب أونلاين':['Jouer en ligne','Play online'],
'الإنجازات':['Succès','Awards'],'الإحصائيات':['Stats','Stats'],'الاسم':['Nom','Name'],
'الماتشات':['Matchs','Matches'],'ربحت':['Victoires','Wins'],'أهداف سجلتها':['Buts marqués','Goals scored'],'أهداف دخلت فيك':['Buts encaissés','Goals conceded'],
'أول فوز':['Première victoire','First win'],'اربح 10 ماتشات':['Gagnez 10 matchs','Win 10 matches'],'سجل 50 هدف':['Marquez 50 buts','Score 50 goals'],'اغلب المستوى الصعيب':['Battez le niveau difficile','Beat the hard level'],'اربح ماتش أونلاين':['Gagnez en ligne','Win an online match'],'العب 25 ماتش':['Jouez 25 matchs','Play 25 matches'],
'كرة كبيرة!':['Gros palet !','Big puck!'],'المرمى صغار!':['Petit but !','Small goal!'],'تجمد!':['Gelé !','Frozen!'],
'ارجع غدوة':['Revenez demain','Come back tomorrow'],'جائزة اليوم':['Cadeau du jour','Daily reward'],
'طريقة اللعب':['Mode de jeu','Game mode'],'قدرات خاصة':['Bonus','Power-ups'],'الموسيقى':['Musique','Music'],'صوت الجمهور':['Public','Crowd'],
'التعليمات':['Comment jouer','How to play'],'تخطي':['Passer','Skip'],'التالي':['Suivant','Next'],'يلا نلعبو':['Jouer','Let’s play'],
'حرك القرص':['Déplacez le maillet','Move your paddle'],'كيفاش تربح':['Pour gagner','How to win'],'القدرات الخاصة':['Les bonus','Power-ups'],'طرق اللعب':['Modes de jeu','Game modes'],'الدراهم والمتجر':['Pièces et boutique','Coins and shop'],
'حط صبعك على الجهة تاعك وجرو.\nاضرب الكرة وسجل في مرمى الخصم.':['Faites glisser votre doigt dans votre camp.\nFrappez le palet et marquez.','Drag your finger on your side.\nHit the puck into the other goal.'],
'الأول اللي يوصل لـ 7 أهداف يربح.':['Le premier à 7 buts gagne.','First to 7 goals wins.'],
'قيس الأيقونة بالكرة:\n➕ الكرة تكبر\n🛡️ مرماك يصغار\n❄️ الخصم يتجمد ثانيتين\nتقدر تطفيهم من الإعدادات.':['Touchez l’icône avec le palet :\n➕ palet plus gros\n🛡️ votre but rétrécit\n❄️ adversaire gelé 2 s\nDésactivables dans les réglages.','Hit the icon with the puck:\n➕ bigger puck\n🛡️ your goal shrinks\n❄️ opponent frozen 2s\nYou can turn them off in Settings.'],
'🤖 ضد الذكاء الاصطناعي: بلا أنترنت.\n👥 زوج لاعبين: كل واحد في جهتو.\n🌐 أونلاين: واحد يدير غرفة ويعطي الكود لصاحبو.':['🤖 Contre l’IA : hors ligne.\n👥 Deux joueurs : chacun son camp.\n🌐 En ligne : créez un salon et partagez le code.','🤖 Versus AI: offline.\n👥 Two players: one side each.\n🌐 Online: create a room and share the code.'],
'اربح دراهم من الأهداف والماتشات والجائزة اليومية، وشري حلبات وكرات وأقراص.':['Gagnez des pièces (buts, matchs, cadeau du jour) pour acheter terrains, palets et maillets.','Earn coins from goals, matches and the daily reward to buy tables, pucks and paddles.'],
'الملف الشخصي':['Profil','Profile'],'الشخصية':['Personnage','Character'],'لون الإطار':['Couleur du cadre','Frame colour'],
'التحديات':['Défis','Challenges'],'تحديات اليوم':['Défis du jour','Daily challenges'],'تحديات الأسبوع':['Défis de la semaine','Weekly challenges'],
'الخصم':['Adversaire','Opponent'],'الكمبيوتر':['Ordinateur','Computer'],'لاعب 2':['Joueur 2','Player 2'],
'سجل 5 أهداف':['Marquez 5 buts','Score 5 goals'],'العب 3 ماتشات':['Jouez 3 matchs','Play 3 matches'],'اربح ماتشين':['Gagnez 2 matchs','Win 2 matches'],'سجل 10 أهداف':['Marquez 10 buts','Score 10 goals'],
'اربح وما تاكلش أكثر من 3':['Gagnez en encaissant 3 buts max','Win conceding 3 or fewer'],'اربح في المستوى الصعيب':['Gagnez en difficile','Win on hard'],
'العب 20 ماتش':['Jouez 20 matchs','Play 20 matches'],'اربح 5 وما تاكلش أكثر من 3':['5 victoires avec 3 buts max encaissés','5 wins conceding 3 or fewer'],'اربح 3 في المستوى الصعيب':['3 victoires en difficile','Win 3 on hard'],
'تقطع الاتصال، راني نعاود نتصل...':['Connexion coupée, reconnexion…','Connection lost, reconnecting…'],
'صاحبك خرج مؤقتا، نستناو فيه...':['Votre ami est parti un instant…','Waiting for your friend to come back…'],
'الغرفة فيها لاعب':['Salon complet','Room is full'],
'اكتب رسالة...':['Écrivez un message…','Type a message…'],'ابعث':['Envoyer','Send'],'سكر':['Fermer','Close'],
'مليحة!':['Bien joué !','Nice one!'],'حظ موفق':['Bonne chance','Good luck'],'عاود؟':['Encore ?','Rematch?'],
'🔔 رجع رسائل صاحبك':['🔔 Réactiver les messages','🔔 Unmute messages'],'🔕 اسكت رسائل صاحبك':['🔕 Masquer ses messages','🔕 Mute messages'],
'تقطع الاتصال':['Connexion perdue','Connection lost'],'استنى...':['Patientez…','Waiting…']
};
const tr=k=>set.lang==='ar'?k:(L[k]?L[k][set.lang==='fr'?0:1]:k);
const vibrate=p=>{if(set.vibe&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}};

/* ---------- sound ---------- */
let ac=null;
function beep(f,d=.06,v=.15){
  if(!set.vol)return;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();
    const o=ac.createOscillator(),a=ac.createGain();o.type='triangle';o.frequency.value=f;
    a.gain.setValueAtTime(v*set.vol/70,ac.currentTime);a.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);
    o.connect(a).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}
}
const SFX={hit:()=>beep(420),wall:()=>{beep(180,.09,.22);beep(720,.05,.08)},goal:()=>{beep(520,.15);setTimeout(()=>beep(780,.3),140)}};
function sfx(n){SFX[n]();if(mode==='net'&&isHost)sfxQ.push(n)}

/* ---------- shop ---------- */
const CATALOG={
  arena:[
    {n:'البحر',p:0,bg:'#14505a',line:'#e9d8a6'},
    {n:'الثلج',p:100,bg:'#cfe9f3',line:'#2b6c94'},
    {n:'الصحراء',p:150,bg:'#b9793f',line:'#ffe8b8'},
    {n:'الملعب',p:200,bg:'#2e7d3a',line:'#ffffff',stripes:1},
    {n:'الفضاء',p:300,bg:'#151233',line:'#9d8cff',stars:1},
    {n:'البركان',p:400,bg:'#3a1512',line:'#ff6a2b'}],
  puck:[
    {n:'كلاسيك',p:0,c:'#fdf3df',d:'#e9d8a6'},
    {n:'الليمون',p:60,c:'#d9f24b',d:'#8fae16'},
    {n:'كرة القدم',p:120,e:'⚽'},
    {n:'كرة السلة',p:150,e:'🏀'},
    {n:'الأرض',p:200,e:'🌍'},
    {n:'النار',p:300,e:'🔥'},
    {n:'المكوك الفضائي',p:350,ship:1}],
  mallet:[
    {n:'ذهبي',p:0,c:'#ffc857',d:'#b9801d'},
    {n:'أزرق',p:80,c:'#4cc9f0',d:'#1d6f8c'},
    {n:'بنفسجي',p:120,c:'#b892ff',d:'#6a42b8'},
    {n:'النمر',p:200,c:'#ffa62b',d:'#7a3d00',e:'🐯'},
    {n:'التاج',p:300,c:'#ffd60a',d:'#8a6d00',e:'👑'},
    {n:'الجمجمة',p:350,c:'#e5e5e5',d:'#444444',e:'💀'},
    {n:'الفضائي',p:250,c:'#7dff6a',d:'#14532d',e:'👽'}]};
let save={coins:0,own:{arena:[0],puck:[0],mallet:[0]},use:{arena:0,puck:0,mallet:0},all:false};
try{const s=JSON.parse(localStorage.getItem('yh-shop'));if(s&&s.own&&s.use)save=s}catch(e){}
save.coins=Number.isFinite(save.coins)&&save.coins>0?Math.floor(save.coins):0;
save.all=save.all===true;
for(const k in CATALOG){
  if(!Array.isArray(save.own[k]))save.own[k]=[0];
  if(!CATALOG[k][save.use[k]])save.use[k]=0;
}
const keep=()=>{try{localStorage.setItem('yh-shop',JSON.stringify(save))}catch(e){}};
const skin=k=>CATALOG[k][save.use[k]]||CATALOG[k][0];
let tab='arena';
function preview(it,k){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');x.scale(2,2);
  if(k==='arena'){x.fillStyle=it.bg;x.fillRect(8,2,48,60);x.strokeStyle=it.line;x.lineWidth=3;x.strokeRect(8,2,48,60);x.beginPath();x.moveTo(8,32);x.lineTo(56,32);x.stroke();x.beginPath();x.arc(32,32,10,0,7);x.stroke()}
  else if(k==='puck')drawPuck(x,32,32,26,it);else drawMallet(x,32,32,30,it);
  return c;
}
function shop(){
  wallet();
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('sel',b.dataset.tab===tab));
  $('items').replaceChildren(...CATALOG[tab].map((it,i)=>{
    const b=document.createElement('button'),own=save.all||save.own[tab].includes(i),sel=save.use[tab]===i;
    b.className='item'+(sel?' sel':'');
    const nm=document.createElement('b'),st=document.createElement('span');nm.textContent=tr(it.n);st.textContent=sel?'✓ '+tr('مختار'):own?tr('اختار'):'🪙 '+it.p;
    b.append(preview(it,tab),nm,st);
    b.onclick=()=>{
      if(!own){
        if(save.coins<it.p){$('promomsg').textContent=tr('ما عندكش دراهم كافية. اربح ماتشات!');return}
        save.coins-=it.p;save.own[tab].push(i);
      }
      save.use[tab]=i;keep();$('promomsg').textContent='';shop();
    };
    return b;
  }));
}
/* The code itself is not in the files. This only hides it from a casual look:
   real protection needs a server. */
const PROMO='9a6b99cfbfd213ef3468318c4992442761d078f7cf12278f0c42296cd910158f';
async function codeHash(text){
  const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(text),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('yahya-hockey/promo/1'),iterations:200000},key,256);
  return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('');
}
async function redeem(){
  const text=$('promo').value.trim().toLowerCase();
  if(!text||$('redeem').disabled)return;
  $('redeem').disabled=true;$('promomsg').textContent='...';
  let ok=false;try{ok=await codeHash(text)===PROMO}catch(e){}
  if(ok){save.all=true;keep();$('promo').value=''}
  $('promomsg').textContent=tr(ok?'تفعّل! كلش تحل 🎉':'الكود غالط');
  $('redeem').disabled=false;shop();
}

/* ---------- wall effects ---------- */
let rings=[];
function wallFx(){
  if(!set.gfx)return;
  vibrate(15);
  const sides=[[puck.x,0,puck.y],[W-puck.x,W,puck.y],[puck.y,puck.x,0],[H-puck.y,puck.x,H]].sort((a,b)=>a[0]-b[0]);
  const x=sides[0][1],y=sides[0][2],c=skin('arena').line;
  rings.push({x,y,t:.35,c});
  for(let i=0;i<(set.gfx>1?14:7);i++){
    const a=Math.random()*Math.PI*2,v=150+Math.random()*450;
    let vx=Math.cos(a)*v,vy=Math.sin(a)*v; /* sparks fly back into the table */
    if(x===0)vx=Math.abs(vx);if(x===W)vx=-Math.abs(vx);if(y===0)vy=Math.abs(vy);if(y===H)vy=-Math.abs(vy);
    parts.push({x,y,vx,vy,life:.25+Math.random()*.3,c:i%2?c:'#ffd23f',r:3+Math.random()*4});
  }
}

/* ---------- goal effects ---------- */
let trail=[],parts=[],fx=0,fxY=0,seen=0;
function watchGoals(){
  const total=score[0]+score[1];
  if(total>seen){
    const mine=score[0]>lastScore[0];
    fx=1.4;fxY=mine?0:H;
    const cols=['#ffc857','#ff7a59','#4cc9f0','#d9f24b','#b892ff','#ffffff'];
    for(let i=0;i<[0,50,110][set.gfx];i++){
      const a=Math.random()*Math.PI,v=250+Math.random()*850;
      parts.push({x:W/2+(Math.random()-.5)*GOAL,y:fxY,vx:Math.cos(a)*v,vy:Math.sin(a)*v*(mine?1:-1),life:.7+Math.random()*.9,c:cols[i%cols.length],r:5+Math.random()*9});
    }
    if(mine&&mode!=='two'){save.coins+=10;keep();wallet();progress('goals')}
    vibrate(120);cheer();cheerUntil=performance.now()+2300;
  }
  seen=total;lastScore=score.slice();
}
let lastScore=[0,0];
function drawEffects(dt){
  if(fx>0){
    fx-=dt;const k=Math.max(fx/1.4,0);
    g.globalAlpha=k*.45;g.fillStyle=fxY?'#ff7a59':'#ffc857';g.fillRect(0,0,W,H);
    g.globalAlpha=k;g.strokeStyle='#fff';g.lineWidth=10*k;g.beginPath();g.arc(W/2,fxY,(1-k)*600,0,7);g.stroke();
    g.globalAlpha=Math.min(1,k*2);g.textAlign='center';g.textBaseline='middle';
    g.font='900 '+(100+40*k)+'px system-ui';g.lineWidth=10;g.strokeStyle='#10262b';
    g.strokeText(tr('هدف!'),W/2,H/2);g.fillStyle='#fff';g.fillText(tr('هدف!'),W/2,H/2);
    g.globalAlpha=1;
  }
  rings=rings.filter(r=>(r.t-=dt)>0);
  for(const r of rings){g.globalAlpha=r.t/.35;g.strokeStyle=r.c;g.lineWidth=8;g.beginPath();g.arc(r.x,r.y,(1-r.t/.35)*80+10,0,7);g.stroke()}
  parts=parts.filter(p=>(p.life-=dt)>0);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;g.globalAlpha=Math.min(1,p.life);disc(p.x,p.y,p.r,p.c)}
  g.globalAlpha=1;
}

/* ---------- state ---------- */
const mallet=y=>({x:W/2,y,tx:W/2,ty:y,vx:0,vy:0});
function reset(){score=[0,0];seen=0;lastScore=[0,0];parts=[];rings=[];trail=[];fx=0;clearPowers();pwMsg.t=0;clearTimeout(overT);me=mallet(H-130);foe=mallet(130);serve(Math.random()<.5?1:-1)}
function serve(dir){puck={x:W/2,y:H/2+dir*130,vx:0,vy:0};serveT=.8}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function setTarget(m,x,y,bottom){
  m.tx=clamp(x,MR,W-MR);
  m.ty=bottom?clamp(y,H/2+MR,H-MR):clamp(y,MR,H/2-MR);
}

/* ---------- physics (host / offline) ---------- */
function moveMallet(m){
  if(pw.freeze[m===me?0:1]>0){m.vx=m.vy=0;return}
  let dx=m.tx-m.x,dy=m.ty-m.y;const d=Math.hypot(dx,dy),max=2600*STEP;
  if(d>max){dx*=max/d;dy*=max/d}
  m.x+=dx;m.y+=dy;m.vx=dx/STEP;m.vy=dy/STEP;
}
function walls(){
  let hit=false;
  if(puck.x<pr){puck.x=pr;puck.vx=Math.abs(puck.vx)*.92;hit=true}
  if(puck.x>W-pr){puck.x=W-pr;puck.vx=-Math.abs(puck.vx)*.92;hit=true}
  const inGoal=Math.abs(puck.x-W/2)<goalW(puck.y<H/2?1:0)/2;
  if(!inGoal){
    if(puck.y<pr){puck.y=pr;puck.vy=Math.abs(puck.vy)*.92;hit=true}
    if(puck.y>H-pr){puck.y=H-pr;puck.vy=-Math.abs(puck.vy)*.92;hit=true}
  }
  if(hit&&Math.hypot(puck.vx,puck.vy)>120){sfx('wall');wallFx()}
}
function collide(m){
  let dx=puck.x-m.x,dy=puck.y-m.y,d=Math.hypot(dx,dy);const min=pr+MR;
  if(d>=min)return;
  if(!d){dx=0;dy=m===me?-1:1;d=1}
  const nx=dx/d,ny=dy/d;lastHit=m===me?0:1;
  puck.x=m.x+nx*min;puck.y=m.y+ny*min;
  const rel=(puck.vx-m.vx)*nx+(puck.vy-m.vy)*ny;
  if(rel<0){puck.vx-=1.85*rel*nx;puck.vy-=1.85*rel*ny;if(rel<-80)sfx('hit')}
}
function step(){
  if(mode==='ai')think();
  moveMallet(me);moveMallet(foe);
  if(serveT>0){serveT-=STEP;return}
  puck.x+=puck.vx*STEP;puck.y+=puck.vy*STEP;
  puck.vx*=.9965;puck.vy*=.9965;
  collide(me);collide(foe);walls();
  /* a mallet can squeeze the puck into a wall: push the mallet back */
  for(const m of [me,foe]){
    const dx=m.x-puck.x,dy=m.y-puck.y,d=Math.hypot(dx,dy);
    if(d<pr+MR-.5&&d>0){m.x=puck.x+dx/d*(pr+MR);m.y=puck.y+dy/d*(pr+MR)}
  }
  const v=Math.hypot(puck.vx,puck.vy);
  if(v>MAXV){puck.vx*=MAXV/v;puck.vy*=MAXV/v}
  if(set.powers)powers();
  if(puck.y<-pr)goal(0);else if(puck.y>H+pr)goal(1);
}
function goal(who){
  score[who]++;sfx('goal');clearPowers();
  if(score[who]>=WIN){serveT=1e9;puck={x:-99,y:H/2,vx:0,vy:0};finish()}
  else serve(who===0?-1:1);
}

/* ---------- AI (top side) ---------- */
const AI=[{speed:380,err:110,every:.32,attack:.6},{speed:700,err:50,every:.16,attack:.85},{speed:1250,err:10,every:.06,attack:1}];
let aiT=0,aiAim={x:W/2,y:130},slowT=0;
function predictX(y){
  if(puck.vy>=0)return puck.x;
  let x=puck.x+puck.vx*((y-puck.y)/puck.vy)-pr;const span=W-2*pr;
  x=((x%(2*span))+2*span)%(2*span);
  return (x>span?2*span-x:x)+pr;
}
function think(){
  const a=AI[level];
  aiT-=STEP;
  if(aiT<=0){
    aiT=a.every;
    const e=(Math.random()-.5)*2*a.err;
    const mine=puck.y<H/2,slow=Math.hypot(puck.vx,puck.vy)<550*a.attack;
    if(mine&&(slow||puck.vy>0)){
      if(puck.y<foe.y+10){ /* puck is behind: go around it, never push it into own goal */
        aiAim={x:puck.x+(puck.x<W/2?1:-1)*(pr+MR+10),y:Math.max(MR,puck.y-pr-MR)};
      }else if(Math.abs(foe.x-puck.x)<40&&puck.y-foe.y<pr+MR+60){
        aiAim={x:puck.x+e*.5,y:puck.y+60};
      }else aiAim={x:puck.x+e*.4,y:puck.y-pr-MR+5};
    }else if(puck.vy<0){
      aiAim={x:predictX(150)+e,y:150};
    }else aiAim={x:W/2+(puck.x-W/2)*.35+e*.5,y:120};
  }
  const max=a.speed*STEP;
  const ax=aiAim.x-foe.x,ay=aiAim.y-foe.y,ad=Math.hypot(ax,ay),k=ad>max?max/ad:1;
  setTarget(foe,foe.x+ax*k,foe.y+ay*k,false);
  /* puck resting out of reach or wedged: serve again */
  slowT=Math.hypot(puck.vx,puck.vy)<25&&serveT<=0?slowT+STEP:0;
  if(slowT>4){slowT=0;serve(puck.y<H/2?-1:1)}
}

/* ---------- screens ---------- */
function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  $('pause').style.display=id?'none':'block';
  if(id==='shop')shop();
}
function begin(){reset();running=true;paused=false;show(null);
  try{navigator.wakeLock&&navigator.wakeLock.request('screen').catch(()=>{})}catch(e){}}
let overT=0;
const pointers=new Map();
function finish(){
  running=false;const won=score[0]>score[1];record(won);
  $('result').textContent=tr(won?'ربحت! 🏆':'خسرت');
  $('final').textContent=score[0]+' - '+score[1];
  $('again').disabled=false;$('again').textContent=tr('عاود');
  if(won&&mode!=='two'){save.coins+=50;keep();wallet()}
  pointers.clear();
  if(mode==='two')$('result').textContent=tr(won?'ربح اللاعب لي تحت 🏆':'ربح اللاعب لي فوق 🏆');
  $('pause').style.display='none';
  clearTimeout(overT);overT=setTimeout(()=>show('over'),1500);
  if(mode==='net'&&isHost)send({t:'over',s:[score[1],score[0]]});
}
function quit(){
  if(mode==='net')send({t:'bye'});
  dropPeer();
  running=false;mode=null;pointers.clear();
  reset();show('menu');chatVisible();
}

/* ---------- online ---------- */
let roomCode='',myId=Math.random().toString(36).slice(2,12),rivalId=null,lost=0,away=0,ping=0,lastPi=0;
const send=d=>{if(conn&&conn.open)try{conn.send(d)}catch(e){}};
const held=()=>mode==='net'&&(lost>0||away>0);
function netBox(){
  const on=held();$('netbox').classList.toggle('on',on);
  if(!on)return;
  const limit=lost?30:60,left=Math.max(0,Math.ceil(limit-(performance.now()-(lost||away))/1000));
  $('nettext').textContent=tr(lost?'تقطع الاتصال، راني نعاود نتصل...':'صاحبك خرج مؤقتا، نستناو فيه...');
  $('netcount').textContent=left;
}
function dropPeer(){
  const p=peer;/* mode is already cleared by the callers */peer=null;conn=null;rivalId=null;lost=away=ping=0;roomCode='';netBox();chatVisible();
  links.forEach(l=>setTimeout(()=>l.close(),250));links=[];
  if(p)setTimeout(()=>p.destroy(),250); /* time for the last message to leave */
}
function fail(msg){
  clearTimeout(overT);running=false;mode=null;pointers.clear();dropPeer();
  show('wait');$('waitmsg').textContent=tr(msg);$('code').textContent='';$('share').hidden=true;
}
function waiting(msg,code){show('wait');$('waitmsg').textContent=tr(msg);$('code').textContent=code||'';$('share').hidden=true}
/* two routes: a direct PeerJS link (fast), and a relay when phones cannot reach each other */
let links=[];
const relayBase=code=>'yahyahockey/v2/'+code;
const relayReady=()=>links.some(l=>l.ready);
function newPeer(id){
  const p=id?new Peer(id,window.PEER_OPTS||{}):new Peer(window.PEER_OPTS||{});
  p.on('disconnected',()=>setTimeout(()=>revive(p),1500));
  p.on('error',e=>{ /* the relay may still work, so an error here is not the end */
    if(e.type==='peer-unavailable')p.unavailable=true;
  });
  return p;
}
function revive(p){if(p===peer&&p&&!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}}
function adopt(c){
  const old=conn;conn=null;if(old)old.close();
  wire(c);
}
/* messages arriving on the relay */
function relayMessage(text,link){
  let m;try{m=JSON.parse(text)}catch(e){return}
  if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,20}$/.test(m.id))return;
  const current=conn&&conn.relay&&conn.link===link&&conn.metadata.id===m.id;
  if(isHost){
    if(m.k==='join'){
      const target=relayBase(roomCode)+'/g/'+m.id,accept=()=>link.publish(target,JSON.stringify({id:myId,k:'accept'}));
      if(mode==='net'&&m.id!==rivalId)return link.publish(target,JSON.stringify({id:myId,k:'data',d:{t:'full'}}));
      if(mode==='net'&&conn&&conn.open)return current?accept():undefined; /* a live link stays */
      const c=relayConnection(link,target,myId,{id:m.id});adopt(c);accept();c.open=true;c.emit('open');
    }else if(current){
      if(m.k==='data'&&m.d)c_data(m.d);
      else if(m.k==='close'){conn.open=false;conn.emit('close')}
    }
    return;
  }
  if(m.k==='accept'){
    if(conn&&conn.open)return;
    const c=relayConnection(link,relayBase(roomCode)+'/h',myId,{id:m.id});adopt(c);c.open=true;c.emit('open');
  }else if(m.k==='data'&&m.d&&m.d.t==='full'&&mode!=='net')fail('الغرفة فيها لاعب');
  else if(current){
    if(m.k==='data'&&m.d)c_data(m.d);
    else if(m.k==='close'){conn.open=false;conn.emit('close')}
  }
}
const c_data=d=>conn.emit('data',d);
function openLinks(topic,onReady){links=RELAY_URLS.map(u=>mqttLink(u,topic,relayMessage,onReady))}
const askRelay=()=>links.forEach(l=>l.publish(relayBase(roomCode)+'/h',JSON.stringify({id:myId,k:'join'})));
function dial(){
  if(!peer||peer.destroyed)return;
  if(peer.disconnected)return revive(peer);
  if(!peer.open)return;
  const old=conn;conn=null;if(old)old.close();
  wire(peer.connect(PREFIX+roomCode,{serialization:'json',metadata:{id:myId}}));
}
function lose(){ /* the link died in the middle of a match: hold the game and get it back */
  if(mode!=='net'||lost)return;
  lost=performance.now();away=0;pointers.clear();
  const c=conn;conn=null;if(c)c.close();
  netBox();
  if(!isHost){redials=0;redial()}
}
let redials=0;
function redial(){
  if(!lost||mode!=='net')return;
  /* one direct try, then the relay */
  if(redials++===0)dial();
  else{if(conn&&!conn.open){const c=conn;conn=null;c.close()}askRelay()}
  setTimeout(redial,redials===1?5000:2000);
}
function wire(c){
  if(!c)return;
  conn=c;
  const opened=()=>{
    if(c!==conn)return;
    lastMsg=performance.now();rivalId=isHost?c.metadata&&c.metadata.id:PREFIX+roomCode;
    if(mode==='net'){ /* back after a cut: keep the score */
      lost=away=0;netBox();hello();
      if(isHost&&!running)send({t:'over',s:[score[1],score[0]]});
      return;
    }
    mode='net';rival={name:'',av:0,frame:1};hello();begin();chatVisible();
  };
  if(c.open)opened();else c.on('open',opened);
  c.on('data',d=>{if(c===conn&&d&&typeof d==='object')onData(d)});
  c.on('close',()=>{if(c===conn)lose()});
  c.on('error',()=>{if(c===conn)lose()});
}
function host(){
  if(!navigator.onLine)return fail('لازم أنترنت باش تلعب أونلاين');
  const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code=Array.from({length:5},()=>A[Math.random()*A.length|0]).join('');
  dropPeer();isHost=true;roomCode=code;waiting('راني نحضر في الغرفة...');
  const p=peer=newPeer(PREFIX+code);
  let shown=false;
  const ready=()=>{ /* the room is open as soon as either route is up */
    if(shown||p!==peer||mode==='net')return;
    shown=true;
    waiting('عطي هاذ الكود لصاحبك واستنى',code);
    $('share').hidden=false;
    $('share').onclick=()=>{
      const url=location.origin+location.pathname+'?room='+code;
      if(navigator.share)navigator.share({title:'Yahya Hockey',url}).catch(()=>{});
      else navigator.clipboard.writeText(url).then(()=>$('share').textContent=tr('تنسخ الرابط ✓'));
    };
  };
  openLinks(relayBase(code)+'/h',ready);
  setTimeout(()=>{if(p===peer&&!shown&&mode!=='net')fail('مشكل في الاتصال، عاود جرب')},20000);
  p.on('open',ready);
  p.on('connection',c=>{
    if(p!==peer)return;
    if(mode==='net'&&(!c.metadata||c.metadata.id!==rivalId)){ /* someone else: the room is taken */
      c.on('open',()=>{c.send({t:'full'});setTimeout(()=>c.close(),500)});return;
    }
    c.on('open',()=>{if(p!==peer||(mode==='net'&&conn&&conn.open&&conn.relay))return c.close();adopt(c)});
  });
}
function join(code){
  code=code.trim().toUpperCase();
  if(code.length!==5)return;
  if(!navigator.onLine)return fail('لازم أنترنت باش تلعب أونلاين');
  dropPeer();isHost=false;roomCode=code;
  waiting('راني ندخل للغرفة...',code);
  const p=peer=newPeer(),started=performance.now();
  let dialled=0;
  openLinks(relayBase(code)+'/g/'+myId,()=>{});
  p.on('open',()=>{if(p===peer&&mode!=='net'&&!dialled){dialled=performance.now();dial()}});
  const step=()=>{
    if(p!==peer||mode==='net')return;
    const now=performance.now();
    /* give the direct link a few seconds, then ask through the relay */
    if(dialled?now-dialled>6000||p.unavailable:now-started>5000){
      if(conn&&!conn.open){const c=conn;conn=null;c.close()}
      askRelay();
    }
    if(now-started>25000)return fail(!relayReady()&&!p.open?'مشكل في الاتصال، عاود جرب':'ما لقيناش هاذ الغرفة');
    setTimeout(step,1500);
  };
  step();
}
const flip=p=>[Math.round(W-p.x),Math.round(H-p.y),Math.round(-p.vx),Math.round(-p.vy)];
function onData(d){
  lastMsg=performance.now();
  if(d.t==='hi')return meet(d);
  if(d.t==='chat')return hear(d);
  if(d.t==='bye')return fail('صاحبك خرج من اللعبة');
  if(d.t==='full')return fail('الغرفة فيها لاعب');
  if(d.t==='pi')return send({t:'po',n:d.n});
  if(d.t==='po'){ping=Math.max(1,Math.round(performance.now()-d.n));return}
  if(d.t==='away'){away=d.v?performance.now():0;pointers.clear();netBox();return}
  if(isHost){
    if(d.t==='m'&&Number.isFinite(d.x)&&Number.isFinite(d.y))setTarget(foe,d.x,d.y,false);
    else if(d.t==='again'&&!running)rematch();
  }else{
    if(d.t==='s'&&Array.isArray(d.p)&&Array.isArray(d.h)&&Array.isArray(d.s)){
      if(!running){running=true;show(null)}
      [puck.x,puck.y,puck.vx,puck.vy]=d.p;[foe.x,foe.y]=d.h;
      score=d.s;serveT=d.w;unpackPowers(d.q);(d.f||[]).forEach(n=>{if(SFX[n])SFX[n]();if(n==='wall')wallFx();if(n.startsWith('pw:'))announce(n.slice(3))});
    }else if(d.t==='over'&&running){score=d.s;finish()}
  }
}
function rematch(){begin()}
function sync(){
  send({t:'s',p:flip(puck),h:flip(me),s:[score[1],score[0]],w:serveT>0?1:0,f:sfxQ.splice(0),q:packPowers()});
}
/* ---------- chat (online only) ---------- */
const QUICK=['👋','😂','😮','😡','🔥','👏','مليحة!','حظ موفق','عاود؟'];
let chatOff=false,lastSent=0,lastHeard=0;
const bubbleTimers={};
function bubble(id,text){
  const e=$(id);e.textContent=text;e.style.display='block';
  clearTimeout(bubbleTimers[id]);bubbleTimers[id]=setTimeout(()=>e.style.display='none',3500);
}
function say(text){
  text=String(text).trim().slice(0,60);
  if(!text||mode!=='net'||!conn||!conn.open||performance.now()-lastSent<800)return false;
  lastSent=performance.now();send({t:'chat',m:text});bubble('bubme',text);return true;
}
function hear(d){
  if(chatOff||typeof d.m!=='string'||performance.now()-lastHeard<500)return;
  lastHeard=performance.now();const text=d.m.slice(0,60);
  bubble('bubfoe',(rival.name?rival.name+': ':'')+text);beep(990,.08,.12);
}
const muteText=()=>$('chatmute').textContent=tr(chatOff?'🔔 رجع رسائل صاحبك':'🔕 اسكت رسائل صاحبك');
const closeChat=()=>{$('chat').classList.remove('on');if(document.activeElement===$('chatin')){$('chatin').blur();setTimeout(resize,350)}};
function chatVisible(){
  const on=mode==='net';$('chatbtn').style.display=on?'block':'none';
  if(!on){closeChat();$('bubfoe').style.display=$('bubme').style.display='none';chatOff=false}
}
$('chatbtn').onclick=()=>{
  if($('chat').classList.contains('on'))return closeChat();
  $('quick').replaceChildren(...QUICK.map(q=>{const b=document.createElement('button');b.textContent=tr(q);b.onclick=()=>{if(say(tr(q)))closeChat()};return b}));
  muteText();$('chat').classList.add('on');
};
const sendTyped=()=>{if(say($('chatin').value)){$('chatin').value='';closeChat()}};
$('chatsend').onclick=sendTyped;
$('chatin').onkeydown=e=>{if(e.key==='Enter')sendTyped()};
$('chatclose').onclick=closeChat;
$('chatmute').onclick=()=>{chatOff=!chatOff;muteText();if(chatOff)$('bubfoe').style.display='none'};
cv.addEventListener('pointerdown',closeChat); /* touching the table goes back to the game */

/* watchdog: keeps the link alive, measures delay, notices a silent drop */
setInterval(()=>{
  if(peer)revive(peer);
  if(mode!=='net')return;
  const now=performance.now();
  if(lost){if(now-lost>30000)fail('تقطع الاتصال');else netBox();return}
  if(away){if(now-away>60000)return fail('صاحبك خرج من اللعبة');netBox()}
  if(!conn||!conn.open)return;
  if(!isHost)send({t:'m',x:W-me.tx,y:H-me.ty});
  else send({t:'ping'});
  if(now-lastPi>2000){lastPi=now;send({t:'pi',n:now})}
  if(!document.hidden&&now-lastMsg>7000)lose();
},500);
document.addEventListener('visibilitychange',()=>{
  if(mode!=='net'){if(!document.hidden&&peer)revive(peer);return}
  send({t:'away',v:document.hidden});lastMsg=performance.now();
});
$('netquit').onclick=()=>quit();

/* ---------- input ---------- */
function point(e){
  if(!running||paused||held())return;
  if(mode==='net'&&!isHost&&pw.freeze[0]>0)return;
  if(mode==='two'){ /* each finger drives the mallet of the half it started in */
    const x=(e.clientX-view.x)/view.s,y=(e.clientY-view.y)/view.s,lift=e.pointerType==='touch'?40:0;
    if(e.type==='pointerdown')pointers.set(e.pointerId,y>H/2?me:foe);
    const m=pointers.get(e.pointerId);
    if(m)setTarget(m,x,m===me?y-lift:y+lift,m===me);
    return;
  }
  setTarget(me,(e.clientX-view.x)/view.s,(e.clientY-view.y)/view.s-(e.pointerType==='touch'?40:0),true);
  if(mode==='net'&&!isHost){
    me.x=me.tx;me.y=me.ty;
    if(performance.now()-netT>16){netT=performance.now();send({t:'m',x:W-me.tx,y:H-me.ty})}
  }
}
cv.addEventListener('pointerdown',point);cv.addEventListener('pointermove',point);
for(const n of ['pointerup','pointercancel'])cv.addEventListener(n,e=>pointers.delete(e.pointerId));
$('two').onclick=()=>{mode='two';begin()};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>show(b.dataset.go));
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{level=+b.dataset.level;mode='ai';aiAim={x:W/2,y:130};begin()});
document.querySelectorAll('.quit').forEach(b=>b.onclick=quit);
$('cancel').onclick=quit;
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;shop()});
$('redeem').onclick=redeem;
$('host').onclick=host;
$('join').onclick=()=>join($('joincode').value);
$('pause').onclick=()=>{paused=mode!=='net';pointers.clear();show('paused')};
$('resume').onclick=()=>{paused=false;show(null)};
$('again').onclick=()=>{
  if(mode==='net'&&!isHost){send({t:'again'});$('again').disabled=true;$('again').textContent=tr('استنى...')}
  else begin();
};
/* ---------- power-ups ---------- */
/* index 0 = bottom player, 1 = top player */
const POWERS={big:{icon:'➕',text:'كرة كبيرة!'},goal:{icon:'🛡️',text:'المرمى صغار!'},freeze:{icon:'❄️',text:'تجمد!'}};
let pr=PR,lastHit=0,pw,pwMsg={t:0,k:''};
function clearPowers(){pw={item:null,next:6,big:0,shrink:[0,0],freeze:[0,0]};pr=PR}
clearPowers();
const goalW=i=>pw.shrink[i]>0?GOAL*.6:GOAL;
const tone=(a,gap=100,d=.18)=>a.forEach((f,i)=>setTimeout(()=>beep(f,d,.18),i*gap));
function announce(k){pwMsg={t:1.4,k};tone([880,1175,1568],70,.12)}
function powers(){ /* runs on the host / offline only */
  pw.big=Math.max(0,pw.big-STEP);pr=pw.big>0?PR*1.6:PR;
  for(const i of[0,1]){pw.shrink[i]=Math.max(0,pw.shrink[i]-STEP);pw.freeze[i]=Math.max(0,pw.freeze[i]-STEP)}
  if(!pw.item){
    pw.next-=STEP;
    if(pw.next<=0){const k=Object.keys(POWERS);
      pw.item={k:k[Math.random()*k.length|0],x:80+Math.random()*(W-160),y:H/2+(Math.random()-.5)*260,life:9}}
    return;
  }
  const it=pw.item;it.life-=STEP;
  if(Math.hypot(puck.x-it.x,puck.y-it.y)<pr+34){
    if(it.k==='big')pw.big=8;
    else if(it.k==='goal')pw.shrink[lastHit]=8;
    else pw.freeze[1-lastHit]=2;
    announce(it.k);if(mode==='net')sfxQ.push('pw:'+it.k);
    pw.item=null;pw.next=7;
  }else if(it.life<=0){pw.item=null;pw.next=5}
}
/* what the guest needs, mirrored to its point of view */
const packPowers=()=>({i:pw.item&&{k:pw.item.k,x:Math.round(W-pw.item.x),y:Math.round(H-pw.item.y)},r:pr,s:[pw.shrink[1],pw.shrink[0]],f:[pw.freeze[1],pw.freeze[0]]});
function unpackPowers(q){if(!q)return;pw.item=q.i;pr=q.r;pw.shrink=q.s;pw.freeze=q.f}
function drawPowers(dt){
  if(pw.item){const {x,y,k}=pw.item,q=34+Math.sin(performance.now()/160)*3;
    disc(x,y,q+8,'rgba(255,255,255,.25)');disc(x,y,q,'#10204a');emoji(g,POWERS[k].icon,x,y,36)}
  [me,foe].forEach((m,i)=>{if(pw.freeze[i]>0){disc(m.x,m.y,MR+6,'rgba(150,225,255,.6)');emoji(g,'❄️',m.x,m.y,46)}});
  if(pwMsg.t>0){pwMsg.t-=dt;g.save();g.globalAlpha=Math.min(1,pwMsg.t*2);g.textAlign='center';g.textBaseline='middle';
    g.font='900 58px system-ui';g.lineWidth=9;g.strokeStyle='#0a1020';g.fillStyle='#4de3ff';
    g.strokeText(tr(POWERS[pwMsg.k].text),W/2,H/2+150);g.fillText(tr(POWERS[pwMsg.k].text),W/2,H/2+150);g.restore()}
}

/* ---------- music and crowd (generated, works offline) ---------- */
let musicTimer=0,beat=0,crowdGain=null;
function audio(){ac=ac||new (window.AudioContext||window.webkitAudioContext)();return ac}
function note(f,at,d,v,type){
  const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.value=f;
  a.gain.setValueAtTime(v*set.vol/70,at);a.gain.exponentialRampToValueAtTime(.001,at+d);
  o.connect(a).connect(ac.destination);o.start(at);o.stop(at+d);
}
const BASS=[110,87.3,130.8,98],ARP=[[220,262,330],[175,220,262],[262,330,392],[196,247,294]];
function musicStep(){
  if(!ac||ac.state!=='running'||!set.music||!set.vol)return;
  const bar=(beat/8|0)%4,t=ac.currentTime+.02;
  if(beat%4===0)note(BASS[bar],t,.45,.07,'sine');
  note(ARP[bar][[0,1,2,1][beat%4]]*(beat%8>3?2:1),t,.2,.025,'triangle');
  beat++;
}
function makeCrowd(){
  const buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=buf.getChannelData(0);
  let v=0;for(let i=0;i<d.length;i++){v=v*.6+(Math.random()*2-1)*.4;d[i]=v*(.8+.2*Math.sin(i/ac.sampleRate*Math.PI*2))}
  const src=ac.createBufferSource(),f=ac.createBiquadFilter();src.buffer=buf;src.loop=true;
  f.type='bandpass';f.frequency.value=700;f.Q.value=.6;crowdGain=ac.createGain();crowdGain.gain.value=0;
  src.connect(f).connect(crowdGain).connect(ac.destination);src.start();
}
function crowdLevel(){return set.crowd&&running&&!paused?.035*set.vol/70:0}
function cheer(){
  if(!crowdGain||!set.crowd||!set.vol)return;
  const t=ac.currentTime,a=crowdGain.gain;a.cancelScheduledValues(t);a.setValueAtTime(a.value,t);
  a.linearRampToValueAtTime(.45*set.vol/70,t+.25);a.linearRampToValueAtTime(crowdLevel(),t+2.2);
}
function startAudio(){ /* browsers only allow sound after a touch */
  try{audio();if(ac.state==='suspended'&&!document.hidden)ac.resume();
    if(!crowdGain)makeCrowd();if(!musicTimer)musicTimer=setInterval(musicStep,210)}catch(e){}
}
addEventListener('pointerdown',startAudio);
setInterval(()=>{if(crowdGain&&performance.now()>cheerUntil)crowdGain.gain.setTargetAtTime(crowdLevel(),ac.currentTime,.3)},300);
let cheerUntil=0;
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});

/* ---------- how to play ---------- */
const TUTORIAL=[
  ['👆','حرك القرص','حط صبعك على الجهة تاعك وجرو.\nاضرب الكرة وسجل في مرمى الخصم.'],
  ['🏆','كيفاش تربح','الأول اللي يوصل لـ 7 أهداف يربح.'],
  ['⚡','القدرات الخاصة','قيس الأيقونة بالكرة:\n➕ الكرة تكبر\n🛡️ مرماك يصغار\n❄️ الخصم يتجمد ثانيتين\nتقدر تطفيهم من الإعدادات.'],
  ['🎮','طرق اللعب','🤖 ضد الذكاء الاصطناعي: بلا أنترنت.\n👥 زوج لاعبين: كل واحد في جهتو.\n🌐 أونلاين: واحد يدير غرفة ويعطي الكود لصاحبو.'],
  ['🪙','الدراهم والمتجر','اربح دراهم من الأهداف والماتشات والجائزة اليومية، وشري حلبات وكرات وأقراص.']];
let tutStep=0;
function tutDraw(){
  const [icon,title,text]=TUTORIAL[tutStep];
  $('tuticon').textContent=icon;$('tuttitle').textContent=tr(title);$('tuttext').textContent=tr(text);
  $('tutnext').textContent=tr(tutStep===TUTORIAL.length-1?'يلا نلعبو':'التالي');
  $('tutdots').replaceChildren(...TUTORIAL.map((_,i)=>{const d=document.createElement('i');if(i===tutStep)d.className='on';return d}));
}
function openTutorial(){tutStep=0;tutDraw();show('tutorial')}
function closeTutorial(){try{localStorage.setItem('yh-tut','1')}catch(e){}show('menu')}
$('tutnext').onclick=()=>{if(tutStep<TUTORIAL.length-1){tutStep++;tutDraw()}else closeTutorial()};
$('tutskip').onclick=closeTutorial;
document.querySelector('.help').onclick=openTutorial;

/* ---------- player character ---------- */
const AVATARS=['cat','🦁','🐺','🦊','🐼','🤖','👽','🥷','🧙','👑'];
const FRAMES=['#2f8dff','#ff3d5e','#35e06a','#ffb938','#c45cff','#f5f5f5'];
const pick=(list,i)=>list[Number.isInteger(i)&&i>=0&&i<list.length?i:0];
let rival={name:'',av:5,frame:1};
function avatarNode(av){
  if(pick(AVATARS,av)!=='cat')return document.createTextNode(pick(AVATARS,av));
  const im=document.createElement('img');im.src=$('catimg').src;im.alt='';return im;
}
function character(){
  for(const e of[document.querySelector('.av'),$('bigav')]){e.replaceChildren(avatarNode(stats.av));e.style.borderColor=pick(FRAMES,stats.frame)}
}
function drawPickers(){
  $('pname').value=stats.name;
  $('avatars').replaceChildren(...AVATARS.map((_,i)=>{const b=document.createElement('button');b.className=i===(stats.av||0)?'sel':'';b.append(avatarNode(i));
    b.onclick=()=>{stats.av=i;saveStats();character();drawPickers()};return b}));
  $('frames').replaceChildren(...FRAMES.map((c,i)=>{const b=document.createElement('button');b.className=i===(stats.frame||0)?'sel':'';b.style.background=c;b.setAttribute('aria-label',c);
    b.onclick=()=>{stats.frame=i;saveStats();character();drawPickers()};return b}));
}
function badge(who,y,flip){
  g.save();g.translate(flip?W-20:20,y);if(flip)g.rotate(Math.PI);g.globalAlpha=.85;
  disc(24,0,22,'#12204a');g.lineWidth=4;g.strokeStyle=pick(FRAMES,who.frame);g.beginPath();g.arc(24,0,22,0,7);g.stroke();
  if(pick(AVATARS,who.av)==='cat'&&$('catimg').complete){g.save();g.beginPath();g.arc(24,0,20,0,7);g.clip();g.drawImage($('catimg'),4,-20,40,40);g.restore()}
  else emoji(g,pick(AVATARS,who.av),24,0,26);
  g.fillStyle='#fff';g.font='700 24px system-ui';g.textAlign='left';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.6)';
  g.strokeText(who.name,54,0);g.fillText(who.name,54,0);g.restore();
}
function drawBadges(){
  if(!mode)return;
  if(mode==='net'&&ping){g.save();g.direction='ltr';g.textAlign='left';g.textBaseline='middle';g.font='700 22px system-ui';
    g.fillStyle=ping<120?'#5dff8a':ping<250?'#ffd23f':'#ff5d6c';g.fillText('● '+ping+' ms'+(conn&&conn.relay?' 🌐':''),18,30);g.restore()}
  const mine={name:stats.name||'Yahya',av:stats.av,frame:stats.frame};
  const other=mode==='net'?{...rival,name:rival.name||tr('الخصم')}:mode==='ai'?{name:tr('الكمبيوتر'),av:5,frame:1}:{name:tr('لاعب 2'),av:1,frame:1};
  badge(mine,H/2+34,false);
  badge(other,H/2-34,mode==='two');
}
const hello=()=>send({t:'hi',n:stats.name,a:stats.av||0,f:stats.frame||0});
const meet=d=>{rival={name:String(d.n||'').slice(0,12),av:d.a,frame:d.f}};

/* ---------- daily and weekly challenges ---------- */
/* [id, text, counter, target, reward] */
const DAILY=[['d1','سجل 5 أهداف','goals',5,40],['d2','العب 3 ماتشات','played',3,40],['d3','اربح ماتشين','won',2,60],['d4','سجل 10 أهداف','goals',10,70],['d5','اربح وما تاكلش أكثر من 3','clean',1,70],['d6','اربح في المستوى الصعيب','hard',1,100]];
const WEEKLY=[['w1','سجل 50 هدف','goals',50,300],['w2','اربح 10 ماتشات','won',10,350],['w3','العب 20 ماتش','played',20,250],['w4','اربح 5 وما تاكلش أكثر من 3','clean',5,400],['w5','اربح 3 في المستوى الصعيب','hard',3,500]];
function periodKey(weekly){
  const d=new Date();
  if(weekly)d.setDate(d.getDate()-(d.getDay()+1)%7); /* weeks start on Saturday */
  return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
}
/* the same three for everyone on a given day or week */
function chosen(list,key){
  let n=[...key].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
  const pool=[...list],out=[];
  while(out.length<3){n=(n*1103515245+12345)>>>0;out.push(pool.splice((n>>>16)%pool.length,1)[0])}
  return out;
}
let ch={};
try{ch=JSON.parse(localStorage.getItem('yh-challenges'))||{}}catch(e){}
for(const k of['day','week']){const s=ch[k];if(s&&!(typeof s.p==='object'&&s.p&&Array.isArray(s.got)))delete ch[k]}
const saveCh=()=>{try{localStorage.setItem('yh-challenges',JSON.stringify(ch))}catch(e){}};
function period(name){
  const key=periodKey(name==='week');
  if(!ch[name]||ch[name].key!==key)ch[name]={key,p:{},got:[]};
  return ch[name];
}
function progress(counter,n=1){
  if(n<=0)return;
  for(const name of['day','week']){const s=period(name);s.p[counter]=(s.p[counter]||0)+n}
  saveCh();chBadge();
}
const ready=name=>{const s=period(name);return chosen(name==='day'?DAILY:WEEKLY,s.key).filter(c=>(s.p[c[2]]||0)>=c[3]&&!s.got.includes(c[0])).length};
function chBadge(){const e=document.querySelector('#chbtn em'),n=ready('day')+ready('week');e.textContent=n;e.style.display=n?'block':'none'}
function drawChallenges(){
  for(const [name,list,title,box] of[['day',DAILY,'تحديات اليوم','chday'],['week',WEEKLY,'تحديات الأسبوع','chweek']]){
    const s=period(name);
    $(box).replaceChildren(el('h3','',tr(title)),...chosen(list,s.key).map(([id,text,counter,need,prize])=>{
      const have=Math.min(s.p[counter]||0,need),got=s.got.includes(id);
      const row=el('div','ch',''),info=el('div','',''),bar=el('i','',''),fill=el('u','','');
      fill.style.width=have/need*100+'%';bar.append(fill);
      info.append(el('b','',tr(text)),bar,el('small','',have+' / '+need));
      const b=el('button',have>=need&&!got?'primary':'',got?'✓':'+'+prize+' 🪙');b.dir='ltr';b.disabled=got||have<need;
      b.onclick=()=>{const now=period(name);if(now!==s||now.got.includes(id))return drawChallenges();
        now.got.push(id);saveCh();save.coins+=prize;keep();wallet();tone([784,988,1319]);chBadge();drawChallenges()};
      row.append(info,b);return row;
    }));
  }
}

/* ---------- daily reward ---------- */
const dayKey=(shift=0)=>{const d=new Date();d.setDate(d.getDate()+shift);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
let daily={last:'',streak:0};
try{Object.assign(daily,JSON.parse(localStorage.getItem('yh-daily'))||{})}catch(e){}
if(!Number.isFinite(daily.streak)||daily.streak<0)daily.streak=0;
const nextStreak=()=>daily.last===dayKey(-1)?daily.streak+1:1;
const prizeFor=n=>50+10*(Math.min(n,7)-1);
function dailyButton(){
  const done=daily.last===dayKey(),b=$('daily');
  b.disabled=done;
  b.textContent=done?'✓ '+tr('ارجع غدوة'):'🎁 '+tr('جائزة اليوم')+' \u2066+'+prizeFor(nextStreak())+'\u2069';
}
$('daily').onclick=()=>{
  if(daily.last===dayKey())return;
  daily={streak:nextStreak(),last:dayKey()};save.coins+=prizeFor(daily.streak);keep();
  try{localStorage.setItem('yh-daily',JSON.stringify(daily))}catch(e){}
  wallet();dailyButton();startAudio();tone([659,880,1175],100,.2);
};

/* ---------- profile, statistics, achievements ---------- */
let stats={name:'Yahya',played:0,won:0,lost:0,gf:0,ga:0,hard:0,online:0};
try{Object.assign(stats,JSON.parse(localStorage.getItem('yh-stats'))||{})}catch(e){}
for(const k of['played','won','lost','gf','ga','hard','online'])if(!Number.isFinite(stats[k])||stats[k]<0)stats[k]=0;
stats.name=String(stats.name||'').slice(0,12);
const saveStats=()=>{try{localStorage.setItem('yh-stats',JSON.stringify(stats))}catch(e){}};
function record(won){ /* two players on one phone do not count */
  if(mode!=='ai'&&mode!=='net')return;
  progress('played');if(won){progress('won');if(score[1]<=3)progress('clean');if(mode==='ai'&&level===2)progress('hard')}
  stats.played++;stats[won?'won':'lost']++;stats.gf+=score[0];stats.ga+=score[1];
  if(won&&mode==='ai'&&level===2)stats.hard++;
  if(won&&mode==='net')stats.online++;
  saveStats();profile();
}
const xp=()=>stats.won*30+stats.lost*10;
function profile(){
  const lv=1+Math.floor(xp()/100);
  document.querySelectorAll('.pname').forEach(e=>e.textContent=stats.name||'Yahya');
  document.querySelectorAll('.lv').forEach(e=>e.textContent='Lv.'+lv);
  document.querySelector('.profile u').style.width=xp()%100+'%';
  $('xp').textContent=xp()%100+' / 100 XP';
}
const AWARDS=[['🥇','أول فوز','won',1],['🏅','اربح 10 ماتشات','won',10],['⚽','سجل 50 هدف','gf',50],['🤖','اغلب المستوى الصعيب','hard',1],['🌐','اربح ماتش أونلاين','online',1],['🎮','العب 25 ماتش','played',25]];
function el(tag,cls,text){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
function openPage(id){
  show(id);profile();
  if(id==='profile'){drawPickers();return}
  if(id==='challenges'){drawChallenges();return}
  if(id==='stats'){
    $('statlist').replaceChildren(...[['الماتشات','played'],['ربحت','won'],['خسرت','lost'],['أهداف سجلتها','gf'],['أهداف دخلت فيك','ga']].map(([n,k])=>{
      const r=el('div','stat','');r.append(el('span','',tr(n)),el('b','',stats[k]));return r}));
  }else $('awardlist').replaceChildren(...AWARDS.map(([icon,n,k,need])=>{
    const r=el('div','award'+(stats[k]>=need?' done':''),'');
    r.append(el('em','',icon),el('b','',tr(n)),el('span','',Math.min(stats[k],need)+' / '+need));return r}));
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openPage(b.dataset.open));
$('pname').oninput=()=>{stats.name=$('pname').value.trim();saveStats();profile()};

function wallet(){document.querySelectorAll('.wallet').forEach(e=>e.textContent=save.coins)}
function applySettings(){
  const h=document.documentElement;h.lang=set.lang;h.dir=set.lang==='ar'?'rtl':'ltr';
  h.classList.toggle('low',!set.gfx);
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=tr(e.dataset.t));
  document.querySelectorAll('[data-tp]').forEach(e=>e.placeholder=tr(e.dataset.tp));
  for(const k of ['lang','gfx','vibe','powers','music','crowd'])document.querySelectorAll('[data-'+k+']').forEach(b=>b.classList.toggle('sel',b.dataset[k]===String(set[k])));
  if($('daily'))dailyButton();
  $('vol').value=set.vol;$('volv').textContent=set.vol+'%';
}
let settingsFrom='menu';
document.querySelectorAll('.opensettings').forEach(b=>b.onclick=()=>{settingsFrom=b.closest('.screen').id;show('settings')});
$('setback').onclick=()=>show(settingsFrom);
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{set.lang=b.dataset.lang;saveSet();applySettings()});
document.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{set.gfx=+b.dataset.gfx;saveSet();applySettings();parts=[];rings=[];trail=[];resize()});
document.querySelectorAll('[data-vibe]').forEach(b=>b.onclick=()=>{set.vibe=b.dataset.vibe==='true';saveSet();applySettings();vibrate(40)});
for(const k of['powers','music','crowd'])document.querySelectorAll('[data-'+k+']').forEach(b=>b.onclick=()=>{set[k]=b.dataset[k]==='true';saveSet();applySettings();if(k==='powers')clearPowers()});
$('vol').oninput=()=>{set.vol=+$('vol').value;saveSet();$('volv').textContent=set.vol+'%'};
$('vol').onchange=()=>beep(660,.12);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&running&&mode!=='net'){paused=true;show('paused')}
  lastMsg=performance.now();
});

/* ---------- drawing ---------- */
function resize(){
  if(document.activeElement&&document.activeElement.id==='chatin')return;
  const d=Math.min(window.devicePixelRatio||1,[1,1.5,3][set.gfx]);cv.width=innerWidth*d;cv.height=innerHeight*d;
  let top=0,s=Math.min((innerWidth-16)/W,(innerHeight-16)/H);
  if((innerWidth-W*s)/2<58){top=48;s=Math.min((innerWidth-16)/W,(innerHeight-16-top)/H)}
  view={s,x:(innerWidth-W*s)/2,y:top+(innerHeight-top-H*s)/2,d};
}
addEventListener('resize',resize);resize();
function disc(x,y,r,c,ctx=g){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
function emoji(ctx,e,x,y,size){ctx.fillStyle='#000';ctx.font=size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(e,x,y+size*.07)}
function drawMallet(ctx,x,y,r,s){
  disc(x,y,r,s.c,ctx);disc(x,y,r*.68,s.d,ctx);
  if(s.e)emoji(ctx,s.e,x,y,r*.8);else disc(x,y,r*.36,s.c,ctx);
}
let shipA=0; /* the shuttle's nose follows the direction of travel */
function drawShuttle(ctx,x,y,r,a,flame){
  ctx.save();ctx.translate(x,y);disc(0,0,r,'#1b1f4a',ctx);ctx.rotate(a);ctx.scale(r/26,r/26);
  const poly=(c,p)=>{ctx.fillStyle=c;ctx.beginPath();p.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fill()};
  if(flame){const l=26+Math.random()*14;poly('#ff7a1a',[[-7,16],[0,16+l],[7,16]]);poly('#ffe066',[[-4,16],[0,16+l*.6],[4,16]])}
  poly('#c9d1e0',[[-7,-2],[-23,17],[-7,15]]);poly('#c9d1e0',[[7,-2],[23,17],[7,15]]);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-25);ctx.quadraticCurveTo(10,-15,9,0);ctx.lineTo(8,18);ctx.lineTo(-8,18);ctx.lineTo(-9,0);ctx.quadraticCurveTo(-10,-15,0,-25);ctx.fill();
  poly('#2b2d42',[[-4,-13],[0,-17],[4,-13],[3,-9],[-3,-9]]);poly('#d1495b',[[-2,6],[2,6],[2,18],[-2,18]]);
  ctx.restore();
}
function drawPuck(ctx,x,y,r,s){
  if(s.ship)drawShuttle(ctx,x,y,r,ctx===g?shipA:.6,ctx===g&&Math.hypot(puck.vx,puck.vy)>150);
  else if(s.e){disc(x,y,r,'#fdf3df',ctx);emoji(ctx,s.e,x,y,r*1.65)}
  else{disc(x,y,r,s.c,ctx);disc(x,y,r*.45,s.d,ctx)}
}
function draw(dt){
  const {s,x,y,d}=view,A=skin('arena');
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0b2b33';g.fillRect(0,0,cv.width,cv.height);
  const shake=set.gfx&&fx>.9?(fx-.9)*28:0;
  g.setTransform(s*d,0,0,s*d,(x+(Math.random()-.5)*shake)*d,(y+(Math.random()-.5)*shake)*d);
  g.save();g.beginPath();g.roundRect?g.roundRect(0,0,W,H,28):g.rect(0,0,W,H);
  g.fillStyle=A.bg;g.fill();g.strokeStyle=A.line;g.lineWidth=16;g.stroke();g.clip();
  if(A.stripes){g.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<H;i+=200)g.fillRect(0,i,W,100)}
  if(A.stars)for(let i=0;i<70;i++)disc((i*137+31)%W,(i*263+17)%H,1+i%3,'rgba(255,255,255,.6)');
  g.globalAlpha=.45;g.strokeStyle=A.line;g.lineWidth=4;
  g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke();
  g.beginPath();g.arc(W/2,H/2,95,0,7);g.stroke();
  for(const gy of [0,H]){g.beginPath();g.arc(W/2,gy,GOAL/2+30,gy?Math.PI:0,gy?0:Math.PI);g.stroke()}
  g.textAlign='center';g.textBaseline='middle';g.font='800 90px system-ui';g.fillStyle=A.line;
  g.globalAlpha=.6;g.save();g.translate(W-70,H/2-70);if(mode==='two')g.rotate(Math.PI);g.fillText(score[1],0,0);g.restore();g.fillText(score[0],W-70,H/2+70);
  g.globalAlpha=1;g.restore();
  g.fillStyle='#ff7a59';g.fillRect(W/2-goalW(1)/2,-9,goalW(1),18);
  g.fillStyle='#ffc857';g.fillRect(W/2-goalW(0)/2,H-9,goalW(0),18);
  const mine=skin('mallet');
  const other=save.use.mallet===0?{c:'#ff7a59',d:'#b0432a'}:{c:'#ff4d6d',d:'#8c1c32'};
  for(const [m,st] of [[me,mine],[foe,other]]){disc(m.x+4,m.y+8,MR,'rgba(0,0,0,.25)');drawMallet(g,m.x,m.y,MR,st)}
  if(Math.hypot(puck.vx,puck.vy)>40)shipA=Math.atan2(puck.vx,-puck.vy);
  if(set.gfx>1&&running&&!paused&&serveT<=0&&Math.hypot(puck.vx,puck.vy)>450){trail.push([puck.x,puck.y]);if(trail.length>8)trail.shift()}else trail.shift();
  trail.forEach(([a,b],i)=>{g.globalAlpha=(i+1)/28;disc(a,b,pr*(.4+i/14),A.line)});g.globalAlpha=1;
  disc(puck.x+3,puck.y+6,pr,'rgba(0,0,0,.25)');drawPuck(g,puck.x,puck.y,pr,skin('puck'));
  drawBadges();
  drawPowers(dt);
  drawEffects(dt);
}
let last=performance.now(),acc=0;
function frame(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  if(running&&!paused&&!held()){
    if(mode==='net'&&!isHost){
      if(!serveT){puck.x=clamp(puck.x+puck.vx*dt,PR,W-PR);puck.y+=puck.vy*dt}
    }else{
      acc+=dt;while(acc>=STEP&&running){step();acc-=STEP}
      if(mode==='net'&&running)sync();
    }
  }
  watchGoals();draw(dt);requestAnimationFrame(frame);
}
reset();applySettings();wallet();profile();character();chBadge();requestAnimationFrame(frame);

/* ---------- PWA ---------- */
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
let prompt_=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt_=e;$('install').hidden=false});
$('install').onclick=()=>{prompt_&&prompt_.prompt();$('install').hidden=true};
const room=new URLSearchParams(location.search).get('room');
let seenTutorial=false;try{seenTutorial=!!localStorage.getItem('yh-tut')}catch(e){}
if(!room&&!seenTutorial)openTutorial();
if(room){history.replaceState(null,'',location.pathname);join(room)}
