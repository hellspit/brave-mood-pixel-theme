// The newer pets: what only they can do, and the games groups play.
import { start, sleep, SIM } from './harness.mjs';

const { ev, load, check, done, shot } = await start();

const FAKE = `${SIM}
const NEW=['octopus','raccoon','sloth','spider','mole','robot','chameleon','slime'];
const world=(list,{size='s',music=false,canvas=null,clock=true}={})=>{
 const st={lent:0,clockOn:clock,music};const digit={x:104,y:40,w:25,h:45};const img=document.createElement('canvas');img.width=6;img.height=10;
 const page={clock:()=>st.clockOn?{digit,shelfTop:69,shelfBottom:90,shelfLeft:22,shelfRight:258}:null,takeDigit(){if(st.lent)return null;st.lent=1;return {...digit,img}},digitAway:()=>!!st.lent,returnDigit(){st.lent=0},
  player:()=>st.music?{x:16,y:956,w:300,h:60}:null,sidebar:()=>({open:false,x:1810,y:16,w:94,h:34})};
 const L=new PetLayer(canvas||document.createElement('canvas'),()=>({play:true,tint:'#3f8f5a',minX:st.music?356:0,lift:st.music?75:0}),undefined,page);
 L.lift=st.music?75:0;L.sampleScene();L.configure({on:false,list,size});L.on=true;L.sampleScene();land(L);L.matchmaker.nextAt=1e9;L.playground.nextAt=1e9;return [L,st]};
const still=L=>{L.matchmaker.nextAt=1e9;L.playground.nextAt=1e9};
const settle=(L,st,bad,tag)=>{run(L,14,()=>still(L));for(const p of L.pets)if(p.meeting||!isFinite(p.x+p.z)||(!p.flies&&!p.air&&!p.aloft&&p.z!==0)||(!p.aloft&&(p.x<L.world.minX-25||p.x>L.world.maxX+25))||p.passThrough||p.cord||p.as)bad.push([tag,p.kind,p.act,p.x|0,p.z|0]);if(st.lent||L.particles.some(o=>o.type==='digit'))bad.push([tag,'digit lost'])};
// Which pets, and what to prepare, for each game
const GAMES={heist:[['raccoon','fox','dog','cat'],['raccoon'],['raccoon','duck'],['raccoon','sloth']],seek:[['dog','octopus','mole','ghost','chameleon'],['dog','turtle','slime','cat'],['dog','octopus','bunny']],
 trampoline:[['slime','cat','dog','panda','frog'],['slime','robot'],['slime','sloth','spider','mole']],hug:[['octopus','cat','dog','duck','robot'],['octopus','turtle','slime']],web:[['spider']],hang:[['sloth']],plug:[['robot']],wrong:[['mole','cat']],knock:[['woodpecker']],flock:[['pigeon','dog'],['pigeon']],ride:[['eagle','mole'],['eagle','cat','turtle']]};
const ready=(name,L)=>{const p=L.pets[0];if(name==='seek'||name==='trampoline'||name==='hug'||name==='ride')L.pets.forEach((o,i)=>{o.x=600+i*130});if(name==='hang')p.x=420+Math.random()*300;if(name==='plug'){p.battery=.3;p.x=700}if(name==='wrong'){p.x=600;L.pets[1].x=1000;L.pets[1].start('sleep',{dur:60})}L.pets.forEach(o=>{if(o.act!=='sleep')o.start(o.flies?'hover':'idle',o.flies?{tx:o.x,tz:o.z}:{})});return p};
`;

const games = await ev(`${FAKE}
const bad=[],took={},seen={};
for(const name in GAMES)for(const list of GAMES[name])for(const size of ['s','m','l'])for(const music of name==='plug'?[true]:[false,true])for(let r=0;r<3;r++){
 const [L,st]=world(list,{size,music});const p=ready(name,L);const S=L.playground.beginNamed(name,p,L.pets);if(!S){bad.push(['did not start',name,list.join()]);continue}let lent=0;
 const note=(k,v)=>{seen[k]=Math.max(seen[k]||0,v)};
 const t=run(L,85,()=>{still(L);if(st.lent)lent+=1/30;for(const o of L.pets){if(!isFinite(o.x+o.z)||o.x<-5||o.x>1925||o.z>1100||o.z<-130)bad.push(['pos',name,o.kind,o.x|0,o.z|0]);
   if(name==='trampoline'&&o!==p)note('bounce',o.z);if(name==='seek'){if(o.act==='camo'&&o.alpha<.5)note('blended',1);if(o.sink===1)note('underground',1)}if(name==='hang'&&o.act==='hang'&&Math.abs(Math.abs(o.off.lean)-Math.PI)<.2)note('upsideDown',1)}
  for(const k of ['hug','charge'])if(p.act===k)note(k,1);const web=L.particles.find(o=>o.type==='web');if(web)note('web',web.grow);if(name==='knock'&&p.act==='perch'&&p.knock>.5)note('knock',1);if(name==='flock')note('visitors',L.particles.filter(o=>o.type==='bird').length);if(name==='ride')for(const o of L.pets)if(o!==p&&o.act==='float')note('ride',o.z);return L.playground.scene===S});
 took[name]=Math.max(took[name]||0,t);if(t>=78)bad.push(['long',name,list.join(),size]);note('lent',lent);settle(L,st,bad,name)}
return {bad:bad.slice(0,8),took,seen}`);
check('every game starts, finishes and leaves nothing behind', !games.bad.length, games);
check('they do what they promise', ['blended', 'underground', 'upsideDown', 'hug', 'charge', 'web'].every((k) => games.seen[k] === 1) && games.seen.bounce > 110 && games.seen.knock === 1 && games.seen.visitors === 5 && games.seen.ride > 200, games.seen);
check('a stolen digit is back in time', games.seen.lent < 17, `${games.seen.lent.toFixed(1)} s at most`);

