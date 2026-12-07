// 互動甲蟲缸主程式（12 種世界巨型甲蟲、樹幹友好相撲、深層腐植土鑽土、
// 5 款果凍樹液、誘蟲手電筒、逗蟲毛刷、黃金鬼濕度透亮、中英雙語切換）

import { BEETLE_CONFIG, JELLY_TYPES, JELLY_TYPE_ORDER, LIFECYCLE_CONFIG } from '../shared/config.js';
import { initI18n } from '../shared/i18n.js';
import { BeetleLink } from '../shared/link.js';
import { MSG_TYPE, generateRoomCode, getOrCreateRoomCode } from '../shared/protocol.js';
import { renderQRToCanvas } from '../shared/qrcode.js';
import { BeetleAudio } from './audio.js';
import { BeetleColony } from './colony.js';
import { BeetleHabitat } from './habitat.js';
import { JellySystem } from './jellies.js';
import { BEETLE_SPECIES, getLarvaInfo } from './species.js';

const canvas = document.getElementById('beetle-canvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stage-wrap');
const connBadge = document.getElementById('conn-badge');
const roomPill = document.getElementById('room-pill');
const envBadge = document.getElementById('env-badge');
const statsLine = document.getElementById('stats-line');
const toastEl = document.getElementById('toast');
const beetleCardEl = document.getElementById('beetle-card');

const modeButtons = document.querySelectorAll('.seg-btn');
const btnTheme = document.getElementById('btn-theme');
const btnDay = document.getElementById('btn-day');
const btnSumo = document.getElementById('btn-sumo');
const btnTorch = document.getElementById('btn-torch');
const btnMist = document.getElementById('btn-mist');
const btnJellyType = document.getElementById('btn-jelly-type');
const btnSpecies = document.getElementById('btn-species');
const btnSound = document.getElementById('btn-sound');
const btnInlineJar = document.getElementById('btn-inline-jar');
const btnQr = document.getElementById('btn-qr');

const speciesPanel = document.getElementById('species-panel');
const speciesListEl = document.getElementById('species-list');
const btnCloseSpecies = document.getElementById('btn-close-species');
const presetButtons = document.querySelectorAll('.preset-btn');

const inlineDrawer = document.getElementById('inline-jar-drawer');
const inlineIframe = document.getElementById('inline-jar-iframe');
const btnCloseDrawer = document.getElementById('btn-close-drawer');

const qrModal = document.getElementById('qr-modal');
const qrCanvas = document.getElementById('qr-canvas');
const qrUrlText = document.getElementById('qr-url-text');
const qrHint = document.getElementById('qr-hint');
const qrRoomCodeEl = document.getElementById('qr-room-code');
const qrModeToggle = document.getElementById('btn-qr-mode');
const linkOpenJar = document.getElementById('link-open-jar');
const btnCopyUrl = document.getElementById('btn-copy-url');
const btnNewRoom = document.getElementById('btn-new-room');
const btnCloseQr = document.getElementById('btn-close-qr');

let viewMode = 'wide';
let jellyIdx = 0;
let roomCode = getOrCreateRoomCode('tank');
let localServerInfo = null;
let qrUseHttps = true;
let currentShareUrl = '';
let toastTimer = null;

const audio = new BeetleAudio();
const habitat = new BeetleHabitat();
const jellies = new JellySystem();

