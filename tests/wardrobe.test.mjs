// Birds, costumes and the photo album.
import { start, sleep, SIM } from './harness.mjs';

const { ev, load, check, done, shot } = await start();

// ---------- Costumes ----------
const art = await ev(`const {PetSprite}=await import('/src/petArt.js');const {COSTUMES}=await import('/src/petCostumes.js');const {PETS}=await import('/src/pets.js');
const cut=[],same=[];for(const z of [1,1.3])for(const {id} of PETS)for(const act of ['idle','walk','sleep','sit','happy','wing'])for(const low of [true,false]){
 const s=new PetSprite(z);const p={act,t:.6,gait:1,eye:'open',mouth:0,air:act==='wing',low};const px=()=>s.ctx.getImageData(0,0,s.canvas.width,s.canvas.height);s.render(id,p);const bare=px().data.join();
 for(const c of COSTUMES){s.render(id,{...p,outfit:c.id});const {data:d,width:w,height:h}=px();if(act==='idle'&&d.join()===bare)same.push([id,c.id]);
  for(let i=0;i<w*h;i++){const x=i%w,y=i/w|0;if((x===0||y===0||x===w-1||y===h-1)&&d[i*4+3]){cut.push([id,c.id,act]);break}}}}
return {cut:cut.slice(0,8),same:same.slice(0,8)}`);
check('every costume shows on every pet, and nothing is cut off', !art.cut.length && !art.same.length, art);

const tricks = await ev(`${SIM}const {COSTUMES}=await import('/src/petCostumes.js');
const bad=[],seen={};let long=0;for(const c of COSTUMES)for(const id of IDS)for(const x of [60,900,1840]){const L=mk([id,id==='cat'?'dog':'cat','ghost'],{size:x===900?'l':'s'});land(L);L.matchmaker.nextAt=1e9;const p=L.pets[0];p.x=x;L.pets[1].x=900+60;
 L.configure({on:false,list:L.pets.map(o=>o.kind),size:x===900?'l':'s',outfits:{[id]:c.id}});L.on=true;p.start(p.flies?'hover':'idle',p.flies?{tx:p.x,tz:p.z}:{});p.trick(L.world);let own=false;p.trickIn=1e9;let low=1;let high=0;
 const nx=BRAINS[id].next;BRAINS[id].next=(q,w)=>{own=q===p||own;nx(q,w)};const t=run(L,40,()=>{low=Math.min(low,p.alpha);high=Math.max(high,p.z);if(!isFinite(p.x+p.z)||p.x<5||p.x>1915||p.z>1000)bad.push(['pos',c.id,id,p.x|0,p.z|0]);return !own});BRAINS[id].next=nx;long=Math.max(long,t);
 if(t>=39)bad.push(['stuck',c.id,id,p.act]);run(L,4);if(p.alpha<.2&&p.act!=='fade'&&p.kind!=='ghost')bad.push(['invisible',c.id,id]);
 const s=seen[c.id]??={low:1,high:0,items:0};s.low=Math.min(s.low,low);if(!p.flies)s.high=Math.max(s.high,high);if(L.particles.some(o=>o.type==='item'))s.items++}
return {bad:bad.slice(0,8),long,seen}`);
check('every pet can do every trick and carries on afterwards', !tricks.bad.length, tricks);
check('the tricks are what they say', tricks.seen.ninja.low < 0.1 && tricks.seen.astronaut.high > 110 && tricks.seen.hero.high > 100 && tricks.seen.pirate.items > 50 && tricks.seen.chef.items > 50);

const click = await ev(`${SIM}const L=mk(['cat','dog']);land(L);const o={on:false,list:['cat','dog'],size:'s',outfits:{cat:'ninja',dog:'nonsense'}};L.configure(o);L.on=true;const [c,d]=L.pets;c.x=600;c.start('idle');c.cuddle(L.world);const act=c.act;run(L,8);
let n=0;const T=c.trick.bind(c);c.trick=w=>{n++;T(w)};run(L,600);c.trick=T;L.configure({...o,outfits:{}});return {act,dog:d.outfit,n,off:c.outfit}`);
check('a click shows the trick, and it comes back by itself now and then', click.act === 'vanish' && click.dog === null && click.n >= 4 && click.n < 22 && click.off === null, click);

