// Shows that pets put on when nobody seems to be watching, and what happens when the user is back.
import { start, sleep, SIM } from './harness.mjs';

const { ev, cmd, load, check, done, shot } = await start();

const FAKE = `${SIM}
const SHOWS=['tower','race','choir','moonwalk'];
const world=(list,{size='s',music=false,lo=0,hi=0,canvas=null}={})=>{
 const st={clockOn:true};const digit={x:104,y:40,w:25,h:45};
 const page={clock:()=>st.clockOn?{digit,shelfTop:69,shelfBottom:90,shelfLeft:22,shelfRight:258}:null,takeDigit:()=>null,digitAway:()=>false,returnDigit(){},player:()=>null,sidebar:()=>({open:false,x:1810,y:16,w:94,h:34})};
 const L=new PetLayer(canvas||document.createElement('canvas'),()=>({play:false,secrets:true,minX:music?356:0,lift:music?75:0}),undefined,page);
 if(hi){const S=L.sampleScene.bind(L);L.sampleScene=()=>{S();L.world.minX=lo;L.world.maxX=hi}}
 L.lift=music?75:0;L.sampleScene();L.configure({on:false,list,size});L.on=true;L.sampleScene();land(L);L.matchmaker.nextAt=1e9;return [L,st]};
const alone=L=>{L.matchmaker.nextAt=1e9;L.secrets.quiet=0};
const settle=(L,bad,tag)=>{run(L,14,()=>alone(L));for(const p of L.pets)if(p.meeting||p.frozen||!isFinite(p.x+p.z)||(!p.flies&&!p.air&&!p.aloft&&p.z!==0)||(!p.aloft&&(p.x<L.world.minX-25||p.x>L.world.maxX+25)))bad.push([tag,p.kind,p.act,p.x|0,p.z|0])};
const G=[['cat','dog'],['turtle','frog','bunny'],['dragon','ghost'],['cat'],['ghost'],IDS,IDS.slice(0,7)];
`;

const shows = await ev(`${FAKE}
const bad=[],seen={},long={};let tallest=0;
for(const name of SHOWS)for(const list of G)for(const size of ['s','m','l'])for(const o of [{},{music:true},{lo:44,hi:420}])for(let r=0;r<2;r++){
 const [L]=world(list,{size,...o});const S=L.secrets.begin(name,L.pets);if(!S)continue;seen[name]=(seen[name]||0)+1;
 const t=run(L,90,()=>{L.matchmaker.nextAt=1e9;for(const p of L.pets){if(!isFinite(p.x+p.z)||p.x<-20||p.x>1940||p.z>1075)bad.push(['pos',name,p.kind,p.x|0,p.z|0]);if(name==='tower')tallest=Math.max(tallest,p.flies?0:p.z|0)}return L.secrets.show===S});
 long[name]=Math.max(long[name]||0,t);if(t>=78)bad.push(['long',name,list.length,size,t]);if(S.members.length)bad.push('not released');settle(L,bad,name)}
return {bad:bad.slice(0,6),seen,long,tallest}`);
check('every show finishes and everybody gets down again', !shows.bad.length && Object.keys(shows.seen).length === 4, shows);

const race = await ev(`${FAKE}
const wins={};for(let r=0;r<60;r++){const [L]=world(['turtle','dog','bunny','penguin']);const S=L.secrets.begin('race',L.pets);let w=null;run(L,60,()=>{L.matchmaker.nextAt=1e9;if(!w&&L.particles.some(o=>o.text==='I won!'))w=S.members.find(p=>p.act==='happy')?.kind;return L.secrets.show===S});wins[w]=(wins[w]||0)+1}return wins`);
check('anybody can win the race', ['turtle', 'dog', 'bunny', 'penguin'].every((k) => race[k] > 2), race);