function formatCountdown(sec) {
  const s = Math.max(0, Math.ceil(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2300);
}

const link = new BeetleLink('tank', { room: roomCode });

const colony = new BeetleColony(habitat, jellies, {
  onSumo: (info) => {
    showToast(`⚔️ ${info.a} vs ${info.b} — ${info.winner} 勝出舉足炫耀！`);
    link.send(MSG_TYPE.SUMO, info, 'jar');
  },
  onEat: (info) => {
    link.send(MSG_TYPE.EAT, info, 'jar');
  },
  onBurrow: (info) => {
    audio.playDig();
    link.send(MSG_TYPE.BURROW, info, 'jar');
  },
  onPupate: (info) => {
    audio.playPupate();
    showToast(`🥚 ${info.species} 滿 2 分鐘，開始在土中築蛹室變態！`);
    link.send(MSG_TYPE.METAMORPHOSIS, { stage: 'pupa', ...info }, 'jar');
  },
  onMetamorphosis: (info) => {
    audio.playEclose();
    const msg = info.isRecordGiant
      ? `✨ ${info.species} 羽化破土成蟲（${info.lengthMm.toFixed(1)} mm）🏆 大型個體！`
      : `✨ ${info.species} 羽化破土成蟲（${info.lengthMm.toFixed(1)} mm）！`;
    showToast(msg);
    link.send(MSG_TYPE.METAMORPHOSIS, { stage: 'adult', ...info }, 'jar');
  },
  onHiss: () => audio.playHiss(),
  onBuzz: () => audio.playWingBuzz(),
  onClash: () => audio.playClash(),
});

function syncRoomUI() {
  roomPill.textContent = `房號 ${roomCode}`;
  qrRoomCodeEl.textContent = roomCode;
  linkOpenJar.href = `./jar.html?room=${encodeURIComponent(roomCode)}`;
}
syncRoomUI();

// ---------- 遠端手機道具箱訊號 ----------
link.on(MSG_TYPE.FEED, (data) => {
  const count = Math.max(1, Math.min(6, Number(data?.count) || 1));
  const angle = Number(data?.angleDeg) || 0;
  const jId = data?.jellyType || JELLY_TYPE_ORDER[jellyIdx];
  const dropX = habitat.w * 0.5 + Math.max(-1, Math.min(1, angle / 75)) * (habitat.w * 0.34);
  jellies.spawn(dropX, count, jId, habitat);
  colony.wakeBurrowed(3, JELLY_TYPES[jId]?.icon || '🍯');
  audio.playDrop();
});

link.on(MSG_TYPE.BRUSH, (data) => {
  const active = Boolean(data?.active);
  const x = Math.max(0, Math.min(1, Number(data?.xNorm ?? 0.5))) * habitat.w;
  const y = Math.max(0, Math.min(1, Number(data?.yNorm ?? 0.5))) * habitat.h;
  colony.handleBrush(x, y, active);
});

link.on(MSG_TYPE.TORCH, (data) => {
  const wasOn = habitat.torch.on;
  habitat.setTorch(data?.on, data?.xNorm, data?.yNorm);
  btnTorch.textContent = habitat.torch.on ? '🔦 手電筒：開' : '🔦 手電筒：關';
  btnTorch.classList.toggle('active', habitat.torch.on);
  if (habitat.torch.on) {
    colony.onTorchUpdated();
    if (!wasOn) showToast('🔦 誘蟲手電筒開啟！移動滑鼠可引導夜行甲蟲聚集');
  }
});

link.on(MSG_TYPE.MIST, (data) => {
  const xNorm = Number(data?.xNorm ?? 0.5);
  const strength = Number(data?.strength ?? 1.0);
  habitat.sprayMist(xNorm, strength);
  const nourished = colony.onMist(xNorm, strength);
  audio.playMist();
  if (nourished > 0) {
    showToast('💦 保濕噴霧滋潤腐植土！幼蟲營養加成，羽化體型將更大！');
  } else {
    showToast('💦 保濕噴霧滋潤腐植土！黃金鬼鍬形蟲金光更透亮');
  }
});

link.on(MSG_TYPE.KNOCK, () => {
  audio.playKnock();
  if (colony.hasActiveSumo()) {
    colony.cheerSumo();
    showToast('🔥 敲木助威！場上巨甲蟲鬥志飆升！');
  } else {
    const beforeBurrowed = colony.getStats().burrowed;
    colony.wakeBurrowed(4, '🪵');
    const afterBurrowed = colony.getStats().burrowed;
    if (colony.triggerSumoShowdown()) {
      showToast('🪵 敲響老橡樹幹！號召巨甲蟲上樹相撲！');
    } else if (beforeBurrowed > afterBurrowed) {
      showToast('🪵 敲響老橡樹幹，震醒底層腐植土裡的甲蟲！');
    } else if (colony.getStats().larvae > 0 || colony.getStats().pupae > 0) {
      colony.onKnockHumus();
      showToast('🪵 輕敲橡樹幹，土裡的甲蟲幼蟲微微蠕動回應！');
    } else {
      showToast('🪵 敲響老橡樹幹，震醒底層腐植土裡的甲蟲！');
    }
  }
});

link.on('presence', (p) => {
  const viaTag = p.transport === 'cf-ws' ? 'CF 全球即時' : (p.transport === 'sse' ? '區網' : 'P2P');
  if (p.remoteCount > 0) {
    connBadge.textContent = `已連線 ${p.remoteCount} 台手機 (${viaTag})`;
    connBadge.classList.add('online');
  } else if (p.hasLocalPeer) {
    connBadge.textContent = '內嵌 3D 道具箱已連動';
    connBadge.classList.add('online');
  } else if (p.wsConnected || p.p2pReady) {
    connBadge.textContent = `待命 ${viaTag} · 房號 ${p.room}`;
    connBadge.classList.remove('online');
  } else {
    connBadge.textContent = '單機試玩中';
    connBadge.classList.remove('online');
  }
});

// ---------- 頂部控制列 ----------
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.mode;
    modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    stageWrap.classList.remove('mode-wide', 'mode-mini', 'mode-holo');
    stageWrap.classList.add(`mode-${viewMode}`);
    resizeCanvas();
  });
});

