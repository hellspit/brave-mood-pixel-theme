// The pet battle: fair rules, every move, stopping at any moment, the buttons and the half-hour clock.
import { start, sleep, SIM } from './harness.mjs';
import { FIGHTERS, Fight, drawTeams, matchKey } from '../src/battleRules.js';

const { ev, load, check, done, shot } = await start();
const KINDS = Object.keys(FIGHTERS);

// ---------- Rules ----------
const play = (teams, log = null) => {
  const f = new Fight(teams);
  let turns = 0;
  for (let n = f.next(); n && turns < 400; n = f.next()) {
    turns++;
    if (n.skip) continue;
    const c = f.choose(n.fighter);
    f.play(n.fighter, c.move, c.target);
    if (log) log.push(n.fighter.kind + c.move);
  }
  return { winner: f.winner, turns };
};
const stats = [1, 2].map((size) => {
  const won = {};
  const fought = {};
  let longest = 0;
  for (let i = 0; i < 30000; i++) {
    const teams = drawTeams(size === 2 ? KINDS : [...KINDS].sort(() => Math.random() - 0.5).slice(0, 2));
    const { winner, turns } = play(teams);
    longest = Math.max(longest, winner === null ? 999 : turns);
    teams.forEach((t, side) => t.forEach((k) => {
      fought[k] = (fought[k] || 0) + 1;
      won[k] = (won[k] || 0) + (side === winner);
    }));
  }
  const rates = KINDS.map((k) => won[k] / fought[k]);
  return { size, longest, low: +Math.min(...rates).toFixed(2), high: +Math.max(...rates).toFixed(2) };
});
check('every battle ends, and every pet can win', KINDS.length === 24 && stats.every((s) => s.longest < 90 && s.low >= 0.35 && s.high <= 0.65), stats);

const again = { wins: [0, 0], stories: new Set() };
for (let i = 0; i < 400; i++) {
  const log = [];
  again.wins[play([['dragon', 'cat'], ['octopus', 'mole']], log).winner]++;
  again.stories.add(log.join());
}
check('the same match ends differently, and never goes the same way', Math.min(...again.wins) > 80 && again.stories.size > 390, { wins: again.wins, stories: again.stories.size });

let repeats = 0;
const seen = new Set();
for (const n of [3, 4, 5, 24]) {
  let last = null;
  for (let i = 0; i < 1000; i++) {
    const teams = drawTeams(KINDS.slice(0, n), last);
    if (matchKey(teams) === last) repeats++;
    last = matchKey(teams);
    if (n === 24) seen.add(last);
  }
}
check('teams are random and never the same twice in a row', repeats === 0 && seen.size > 950 && drawTeams(['cat', 'dog'], 'cat vs dog').length === 2, { repeats, different: seen.size });

// ---------- On the page: every move, every ending ----------
const FORCE = `const force=(L,id,move)=>{const b=L.battle;const f=b.fight.fighters.find(o=>o.kind===id);f.wait=0;f.speed=99;b.fight.choose=x=>x===f?{move,target:b.fight.rivals(f)[0]}:{move:'hit',target:f};return b};`;
const moves = await ev(`${SIM}${FORCE}const bad=[];let longest=0;
for(const id of IDS)for(const move of ['hit','special'])for(const size of ['s','l']){const foe=id==='cat'?'dog':'cat';const L=mk([id,foe],{size});L.startBattle({teams:[[id],[foe]]});const b=force(L,id,move);const p=L.pets.find(o=>o.kind===id);let on=0,played=0;
run(L,25,()=>{if(b.busy.has(p)){on++}else if(on){played=on/30;return false}if(!isFinite(p.x+p.z)||p.z>1400||p.x<-60||p.x>1980)bad.push([id,move,'pos',p.x|0,p.z|0])});longest=Math.max(longest,played);if(!played||played>7)bad.push([id,move,'time',played]);if(!b.settled(p)||p.sink||p.carry)bad.push([id,move,'not back',p.act]);run(L,1);if(p.alpha<.6||(p.grow||1)!==1)bad.push([id,move,'faded'])}
return {bad:bad.slice(0,8),longest:+longest.toFixed(1)}`);
check('every pet can do both moves and goes back to its place', !moves.bad.length, moves);