const caught = await ev(`${FAKE}
const bad=[];let n=0,far=0,slow=0;
for(let r=0;r<280;r++){const name=SHOWS[r%4];const [L,st]=world(G[[0,1,5,6][(r>>2)%4]],{size:['s','l'][(r>>4)%2],music:r%3===0});const home=new Map(L.pets.map(p=>[p,Math.min(L.world.maxX,Math.max(L.world.minX,p.x))]));
 const S=L.secrets.begin(name,L.pets);if(!S)continue;run(L,Math.random()*26,()=>{L.matchmaker.nextAt=1e9;return L.secrets.show===S});if(L.secrets.show!==S)continue;n++;
 L.touch();const was=S.members.map(p=>[p,p.x,p.z,JSON.stringify(p.pose())]);
 run(L,1,()=>{L.touch()});for(const [p,x,z,pose] of was)if(p.x!==x||p.z!==z||JSON.stringify(p.pose())!==pose)bad.push(['moved while frozen',name,p.kind]);
 const how=r%5;const victim=S.members[r%S.members.length];
 if(how===1){victim.cuddle(L.world);if(victim.frozen||victim.meeting)bad.push('cuddle did not free it')}
 if(how===2&&L.pets.some(p=>p.kind==='dog')){const d=L.pets.find(p=>p.kind==='dog');const air=d.air;L.world.startle=()=>{};L.call(1500);if(!air&&run(L,14,()=>Math.abs(d.x-1500)>14)>=14)bad.push(['dog did not come',name,d.act,d.x|0])}
 if(how===3)L.configure({on:false,list:L.pets.slice(1).map(p=>p.kind),size:L.world.size>1?'l':'s'}),L.on=true;if(how===4)st.clockOn=false;
 const t=run(L,50,()=>{alone(L);return L.secrets.show===S});slow=Math.max(slow,t);if(L.secrets.show===S)bad.push(['stuck',name,how]);
 if(how===0)for(const [p] of was)far=Math.max(far,Math.abs(p.x-home.get(p)));settle(L,bad,'caught '+name+how)}
return {bad:bad.slice(0,6),n,far:far|0,slow}`);
check('caught: they freeze, then everything is as before', !caught.bad.length && caught.n > 150, caught);
check('they end up where the user last saw them', caught.far < 60, `${caught.far} px off at most`);

const ended = await ev(`${FAKE}
const bad=[];for(let r=0;r<160;r++){const name=SHOWS[r%4];const [L,st]=world(IDS.slice(0,8));const S=L.secrets.begin(name,L.pets);run(L,Math.random()*25,()=>L.secrets.show===S);if(L.secrets.show!==S)continue;
 const how=r%5;if(how===0)L.secrets.on=false;if(how===1)S.members[0].cuddle(L.world);if(how===2){L.raf=1;L.configure({on:false,list:IDS.slice(0,8),size:'s'});L.on=true}if(how===3)L.configure({on:false,list:IDS.slice(0,8).filter(k=>k!==S.members[0].kind),size:'s'}),L.on=true;if(how===4)st.clockOn=false;
 run(L,how===4?60:.1,()=>{if(how===0)L.secrets.on=false;alone(L);return L.secrets.show===S});if(L.secrets.show===S)bad.push(['still on',name,how]);settle(L,bad,name+how)}return bad.slice(0,6)`);
check('cuddles, switches and a hidden clock end a show cleanly', !ended.length, ended);

const away = await ev(`${FAKE}
const out={bad:[]};for(const list of [['cat'],['cat','dog','dino'],IDS]){const [L]=world(list);L.matchmaker.nextAt=5;let count=0,first=0,T=0;let weak=0;const names=new Set();const B=L.secrets.begin.bind(L.secrets);L.secrets.begin=(n,p)=>{const s=B(n,p);if(s){count++;if(s.members.length<Math.min(2,L.pets.length))weak++;first||=T;names.add(n)}return s};
 run(L,600,t=>{T=t;if(t%20<.04)L.touch()});const present=count;run(L,2400,t=>{T=t;for(const p of L.pets)if(!isFinite(p.x+p.z)||p.x<-20||p.x>1940||p.t>95)out.bad.push([p.kind,p.act,p.t|0])});
 out[list.length]={weak,present,count,first:first|0,names:[...names].join()}}
{const [L]=world(IDS);const S=L.sampleScene;L.getScene=()=>({secrets:false});let n=0;run(L,600,()=>{if(L.secrets.show)n++});out.off=n}
out.bad=out.bad.slice(0,5);return out`);
check('only when the user is away, and not all night', !away.bad.length && [1, 3, 24].every((n) => away[n].present === 0 && away[n].first >= 40 && away[n].first < 100 && away[n].weak === 0 && away[n].count >= 10 && away[n].count < 70) && away.off === 0, away);

const back = await ev(`${FAKE}
const bad=[];let staged=0;const x={};for(let r=0;r<80;r++){const [L]=world(G[[0,1,5,6][r%4]]);L.secrets.on=true;run(L,3);const t=performance.now();L.welcomeBack(r%8===7?20:300);x.ms=Math.max(x.ms||0,performance.now()-t|0);const S=L.secrets.show;
 if(r%8===7){if(S)bad.push('too soon');continue}if(!S||S.caught){continue}staged++;if(S.members.length<2)bad.push('alone');const mid=S.members.map(p=>p.x+p.z+p.clock).join();run(L,.5);L.touch();if(S.caught||mid===S.members.map(p=>p.x+p.z+p.clock).join())bad.push('nothing to see');run(L,1);if(r%2)L.touch();else run(L,2);if(L.secrets.show&&!L.secrets.show.caught)bad.push('never noticed');const s=run(L,40,()=>{alone(L);return !!L.secrets.show});if(s>=39)bad.push('stuck');settle(L,bad,'back')}
return {bad:bad.slice(0,5),staged,...x}`);
check('coming back from another tab, you walk in on them', !back.bad.length && back.staged > 60, back);

