// Pets and music: genre lookup, player state, dance moves and dance parties.
import { start, sleep, SIM } from './harness.mjs';

const { ev, cmd, load, check, done, shot } = await start();

// ---------- Genre ----------
const genre = await ev(`
const {getGenre,styleFor}=await import('/src/genre.js');
const F=window.fetch,out={};let calls=[],answer;
window.fetch=async u=>{const q=new URL(u,location).searchParams;calls.push((q.get('country')||'US')+(q.get('attribute')?':artist':''));const a=answer(q);if(a instanceof Error)throw a;return typeof a==='number'?new Response('',{status:a}):new Response(JSON.stringify({results:a}))};
const song=(trackName,artistName,primaryGenreName)=>({trackName,artistName,primaryGenreName});
const ask=async(id,title,artists)=>{calls=[];try{return await getGenre({id,title,artists})}catch{return 'throws'}};
const artistSongs=[...Array(29).fill(song('x','Moose','New Age')),...Array(9).fill(song('y','Moose','Punjabi Pop')),song('z','Moose','Hip-Hop/Rap')];
answer=q=>q.get('attribute')?artistSongs:[song('295','Moose','New Age')];
out.punjabi=[await ask('a','295',['Moose']),calls.join()];
out.cached=[await ask('a','295',['Moose']),calls.length];
answer=()=>[song('Weightless','Union','Electronic'),song('Weightless','Union','Electronic'),song('Weightless','Union','Ambient')];
out.ambient=await ask('b','Weightless',['Union']);
answer=q=>q.get('country')==='IN'&&!q.get('attribute')?[song('Husn','Jain','Pop')]:[];
out.india=[await ask('c','Husn',['Jain']),calls.join()];
answer=q=>q.get('attribute')?[song('Hello','Siamese','Rock')]:[song('Hello','Anastasia','Jazz'),song('Goodbye','Sia','Metal')];
out.wrong=await ask('d','Hello',['Sia']);out.wrongAgain=[await ask('d','Hello',['Sia']),calls.length];
for(const [name,fail] of [['offline',new TypeError('offline')],['s403',403],['s429',429]]){
 answer=()=>fail;const first=await ask(name,'Song',['Band']);
 answer=q=>q.get('attribute')?fail:[];const half=await ask(name,'Song',['Band']);
 answer=()=>[song('Song (Live)','The Band','Jazz')];out[name]=[first,half,await ask(name,'Song',['Band'])].join()}
window.fetch=F;
out.styles=['New Age','Worldwide','Soundtrack','Punjabi Pop','Bollywood','Devotional & Spiritual','Dance','Jazz','Metal','R&B/Soul','Reggaeton','Singer/Songwriter'].map(g=>styleFor(g,'cafe').style).join();
return out`);
check('useless labels are dropped before counting', genre.punjabi.join('|') === 'Punjabi Pop|US,US:artist', genre.punjabi);
check('a known song is not looked up again', genre.cached.join('|') === 'Punjabi Pop|0');
check('ambient beats electronic', genre.ambient === 'Ambient');
check("falls back to India's store", genre.india.join('|') === 'Pop|US,IN', genre.india);
check('other songs and artists with similar names are ignored', genre.wrong === null && genre.wrongAgain[1] === 0);
check('failures are never cached', ['offline', 's403', 's429'].every((k) => genre[k] === 'throws,throws,Jazz'), genre);
check('genres map to styles', genre.styles === 'smooth,smooth,smooth,groove,groove,calm,party,smooth,rock,groove,party,calm', genre.styles);