btnTheme.addEventListener('click', () => {
  const next = habitat.theme === 'forest' ? 'moss' : 'forest';
  habitat.setTheme(next);
  btnTheme.textContent = next === 'forest' ? '🌲 雜木林夜色' : '🪵 溫室飼育箱';
  showToast(next === 'forest' ? '🌲 已切換：雜木林夜色' : '🪵 已切換：溫室飼育箱');
});

btnDay.addEventListener('click', () => {
  habitat.setDay(!habitat.isDay);
  colony.onDayNightChange(habitat.isDay);
  btnDay.textContent = habitat.isDay ? '☀️ 晨光白天' : '🌙 深夜活躍';
  btnDay.classList.toggle('active', habitat.isDay);
  if (!habitat.isDay) {
    showToast('🌙 深夜降臨！甲蟲破土而出開始活躍巡邏');
  } else {
    showToast('☀️ 白天到囉～部分甲蟲會鑽進腐植土裡休息');
  }
});

btnSumo.addEventListener('click', () => {
  if (!colony.triggerSumoShowdown()) {
    const st = colony.getStats();
    if (st.pupae > 0) {
      showToast('🥚 幼蟲正在化蛹變態中，馬上就要羽化破土開戰囉！');
    } else if (st.larvae > 0) {
      showToast(`🐛 甲蟲幼蟲還在土裡成長中，約 ${formatCountdown(st.nextMetaSec)} 後開始變態羽化！`);
    } else {
      showToast('⚠️ 場上需要至少兩隻非飛行巨甲蟲才能開戰！');
    }
  }
});

btnTorch.addEventListener('click', () => {
  habitat.setTorch(!habitat.torch.on);
  btnTorch.textContent = habitat.torch.on ? '🔦 手電筒：開' : '🔦 手電筒：關';
  btnTorch.classList.toggle('active', habitat.torch.on);
  if (habitat.torch.on) {
    colony.onTorchUpdated();
    showToast('🔦 誘蟲手電筒開啟！移動滑鼠可引導夜行甲蟲聚集');
  }
});

btnMist.addEventListener('click', () => {
  const xNorm = 0.25 + Math.random() * 0.5;
  habitat.sprayMist(xNorm, 1.0);
  const nourished = colony.onMist(xNorm, 1.0);
  audio.playMist();
  if (nourished > 0) {
    showToast('💦 保濕噴霧滋潤腐植土！幼蟲營養加成，羽化體型將更大！');
  } else {
    showToast('💦 保濕噴霧滋潤腐植土！黃金鬼鍬形蟲金光更透亮');
  }
});

btnJellyType.addEventListener('click', () => {
  jellyIdx = (jellyIdx + 1) % JELLY_TYPE_ORDER.length;
  const j = JELLY_TYPES[JELLY_TYPE_ORDER[jellyIdx]];
  btnJellyType.textContent = `${j.icon} ${j.name}`;
  showToast(`已切換食物：${j.icon} ${j.name}`);
});

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  btnSound.textContent = on ? '🔊 音效：開' : '🔇 音效：關';
  btnSound.classList.toggle('active', on);
});

