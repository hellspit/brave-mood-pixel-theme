// Pets playing with the page: the clock digit, peeking from behind the sidebar, sleeping under the player.
import { start, sleep, SIM } from './harness.mjs';

const { ev, cmd, load, check, done, shot } = await start();

// A pretend page. `lent` counts digits on loan, `missing` how long the clock was without one
const FAKE = `${SIM}
const world=(list,{size='s',clock='m',music=false,open=false,scene={}}={})=>{
 const st={lent:0,taken:0,clockOn:true,music,open};const top=18,h={s:36,m:45,xl:99}[clock],w=h/9*5;const shelf=top+h+6;
 const digit={x:22+w*4,y:top+h/2,w,h};const img=document.createElement('canvas');img.width=6;img.height=10;
 const page={clock:()=>st.clockOn?{digit,shelfTop:shelf,shelfBottom:shelf+20}:null,takeDigit(){if(st.lent)return null;st.lent=1;st.taken++;return {...digit,img}},digitAway:()=>!!st.lent,returnDigit(){st.lent=0},
  player:()=>st.music?{x:16,y:956,w:300,h:60}:null,sidebar:()=>st.open?{open:true,x:1580,y:0,w:340,h:1080}:{open:false,x:1810,y:16,w:94,h:34}};
 const L=new PetLayer(document.createElement('canvas'),()=>({play:true,minX:st.music?356:0,lift:st.music?75:0,...scene}),undefined,page);
 L.lift=st.music?75:0;L.configure({on:false,list,size});L.on=true;L.sampleScene();land(L);L.matchmaker.nextAt=1e9;return [L,st,page]};
const settle=(L,bad,tag)=>{run(L,14,()=>{L.playground.nextAt=1e9;L.matchmaker.nextAt=1e9});for(const p of L.pets)if(p.meeting||!isFinite(p.x+p.z)||(!p.flies&&!p.air&&!p.aloft&&p.z!==0)||(!p.aloft&&(p.x<L.world.minX-25||p.x>L.world.maxX+25))||p.passThrough)bad.push([tag,p.kind,p.act,p.x|0,p.z|0])};
const digits=L=>L.particles.filter(o=>o.type==='digit').length;
`;

const clock = await ev(`${FAKE}
const bad=[];const out={missing:0,total:0,heroes:{}};
for(const list of [['cat','dog'],['cat'],['dragon'],['cat','bunny'],['cat','panda'],['cat','frog','penguin'],['dragon','dog'],['cat','turtle'],IDS])for(const size of ['s','m','l'])for(const c of ['s','m','xl'])for(const music of [false,true]){
 const [L,st]=world(list,{size,clock:c,music});const who=list===IDS&&size==='m'||!list.includes('cat')?'dragon':'cat';const star=L.pets.find(p=>p.kind===who);
 const S=L.playground.beginNamed('clock',star,L.pets);let miss=0;
 const t=run(L,90,()=>{if(st.lent)miss+=1/30;for(const p of L.pets)if(!isFinite(p.x+p.z)||p.x<-5||p.x>1920||p.z>1100)bad.push(['pos',p.kind,p.x|0,p.z|0]);if(S.carrier)out.heroes[S.carrier.kind]=1;return L.playground.scene===S});
 if(st.taken!==1||st.lent||digits(L)||t>=80)bad.push([list.join(),size,c,music,st.taken,st.lent,t]);out.missing=Math.max(out.missing,miss);out.total=Math.max(out.total,t);settle(L,bad,'after '+list)}
out.bad=bad.slice(0,6);return out`);
check('the clock prank always ends with the digit back', !clock.bad.length, clock);
check('the digit is never gone for long', clock.missing < 15, `${clock.missing.toFixed(1)} s at most`);

const stop = await ev(`${FAKE}
const bad=[];const ways=['cuddle cat','cuddle hero','call dog','pets off','cat removed','clock hidden','option off','page took it back'];let used=0;
for(let r=0;r<1200;r++){const [L,st,page]=world(['cat','dog','panda'],{music:r%2>0});const way=ways[r%8];const cat=L.pets[0];const S=L.playground.beginNamed('clock',cat,L.pets);
 run(L,Math.random()*22,()=>L.playground.scene===S);if(L.playground.scene!==S)continue;if((way==='cuddle hero'&&S.members.length<2)||(way==='page took it back'&&!st.lent))continue;used++;
 if(way==='cuddle cat')cat.cuddle(L.world);if(way==='cuddle hero')S.members[1].cuddle(L.world);if(way==='call dog'){if(L.pets[1].air)continue;L.call(900)}
 if(way==='pets off'){L.raf=1;L.configure({on:false,list:['cat','dog','panda'],size:'s'});L.on=true}
 if(way==='cat removed')L.configure({on:false,list:['dog','panda'],size:'s'}),L.on=true;
 if(way==='clock hidden')st.clockOn=false;if(way==='option off')L.playground.on=false;if(way==='page took it back')page.returnDigit();
 const quick=run(L,way==='clock hidden'?25:way==='call dog'&&S.members.length?60:.2,()=>{if(way==='option off')L.playground.on=false;return !!st.lent||L.playground.scene===S});
 if(st.lent||digits(L)||(L.playground.scene===S&&!(way==='page took it back'&&!S.digit)))bad.push([way,st.lent,digits(L)]);settle(L,bad,way)}
return {bad:bad.slice(0,6),used}`);
check('anything can interrupt it and the clock is whole again', !stop.bad.length && stop.used > 750, stop);