// ---------- Art: nothing may touch the edge of its little canvas ----------
const art = await ev(`
const {PetSprite}=await import('/src/petArt.js');const {danceMove,STYLES}=await import('/src/petDances.js');const {PETS}=await import('/src/pets.js');
const bad=new Set();const page=document.createElement('canvas');page.width=1860;page.height=1060;page.id='sheet';const c=page.getContext('2d');c.fillStyle='#7fa7b8';c.fillRect(0,0,1860,1060);c.imageSmoothingEnabled=false;
for(const zoom of [1,1.3,1.6])for(const {id} of PETS)for(const style in STYLES)for(const routine of ['signature','together'])for(let b=0;b<8;b+=.125){
 const s=new PetSprite(zoom);const m=danceMove(id,b,{style,energy:1},routine);const img=s.render(id,{...m,t:b,tilt:0});const d=s.ctx.getImageData(0,0,img.width,img.height).data;const w=img.width,h=img.height;
 let n=0;for(let x=0;x<w;x++)n+=(d[x*4+3]>0)+(d[((h-1)*w+x)*4+3]>0);for(let y=0;y<h;y++)n+=(d[y*w*4+3]>0)+(d[(y*w+w-1)*4+3]>0);if(n)bad.add([id,style,routine,zoom].join(' '));
 for(const v of Object.values(m))if(typeof v==='number'&&!isFinite(v))bad.add(id+' NaN')}
PETS.forEach(({id},row)=>Object.keys(STYLES).forEach((style,col)=>[.5,2.25,5.5,7].forEach((b,i)=>{const s=new PetSprite(1);const m=danceMove(id,b,{style,energy:1});const img=s.render(id,{...m,t:b,tilt:0});c.drawImage(img,col*372+i*90+(m.go||0)*.5,row*87+8-(m.rise||0)*.5,92,80)})));
page.style.cssText='position:fixed;inset:0;z-index:99999';document.body.appendChild(page);return [...bad]`);
check('no dance move is cut off', !art.length, art.slice(0, 8));
console.log('screenshot:', await shot('dance-sheet'));
await ev(`document.getElementById('sheet').remove()`);

// ---------- What the pets make of the player ----------
const reactions = await ev(`${SIM}
const says=(L,secs,re)=>{let n=0,seen=new Set();run(L,secs,()=>{L.particles.forEach(o=>{if((o.text&&re.test(o.text))&&!seen.has(o)){seen.add(o);n++}})});return n};
const fresh=(player='playing',song='a')=>{const scene={player,song,style:'party',energy:1};const L=mk(['cat','dog','panda','fox'],{scene});L.matchmaker.update=()=>{};land(L);return [L,scene]};
const out={};
{const [L]=fresh();out.firstSong=says(L,4,/^!$/)}
{const [L,s]=fresh();run(L,3);s.song='b';const before=L.particles.length;let notes=0;out.change=says(L,2,/^!$/);run(L,3);out.dancing=L.world.music}
{let n=0;for(let i=0;i<10;i++){const [L,s]=fresh();run(L,2);s.song='b';n+=says(L,2,/^!$/)}out.changeMany=n}
{const [L,s]=fresh();run(L,3);s.player='unknown';s.song=null;out.hidden=says(L,3,/[!?]$/);s.player='playing';s.song='a';out.back=says(L,3,/^!$/)}
{const [L,s]=fresh();run(L,3);s.player='unknown';run(L,8);out.stillOn=L.world.music;out.quiet=says(L,6,/^\\?$/);out.off=L.world.music;out.left=L.pets.filter(p=>p.act==='dance').length;s.player='paused';out.late=says(L,3,/^\\?$/)}
{let n=0;for(let i=0;i<5;i++){const [L,s]=fresh();run(L,3);s.player='paused';n+=says(L,2,/^\\?$/);if(L.pets.some(p=>p.act==='dance'))n=-99}out.pause=n}
{const [L,s]=fresh('paused');s.song='b';out.pausedChange=says(L,3,/[!?]$/)}
{const [L,s]=fresh();run(L,6);s.player='off';out.switchedOff=says(L,2,/^\\?$/);out.offDance=L.pets.filter(p=>p.act==='dance').length}
return out`);
check('the first song a tab sees is not news', reactions.firstSong === 0);
check('a new song makes them perk up', reactions.changeMany > 5 && reactions.dancing, reactions.changeMany);
check('switching tabs and back triggers nothing', reactions.hidden === 0 && reactions.back === 0);
check('a song ending or a failed request is not a pause', reactions.stillOn && !reactions.off && !reactions.quiet && !reactions.left && !reactions.late, reactions);
check('a real pause makes them look around', reactions.pause > 5, reactions.pause);
check('switching the option off stops them without fuss', !reactions.switchedOff && !reactions.offDance && !reactions.pausedChange);