let drawerOpen = false;
function toggleInlineDrawer(force) {
  drawerOpen = force !== undefined ? force : !drawerOpen;
  inlineDrawer.classList.toggle('open', drawerOpen);
  btnInlineJar.classList.toggle('active', drawerOpen);
  if (drawerOpen) {
    const targetSrc = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
    if (!inlineIframe.src || !inlineIframe.src.includes(`room=${roomCode}`)) {
      inlineIframe.src = targetSrc;
    }
  }
}
btnInlineJar.addEventListener('click', () => toggleInlineDrawer());
btnCloseDrawer.addEventListener('click', () => toggleInlineDrawer(false));

// ---------- 🪲 12 種世界巨型甲蟲圖鑑面板 ----------
const PRESETS = {
  giants: {
    label: '⚔️ 巨獸全明星（巴拉望＋蘇門答臘＋泰坦＋鹿角天牛＋長戟＋黃金鬼＋大王花）',
    theme: 'forest',
    ids: ['palawan', 'sumatra', 'titan', 'macrodontia', 'hercules', 'allotopus', 'goliath'],
  },
  stags: {
    label: '🪲 巨扁鍬稱霸（巴拉望×2＋蘇門答臘×2＋長頸鹿＋黃金鬼＋彩虹）',
    theme: 'moss',
    ids: ['palawan', 'palawan', 'sumatra', 'sumatra', 'giraffe', 'allotopus', 'rainbow'],
  },
  longhorns: {
    label: '🪵 巨型天牛林（泰坦天牛×2＋長牙鹿角天牛×2＋長戟＋大王花金龜）',
    theme: 'forest',
    ids: ['titan', 'titan', 'macrodontia', 'macrodontia', 'hercules', 'goliath'],
  },
  rhinos: {
    label: '👑 兜蟲戰神團（長戟×2＋南洋大兜×2＋毛象＋獨角仙）',
    theme: 'forest',
    ids: ['hercules', 'hercules', 'caucasus', 'caucasus', 'megasoma', 'kabuto'],
  },
};

const speciesRowRefs = new Map();
let speciesPanelOpen = false;

function buildSpeciesPanel() {
  speciesListEl.innerHTML = '';
  speciesRowRefs.clear();

  for (const s of BEETLE_SPECIES) {
    const row = document.createElement('div');
    row.className = 'species-row';

    const meta = document.createElement('div');
    meta.className = 'species-meta';

    const swatch = document.createElement('span');
    swatch.className = 'species-swatch';
    swatch.style.background = s.palette.core;
    swatch.style.boxShadow = `0 0 8px ${s.palette.core}`;

    const name = document.createElement('span');
    name.className = 'species-name';
    name.textContent = s.name;

    if (s.tag) {
      const tag = document.createElement('span');
      tag.className = 'species-tag';
      tag.textContent = s.tag;
      name.appendChild(tag);
    }
    meta.append(swatch, name);

    const stepper = document.createElement('div');
    stepper.className = 'species-stepper';

    const btnMinus = document.createElement('button');
    btnMinus.className = 'step-btn';
    btnMinus.textContent = '−';

    const countEl = document.createElement('span');
    countEl.className = 'step-count';
    countEl.textContent = '0';

    const btnPlus = document.createElement('button');
    btnPlus.className = 'step-btn';
    btnPlus.textContent = '+';

    btnMinus.addEventListener('click', () => {
      if (colony.removeSpecies(s.id)) {
        if (inspectedBeetle && !colony.beetles.includes(inspectedBeetle)) {
          inspectedBeetle = null;
          updateBeetleCard(null);
        }
        refreshSpeciesCounts();
      }
    });

    btnPlus.addEventListener('click', () => {
      const res = colony.addSpecies(s.id);
      if (!res.ok) { showToast(`⚠️ ${res.reason}`); return; }
      showToast(`🐛 放入了一隻 ${s.name} 幼蟲（2 分鐘後變態羽化）！`);
      refreshSpeciesCounts();
    });

    stepper.append(btnMinus, countEl, btnPlus);
    row.append(meta, stepper);
    speciesListEl.appendChild(row);
    speciesRowRefs.set(s.id, { row, countEl, btnMinus });
  }
  refreshSpeciesCounts();
}

function refreshSpeciesCounts() {
  const counts = colony.getSpeciesCounts();
  for (const [id, ref] of speciesRowRefs.entries()) {
    const n = counts[id] || 0;
    ref.countEl.textContent = String(n);
    ref.row.classList.toggle('present', n > 0);
    ref.btnMinus.disabled = n === 0;
  }
}