const covered = await ev(`${FAKE}
const [L]=world(IDS.slice(0,4));let at=0;run(L,200,t=>{L.matchmaker.nextAt=1e9;if(Math.floor(t/9)!==Math.floor((t-1/30)/9))L.welcomeBack(2);if(L.secrets.show&&!at)at=t;return !at||t<at+6});return {at:at|0,caught:!!L.secrets.show?.caught}`);
check('another window covering the page now and then does not count as the user', covered.at > 0 && covered.at < 70 && !covered.caught, covered);

// ---------- The real page ----------
await load({ petList: ['cat', 'dog', 'dino', 'panda', 'penguin', 'bunny'], worldId: 110 }, 1500);
await cmd('Page.bringToFront');
const front = setInterval(() => cmd('Page.bringToFront'), 4000); // headless Edge likes to put another tab on top
const move = (x, y) => cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
await move(900, 500);
await move(930, 520);
await ev(`const {Secrets}=await import('/src/petSecrets.js');const u=Secrets.prototype.update;Secrets.prototype.update=function(dt,p){window.SE=this;window.PS=p;return u.call(this,dt,p)}`);
await sleep(600);
const real = {};
await ev(`SE.quiet=50`);
await move(932, 521);
await sleep(200);
real.shake = await ev(`return SE.quiet`); // a trembling desk
await move(990, 560);
await sleep(100);
real.moved = await ev(`return SE.quiet`);
for (const name of ['tower', 'choir', 'moonwalk', 'race']) {
  await cmd('Page.bringToFront');
  await ev(`SE.touch();for(let i=0;i<200&&(SE.show||PS.some(p=>p.air||p.meeting));i++){if(SE.show)SE.stop();for(const p of PS)if(p.meeting)p.cuddle(SE.world);await new Promise(r=>setTimeout(r,100))}SE.quiet=0;SE.begin('${name}',PS)`);
  const undisturbed = `return !SE.show?.caught`;
  const ready = { tower: 'SE.show.stack?.length===SE.show.members.length', choir: "SE.show.members.every(p=>p.z>700&&Math.abs(p.slope)<.5&&p.act!=='run'&&p.act!=='walk')", moonwalk: "PS.filter(p=>p.act==='walk').length>3", race: "SE.show.props.length&&PS.some(p=>p.act==='run')" }[name];
  await ev(`for(let i=0;i<400&&SE.show&&!(${ready});i++)await new Promise(r=>setTimeout(r,100));await new Promise(r=>setTimeout(r,1500))`);
  check(`${name}: not disturbed by anything but the user`, await ev(undisturbed));
  console.log('screenshot:', await shot(`secret-${name}`));
  if (name === 'tower') {
    await move(400, 300);
    await move(500, 400);
    await sleep(300);
    real.caught = await ev(`return !!SE.show?.caught&&SE.show.members.every(p=>p.frozen)`);
    console.log('screenshot:', await shot('secret-caught'));
  }
}
check('a trembling mouse is nobody, a moving one is', real.shake > 49 && real.moved < 1, real);
check('moving the mouse catches them', real.caught);
await cmd('Page.bringToFront');
const demo = await ev(`SE.grace=0;SE.stop();document.getElementById('sidebar-toggle').click();document.getElementById('btn-pet-show').click();const a=!!SE.show;window.dispatchEvent(new PointerEvent('pointerdown'));await new Promise(r=>setTimeout(r,2500));const b=!!SE.show&&!SE.show.caught;return {a,b,closed:!document.body.classList.contains('sidebar-open')}`);
check('the Show me button starts a show', demo.a && demo.b && demo.closed, demo);
const sw = await ev(`SE.grace=0;const b=document.querySelector('[data-toggle=petSecrets]');const a=b.textContent;b.click();await new Promise(r=>setTimeout(r,900));return a+b.textContent+JSON.parse(localStorage.getItem('moodPixelThemeSettings')).petSecrets+SE.on`);
check('it can be switched off', sw === 'OnOfffalsefalse', sw);
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click()`);
await sleep(600);
console.log('screenshot:', await shot('secret-settings'));
clearInterval(front);
await done();