// ---------- Side effects of moving ----------
const body = await ev(`${SIM}
const bad=[];let jump=0;
for(const id of IDS)for(const style of ['party','rock','smooth','groove','calm'])for(const size of ['s','l'])for(const x of [60,900,1840]){
 const L=mk([id],{size,scene:{player:'playing',song:'a',style,energy:1}});land(L);const p=L.pets[0],w=L.world;L.matchmaker.update=()=>{};p.x=x;p.meeting={leave(){}};p.dance(Infinity);
 run(L,4+Math.random()*4,()=>{const sx=L.screenX(p),y=L.feetY(p)-15*w.size;if(!L.petAt(sx,y)&&L.on)bad.push(['click',id,style]);if(Math.abs(p.off.dx)>6*w.size)bad.push(['dx',id]);if(p.x<w.minX-1||p.x>w.maxX+1)bad.push(['edge',id,p.x])});
 // Somebody interrupts: nothing may jump sideways
 p.meeting=null;let last=L.screenX(p);p.cuddle(w);for(let i=0;i<12;i++){L.update(1/30);const now=L.screenX(p);jump=Math.max(jump,Math.abs(now-last));last=now}
 run(L,.6);if(Math.abs(p.off.lean)>.01||Math.abs(p.off.rise)>.5&&p.act!=='dance')bad.push(['left over',id,p.act,p.off])}
return {bad:bad.slice(0,6),jump}`);
check('clicks hit the dancing pet, nobody leaves the screen', !body.bad.length, body.bad);
check('an interrupted dancer does not jump sideways', body.jump < 12, `${body.jump.toFixed(1)} px at most in one frame`);

// ---------- Parties ----------
const party = await ev(`${SIM}
const bad=[],len=[];let late=0;
const sets=[IDS,['cat','dog'],['turtle','dragon','cat'],['ghost','dragon'],IDS.slice(0,7)];
for(const style of ['party','groove','smooth','rock','calm'])for(const size of ['s','m','l'])for(const list of sets)for(const [lo,hi] of [[44,1850],[44,320],[700,900]]){
 const L=mk(list,{size,scene:{player:'playing',song:'a',style,energy:.9}});const S=L.sampleScene;L.sampleScene=()=>{S();L.world.minX=lo;L.world.maxX=hi};L.sampleScene();land(L);
 L.pets.forEach(p=>{p.x=lo+Math.random()*(hi-lo)});const P=L.matchmaker.startParty([...L.pets]);let start=0;
 const t=run(L,60,s=>{if(P.startAt!==null&&!start)start=s;for(const p of L.pets)if(!isFinite(p.x+p.z)||p.x<lo-25||p.x>hi+25)bad.push(['pos',p.kind,style,p.x|0,lo,hi]);return L.matchmaker.party===P});
 len.push(t-start);if(start>9.5)late++;if(t>=40)bad.push(['long',style,list.length]);if(L.pets.some(p=>p.meeting===P))bad.push('not released')}
return {bad:bad.slice(0,6),min:Math.min(...len),max:Math.max(...len),late}`);
check('parties work in every style, size and space', !party.bad.length && !party.late, party);
check('the dancing lasts 10 to 15 seconds', party.min >= 9.5 && party.max <= 16, `${party.min.toFixed(1)}-${party.max.toFixed(1)} s`);

