import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = path.join(root, 'artifacts', 'playtests', 'cycle263');
const appUrl = process.env.A13_REVIEW_URL ?? 'http://127.0.0.1:4177/?debug=1';
const settleTimeoutMs = Number(process.env.A13_SETTLE_TIMEOUT_MS ?? 45_000);
const edgeBinary = process.env.EDGE_BINARY ?? [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);

const reviewRoutes = [
  {
    region: 'downtown',
    yaw: [-0.785, -0.785, -0.785, 2.356, 2.356, 2.356],
    points: [
      [-118.7, 44], [-132.9, 58.2], [-147.1, 72.4],
      [-161.3, 86.6], [-175.5, 100.8], [-189.7, 115],
    ],
  },
  {
    region: 'neon-mile',
    yaw: [2.82, 2.82, 2.82, 2.82, 2.82, 2.82],
    points: [
      [932, -577], [938.32, -595.98], [944.64, -614.96],
      [950.96, -633.94], [957.28, -652.92], [963.6, -671.9],
    ],
  },
];

async function availablePort() {
  const server = createServer();
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function poll(read, predicate, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs;
  let last;
  while (Date.now() < deadline) {
    try {
      last = await read();
      if (predicate(last)) return last;
    } catch {}
    await delay(200);
  }
  throw new Error(`Timed out waiting for browser state: ${JSON.stringify(last ?? null).slice(0, 500)}`);
}

async function connectCdp(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  const consoleEvents = [];
  let nextId = 0;
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.consoleAPICalled') {
      consoleEvents.push({
        type: message.params.type,
        text: message.params.args.map(argument => argument.value ?? argument.description ?? '').join(' '),
      });
    } else if (message.method === 'Runtime.exceptionThrown') {
      consoleEvents.push({
        type: 'exception',
        text: message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text,
      });
    }
  });

  return {
    consoleEvents,
    send(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      socket.close();
    },
  };
}

async function evaluate(page, expression) {
  const result = await page.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}

async function waitForSettledView(page) {
  const deadline = Date.now() + settleTimeoutMs;
  let stableSamples = 0, lastStats = null;
  while (Date.now() < deadline) {
    lastStats = await evaluate(page, `(()=>{const d=window.__VIBE_DEBUG__;return d?d.streamingStats():null})()`);
    if (lastStats && lastStats.activeChunkCount >= 4
        && lastStats.pendingChunkCount === 0
        && lastStats.pendingTerrainActivationCount === 0
        && lastStats.pendingIncrementalBuildCount === 0) {
      stableSamples += 1;
      if (stableSamples >= 3) return { settled: true, stats: lastStats };
    } else stableSamples = 0;
    await delay(500);
  }
  return { settled: false, stats: lastStats };
}

async function pressV(page) {
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyDown', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86, nativeVirtualKeyCode: 86,
  });
  await page.send('Input.dispatchKeyEvent', {
    type: 'keyUp', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86, nativeVirtualKeyCode: 86,
  });
}