const others = await ev(`${FAKE}
const bad=[];let behind=0,under=0;
for(const size of ['s','m','l'])for(const open of [false,true])for(let r=0;r<6;r++){const [L,st]=world(['ghost','cat'],{size,open});const g=L.pets[0];const S=L.playground.beginNamed('peek',g,L.pets);const cut=r>3?Math.random()*12:99;
 run(L,40,t=>{if(Math.abs(g.x-(open?1580:1810))<12)behind++;if(t>cut){if(r===4)g.cuddle(L.world);else st.open=!st.open;return false}return L.playground.scene===S});if(cut<99)run(L,30,()=>L.playground.scene===S);if(L.playground.scene)bad.push('peek stuck');settle(L,bad,'peek')}
for(const size of ['s','m','l'])for(let r=0;r<6;r++){const [L,st]=world(['turtle','cat'],{size,music:true});const t=L.pets[0];t.x=400+r*60;const S=L.playground.beginNamed('under',t,L.pets);const cut=r>2?5+Math.random()*25:99;
 const time=run(L,80,s=>{if(t.act==='sleep'){under++;const feet=L.feetY(t);if(feet>1080||feet-34*L.world.size<1004)bad.push(['not under it',size,feet|0]);if(L.petAt(t.x,feet-5))bad.push('blocks the song trail')}
  if(s>cut){if(r===3)st.music=false;else if(r===4)L.configure({on:false,list:['cat'],size}),L.on=true;else L.matchmaker.interrupt(t);return false}return L.playground.scene===S});if(cut<99)run(L,60,()=>L.playground.scene===S);if(L.playground.scene||time>=79)bad.push(['under stuck',time]);settle(L,bad,'under')}
return {bad:bad.slice(0,6),behind,under}`);
check('the ghost peeks and the turtle sleeps under the player', !others.bad.length && others.behind > 100 && others.under > 100, others);

const pace = await ev(`${FAKE}
const out={bad:[]};for(const list of [['cat','dog','dino'],IDS]){const [L,st]=world(list,{music:true,scene:{player:'playing',song:'a',style:'party',energy:.8}});L.matchmaker.nextAt=5;let pranks=0,first=0,clocks=[],T=0,meet=0,gone=0;const B=L.playground.begin.bind(L.playground);L.playground.begin=(K,...a)=>{pranks++;first||=T;if(K.usesClock)clocks.push(T);return B(K,...a)};const M=L.matchmaker.begin.bind(L.matchmaker);L.matchmaker.begin=(...a)=>{meet++;return M(...a)};
 run(L,1800,t=>{T=t;if(st.lent)gone++;for(const p of L.pets)if(!isFinite(p.x+p.z)||p.x<-5||p.x>1930||p.z>1100||p.t>95)out.bad.push([p.kind,p.act,p.x|0,p.z|0,p.t|0])});
 out[list.length]={pranks,first:first|0,clocks:clocks.length,closest:Math.min(...clocks.slice(1).map((t,i)=>t-clocks[i]))|0,meetings:+(meet/30).toFixed(1),party:+(gone/30/18).toFixed(1)+'% missing'}}
out.bad=out.bad.slice(0,5);return out`);
check('half an hour of everything together', !pace.bad.length && [3, 24].every((n) => pace[n].pranks >= 5 && pace[n].first < 60 && pace[n].closest >= 149 && pace[n].meetings > 1), pace);