const leaving = await ev(`${SIM}
const bad=[];
for(let r=0;r<150;r++){
 const L=mk(IDS.slice(0,3+r%6),{scene:{player:'playing',song:'a',style:['party','smooth','calm','rock','groove'][r%5],energy:1}});land(L);
 const P=L.matchmaker.startParty([...L.pets]);run(L,Math.random()*18);if(L.matchmaker.party!==P)continue;const n=P.members.length;const way=r%3;
 const p=way===1?L.pets.find(o=>o.kind==='dog'):P.members[r%n];if(!p||p.meeting!==P)continue;
 if(way===0)p.cuddle(L.world);else if(way===1){if(p.air)continue;L.call(1700)}else L.configure({on:false,list:L.pets.filter(o=>o!==p).map(o=>o.kind),size:'s'}),L.on=true,L.update(1/30);
 if(P.members.includes(p)||p.meeting)bad.push(['still in',way]);
 if(way===0){const air=p.air;run(L,.9,()=>{if(!air&&p.act!=='jump'&&p.act!=='happy')bad.push(['cuddle overridden',p.kind,p.act])})}
 if(way===1){let ran=0;run(L,8,()=>{ran||=Math.abs(p.x-1700)<14;return !ran});if(!ran)bad.push('dog never came')}
 const left=run(L,45,()=>L.matchmaker.party===P);if(left>=40)bad.push(['stalled',way,n])}
// Everyone but one leaves: the party is over
const L=mk(['cat','dog','fox'],{scene:{player:'playing',song:'a'}});land(L);L.matchmaker.startParty([...L.pets]);run(L,3);L.pets[0].cuddle(L.world);L.pets[1].cuddle(L.world);if(L.matchmaker.party||L.pets[2].meeting)bad.push('party of one');
// Pause and song change in the middle
const s={player:'playing',song:'a',style:'party',energy:1};const M=mk(IDS,{scene:s});land(M);const Q=M.matchmaker.startParty([...M.pets]);run(M,10);s.song='b';s.style='calm';run(M,2);if(M.matchmaker.party!==Q)bad.push('song change ended it');s.player='paused';run(M,1);if(M.matchmaker.party||M.pets.some(p=>p.meeting===Q||p.act==='dance'))bad.push('danced on after pause');
return bad.slice(0,8)`);
check('a pet can leave at any moment without breaking the party', !leaving.length, leaving);

// One picture per style, taken while everybody does the signature moves
for (const style of ['party', 'smooth', 'calm']) {
  await ev(`${SIM}document.getElementById('party')?.remove();const c=document.createElement('canvas');c.id='party';c.style.cssText='position:fixed;inset:0;z-index:99999;background:#56718f';document.body.appendChild(c);
  const L=new PetLayer(c,()=>({player:'playing',song:'a',style:'${style}',energy:1}));L.configure({on:false,list:IDS,size:'m'});L.on=true;land(L);L.matchmaker.startParty([...L.pets]);const P=L.matchmaker.party;run(L,40,()=>P.time()<8.2);L.draw()`);
  console.log('screenshot:', await shot(`party-${style}`));
}
await ev(`document.getElementById('party').remove()`);

// ---------- A long evening of music ----------
const evening = await ev(`${SIM}
const out={bad:[]};
for(const list of [['cat'],['cat','dog'],['cat','dog','dino'],IDS])for(const music of [false,true]){
 const L=mk(list,{scene:music?{player:'playing',song:'a',style:'party',energy:.9}:{}});const M=L.matchmaker;let meetings=0,parties=0,dance=0,n=0,first=0;
 const B=M.begin.bind(M);M.begin=(...a)=>{meetings++;return B(...a)};const S=M.startParty.bind(M);let T=0;M.startParty=g=>{parties++;first||=T;return S(g)};
 run(L,1800,t=>{T=t;for(const p of L.pets){n++;if(p.act==='dance'||(M.party&&p.meeting===M.party))dance++;if(!isFinite(p.x+p.z)||p.x<10||p.x>1910||p.z<-1||p.z>700||p.t>90)out.bad.push([p.kind,p.act,p.x|0,p.z|0,p.t|0])}});
 out[list.length+(music?' music':' quiet')]={dance:+(dance/n).toFixed(2),meetings:+(meetings/30).toFixed(1),parties,first:+first.toFixed(0)}}
out.bad=out.bad.slice(0,5);
const L=mk(IDS,{scene:{player:'playing',song:'a',style:'rock',energy:1}});land(L);L.matchmaker.startParty([...L.pets]);run(L,11);const t=performance.now();for(let i=0;i<90;i++){L.update(1/30);L.draw()}out.ms=+((performance.now()-t)/90).toFixed(1);
return out`);
console.log(JSON.stringify(evening));
check('30 minutes of music: nobody stuck or off screen', !evening.bad.length, evening.bad);
const musical = ['1', '2', '3', '24'].map((k) => evening[`${k} music`]);
check('they dance about a third of the time', musical.every((m) => m.dance > 0.2 && m.dance < 0.45), musical.map((m) => m.dance));
check('parties start, and soon', musical.slice(1).every((m) => m.parties >= 12 && m.first < 40));
check('meetings go on', ['2', '3', '24'].every((k) => evening[`${k} music`].meetings > evening[`${k} quiet`].meetings * 0.6));
check('every pet dancing at once stays cheap', evening.ms < 8, `${evening.ms} ms`);