const looks = await ev(`${SIM}${FORCE}const c=document.createElement('canvas');c.getContext('2d',{willReadFrequently:true});const times=[],seen=new Map(),same=[],bad=[];for(const id of IDS)for(const move of ['hit','special']){const foe=id==='cat'?'dog':'cat';const L=new PetLayer(c,()=>({}));L.configure({on:false,list:[id,foe],size:'m'});L.on=true;L.sampleScene();L.startBattle({teams:[[id],[foe]]});const b=force(L,id,move);const p=L.pets.find(o=>o.kind===id);const used=[];const E=L.world.emit;L.world.emit=o=>{if(b.busy.has(p)&&o.type!=='text')used.push([o.fx||o.type,o.act,o.item,o.text,o.color,o.colors,o.r,o.back].join('|'));return E(o)};let on=0,sum=0,n=0;
run(L,25,()=>{if(b.busy.has(p)){on=1;const t=performance.now();L.draw();c.getContext('2d').getImageData(0,0,1,1);sum+=performance.now()-t;n++}else if(on)return false});times.push([+(sum/n).toFixed(1),id,move]);const look=[...new Set(used.filter(u=>!u.startsWith('burst|')))].sort().join();if(seen.has(look))same.push([seen.get(look),id+' '+move]);seen.set(look,id+' '+move);if(!used.length)bad.push([id,move])}
times.sort((a,b)=>b[0]-a[0]);return {bad,same,slowest:times.slice(0,3),middle:times[24][0],different:seen.size}`);
// What a move emits is its look (the star of a hit is left out: every hit has one). The canvas is one for
// reading back, otherwise the first readings of a new browser are far too slow
check('every move has effects of its own and draws quickly', !looks.bad.length && looks.different === 48 && looks.slowest[0][0] < 16 && looks.middle < 8, looks);

const whole = await ev(`${SIM}const bad=[],one=[],two=[];const go=(list,into)=>{const L=mk(list,{size:'m'});L.startBattle();const b=L.battle;const s=run(L,400,()=>!!L.battle);into.push(Math.round(s));if(L.battle)bad.push('endless');run(L,6);if(L.pets.some(p=>p.meeting===b||(!p.flies&&!p.air&&!p.aloft&&p.z!==0)))bad.push('stuck');if(b.winner===undefined)bad.push('no winner')};
for(let i=0;i<20;i++)go([IDS[i],IDS[(i+9)%24]],one);for(let i=0;i<16;i++)go(i%4?IDS.slice(i,i+7):IDS,two);const s=a=>a.sort((x,y)=>x-y);return {bad,one:s(one),two:s(two)}`);
const middle = (a) => a[a.length >> 1];
check('a battle takes about one or two minutes', !whole.bad.length && middle(whole.one) >= 50 && middle(whole.one) <= 120 && middle(whole.two) >= 60 && middle(whole.two) <= 120 && Math.max(...whole.one, ...whole.two) < 200, whole);

const stops = await ev(`${SIM}const bad=[];let n=0;for(let r=0;r<200;r++){const list=IDS.slice(r%18,r%18+(r%2?6:2));const L=mk(list);const all=[...list];L.startBattle();const b=L.battle;run(L,1+Math.random()*40);if(!L.battle)continue;n++;const how=r%5;const fighter=[...b.fighterOf.keys()][0].kind;
if(how===0)L.stopBattle();else if(how===1){L.configure({on:false,list:list.filter(k=>k!==fighter),size:'s'});L.on=true}else if(how===2){const own=Object.getOwnPropertyDescriptor(window,'innerWidth');Object.defineProperty(window,'innerWidth',{value:900,configurable:true});L.resize();run(L,300,()=>!!L.battle);if(L.battle)bad.push('resize: endless');Object.defineProperty(window,'innerWidth',own);L.resize()}else if(how===3){L.stopBattle();L.dropEverything()}else{L.configure({on:false,list:[...list,'eagle','cat'],size:'l'});L.on=true;run(L,300,()=>!!L.battle);if(L.battle)bad.push('join: endless')}
run(L,9);if(L.battle)bad.push(['still on',how]);for(const p of L.pets){if(p.meeting===b)bad.push(['held',how,p.kind]);if(!p.flies&&!p.air&&!p.aloft&&p.z!==0)bad.push(['floats',how,p.kind,p.act]);if(!isFinite(p.x+p.z))bad.push(['lost',how,p.kind])}}
return {bad:bad.slice(0,8),n}`);
check('it can stop at any moment, and pets can come and go', !stops.bad.length && stops.n > 120, stops);