// ---------- The real page ----------
await load({ petList: ['cat', 'dog', 'panda'], worldId: 110 }, 1500);
const seen = { shots: [] };
await ev(`window.H=0;document.addEventListener('visibilitychange',()=>H++)`);
const state = () => ev(`const c=document.getElementById('clock-time');const d=c.getContext('2d').getImageData(c.width-3,0,3,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)n+=d[i]>0;return {ink:n,label:c.getAttribute('aria-label'),hides:window.H||0}`);
const whole = (await state()).ink;
let goneAt = 0;
for (let i = 0; i < 1200; i++) {
  if (i % 10 === 0) await cmd('Page.bringToFront'); // Edge likes to open tabs of its own
  const s = await state();
  if (!s.ink && !goneAt) goneAt = Date.now();
  if (goneAt && !seen.shots.length) { await sleep(250); seen.shots.push(await shot('prank-push')); }
  if (goneAt && seen.shots.length === 1 && Date.now() - goneAt > 2200) seen.shots.push(await shot('prank-fetch'));
  if (goneAt && s.ink) { seen.missing = Date.now() - goneAt; seen.hides = s.hides; break; }
  await sleep(100);
}
check('a digit falls off the real clock and comes back', !!seen.missing && seen.missing < 15000 && whole > 0 && /^\d+:\d\d$/.test((await state()).label), seen);
// The minute changes, or the tab is hidden, while the digit is away
await load({ petList: ['cat', 'dog', 'panda'], worldId: 110 }, 1500);
await cmd('Page.bringToFront');
const away = await ev(`const {Playground}=await import('/src/petPlayground.js');const wait=ms=>new Promise(r=>setTimeout(r,ms));
let pg,pets;const u=Playground.prototype.update;Playground.prototype.update=function(dt,p){pg=this;pets=p;return u.call(this,dt,p)};
const c=document.getElementById('clock-time');const ink=()=>c.getContext('2d').getImageData(c.width-3,0,3,c.height).data.some((v,i)=>i%4===3&&v);
const RealDate=Date;const out={};let hides=0;document.addEventListener('visibilitychange',()=>hides++);
for(const way of ['minute','hidden']){
 while(!pg)await wait(50);pg.stop();const cat=pets.find(p=>p.kind==='cat');cat.x=60;cat.meeting=null;cat.start('idle');pg.beginNamed('clock',cat,pets);
 for(let i=0;i<300&&ink();i++)await wait(50);const t0=performance.now();const before=c.getAttribute('aria-label');
 if(way==='minute'){window.Date=class extends RealDate{constructor(...a){super(...(a.length?a:[RealDate.now()+60000]))}static now(){return RealDate.now()+60000}};await wait(1300);out.minute={before,after:c.getAttribute('aria-label'),stillAway:!ink()}}
 else{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));out.hidden={back:ink()};delete document.visibilityState}
 for(let i=0;i<400&&!ink();i++)await wait(50);await wait(300);out[way].ms=performance.now()-t0|0;out[way].label=c.getAttribute('aria-label');out[way].scene=!!pg.scene;if(way==='minute')window.Date=RealDate}
out.hides=hides;return out`);
check('the clock moves on while its digit is away', away.minute.stillAway && away.minute.before !== away.minute.after && away.minute.ms < 16000, away.minute);
check('hiding the tab puts the digit back at once', away.hidden.back, away.hidden);

for (const [name, list, opts, secs] of [['climb', ['cat', 'dog'], '{}', 'L.pets[0].z>400'], ['push', ['cat', 'dog'], '{}', "L.pets[0].act==='swat'"], ['peek', ['ghost', 'cat'], '{open:true}', "L.pets[0].act==='boo'"], ['under', ['turtle', 'cat'], '{music:true}', "L.pets[0].act==='sleep'"]]) {
  await ev(`${FAKE}document.getElementById('fake')?.remove();const c=document.createElement('canvas');c.id='fake';c.style.cssText='position:fixed;inset:0;z-index:5;background:#56718f';document.body.appendChild(c);document.getElementById('now-playing').hidden=${name !== 'under'};document.body.classList.toggle('sidebar-open',${name === 'peek'});
  const [M,st,page]=world(${JSON.stringify(list)},${opts});page.sidebar=()=>({open:true,x:1580,y:0,w:340,h:1080});const np=document.getElementById('now-playing').getBoundingClientRect();if(st.music)page.player=()=>({x:np.left,y:np.top,w:np.width,h:np.height});const L=new PetLayer(c,M.getScene,undefined,page);L.lift=M.lift;L.configure({on:false,list:${JSON.stringify(list)},size:'s'});L.on=true;land(L);L.matchmaker.nextAt=1e9;if('${name}'==='under')L.pets[0].x=500;L.playground.beginNamed('${name === 'peek' || name === 'under' ? name : 'clock'}',L.pets[0],L.pets);run(L,60,()=>!(${secs}));run(L,.4);L.draw()`);
  await sleep(400);
  console.log('screenshot:', await shot(`play-${name}`));
}
await ev(`document.getElementById('fake').remove();document.body.classList.remove('sidebar-open')`);
const sw = await ev(`const b=document.querySelector('[data-toggle=petPlay]');const a=b.textContent;b.click();await new Promise(r=>setTimeout(r,500));return a+b.textContent+JSON.parse(localStorage.getItem('moodPixelThemeSettings')).petPlay`);
check('it can be switched off', sw === 'OnOfffalse', sw);
await done();