function toggleSpeciesPanel(force) {
  speciesPanelOpen = force !== undefined ? force : !speciesPanelOpen;
  speciesPanel.classList.toggle('open', speciesPanelOpen);
  btnSpecies.classList.toggle('active', speciesPanelOpen);
  if (speciesPanelOpen) refreshSpeciesCounts();
}

btnSpecies.addEventListener('click', () => toggleSpeciesPanel());
btnCloseSpecies.addEventListener('click', () => toggleSpeciesPanel(false));

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    habitat.setTheme(p.theme);
    btnTheme.textContent = p.theme === 'forest' ? '🌲 雜木林夜色' : '🪵 溫室飼育箱';
    colony.applyPreset(p.ids);
    inspectedBeetle = null;
    updateBeetleCard(null);
    refreshSpeciesCounts();
    showToast(p.label);
  });
});

buildSpeciesPanel();

// ---------- QR Code 手機配對 ----------
function isLocalHostname(host) {
  return host === 'localhost' || host === '127.0.0.1';
}

async function probeLocalServerInfo() {
  if (!isLocalHostname(window.location.hostname)) return null;
  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      return await res.json();
    }
  } catch {}
  return null;
}

function buildJarShareUrl() {
  if (localServerInfo && localServerInfo.lanIp && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    const proto = useHttps ? 'https' : 'http';
    const port = useHttps ? localServerInfo.httpsPort : localServerInfo.httpPort;
    return `${proto}://${localServerInfo.lanIp}:${port}/jar.html?room=${encodeURIComponent(roomCode)}`;
  }
  const url = new URL('./jar.html', window.location.href);
  url.search = `?room=${encodeURIComponent(roomCode)}`;
  return url.href;
}

function updateQrModal() {
  currentShareUrl = buildJarShareUrl();
  qrUrlText.textContent = currentShareUrl;

  if (localServerInfo && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    qrHint.innerHTML = useHttps
      ? '🏠 <strong>本機區網 HTTPS</strong>：確保手機與電腦連同一 Wi-Fi；首次開啟點「進階 → 繼續前往」即可用陀螺儀。'
      : '⚡ <strong>本機區網 HTTP</strong>：免憑證確認，支援手指拖曳傾斜倒果凍。';
    qrModeToggle.textContent = useHttps ? '切換 HTTP' : '切換 HTTPS';
    qrModeToggle.style.display = localServerInfo.httpsEnabled ? '' : 'none';
  } else if (link.transport === 'cf-ws') {
    qrHint.innerHTML = '⚡ <strong>Cloudflare Workers 全球即時連線</strong>：正式 HTTPS，手機掃碼就能歪盒倒果凍、逗蟲毛刷、照手電筒與噴霧！';
    qrModeToggle.style.display = 'none';
  } else {
    qrHint.innerHTML = '🌐 <strong>GitHub Pages 純靜態 P2P</strong>：正式 HTTPS，不同 Wi-Fi 的朋友也能掃碼一起養巨甲蟲！';
    qrModeToggle.style.display = 'none';
  }

  try {
    renderQRToCanvas(qrCanvas, currentShareUrl, { dark: '#050b07', light: '#f5fff9', pixelSize: 210 });
  } catch (err) {
    console.error('QR render failed:', err);
  }
}

async function openQrModal() {
  localServerInfo = await probeLocalServerInfo();
  qrUseHttps = Boolean(localServerInfo?.httpsEnabled);
  updateQrModal();
  qrModal.classList.add('open');
}