// ---------- The real page, with a pretend Spotify ----------
await load({ petList: ['cat', 'dog', 'dino', 'bunny', 'fox', 'panda', 'penguin'], worldId: 110 });
await cmd('Page.addScriptToEvaluateOnNewDocument', {
  source: `
window.SP={playing:true,fail:false,id:'s1',name:'295',artist:'Moose',type:'track',progress:30000,genreCalls:0};
const F=window.fetch;window.fetch=async(u,o)=>{u=String(u);const J=x=>new Response(JSON.stringify(x),{status:200,headers:{'content-type':'application/json'}});
 if(u.includes('itunes.apple.com')){SP.genreCalls++;return J({results:[{trackName:SP.name,artistName:SP.artist,primaryGenreName:'Punjabi Pop'}]})}
 if(u.includes('lrclib'))return new Response('',{status:404});
 if(u.includes('api.spotify.com')){if(SP.fail)throw new TypeError('offline');if(u.includes('/me/player'))return J({is_playing:SP.playing,progress_ms:SP.progress,item:{id:SP.id,type:SP.type,name:SP.name,duration_ms:200000,artists:[{name:SP.artist}],album:{name:'x',images:[]}}});return J({})}
 return F(u,o)};`
});
await load(null);
const page = await ev(`
const {Spotify}=await import('/src/spotify.js');Object.defineProperty(Spotify.prototype,'connected',{get:()=>true,configurable:true});Spotify.prototype.playerState=async()=>{const r=await fetch('https://api.spotify.com/v1/me/player');return r.json()};
const poke=async()=>{document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,900))};const info=()=>document.getElementById('pet-dance-info').textContent;const btn=document.querySelector('[data-toggle=petDance]');
const out={};await poke();out.style=info();out.calls=SP.genreCalls;await poke();out.sameCalls=SP.genreCalls;
btn.click();await new Promise(r=>setTimeout(r,500));out.off=[btn.textContent,info()];SP.id='s2';await poke();out.offCalls=SP.genreCalls;
btn.click();await new Promise(r=>setTimeout(r,900));out.on=[btn.textContent,info()];out.onCalls=SP.genreCalls;
SP.type='episode';SP.id='e1';await poke();out.podcast=[info(),SP.genreCalls];SP.type='track';SP.id='s2';await poke();
SP.playing=false;await poke();out.paused=info();SP.playing=true;SP.fail=true;await poke();SP.fail=false;await poke();out.again=info();return out`);
check('settings show the style', page.style === 'Groove · Punjabi Pop', page.style);
check('one lookup per song, none while switched off', page.calls === 1 && page.sameCalls === 1 && page.offCalls === 1 && page.onCalls === 2, page);
check('the switch works', page.off.join('|') === 'Off|' && page.on.join('|') === 'On|Groove · Punjabi Pop', page);
check('pausing and coming back online are noticed', page.paused === 'Waiting for a song.' && page.again === 'Groove \u00b7 Punjabi Pop');
check('podcasts are not danced to', page.podcast.join('|') === 'Waiting for a song.|2', page.podcast);
await sleep(21000);
console.log('screenshot:', await shot('dance-page'));
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click();document.getElementById('pet-dance-info').scrollIntoView({block:'center'})`);
await sleep(700);
console.log('screenshot:', await shot('dance-settings'));
await done();
