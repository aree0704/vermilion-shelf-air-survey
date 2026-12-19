// Takes the game's screenshots and runs scripted play-tests with nothing but Node's standard
// library: it starts serve.ts and the headless Chromium as child processes, drives the page over
// the DevTools protocol (built-in WebSocket and fetch), waits for window.__shotReady, and saves
// Page.captureScreenshot as JPEG (lowering the quality until the file is under 256 KiB).
//
//   node tools/shoot.mjs                         every entry of shots.json into screenshots/
//   node tools/shoot.mjs --out out/preview a=?shot=look&look=mesa b=...   ad-hoc frames
//   node tools/shoot.mjs --play play.json        run a key script and print the game's probe
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = '/home/aree/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell';
const HTTP_PORT = 8737;
const DEBUG_PORT = 9337;
const MAX_BYTES = 256 * 1024;

const args = process.argv.slice(2);
let outDir = join(root, 'screenshots');
let playFile = null;
let sheet = false;
const adhoc = [];
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === '--out') outDir = join(root, args[++i]);
  else if (args[i] === '--sheet') sheet = true;
  else if (args[i] === '--play') playFile = args[++i];
  else {
    const eq = args[i].indexOf('=');
    adhoc.push({ name: args[i].slice(0, eq) + '.jpg', query: args[i].slice(eq + 1) });
  }
}
const shots = adhoc.length > 0 ? adhoc : JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const children = [];
function stopAll() {
  for (const child of children) if (!child.killed) child.kill('SIGKILL');
}
process.on('exit', stopAll);

async function waitFor(check, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const value = await check();
      if (value) return value;
    } catch { /* not up yet */ }
    await sleep(150);
  }
  throw new Error('timed out waiting for ' + label);
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = [];
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const { ok, fail } = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) fail(new Error(message.error.message));
        else ok(message.result);
      } else if (message.method) for (const listener of listeners) listener(message);
    };
    socket.onerror = () => reject(new Error('websocket error'));
    socket.onopen = () => resolve({
      send(method, params = {}) {
        const id = nextId++;
        socket.send(JSON.stringify({ id, method, params }));
        return new Promise((ok, fail) => pending.set(id, { ok, fail }));
      },
      on(listener) { listeners.push(listener); },
      close() { socket.close(); },
    });
  });
}

