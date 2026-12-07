// 手機 3D 養蟲道具箱控制器：
// 4 大養甲蟲道具：🍮 3D 果凍與樹液盒 / 🪥 逗蟲毛刷板 / 🔦 誘蟲手電筒 / 💦 腐植土保濕噴霧

import { JAR_CONFIG, JELLY_TYPES } from '../shared/config.js';
import { initI18n } from '../shared/i18n.js';
import { JarAudioEngine } from '../shared/jar-audio.js';
import { BeetleLink } from '../shared/link.js';
import { MSG_TYPE, getOrCreateRoomCode, sanitizeRoomCode } from '../shared/protocol.js';
import { JellyJarPhysics } from './jar-physics.js';
import { JellyJarScene } from './jar-scene.js';
import { TiltInput } from './tilt-input.js';

const stageEl = document.getElementById('jar-stage');
const sensorBtn = document.getElementById('btn-sensor');
const sensorHint = document.getElementById('sensor-hint');
const fillBar = document.getElementById('fill-bar');
const angleReadout = document.getElementById('angle-readout');
const jellyButtons = document.querySelectorAll('[data-jelly]');
const toolButtons = document.querySelectorAll('[data-tool]');
const feedbackPill = document.getElementById('feedback-pill');
const tiltSlider = document.getElementById('tilt-slider');
const roomJoinBar = document.getElementById('room-join-bar');
const roomInput = document.getElementById('room-input');
const btnJoinRoom = document.getElementById('btn-join-room');

const brushOverlay = document.getElementById('brush-overlay');
const brushPad = document.getElementById('brush-pad');
const brushDot = document.getElementById('brush-dot');

const torchOverlay = document.getElementById('torch-overlay');
const btnTorchToggle = document.getElementById('btn-torch-toggle');
const torchPad = document.getElementById('torch-pad');
const torchDot = document.getElementById('torch-dot');

const mistOverlay = document.getElementById('mist-overlay');
const mistBtn = document.getElementById('btn-big-mist');
const knockBtn = document.getElementById('btn-knock');

const params = new URLSearchParams(window.location.search);
const isEmbedded = params.get('embedded') === '1';
if (isEmbedded) document.body.classList.add('embedded');

let roomCode = getOrCreateRoomCode('jar');
if (!isEmbedded && !roomCode) roomJoinBar.classList.add('visible');

const link = new BeetleLink('jar', { room: roomCode, embedded: isEmbedded });
const physics = new JellyJarPhysics();

const jarAudio = new JarAudioEngine({
  enabled: !isEmbedded,
  defaultThrottleMs: 80,
  recipes: {
    knock: {
      throttleMs: 45,
      layers: [
        { type: 'tone', wave: 'sine', freq: 215, freqEnd: 88, duration: 0.12, gain: 0.16, attack: 0.004, jitter: 0.04 },
        { type: 'noise', filter: 'lowpass', freq: 520, q: 1.1, duration: 0.05, gain: 0.05 },
      ],
    },
    brush: (s) => ({
      throttleMs: 80,
      layers: [
        { type: 'noise', filter: 'bandpass', freq: 1400 + (s.xNorm ?? 0.5) * 900, q: 1.5, duration: 0.055, gain: 0.05 },
      ],
    }),
    torch: (s) => ({
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'sine', freq: s.on ? 720 : 420, freqEnd: s.on ? 960 : 300, duration: 0.06, gain: 0.055, attack: 0.004 },
      ],
    }),
    sumo: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 540, freqEnd: 160, duration: 0.08, gain: 0.12, attack: 0.003 },
        { type: 'tone', wave: 'sine', freq: 660, freqEnd: 880, duration: 0.12, delay: 0.05, gain: 0.08, attack: 0.005 },
      ],
    },
    eatFav: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 587.33, freqEnd: 783.99, duration: 0.09, gain: 0.09, attack: 0.005 },
        { type: 'tone', wave: 'sine', freq: 880, freqEnd: 1174.66, duration: 0.14, delay: 0.055, gain: 0.09, attack: 0.006 },
      ],
    },
    burrow: {
      throttleMs: 80,
      layers: [
        { type: 'noise', filter: 'lowpass', freq: 920, q: 0.8, duration: 0.14, gain: 0.075 },
      ],
    },
    pupate: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'sine', freq: 165, freqEnd: 110, duration: 0.22, gain: 0.1, attack: 0.02 },
        { type: 'tone', wave: 'triangle', freq: 392, freqEnd: 523.25, duration: 0.24, delay: 0.05, gain: 0.055, attack: 0.02 },
      ],
    },
    eclose: {
      throttleMs: 80,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 440, freqEnd: 440, duration: 0.1, delay: 0, gain: 0.085, attack: 0.006 },
        { type: 'tone', wave: 'triangle', freq: 554.37, freqEnd: 554.37, duration: 0.1, delay: 0.075, gain: 0.085, attack: 0.006 },
        { type: 'tone', wave: 'sine', freq: 659.25, freqEnd: 880, duration: 0.22, delay: 0.15, gain: 0.095, attack: 0.008 },
      ],
    },
  },
});
jarAudio.bindToggleButton(document.getElementById('btn-jar-sound'));