btnQr.addEventListener('click', openQrModal);
roomPill.addEventListener('click', async () => {
  localServerInfo = await probeLocalServerInfo();
  const url = buildJarShareUrl();
  try {
    await navigator.clipboard.writeText(url);
    showToast(`📋 已複製房號 ${roomCode} 手機連結！`);
  } catch { openQrModal(); }
});
btnCopyUrl.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(currentShareUrl); showToast('📋 已複製手機連結！'); }
  catch { showToast('請手動複製上方網址'); }
});
btnNewRoom.addEventListener('click', () => {
  roomCode = generateRoomCode(4);
  try {
    sessionStorage.setItem('beetle-room', roomCode);
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  syncRoomUI();
  link.setRoom(roomCode);
  if (drawerOpen) inlineIframe.src = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
  updateQrModal();
  showToast(`🎲 已切換到新房間：${roomCode}`);
});
qrModeToggle.addEventListener('click', () => { qrUseHttps = !qrUseHttps; updateQrModal(); });
btnCloseQr.addEventListener('click', () => qrModal.classList.remove('open'));
qrModal.addEventListener('click', (e) => { if (e.target === qrModal) qrModal.classList.remove('open'); });

// ---------- 畫布互動：拖曳撥弄甲蟲／點空位投果凍樹液／手電筒跟隨 ----------
function getWorldCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  let nx = (ev.clientX - rect.left) / rect.width;
  const ny = (ev.clientY - rect.top) / rect.height;
  if (viewMode === 'holo') nx = 1 - nx;
  return { x: nx * habitat.w, y: ny * habitat.h, nx, ny };
}

let brushing = false;
let inspectedBeetle = null;
let cardHideTimer = null;

function updateBeetleCard(b) {
  if (!beetleCardEl) return;
  if (!b) {
    beetleCardEl.classList.remove('show');
    return;
  }

  if (b.mode === 'larva') {
    const info = getLarvaInfo(b);
    const stageName = info.isPrepupa
      ? '前蛹準備期'
      : (info.instar === 1 ? '一齡幼蟲' : (info.instar === 2 ? '二齡幼蟲' : '三齡幼蟲'));
    const pct = Math.round(info.progress * 100);
    const careHtml = info.careBonusMm > 0.05
      ? `<div class="bc-care">💧 保濕加成 +${info.careBonusMm.toFixed(1)} mm</div>`
      : '';
    beetleCardEl.innerHTML =
      `<div class="bc-head"><span>🐛 ${b.species.name} · ${stageName}</span></div>` +
      `<div class="bc-meta"><span>⏳ 距離變態 ${formatCountdown(info.remainingSec)}</span><span>⚖️ 體重 ${info.weightG.toFixed(1)} g</span></div>` +
      careHtml +
      `<div class="bc-progress"><div class="bc-progress-fill" style="width:${pct}%"></div></div>` +
      `<div class="bc-status">${colony.getBeetleStatus(b)}</div>`;
    beetleCardEl.classList.add('show');
    return;
  }

  if (b.mode === 'pupa') {
    const dur = b.metaDuration || LIFECYCLE_CONFIG.metaDurationSec;
    const pct = Math.round(Math.max(0, Math.min(1, (b.metaAge || 0) / dur)) * 100);
    const phaseName = b.pupaPhase === 'cell'
      ? '築蛹室中'
      : (b.pupaPhase === 'pupa' ? '化蛹階段' : '羽化破土中');
    const baseMm = b.baseLengthMm || b.lengthMm;
    const bonusMm = Math.max(0, Number((b.lengthMm - baseMm).toFixed(1)));
    const careHtml = bonusMm > 0.05
      ? `<div class="bc-care">💧 保濕加成 +${bonusMm.toFixed(1)} mm</div>`
      : '';
    beetleCardEl.innerHTML =
      `<div class="bc-head"><span>🥚 ${b.species.name} · ${phaseName}</span></div>` +
      `<div class="bc-meta"><span>🦋 變態進度 ${pct}%</span></div>` +
      careHtml +
      `<div class="bc-progress"><div class="bc-progress-fill is-pupa" style="width:${pct}%"></div></div>` +
      `<div class="bc-status">${colony.getBeetleStatus(b)}</div>`;
    beetleCardEl.classList.add('show');
    return;
  }

  const crown = b.isChampion ? ' 👑 霸主' : '';
  const giantBadge = b.isRecordGiant ? ' 🏆 大型個體' : '';
  beetleCardEl.innerHTML =
    `<div class="bc-head"><span>🪲 ${b.species.name}${crown}${giantBadge}</span></div>` +
    `<div class="bc-meta"><span>📏 ${b.lengthMm.toFixed(1)} mm</span><span>⚔️ ${b.sumoWins || 0} 勝</span></div>` +
    `<div class="bc-status">${colony.getBeetleStatus(b)}</div>`;
  beetleCardEl.classList.add('show');
}