async function main() {
  const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(HTTP_PORT)], { cwd: root, stdio: 'ignore' });
  children.push(server);
  const profile = join(root, '.shoot-profile');
  rmSync(profile, { recursive: true, force: true });
  const chrome = spawn(CHROME, [
    '--no-sandbox', '--enable-unsafe-swiftshader', '--window-size=1280,720', '--hide-scrollbars', '--mute-audio',
    `--remote-debugging-port=${DEBUG_PORT}`, `--user-data-dir=${profile}`, 'about:blank',
  ], { stdio: 'ignore' });
  children.push(chrome);
  await waitFor(async () => (await fetch(`http://127.0.0.1:${HTTP_PORT}/`)).ok, 10000, 'server');
  const targets = await waitFor(async () => {
    const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    return list.find((t) => t.type === 'page') ? list : null;
  }, 15000, 'browser');
  const page = await connect(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  const problems = [];
  page.on((message) => {
    if (message.method === 'Runtime.exceptionThrown') problems.push('exception: ' + JSON.stringify(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text));
    if (message.method === 'Runtime.consoleAPICalled' && (message.params.type === 'error' || message.params.type === 'warning')) problems.push('console.' + message.params.type + ': ' + message.params.args.map((a) => a.value ?? a.description).join(' '));
    if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') problems.push('log: ' + message.params.entry.text + ' ' + (message.params.entry.url || ''));
  });
  await page.send('Runtime.enable');
  await page.send('Log.enable');
  await page.send('Page.enable');
  await page.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) => (await page.send('Runtime.evaluate', { expression, returnByValue: true })).result.value;

  if (sheet) {
    // The judge's view: the cover fitted in 768x480, the other frames in a row of small cells.
    const files = shots.map((s) => join(outDir, s.name));
    const uri = (file) => 'data:image/jpeg;base64,' + readFileSync(file).toString('base64');
    const html = `<body style="margin:0;background:#fff;width:768px"><img src="${uri(files[0])}" style="width:768px;height:432px;display:block">` +
      `<div style="display:flex">${files.slice(1).map((f) => `<img src="${uri(f)}" style="width:256px;height:144px">`).join('')}</div></body>`;
    await page.send('Emulation.setDeviceMetricsOverride', { width: 768, height: 576, deviceScaleFactor: 1, mobile: false });
    const frame = await page.send('Page.getFrameTree');
    await page.send('Page.setDocumentContent', { frameId: frame.frameTree.frame.id, html });
    await sleep(500);
    const data = Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })).data, 'base64');
    mkdirSync(join(root, 'out'), { recursive: true });
    writeFileSync(join(root, 'out', 'contact-sheet.jpg'), data);
    console.log('saved out/contact-sheet.jpg');
  } else if (playFile) {
    await runPlayScript(page, evaluate, JSON.parse(readFileSync(join(root, playFile), 'utf8')));
  } else {
    mkdirSync(outDir, { recursive: true });
    for (const shot of shots) {
      const started = Date.now();
      await page.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/${shot.query}` });
      await sleep(300);
      try {
        await waitFor(() => evaluate('window.__shotReady === true'), 120000, shot.name);
      } catch (error) {
        for (const p of problems) console.log('  ' + p);
        throw error;
      }
      let quality = 88;
      let data;
      for (;;) {
        data = Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality })).data, 'base64');
        if (data.length <= MAX_BYTES || quality <= 40) break;
        quality -= 6;
      }
      writeFileSync(join(outDir, shot.name), data);
      console.log(`${shot.name}  ${shot.query}  ${(data.length / 1024).toFixed(1)} KiB  q${quality}  ${Date.now() - started} ms`);
    }
  }
  if (problems.length > 0) {
    console.log('PAGE PROBLEMS:');
    for (const p of problems) console.log('  ' + p);
    process.exitCode = 2;
  } else console.log('no console errors');
  page.close();
  stopAll();
}

/**
 * A play script: { query, steps: [ { keys: ["KeyW"], hold: seconds } | { wait: seconds } |
 * { probe: true } | { shot: "name.jpg" } ] }. Keys are held through real input events while
 * the game's own loop runs; probes print window.__probe() (state the game exposes for tests).
 */
async function runPlayScript(page, evaluate, script) {
  await page.send('Page.navigate', { url: `http://127.0.0.1:${HTTP_PORT}/${script.query}` });
  await waitFor(() => evaluate('typeof window.__probe === "function"'), 60000, 'game probe');
  const key = (type, code) => page.send('Input.dispatchKeyEvent', { type, code, key: code.replace(/^Key/, '').toLowerCase(), windowsVirtualKeyCode: 0 });
  for (const step of script.steps) {
    if (step.keys) {
      for (const code of step.keys) await key('keyDown', code);
      if (step.hold) await sleep(step.hold * 1000);
      for (const code of step.keys) await key('keyUp', code);
    }
    if (step.wait) await sleep(step.wait * 1000);
    if (step.eval) console.log('eval', step.eval, '=>', JSON.stringify(await evaluate(step.eval)));
    if (step.probe) console.log(JSON.stringify(await evaluate('window.__probe()')));
    if (step.shot) {
      mkdirSync(join(root, 'out', 'play'), { recursive: true });
      const data = Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 70 })).data, 'base64');
      writeFileSync(join(root, 'out', 'play', step.shot), data);
      console.log('saved out/play/' + step.shot);
    }
  }
}

main().catch((error) => {
  console.error(error);
  stopAll();
  process.exit(1);
});