function createFallbackJarScene(container) {
  const cvs = document.createElement('canvas');
  cvs.style.cssText = 'width:100%;height:100%;display:block;';
  container.appendChild(cvs);
  const ctx = cvs.getContext('2d');
  let curJelly = JELLY_TYPES.brown_sugar;
  let statusText = '連線中…';
  let subText = '歪斜手機或拖曳盒身倒果凍';
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = Math.max(200, Math.round((container.clientWidth || window.innerWidth) * dpr));
    cvs.height = Math.max(200, Math.round((container.clientHeight || window.innerHeight) * dpr));
  };
  resize();
  window.addEventListener('resize', resize);
  return {
    setJellyType(spec) { curJelly = spec; },
    setLabelInfo(s, sub) { if (s != null) statusText = s; if (sub != null) subText = sub; },
    render(phys, tiltDeg) {
      const w = cvs.width, h = cvs.height;
      ctx.fillStyle = '#050b07';
      ctx.fillRect(0, 0, w, h);
      const scale = Math.min(w, h) * 0.28;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.45);
      ctx.rotate((tiltDeg * Math.PI) / 180);
      ctx.strokeStyle = curJelly.core;
      ctx.lineWidth = 3;
      ctx.strokeRect(-scale * 0.82, -scale * 0.9, scale * 1.64, scale * 1.9);
      ctx.fillStyle = curJelly.core;
      for (const p of phys.particles) {
        ctx.beginPath();
        ctx.arc(p.x * scale, -p.y * scale, Math.max(3, p.r * scale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#e8fff2';
      ctx.font = `600 ${Math.max(13, Math.round(w * 0.032))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${curJelly.icon} ${curJelly.shortName} · ${statusText}`, w * 0.5, h * 0.14);
      ctx.fillStyle = 'rgba(210,250,226,0.75)';
      ctx.font = `500 ${Math.max(11, Math.round(w * 0.026))}px sans-serif`;
      ctx.fillText(subText, w * 0.5, h * 0.18);
    },
  };
}

let scene;
try {
  scene = new JellyJarScene(stageEl);
} catch (err) {
  console.warn('[JellyJarScene] WebGL unavailable, using 2D fallback:', err);
  scene = createFallbackJarScene(stageEl);
}

let currentJellyId = 'brown_sugar';
let currentTool = 'jar';
let torchOn = false;
let pendingPourCount = 0;
let lastSendTime = 0;
let feedbackTimer = null;

function joinEnteredRoom() {
  const code = sanitizeRoomCode(roomInput.value);
  if (!code) return;
  roomCode = code;
  roomJoinBar.classList.remove('visible');
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  link.setRoom(code);
  scene.setLabelInfo(`○ 連線房號 ${code}…`, '請確認電腦已開甲蟲缸');
}
btnJoinRoom.addEventListener('click', joinEnteredRoom);
roomInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinEnteredRoom(); });

function triggerKnock(strength = 1.0) {
  link.send(MSG_TYPE.KNOCK, { strength }, 'tank');
  if (knockBtn) {
    knockBtn.classList.add('pulse');
    setTimeout(() => knockBtn.classList.remove('pulse'), 180);
  }
  if (navigator.vibrate) navigator.vibrate([18, 25, 18]);
  jarAudio.play('knock');
  showFeedback('🪵 敲響樹幹！喚醒甲蟲或助威相撲！');
}
if (knockBtn) knockBtn.addEventListener('click', () => triggerKnock(1.0));

const tiltInput = new TiltInput(
  (msg) => { sensorHint.textContent = msg; },
  (strength) => { triggerKnock(strength); }
);
tiltInput.attachDragElement(stageEl);