canvas.addEventListener('pointerdown', (ev) => {
  const { x, y, nx, ny } = getWorldCoords(ev);
  if (colony.hasActiveSumo() && colony.cheerSumo(x)) {
    return;
  }
  const picked = colony.pickBeetleAt(x, y, 44);
  if (picked) {
    inspectedBeetle = picked;
    updateBeetleCard(picked);
    clearTimeout(cardHideTimer);
    cardHideTimer = setTimeout(() => { inspectedBeetle = null; updateBeetleCard(null); }, 4200);
  }
  if (colony.handleBrush(x, y, true)) {
    brushing = true;
    return;
  }
  if (habitat.torch.on) {
    habitat.setTorch(true, nx, ny);
    colony.onTorchUpdated();
    return;
  }
  const curJ = JELLY_TYPES[JELLY_TYPE_ORDER[jellyIdx]];
  jellies.spawn(x, 2, JELLY_TYPE_ORDER[jellyIdx], habitat);
  colony.wakeBurrowed(2, curJ?.icon || '🍯');
  audio.playDrop();
});

canvas.addEventListener('pointermove', (ev) => {
  const { x, y, nx, ny } = getWorldCoords(ev);
  if (habitat.torch.on) {
    habitat.setTorch(true, nx, ny);
  }
  if (brushing) {
    colony.handleBrush(x, y, true);
  }
  const hovered = colony.pickBeetleAt(x, y, 36);
  if (hovered) {
    inspectedBeetle = hovered;
    updateBeetleCard(hovered);
    clearTimeout(cardHideTimer);
  } else if (!cardHideTimer && inspectedBeetle) {
    inspectedBeetle = null;
    updateBeetleCard(null);
  }
});

canvas.addEventListener('pointerup', () => { brushing = false; habitat.setBrush(0, 0, false); });
canvas.addEventListener('pointerleave', () => { brushing = false; habitat.setBrush(0, 0, false); inspectedBeetle = null; updateBeetleCard(null); });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

// 1:1 等比例縮放（寬屏自動展開全景樹林，零拉伸！）
let renderScale = 1;
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (viewMode === 'mini') {
    canvas.width = BEETLE_CONFIG.miniWidth;
    canvas.height = BEETLE_CONFIG.miniHeight;
    renderScale = BEETLE_CONFIG.miniWidth / BEETLE_CONFIG.refWidth;
    habitat.resize(BEETLE_CONFIG.refWidth, BEETLE_CONFIG.refHeight);
  } else {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(240, Math.round(rect.height * dpr));
    canvas.width = w;
    canvas.height = h;
    renderScale = Math.min(h / BEETLE_CONFIG.refHeight, w / 460);
    habitat.resize(w / renderScale, h / renderScale);
  }
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;
let currentFps = 60;
let statTimer = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now / 1000;

  fpsAcc += dt;
  fpsFrames++;
  if (fpsAcc >= 0.5) {
    currentFps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0;
    fpsFrames = 0;
  }

  habitat.update(dt, timeSec);
  jellies.update(dt, habitat);
  colony.update(dt, timeSec);

  ctx.save();
  if (viewMode === 'holo') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-renderScale, renderScale);
  } else {
    ctx.scale(renderScale, renderScale);
  }

  habitat.drawBack(ctx, timeSec, viewMode === 'holo');
  jellies.draw(ctx, timeSec);
  colony.draw(ctx, timeSec);
  habitat.drawFront(ctx, timeSec);
  ctx.restore();

  statTimer += dt;
  if (statTimer >= 0.4) {
    statTimer = 0;
    const st = colony.getStats();
    envBadge.textContent = `🌡️ ${st.tempC.toFixed(1)}°C · 💧 ${Math.round(st.humidity)}%`;
    statsLine.textContent = `${currentFps} FPS · 成蟲 ${st.adults} · 幼蟲 ${st.larvae} · 化蛹 ${st.pupae} · 鑽土 ${st.burrowed} · 果凍 ${st.jellyCount} · 相撲 ${st.sumoCount}`;
    if (speciesPanelOpen) refreshSpeciesCounts();
    if (inspectedBeetle) {
      if (!colony.beetles.includes(inspectedBeetle)) {
        inspectedBeetle = null;
        updateBeetleCard(null);
      } else {
        updateBeetleCard(inspectedBeetle);
      }
    }
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
initI18n();