// ---------- Birds ----------
const birds = await ev(`${SIM}const out={bad:[]};const one=k=>{const L=mk([k]);land(L);const p=L.pets[0];p.x=900;return [L,p]};
for(const k of ['crow','woodpecker','pigeon','eagle']){const [L,p]=one(k);let up=0,n=0,items=new Set(),perch=0,walk=0;run(L,1500,()=>{n++;if(p.z>40)up++;if(p.act==='perch')perch++;if(p.act==='walk')walk++;L.particles.forEach(o=>o.type==='item'&&items.add(o.item));if(!isFinite(p.x+p.z)||p.x<5||p.x>1915||p.z>700||p.t>90)out.bad.push([k,p.act,p.x|0,p.z|0,p.t|0])});out[k]={up:+(up/n).toFixed(2),perch:+(perch/n).toFixed(2),walk:+(walk/n).toFixed(2),items:[...items]}}
{const [L,p]=one('pigeon');p.start('idle');p.cooldown=0;L.setPointer(1100,1000,true);run(L,6,()=>{L.setPointer(1100,1000,true);if(L.particles.some(o=>o.text==='crumbs?')&&Math.abs(p.x-1100)<60)out.begs=true});p.start('idle');p.cuddle(L.world);out.crumbs=L.particles.some(o=>o.item==='crumbs')}
for(const k of ['crow','woodpecker','pigeon']){const [L,p]=one(k);p.start('idle');L.world.startle({x:p.x+40},200);let top=0;run(L,5,()=>{top=Math.max(top,p.z)});if(top<60)out.bad.push([k,'did not fly off'])}
for(const k of ['crow','woodpecker','pigeon']){const [L,p]=one(k);p.soar(L.world,{x:1200,z:150,speed:200});run(L,.8);p.cuddle(L.world);run(L,3);if(p.z&&!p.aloft)out.bad.push([k,'hangs in the air'])}
out.bad=out.bad.slice(0,6);return out`);
check('the birds live their own lives', !birds.bad.length && birds.begs && birds.crumbs && birds.crow.items.length >= 3 && birds.woodpecker.perch > 0.05 && ['crow', 'woodpecker', 'pigeon'].every((k) => birds[k].walk > 0.33 && birds[k].up < 0.4) && birds.eagle.up > 0.4, birds);

// ---------- Album ----------
const rules = await ev(`const {makeRoom,worthIt,ROOM}=await import('/src/petAlbum.js');const p=(id,at,kept=false,label='x',kinds=['cat'])=>({id,at,kept,label,kinds});
const many=Array.from({length:ROOM+5},(_,i)=>p('p'+i,i,i<2));const r=makeRoom(many);const H=36e5;
return {n:r.length===ROOM,kept:r.filter(o=>o.kept).length,newest:r[0].id===('p'+(ROOM+4)),gone:!r.some(o=>o.id==='p2'),
soon:worthIt([p('a',0)],{label:'y',kinds:['dog']},1000),again:worthIt([p('a',0)],{label:'x',kinds:['cat']},H),other:worthIt([p('a',0)],{label:'x',kinds:['dog']},H),later:worthIt([p('a',0)],{label:'x',kinds:['cat']},4*H)}`);
check('kept photos stay, old ones make room, no repeats', rules.n && rules.kept === 2 && rules.newest && rules.gone && !rules.soon && !rules.again && rules.other && rules.later, rules);

const moments = await ev(`${SIM}const c=document.createElement('canvas');const got=[];const L=new PetLayer(c,()=>({}));L.configure({on:false,list:['cat','dog'],size:'s'});L.on=true;L.sampleScene();land(L);L.onMoment=m=>got.push(m);
const tick=n=>{for(let i=0;i<n;i++){L.last=0;L.tick(100000+i*33);cancelAnimationFrame(L.raf)}};L.world.friends.data={'cat+dog':5};L.matchmaker.begin(...L.pets,{outcome:'calm'});for(let i=0;i<2400&&!got.length;i++)tick(1);const m=got[0];return m&&{label:m.label,kinds:m.kinds.sort().join(),inside:m.box.x>=0&&m.box.y>=0&&m.box.x+m.box.w<=innerWidth+1&&m.box.y+m.box.h<=innerHeight+1,sees:L.pets.every(p=>p.x>m.box.x&&p.x<m.box.x+m.box.w)}`);
check('becoming friends is worth a photo, with both in it', moments && moments.label === 'New friends' && moments.kinds === 'cat,dog' && moments.inside && moments.sees, moments);