const stop = await ev(`${FAKE}
const bad=[];let n=0;const names=Object.keys(GAMES);
for(let r=0;r<660;r++){const name=names[r%names.length];const list=GAMES[name][0];const [L,st]=world(list,{size:r%3?'s':'l',music:name==='plug'||r%5===0});const S=L.playground.beginNamed(name,ready(name,L),L.pets);if(!S)continue;
 run(L,Math.random()*28,()=>{still(L);return L.playground.scene===S});if(L.playground.scene!==S)continue;n++;const how=(r/names.length|0)%4;
 if(how===0)S.members[(r>>5)%S.members.length].cuddle(L.world);if(how===1)L.configure({on:false,list:list.slice(1),size:L.world.size>1?'l':'s'}),L.on=true;if(how===2){st.clockOn=false;st.music=false}if(how===3){L.showMe();L.secrets.stop()}
 run(L,how===2?80:.2,()=>{still(L);return L.playground.scene===S});if(L.playground.scene===S)bad.push(['still on',name,how]);settle(L,st,bad,name+how)}
return {bad:bad.slice(0,8),n}`);
check('anything can interrupt a game', !stop.bad.length && stop.n > 250, stop);

// ---------- On their own ----------
const solo = await ev(`${FAKE}
const out={};const one=(kind,o)=>{const [L,st]=world([kind],o);const p=L.pets[0];p.x=900;p.start('idle',{dur:.3});p.cooldown=99;return [L,p,st]};
{const [L,p]=one('slime');p.cuddle(L.world);run(L,1.2);out.split=p.act;run(L,2);out.whole=p.act!=='split'}
{const [L,p]=one('octopus');L.world.startle({x:p.x+40},200);L.update(1/30);out.ink=L.particles.filter(o=>o.type==='ink').length;run(L,3);out.camo=[p.act,+p.alpha.toFixed(1)]}
{const [L,p]=one('chameleon');p.cuddle(L.world);run(L,1.5);out.blush=p.color;p.wear=null;p.start('camo',{dur:9});run(L,3);out.green=p.color}
{const [L,p]=one('robot');p.battery=.1;p.finish(L.world);out.charge=p.act;run(L,6.2);out.full=p.battery>.7;L.world.startle({x:p.x+40},200);out.reboot=p.act;
 p.lastMet='panda';p.battery=1;const seen=new Set();p.start('idle',{dur:.3});run(L,150,()=>{p.battery=1;seen.add(p.act)});out.rolls=seen.has('roll')}
{const [L,p]=one('mole');let far=0,under=0;for(let i=0;i<4;i++){L.world.startle({x:p.x+40},200);run(L,6,()=>{if(p.sink===1){under++;if(L.petAt(p.x,L.feetY(p)-10))out.hitUnderground=1}});}out.under=under>20}
{const [L,p]=one('spider');L.world.startle({x:p.x+40},200);run(L,2.5);out.high=p.z>150&&p.act==='thread';p.cuddle(L.world);run(L,1.4,()=>p.act!=='sit');out.down=p.z<60}
for(const size of ['s','m','l'])for(const x of [60,500,960,1500,1860]){const [L,p]=one('spider',{size});p.x=x;p.start('idle');BRAINS.spider.swing(p,L.world);let far=0,words=0,low=1e9,lean=0;let px=p.x,jump=0;run(L,14,()=>{jump=Math.max(jump,Math.abs(p.x-px));px=p.x;far=Math.max(far,Math.abs(p.x-x));if(p.swing){low=Math.min(low,p.z);lean=Math.max(lean,Math.abs(p.off.lean))}if(L.particles.some(o=>o.text==='thwip!'))words=1;return p.act!=='happy'});
 if(p.act!=='happy'||p.z||!words||far<700||low<20||lean<.15||jump>60||p.x<20||p.x>1900)(out.swing??=[]).push([size,x,p.act,p.x|0,p.z|0,far|0,low|0,+lean.toFixed(2),jump|0])}
{const [L,p]=one('spider');BRAINS.spider.climb(p,L.world,200,4);run(L,2.5);out.flip=Math.abs(p.off.lean)>3;run(L,6,()=>p.z>0);out.upright=Math.abs(p.off.lean)<.1&&p.z===0;
 BRAINS.spider.swing(p,L.world);run(L,2,()=>!(p.swing&&p.t>1));p.cuddle(L.world);out.dropped=!p.swing&&run(L,3,()=>p.z>0)<2}
{const [L,p]=one('spider');let walk=0,web=0;run(L,2400,()=>{if(p.act==='walk')walk++;if(p.act==='thread')web++});out.onFoot=+(walk/web).toFixed(1)}
{const [L,p]=one('raccoon');let coin=0;run(L,400,()=>{if(p.carry==='coin')coin=1});out.coin=coin}
return out`);
check('clicking the slime splits it, then it is whole again', solo.split === 'split' && solo.whole);
check('a startled octopus squirts ink and blends in', solo.ink >= 10 && solo.camo[0] === 'camo' && solo.camo[1] <= 0.5, solo.camo);
check('the chameleon blushes, and turns the colour of the ground', solo.blush.startsWith('#ff') && solo.green === '#3f8f5a', [solo.blush, solo.green]);
check('the robot recharges, reboots and copies a walk', solo.charge === 'charge' && solo.full && solo.reboot === 'reboot' && solo.rolls, solo);
check('the mole tunnels out of reach', solo.under && !solo.hitUnderground);
check('the spider goes up its thread and falls when petted', solo.high && solo.down);
check('the spider swings across the screen on its web', !solo.swing, solo.swing);
check('the spider walks much more than it swings and hangs', solo.onFoot > 1.5, solo.onFoot);
check('it hangs upside down, and lands on its feet when interrupted', solo.flip && solo.upright && solo.dropped, solo);
check('the raccoon collects shiny things', solo.coin === 1);

