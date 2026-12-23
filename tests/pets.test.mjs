// Pets without music: settings, everyday life, meetings, special scenes and friendships.
import { start, sleep, SIM } from './harness.mjs';

const { ev, load, check, done, shot } = await start();

// ---------- Settings ----------
await load({ petList: ['cat'], worldId: 110 });
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click();for(const k of ['dog','ghost','cat'])document.querySelector('[data-pet='+k+']').click()`);
await sleep(700);
const saved = () => ev(`return JSON.parse(localStorage.getItem('moodPixelThemeSettings'))`);
check('quick clicks on several pets all count', JSON.stringify((await saved()).petList) === '["dog","ghost"]');
const ink = () => ev(`const c=document.getElementById('pets-canvas');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n`);
check('pets are drawn', (await ink()) > 500);
await ev(`document.querySelector('[data-toggle=pets]').click()`);
await sleep(500);
check('switching pets off clears them', (await saved()).pets === false && (await ink()) === 0);

// ---------- Everyday life ----------
const life = await ev(`${SIM}
const L=mk(IDS),bad=[];
run(L,1200,t=>{if(t%7<.03)L.setPointer(Math.random()*1920,1080-Math.random()*300,Math.random()<.7);if(t%23<.03)L.call(Math.random()*1920);if(t%11<.03)L.pets[(t|0)%IDS.length].cuddle(L.world);
 for(const p of L.pets)if(!isFinite(p.x+p.z+p.gait+p.alpha)||p.x<10||p.x>1910||p.z<-1||p.z>700||p.t>90)bad.push([p.kind,p.act,p.x|0,p.z|0,p.t|0])});
const s=performance.now();for(let i=0;i<60;i++)L.draw();return {bad:bad.slice(0,5),ms:(performance.now()-s)/60}`);
check('20 simulated minutes with every pet: nobody stuck or off screen', !life.bad.length, life.bad);
check('drawing every pet at once stays cheap', life.ms < 8, `${life.ms.toFixed(1)} ms`);

const call = await ev(`${SIM}
let ok=0;const n=100;for(let i=0;i<n;i++){const L=mk(['dog','cat']);land(L);const [d,c]=L.pets;if(i%2){c.x=Math.min(1800,d.x+200);L.matchmaker.begin(d,c);run(L,1+i/30)}
land(L);const x=100+Math.random()*1700;L.call(x);if(run(L,9,()=>Math.abs(d.x-x)>12)<9)ok++}return ok+'/'+n`);
check('the dog always comes to a click, even mid-meeting', call === '100/100', call);

// ---------- Meetings ----------
const meet = await ev(`${SIM}
const bad=[];let longest=0;
for(let i=0;i<IDS.length;i++)for(let j=i+1;j<IDS.length;j++)for(const o of ['stroll','chase','calm','shy','proud'])for(const [size,ax,bx] of [['s',700,1000],['l',50,90],['l',1840,1800]]){
 const L=mk([IDS[i],IDS[j]],{size});land(L);const [a,b]=L.pets;a.x=ax;b.x=bx;const m=L.matchmaker.begin(a,b,{outcome:o});
 const t=run(L,60,()=>{L.matchmaker.nextAt=1e9;if(!isFinite(a.x+b.x)||a.x<20||a.x>1900||b.x<20||b.x>1900)bad.push(['pos',a.kind,b.kind,o]);return !!a.meeting});
 longest=Math.max(longest,t);if(a.meeting||b.meeting)bad.push(['stuck',a.kind,b.kind,o])}