// ---------- In the page ----------
await load({ petList: ['octopus', 'cat', 'dog', 'eagle', 'pigeon', 'crow', 'woodpecker'], petOutfits: { cat: 'wizard', dog: 'pirate', eagle: 'crown' }, petSize: 'm', worldId: 110 }, 2500);
const real = await ev(`localStorage.removeItem('petAlbum');const {PetLayer}=await import('/src/pets.js');const U=PetLayer.prototype.update;PetLayer.prototype.update=function(dt){window.PL=this;return U.call(this,dt)};
await new Promise(r=>setTimeout(r,300));PL.world.snap('Group hug',PL.pets.slice(0,3));await new Promise(r=>setTimeout(r,600));PL.world.snap('Too soon',PL.pets.slice(0,2));await new Promise(r=>setTimeout(r,400));
const list=JSON.parse(localStorage.getItem('petAlbum')||'[]');const img=new Image();if(list[0]){img.src=list[0].src;await img.decode()}const k=document.createElement('canvas');k.width=img.width||1;k.height=img.height||1;const g=k.getContext('2d');g.drawImage(img,0,0);const s=new Set();const d=g.getImageData(0,0,k.width,k.height).data;for(let i=0;i<d.length;i+=40)s.add(d[i]+','+d[i+1]+','+d[i+2]);
return {n:list.length,label:list[0]?.label,kb:(list[0]?.src.length||0)/1024|0,size:[img.width,img.height],colors:s.size}`);
check('the page takes a real picture, and not two in a row', real.n === 1 && real.label === 'Group hug' && real.kb < 120 && real.size[0] >= 440 && real.size[0] <= 480 && real.colors > 30, real);

const ui = await ev(`const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=q=>document.querySelector(q);const out={};
document.getElementById('btn-album').click();await wait(200);out.open=$('#album').open;out.cards=document.querySelectorAll('.photo').length;const b=()=>[...document.querySelectorAll('.photo-actions button')];
b()[0].click();await wait(200);out.kept=JSON.parse(localStorage.getItem('petAlbum'))[0].kept&&!!$('.photo.kept');let file=null;const C=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){file=[this.download,this.href.slice(0,15)]};b()[1].click();HTMLAnchorElement.prototype.click=C;out.file=file;return out`);
console.log('screenshot:', await shot('album'));
const ui2 = await ev(`const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=q=>document.querySelector(q);const out={};[...document.querySelectorAll('.photo-actions button')][2].click();await wait(200);out.deleted=!document.querySelector('.photo')&&!$('#album-empty').hidden;$('#album-close').click();out.closed=!$('#album').open;
currentPhotos=JSON.parse(localStorage.getItem('petAlbum')).length;out.left=currentPhotos;
document.querySelector('[data-toggle=petPhotos]').click();await wait(300);PL.world.snap('Off',PL.pets.slice(0,2));await wait(400);out.off=JSON.parse(localStorage.getItem('petAlbum')).length===0;
const saved=()=>JSON.parse(localStorage.getItem('moodPixelThemeSettings')).petOutfits;
$('[data-wardrobe=dog]').click();$('[data-wardrobe=costume-hero]').click();await wait(200);out.dressed=saved().dog==='hero'&&PL.pets.find(p=>p.kind==='dog').outfit==='hero'&&$('[data-wardrobe=costume-hero]').classList.contains('active');
$('[data-wardrobe=costume-null]').click();await wait(200);out.undressed=!('dog' in saved());$('#btn-dress-all').click();await wait(200);out.all=Object.keys(saved()).length===7&&new Set(Object.values(saved())).size===7;return out`.replace('currentPhotos=', 'const currentPhotos='));
check('album: open, keep, save, delete, switch off', ui.open && ui.cards === 1 && ui.kept && ui.file?.[0] === 'pets-group-hug.png' && ui.file[1] === 'data:image/png;' && ui2.deleted && ui2.closed && ui2.left === 0 && ui2.off, { ui, ui2 });
check('wardrobe: dress, undress, surprise', ui2.dressed && ui2.undressed && ui2.all, ui2);
await ev(`document.getElementById('sidebar-toggle').click();document.getElementById('tab-settings').click();document.getElementById('wardrobe').scrollIntoView({block:'center'})`);
await sleep(700);
console.log('screenshot:', await shot('wardrobe'));
await done();