const real = await ev(`${FAKE}
const [L]=world(IDS);L.playground.nextAt=5;const names={};const B=L.playground.begin.bind(L.playground);L.playground.begin=(K,...a)=>{const s=B(K,...a);if(s)names[K.name]=(names[K.name]||0)+1;return s};const bad=[];
run(L,2400,()=>{for(const p of L.pets)if(!isFinite(p.x+p.z)||p.t>95||p.x<-5||p.x>1930)bad.push([p.kind,p.act,p.x|0,p.t|0])});return {names,bad:bad.slice(0,5)}`);
check('left alone, they come up with these games themselves', !real.bad.length && Object.keys(real.names).length >= 6, real);

// ---------- Pictures ----------
await load({ petList: ['cat', 'dog'], worldId: 110, pets: false }, 1200);
const scenes = [
  ['heist', 'heist', "L.playground.scene.carrier===L.pets[0]&&L.pets[0].act==='groom'", 0], ['seek', 'seek', "L.pets[0].act==='stalk'", 0], ['trampoline', 'trampoline', 'L.pets.some(p=>p.z>100)', 0],
  ['hug', 'hug', "L.pets[0].act==='hug'", 1.2], ['web', 'web', "L.particles.some(o=>o.type==='web'&&o.grow>.8)", 0], ['hang', 'hang', "L.pets[0].act==='hang'", 1.5], ['plug', 'plug', "L.pets[0].cord", 1], ['knock', 'knock', "L.pets[0].act==='perch'&&L.pets[0].knock>.5", 0], ['flock', 'flock', "L.particles.some(o=>o.type==='bird'&&o.act==='peck')", 0.3], ['ride', 'ride', 'L.pets[1].z>200', 0]
];
for (const [file, name, until, more] of scenes) {
  await ev(`${FAKE}document.getElementById('fake')?.remove();const c=document.createElement('canvas');c.id='fake';c.style.cssText='position:fixed;inset:0;z-index:5';document.body.appendChild(c);
  const [L]=world(GAMES['${name}'][0],{canvas:c,size:'m',music:${name === 'plug'}});L.playground.beginNamed('${name}',ready('${name}',L),L.pets);run(L,70,()=>!(${until}));run(L,${more});L.draw()`);
  await sleep(150);
  console.log('screenshot:', await shot(`game-${file}`));
}
await ev(`document.getElementById('fake').remove()`);
await load({ petList: ['octopus', 'raccoon', 'sloth', 'spider', 'mole', 'robot', 'chameleon', 'slime'], petSize: 'm', worldId: 110 }, 3500);
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click();document.getElementById('pet-grid').scrollIntoView({block:'center'})`);
await sleep(700);
check('all twenty-four are in Settings', (await ev(`return document.querySelectorAll('#pet-grid .pet-btn').length`)) === 24);
console.log('screenshot:', await shot('new-pets'));
await done();