tiltSlider.addEventListener('input', () => {
  tiltInput.isDragging = true;
  tiltInput.setManualAngle(Number(tiltSlider.value));
});
tiltSlider.addEventListener('change', () => {
  tiltInput.isDragging = false;
  tiltSlider.value = '0';
});

sensorBtn.addEventListener('click', async () => {
  const ok = await tiltInput.enableSensor();
  if (ok) {
    sensorBtn.textContent = '🧭 陀螺儀運作中';
    sensorBtn.classList.add('active');
  }
});

if (!isEmbedded && window.isSecureContext && !tiltInput.needsIosPermission) {
  tiltInput.enableSensor().then((ok) => {
    if (ok) {
      sensorBtn.textContent = '🧭 陀螺儀運作中';
      sensorBtn.classList.add('active');
    }
  });
}

jellyButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.jelly;
    const spec = JELLY_TYPES[id];
    if (!spec) return;
    currentJellyId = id;
    jellyButtons.forEach((b) => b.classList.toggle('active', b.dataset.jelly === id));
    scene.setJellyType(spec);
    physics.setGrainScale(spec.isSap ? 0.85 : 1.15);
    physics.resetFull();
    jarAudio.play('uiTap');
  });
});

function setTool(tool) {
  currentTool = tool;
  toolButtons.forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
  brushOverlay.classList.toggle('active', tool === 'brush');
  torchOverlay.classList.toggle('active', tool === 'torch');
  mistOverlay.classList.toggle('active', tool === 'mist');
  jarAudio.play('uiTap');
}
toolButtons.forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));

// 🪥 逗蟲毛刷
let brushing = false;
let lastBrushSent = 0;
function sendBrush(ev, active, force = false) {
  const rect = brushPad.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const xNorm = Math.max(0.03, Math.min(0.97, (ev.clientX - rect.left) / rect.width));
  const yNorm = Math.max(0.06, Math.min(0.94, (ev.clientY - rect.top) / rect.height));
  brushDot.style.left = `${xNorm * 100}%`;
  brushDot.style.top = `${yNorm * 100}%`;
  brushDot.classList.toggle('active', active);
  const now = performance.now();
  if (force || !active || now - lastBrushSent > 35) {
    lastBrushSent = now;
    link.send(MSG_TYPE.BRUSH, { xNorm, yNorm, active }, 'tank');
    if (active) jarAudio.play('brush', { xNorm, yNorm });
  }
}
brushPad.addEventListener('pointerdown', (ev) => { brushing = true; brushPad.setPointerCapture?.(ev.pointerId); sendBrush(ev, true, true); });
brushPad.addEventListener('pointermove', (ev) => { if (brushing) sendBrush(ev, true); });
brushPad.addEventListener('pointerup', (ev) => { brushing = false; sendBrush(ev, false, true); });
brushPad.addEventListener('pointercancel', (ev) => { brushing = false; sendBrush(ev, false, true); });

// 🔦 誘蟲手電筒
btnTorchToggle.addEventListener('click', () => {
  torchOn = !torchOn;
  btnTorchToggle.textContent = torchOn ? '🔦 目前：手電筒已開啟' : '🔦 目前：手電筒已關閉';
  btnTorchToggle.classList.toggle('on', torchOn);
  torchDot.classList.toggle('active', torchOn);
  link.send(MSG_TYPE.TORCH, { on: torchOn }, 'tank');
  jarAudio.play('torch', { on: torchOn });
});

let draggingTorch = false;
let lastTorchSent = 0;
function sendTorchPos(ev, force = false) {
  if (!torchOn) {
    torchOn = true;
    btnTorchToggle.textContent = '🔦 目前：手電筒已開啟';
    btnTorchToggle.classList.add('on');
    torchDot.classList.add('active');
  }
  const rect = torchPad.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const xNorm = Math.max(0.06, Math.min(0.94, (ev.clientX - rect.left) / rect.width));
  const yNorm = Math.max(0.10, Math.min(0.90, (ev.clientY - rect.top) / rect.height));
  torchDot.style.left = `${xNorm * 100}%`;
  torchDot.style.top = `${yNorm * 100}%`;
  const now = performance.now();
  if (force || now - lastTorchSent > 40) {
    lastTorchSent = now;
    link.send(MSG_TYPE.TORCH, { on: true, xNorm, yNorm }, 'tank');
    jarAudio.play('torch', { on: true, xNorm, yNorm });
  }
}
torchPad.addEventListener('pointerdown', (ev) => { draggingTorch = true; torchPad.setPointerCapture?.(ev.pointerId); sendTorchPos(ev, true); });
torchPad.addEventListener('pointermove', (ev) => { if (draggingTorch) sendTorchPos(ev); });
torchPad.addEventListener('pointerup', () => { draggingTorch = false; });
torchPad.addEventListener('pointercancel', () => { draggingTorch = false; });