let profileDirectory = null;
let browserProcess = null;
let browser = null;
let page = null;
let browserClosed = false;
let temporaryProfileRemoved = false;
let browserOutput = '';
try {
  if (!edgeBinary) throw new Error('Microsoft Edge executable was not found; set EDGE_BINARY to its path.');
  await mkdir(outputDirectory, { recursive: true });
  profileDirectory = await mkdtemp(path.join(os.tmpdir(), 'vibecodinggta-a13-'));
  const port = await availablePort();
  browserProcess = spawn(edgeBinary, [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-allow-origins=*',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDirectory}`,
    '--window-size=1920,1080',
    '--force-device-scale-factor=1',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    appUrl,
  ], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  browserProcess.stdout.on('data', chunk => { browserOutput = (browserOutput + chunk).slice(-2_000); });
  browserProcess.stderr.on('data', chunk => { browserOutput = (browserOutput + chunk).slice(-2_000); });
  browserProcess.once('error', error => { browserOutput = `${error.message}\n${browserOutput}`; });

  const versionUrl = `http://127.0.0.1:${port}/json/version`;
  const version = await poll(async () => {
    const response = await fetch(versionUrl);
    return response.ok ? response.json() : null;
  }, value => Boolean(value?.webSocketDebuggerUrl));
  browser = await connectCdp(version.webSocketDebuggerUrl);
  const targets = await poll(async () => {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`);
    return response.json();
  }, value => Array.isArray(value) && value.some(target => target.type === 'page' && target.webSocketDebuggerUrl));
  const target = targets.find(candidate => candidate.type === 'page' && candidate.webSocketDebuggerUrl);
  page = await connectCdp(target.webSocketDebuggerUrl);
  await page.send('Page.enable');
  await page.send('Runtime.enable');
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false,
  });
  await poll(() => evaluate(page, `document.readyState === 'complete' && Boolean(window.__VIBE_DEBUG__)`), Boolean);

  await evaluate(page, `document.querySelector('.start-button')?.click()`);
  await poll(() => evaluate(page, `Boolean(window.__VIBE_DEBUG__?.footInputProbe?.().started)`), Boolean, 30_000);
  await poll(() => evaluate(page, `Boolean(window.__VIBE_DEBUG__?.snapshot?.().settings)`), Boolean, 10_000);
  let runtime = await evaluate(page, `window.__VIBE_DEBUG__.snapshot()`);
  if (runtime.settings.quality !== 'high') {
    await evaluate(page, `(()=>{const button=document.querySelector('#start-settings');if(button)button.click();const preset=document.querySelector('#quality-preset');if(preset){preset.value='high';preset.dispatchEvent(new Event('change',{bubbles:true}))}const apply=document.querySelector('#settings-done, #close-settings, [data-action="close-settings"]');apply?.click()})()`);
    runtime = await evaluate(page, `window.__VIBE_DEBUG__.snapshot()`);
  }
  if (!runtime.camera.firstPerson) await pressV(page);

  const captures = [];
  for (const route of reviewRoutes) {
    for (let index = 0; index < route.points.length; index += 1) {
      const [x, z] = route.points[index], yaw = route.yaw[index];
      const prepared = await evaluate(page, `(()=>{const d=window.__VIBE_DEBUG__;const ok=d.teleport(${x},${z},true);d.look(${yaw},0.12);return {ok,runtime:d.snapshot(),streaming:d.streamingStats()}})()`);
      await delay(500);
      const waitStart = Date.now();
      const wait = await waitForSettledView(page);
      const state = await evaluate(page, `(()=>{const d=window.__VIBE_DEBUG__;return {runtime:d.snapshot(),streaming:d.streamingStats()}})()`);
      const file = `${route.region}-${String(index + 1).padStart(2, '0')}.png`;
      const screenshot = await page.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      await writeFile(path.join(outputDirectory, file), Buffer.from(screenshot.data, 'base64'));
      captures.push({
        file, region: route.region, index: index + 1, position: { x, z }, yaw,
        teleportAccepted: prepared.ok,
        quality: state.runtime.settings.quality,
        pixelRatio: state.runtime.settings.pixelRatio,
        shadows: state.runtime.settings.shadows,
        settled: wait.settled,
        settleWaitMs: Date.now() - waitStart,
        activeChunks: state.streaming.activeChunkCount,
        pendingChunks: state.streaming.pendingChunkCount,
        pendingTerrainActivations: state.streaming.pendingTerrainActivationCount,
        pendingIncrementalJobs: state.streaming.pendingIncrementalBuildCount,
        maxChunkBuildMs: state.streaming.maxChunkBuildMs,
        maxTerrainActivationStepMs: state.streaming.maxTerrainActivationStepMs,
      });
    }
  }

  const report = {
    capturedAt: new Date().toISOString(),
    sourceUrl: appUrl,
    viewport: { width: 1920, height: 1080, pixelRatio: 1 },
    isolatedProfile: true,
    userSaveTouched: false,
    captures,
    consoleEvents: page.consoleEvents,
    allViewsSettled: captures.every(capture => capture.settled),
  };
  await writeFile(path.join(outputDirectory, 'manifest.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ outputDirectory, allViewsSettled: report.allViewsSettled, captures, consoleEvents: page.consoleEvents }, null, 2));
} finally {
  if (page) page.close();
  if (browser) {
    try {
      browserClosed = await Promise.race([
        browser.send('Browser.close').then(() => true),
        delay(2_000).then(() => false),
      ]);
    } catch {}
    browser.close();
  }
  if (browserProcess && browserProcess.exitCode === null) {
    browserProcess.kill();
    await Promise.race([new Promise(resolve => browserProcess.once('exit', resolve)), delay(2_000)]);
  }
  if (profileDirectory) {
    const tempPrefix = path.join(os.tmpdir(), 'vibecodinggta-a13-');
    const resolved = path.resolve(profileDirectory);
    if (resolved.startsWith(path.resolve(tempPrefix))) {
      await rm(resolved, { recursive: true, force: true });
      temporaryProfileRemoved = true;
    }
  }
  console.log(JSON.stringify({ isolatedBrowserClosed: browserClosed, temporaryProfileRemoved, browserOutput }));
}
