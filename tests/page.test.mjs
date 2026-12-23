// The page around the pets: scenes, shortcuts, sidebars, settings and lyrics caching.
import { start, sleep } from './harness.mjs';

const { ev, cmd, check, done } = await start();

const scenes = await ev(`
const {PixelEngine}=await import('/src/pixelEngine.js');const {ANIMATIONS}=await import('/src/themes.js');const {WORLD_ANIMATIONS}=await import('/src/worlds.js');
const e=new PixelEngine(document.createElement('canvas'));e.setTransition('none');const bad=[];const all=[...ANIMATIONS,...WORLD_ANIMATIONS];
for(const t of all){try{e.setTheme(t);e.time=3;e.renderScene()}catch(x){bad.push(t.name+': '+x.message)}}
return {count:all.length,bad}`);
check('every scene renders', scenes.count === 260 && !scenes.bad.length, scenes.bad);

const keys = await ev(`
const out={};
for(const mod of ['','ctrlKey','altKey','metaKey'])for(const k of ['s','l','b']){
 document.activeElement.blur();const e=new KeyboardEvent('keydown',{key:k,...(mod?{[mod]:true}:{}),bubbles:true,cancelable:true});document.dispatchEvent(e);
 out[(mod||'plain')+'+'+k]=e.defaultPrevented;await new Promise(r=>setTimeout(r,250));
 document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await new Promise(r=>setTimeout(r,150))}
return out`);
check('plain S, L and B work', ['s', 'l', 'b'].every((k) => keys[`plain+${k}`]));
check('Ctrl, Alt and Cmd shortcuts are left to the browser', Object.entries(keys).every(([k, v]) => k.startsWith('plain') || !v));

const tabTo = async (n) => {
  let inside = false;
  for (let i = 0; i < n; i++) {
    await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    inside ||= await ev(`return !!document.activeElement.closest('aside')`);
  }
  return inside;
};
check('closed sidebars are out of the Tab order', !(await tabTo(12)));
await ev(`document.getElementById('sidebar-toggle').click()`);
await sleep(500);
check('an open sidebar can be focused', await tabTo(3));

const saves = await ev(`
const {saveSettings,loadSettings}=await import('/src/storage.js');
await Promise.all(Array.from({length:10},(_,i)=>saveSettings({['k'+i]:i})));
const s=await loadSettings();return Object.keys(s).filter(k=>/^k\\d/.test(k)).length`);
check('settings saved at the same moment all survive', saves === 10, `${saves}/10`);

const lyrics = await ev(`
const L=await import('/src/lyrics.js');const F=window.fetch;const out={};const go=async id=>{try{return (await L.getLyrics({id,title:'a',artist:'b',durationMs:1e5})).status}catch{return 'throws'}};
window.fetch=()=>Promise.reject(new Error('offline'));out.offline=await go('x');
window.fetch=u=>Promise.resolve(u.includes('/get?')?new Response('',{status:404}):new Response(JSON.stringify([{duration:100,syncedLyrics:'[00:01.00] hi'}])));out.back=await go('x');
window.fetch=F;return out`);
check('lyrics recover after being offline', lyrics.offline === 'throws' && lyrics.back === 'synced', lyrics);

const aurora = await ev(`const {Aurora}=await import('/src/aurora.js');const {ANIMATIONS}=await import('/src/themes.js');const out={n:0,darker:0,lit:[],muddy:0};
const c=document.createElement('canvas');c.width=390;c.height=222;const g=c.getContext('2d',{willReadFrequently:true});const a=new Aurora();
for(const th of ANIMATIONS.filter(t=>t.sprite==='aurora'))for(const t of [0,40,300]){out.n++;g.fillStyle='#1b0b42';g.fillRect(0,0,390,222);a.draw(g,390,146,t,th.palette);const d=g.getImageData(0,0,390,146).data;let lit=0;
for(let i=0;i<d.length;i+=4){if(d[i]<26||d[i+1]<10||d[i+2]<65)out.darker++;if(d[i+1]>40)lit++;if(d[i]>d[i+2])out.muddy++}out.lit.push(+(lit/390/146).toFixed(2))}return out`);
check('the aurora adds cold light to part of the sky and never darkens it', aurora.n >= 15 && !aurora.darker && !aurora.muddy && aurora.lit.every((v) => v > 0.05 && v < 0.75), aurora);
await done();