return {bad:bad.slice(0,6),longest}`);
check('all 276 pairs finish every kind of meeting', !meet.bad.length && meet.longest < 45, meet);

const special = await ev(`${SIM}
const bad=[];let wins=0,races=0;
for(const [x,y] of [['cat','dog'],['bunny','turtle'],['dino','dragon'],['raccoon','panda'],['raccoon','dog'],['raccoon','fox'],['sloth','turtle'],['spider','cat'],['spider','frog'],['mole','bunny'],['robot','dino'],['chameleon','frog'],['crow','raccoon'],['woodpecker','sloth'],['woodpecker','robot'],['pigeon','dog'],['eagle','pigeon'],['octopus','chameleon'],...IDS.filter(i=>i!=='ghost').map(i=>['ghost',i]),...IDS.filter(i=>i!=='ghost'&&i!=='slime').map(i=>['slime',i])])for(const size of ['s','l'])for(const [ax,bx] of [[700,1000],[50,110],[1840,1790]])for(const pts of [0,20])for(let r=0;r<3;r++){
 const L=mk([x,y],{size});if(pts)L.world.friends.add(x,y,pts);land(L);const [a,b]=L.pets;a.x=ax;b.x=bx;const before=L.world.friends.points(x,y);let won=0;L.matchmaker.begin(a,b,{special:true});
 run(L,60,()=>{L.matchmaker.nextAt=1e9;if(x==='bunny'&&!won&&L.particles.some(o=>o.text==='yay!')){won=1;races++;const f=L.particles.find(o=>o.type==='flag');if(Math.abs(f.x-b.x)<Math.abs(f.x-a.x))wins++}return !!a.meeting});
 const got=L.world.friends.points(x,y)-before;if(a.meeting||got<1||got>3)bad.push([x,y,got]);if([a,b].some(p=>p.carry||p.as||p.wear&&p.kind!=='chameleon'))bad.push(['still dressed up',x,y]);run(L,1,()=>{L.matchmaker.nextAt=1e9});if(L.particles.some(o=>o.type==='flag'||o.type==='item'))bad.push('something left behind');}
return {bad:bad.slice(0,6),race:wins===races&&races>0}`);
check('special scenes finish and earn points', !special.bad.length, special.bad);
check('the turtle always wins', special.race);

const natural = await ev(`${SIM}
const out={};for(const list of [['cat','dog'],['cat','dog','dino'],IDS]){const L=mk(list);let n=0;const B=L.matchmaker.begin.bind(L.matchmaker);L.matchmaker.begin=(...a)=>{n++;return B(...a)};run(L,1200);out[list.length]=+(n/20).toFixed(1)}return out`);
check('meetings happen at a steady pace', Object.values(natural).every((v) => v > 0.8 && v < 3.5), natural);

// ---------- Friendships ----------
const friends = await ev(`
const {Friendships}=await import('/src/petFriends.js');
const store={petFriendships:{'cat+dog':4,junk:'x',neg:-3}},ls=[];
const st={onChanged:{addListener:f=>ls.push(f)},local:{get:(k,cb)=>{const s=structuredClone(store);setTimeout(()=>cb(s),Math.random()*6)},set:(o,cb)=>setTimeout(()=>{Object.assign(store,structuredClone(o));ls.forEach(f=>f(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{newValue:v}])),'local'));cb&&cb()},Math.random()*6)}};
Object.defineProperty(window.chrome||(window.chrome={}),'storage',{value:st,configurable:true});
const a=new Friendships(),b=new Friendships();await a.load();await b.load();const clean=JSON.stringify(a.data);const up=a.add('dog','cat',2);
for(let i=0;i<5;i++){a.add('cat','dino',1);b.add('dino','cat',1)}
for(let i=0;i<40&&store.petFriendships['cat+dino']!==10;i++)await new Promise(r=>setTimeout(r,100));
return {clean,up,total:store.petFriendships['cat+dino']}`);
check('friendship points from two tabs add up', friends.total === 10 && friends.up === 1 && friends.clean === '{"cat+dog":4}', friends);

await load({ petList: ['cat', 'dog', 'dino', 'bunny', 'panda', 'penguin'], worldId: 200 });
console.log('screenshot:', await shot('pets'));
await done();