const manners = await ev(`${SIM}const {Friendships}=await import('/src/petFriends.js');const out={};{const L=mk(IDS.slice(0,8),{scene:{player:'playing',song:'a',style:'party',play:true,secrets:true}});L.world.music=true;L.matchmaker.partyAt=0;run(L,20,()=>!L.matchmaker.party);out.party=!!L.matchmaker.party;L.planBattle();let over=false;run(L,120,()=>{if(L.battle&&L.matchmaker.party)over=true;return !L.battle});out.waited=!!L.battle&&!over;run(L,30);out.alone=!L.matchmaker.active.length&&!L.playground.scene&&!L.secrets.show}
{let busy=true;const L=new PetLayer(document.createElement('canvas'),()=>({occupied:busy}));L.configure({on:false,list:['cat','dog'],size:'s'});L.on=true;L.sampleScene();L.planBattle();run(L,60);out.typing=!L.battle;busy=false;run(L,60,()=>!L.battle);out.after=!!L.battle}
{const f=new Friendships();const L=new PetLayer(document.createElement('canvas'),()=>({}),f);L.configure({on:false,list:['cat','dog','fox','duck'],size:'s'});L.on=true;L.sampleScene();const got=[];L.onMoment=()=>{};L.startBattle({teams:[['cat','dog'],['fox','duck']]});const b=L.battle;run(L,400,()=>{if(L.shot)got.push(L.shot.label);return !!L.battle});const w=b.winner?'duck+fox':'cat+dog';out.friends=f.data[w]===1&&Object.keys(f.data).length===1;out.photo=got.includes('Battle champions')}
return out`);
check('it waits its turn, brings winners closer and gets a photo', Object.values(manners).every(Boolean), manners);

const clock = await ev(`const {claimBattle,battleStarted,lastMatch,EVERY_MS}=await import('/src/battleClock.js');localStorage.removeItem('petBattle');const t=1e12;const out={first:await claimBattle(t),early:await claimBattle(t+EVERY_MS-1)};out.both=await Promise.all([claimBattle(t+EVERY_MS),claimBattle(t+EVERY_MS),claimBattle(t+EVERY_MS)]);await battleStarted('a vs b',t+EVERY_MS+5000);out.soon=await claimBattle(t+EVERY_MS*2);out.next=await claimBattle(t+EVERY_MS*2+5000);out.match=await lastMatch();return out`);
check('every 30 minutes, in one tab only', !clock.first && !clock.early && clock.both.filter(Boolean).length === 1 && !clock.soon && clock.next && clock.match === 'a vs b', clock);

// ---------- On the page ----------
await load({ petList: ['dragon', 'spider', 'octopus', 'sloth', 'cat', 'dog', 'eagle'], specialId: 33, worldId: null, petSize: 'm' }, 2000);
const page = await ev(`const {PetLayer}=await import('/src/pets.js');const U=PetLayer.prototype.update;PetLayer.prototype.update=function(dt){window.PL=this;return U.call(this,dt)};window.until=async(f,ms=15000)=>{for(let i=0;i<ms/50;i++){if(f())return true;await new Promise(r=>setTimeout(r,50))}return false};await until(()=>window.PL);
const $=q=>document.querySelector(q);const out={};out.button=$('#btn-battle').textContent==='Show me';$('#sidebar-toggle').click();$('#btn-battle').click();out.starts=await until(()=>PL.battle);out.closed=!document.body.classList.contains('sidebar-open');out.noMenu=!$('#battle');
const b=PL.battle;out.byItself=await until(()=>b.fight.fighters.filter(f=>f.energy<f.max).length>=2,40000);const m=[...b.petOf.values()][0];out.pat=PL.click(PL.screenX(m),PL.feetY(m)-20)&&PL.battle===b&&m.meeting===b;return out`);
console.log('screenshot:', await shot('battle'));
const page2 = await ev(`const $=q=>document.querySelector(q);const out={};document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));out.stopped=!PL.battle&&PL.pets.every(p=>!p.meeting);
const saved=()=>JSON.parse(localStorage.getItem('moodPixelThemeSettings')).petBattles;const wait=()=>new Promise(r=>setTimeout(r,300));const sw=$('[data-toggle=petBattles]');out.on=sw.textContent==='On';PL.startBattle();sw.click();await wait();out.off=saved()===false&&sw.textContent==='Off'&&!PL.battle;$('#btn-battle').click();out.stillShows=await until(()=>PL.battle,3000);PL.stopBattle();sw.click();await wait();out.again=saved()===true;return out`);
check('Show me starts a battle that needs no help', Object.values(page).every(Boolean), page);
check('Escape and the switch stop it; Show me works even when it is off', Object.values(page2).every(Boolean), page2);

const timed = await ev(`localStorage.setItem('petBattle',JSON.stringify({at:Date.now()-31*60*1000,match:null}));const ok=await until(()=>PL.battle,60000);await new Promise(r=>setTimeout(r,300));const at=JSON.parse(localStorage.getItem('petBattle'));PL.stopBattle();return {ok,fresh:Date.now()-at.at<60000&&!!at.match}`);
check('half an hour later the page starts one by itself', timed.ok && timed.fresh, timed);
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click();document.getElementById('btn-battle').scrollIntoView({block:'center'})`);
await sleep(600);
console.log('screenshot:', await shot('battle-settings'));
await done();
