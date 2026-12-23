// Opens the New Tab page in a headless Chromium browser with a throwaway profile, so tests can poke
// at it. No packages needed: Node 22+ and an installed Edge, Chrome or Brave (or set BROWSER=path).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png' };
const BROWSERS = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
];

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function start({ width = 1920, height = 1080 } = {}) {
  const exe = BROWSERS.find((b) => b && fs.existsSync(b));
  if (!exe) throw new Error('No browser found. Set BROWSER to the path of Edge, Chrome or Brave.');
  const out = path.join(os.tmpdir(), 'mood-pixel-tests'); // screenshots land here
  fs.mkdirSync(out, { recursive: true });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mood-pixel-profile-'));

  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    fs.readFile(file, (err, data) => {
      if (err || !file.startsWith(ROOT)) {
        res.writeHead(404);
        res.end();
        return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'text/plain', 'cache-control': 'no-store' });
      res.end(data);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const site = `http://127.0.0.1:${server.address().port}`;

  const child = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--disable-sync', `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 80 && !fs.existsSync(portFile); i++) await sleep(250);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  let target = null;
  for (let i = 0; i < 40 && !target; i++) {
    target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    if (!target) await sleep(250);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => {
    ws.onopen = r;
  });

  let id = 0;
  const pending = {};
  const errs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) pending[d.id](d);
    else if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const cmd = (method, params = {}) =>
    new Promise((r) => {
      pending[++id] = r;
      ws.send(JSON.stringify({ id, method, params }));
    });
  // Runs the body of an async function inside the page
  const ev = async (code) => {
    const r = await cmd('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(`In page: ${r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text}`);
    return r.result.result.value;
  };
  const shot = async (name) => {
    const r = await cmd('Page.captureScreenshot', { format: 'png' });
    const file = path.join(out, `${name}.png`);
    fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
    return file;
  };
  const base = `${site}/newtab.html`;
  const load = async (settings, wait = 2500) => {
    if (settings) await ev(`localStorage.setItem('moodPixelThemeSettings', ${JSON.stringify(JSON.stringify(settings))})`);
    await cmd('Page.navigate', { url: base });
    await sleep(wait);
  };

  let failed = 0;
  const check = (name, ok, detail = '') => {
    if (!ok) failed++;
    const more = detail === '' ? '' : ` (${typeof detail === 'string' ? detail : JSON.stringify(detail)})`;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more}`);
  };
  const done = async () => {
    check('no page errors', errs.length === 0, errs.length ? errs.slice(0, 3) : '');
    // The browser may be gone before it answers
    await Promise.race([cmd('Browser.close').catch(() => {}), sleep(3000)]);
    server.close();
    await Promise.race([new Promise((r) => child.on('exit', r)), sleep(3000)]);
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {
      // the browser may hold a file a little longer; it is in the temp folder anyway
    }
    process.exit(failed ? 1 : 0);
  };

  await cmd('Runtime.enable');
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await load(null);
  return { ev, cmd, shot, load, base, site, errs, check, done, out };
}

// Pasted into page code: small helpers for simulating pets without drawing them
export const SIM = `
const {PetLayer,PETS,BRAINS}=await import('/src/pets.js');
const IDS=PETS.map(p=>p.id);
const mk=(list,{size='s',scene={},night=false}={})=>{
  const L=new PetLayer(document.createElement('canvas'),()=>scene);
  L.configure({on:false,list,size});L.on=true;
  const s=L.sampleScene.bind(L);L.sampleScene=()=>{s();L.world.night=night};L.sampleScene();
  return L};
const run=(L,secs,each)=>{for(let i=0;i<secs*30;i++){if(i%15===0)L.sampleScene();L.update(1/30);if(each&&each(i/30)===false)return i/30}return secs};
const land=L=>{for(let i=0;i<300&&L.pets.some(p=>p.air);i++)L.update(1/30)};
`;