// 💦 保濕噴霧
mistBtn.addEventListener('pointerdown', () => {
  link.send(MSG_TYPE.MIST, { xNorm: 0.25 + Math.random() * 0.5, strength: 1.0 }, 'tank');
  mistBtn.classList.add('pulse');
  setTimeout(() => mistBtn.classList.remove('pulse'), 180);
  if (navigator.vibrate) navigator.vibrate([12, 20, 12]);
  jarAudio.play('mist');
  showFeedback('💦 保濕噴霧滋潤腐植土！黃金鬼鍬形蟲金光更透亮');
});

function showFeedback(text) {
  feedbackPill.textContent = text;
  feedbackPill.classList.add('show');
  scene.setLabelInfo(null, text);
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => feedbackPill.classList.remove('show'), 2100);
}

link.on(MSG_TYPE.SUMO, (data) => {
  if (navigator.vibrate) navigator.vibrate([20, 30, 20]);
  jarAudio.play('sumo');
  showFeedback(`⚔️ ${data.winner} 勝出舉足炫耀！`);
});

link.on(MSG_TYPE.EAT, (data) => {
  if (navigator.vibrate) navigator.vibrate(data.isFavorite ? [14, 22, 14] : 12);
  jarAudio.play(data.isFavorite ? 'eatFav' : 'eat');
  showFeedback(data.isFavorite ? `💛 ${data.species} 超愛${data.food}！` : `🍯 ${data.species} · ${data.food}`);
});

link.on(MSG_TYPE.BURROW, (data) => {
  jarAudio.play('burrow');
  showFeedback(`🕳️ ${data.species}${data.action}`);
});

link.on(MSG_TYPE.METAMORPHOSIS, (data) => {
  if (data?.stage === 'adult') {
    if (navigator.vibrate) navigator.vibrate([15, 25, 15, 25, 30]);
    jarAudio.play('eclose');
    const mmText = data.lengthMm ? `（${Number(data.lengthMm).toFixed(1)} mm）` : '';
    showFeedback(`✨ ${data.species} 羽化破土成蟲${mmText}！`);
  } else {
    if (navigator.vibrate) navigator.vibrate([14, 24, 14]);
    jarAudio.play('pupate');
    showFeedback(`🥚 ${data.species} 開始在土中築蛹室變態！`);
  }
});

link.on('presence', (p) => {
  const tag = p.room ? `房號 ${p.room}` : '甲蟲缸';
  if (p.hasRemotePeer) {
    scene.setLabelInfo(`● 已連線 ${tag}`, isEmbedded ? '拖曳或拉滑桿倒果凍' : '歪手機把果凍倒進去');
  } else if (p.room && (p.wsConnected || p.p2pState === 'connecting' || p.p2pReady)) {
    scene.setLabelInfo(`○ 尋找 ${tag}…`, '請確認電腦已開啟同房號甲蟲缸');
  } else if (!p.room && !isEmbedded) {
    scene.setLabelInfo('○ 尚未配對房號', '請在上方輸入 4 碼房號');
  } else {
    scene.setLabelInfo('○ 離線試玩', '歪斜或拖曳測試物理');
  }
});

let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const timeSec = now / 1000;

  const tiltDeg = currentTool === 'jar' ? tiltInput.update(dt) : 0;
  const poured = physics.step(dt, tiltDeg);
  if (poured > 0) {
    pendingPourCount += poured;
    jarAudio.play('pour', {
      tiltDeg,
      fillRatio: physics.fillRatio,
      pitchScale: JELLY_TYPES[currentJellyId]?.isSap ? 0.85 : 1.05,
    });
  }

  if (pendingPourCount > 0 && now - lastSendTime >= JAR_CONFIG.sendIntervalMs) {
    const batch = Math.min(4, pendingPourCount);
    pendingPourCount = 0;
    lastSendTime = now;
    link.send(MSG_TYPE.FEED, { count: batch, angleDeg: Math.round(tiltDeg), jellyType: currentJellyId }, 'tank');
  }

  fillBar.style.width = `${Math.round(physics.fillRatio * 100)}%`;
  angleReadout.textContent = `${Math.round(tiltDeg)}°`;

  scene.render(physics, tiltDeg, timeSec);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
initI18n();
