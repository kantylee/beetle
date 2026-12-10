// 12 種世界經典巨型甲蟲原創發光線稿繪製引擎：
// 巴拉望巨扁鍬、蘇門答臘巨扁鍬、泰坦天牛、長牙鹿角天牛、長戟大兜蟲、高卡薩斯南洋大兜、
// 獨角仙、毛象大兜蟲、長頸鹿鋸鍬、黃金鬼鍬形蟲（高濕透亮金光）、彩虹鍬形蟲（虹彩漸變）、大王花金龜（展翅低飛）

import { GLOW_PALETTE, LIFECYCLE_CONFIG } from '../shared/config.js';
import { ProceduralGait } from '../shared/leg-ik.js';
import { glowCircle, glowDot, glowLine, glowStroke } from './glow-draw.js';

const BEETLE_LEG_DEFS = [
  { hipX: -11, hipY: -8, restX: -18, restY: 2, l1: 7.8, l2: 8.2, bendDir: -1, group: 0 },
  { hipX: -1, hipY: -8, restX: -3, restY: 2, l1: 7.2, l2: 7.6, bendDir: -1, group: 1 },
  { hipX: 9, hipY: -8, restX: 17, restY: 2, l1: 7.8, l2: 8.2, bendDir: 1, group: 0 },
];

export const BEETLE_SPECIES = [
  {
    id: 'palawan',
    name: '巴拉望巨扁鍬',
    tag: '平直巨顎',
    group: 'stag',
    palette: GLOW_PALETTE.palawan,
    size: 1.24,
    mmRange: [98, 111],
    power: 96,
    canFly: false,
  },
  {
    id: 'sumatra',
    name: '蘇門答臘巨扁鍬',
    tag: '超寬重甲',
    group: 'stag',
    palette: GLOW_PALETTE.sumatra,
    size: 1.24,
    mmRange: [92, 106],
    power: 98,
    canFly: false,
  },
  {
    id: 'titan',
    name: '泰坦天牛',
    tag: '世界巨天牛',
    group: 'longhorn',
    palette: GLOW_PALETTE.titan,
    size: 1.32,
    mmRange: [148, 169],
    power: 90,
    canFly: false,
    hisses: true,
  },
  {
    id: 'macrodontia',
    name: '長牙鹿角天牛',
    tag: '鹿角長牙',
    group: 'longhorn',
    palette: GLOW_PALETTE.macrodontia,
    size: 1.30,
    mmRange: [142, 168],
    power: 93,
    canFly: false,
    hisses: true,
  },
  {
    id: 'hercules',
    name: '長戟大兜蟲',
    tag: '雙角王者',
    group: 'rhino',
    palette: GLOW_PALETTE.hercules,
    size: 1.30,
    mmRange: [148, 174],
    power: 99,
    canFly: false,
  },
  {
    id: 'caucasus',
    name: '南洋大兜蟲',
    tag: '三叉戰神',
    group: 'rhino',
    palette: GLOW_PALETTE.caucasus,
    size: 1.22,
    mmRange: [112, 130],
    power: 95,
    canFly: false,
  },
  {
    id: 'kabuto',
    name: '獨角仙',
    tag: '經典Y角',
    group: 'rhino',
    palette: GLOW_PALETTE.kabuto,
    size: 1.02,
    mmRange: [72, 86],
    power: 78,
    canFly: false,
  },
  {
    id: 'megasoma',
    name: '毛象大兜蟲',
    tag: '絨金坦克',
    group: 'rhino',
    palette: GLOW_PALETTE.megasoma,
    size: 1.26,
    mmRange: [114, 132],
    power: 94,
    canFly: false,
  },
  {
    id: 'giraffe',
    name: '長頸鹿鋸鍬',
    tag: '極長鋸顎',
    group: 'stag',
    palette: GLOW_PALETTE.giraffe,
    size: 1.20,
    mmRange: [104, 120],
    power: 88,
    canFly: false,
  },
  {
    id: 'allotopus',
    name: '黃金鬼鍬形蟲',
    tag: '濕度透亮',
    group: 'stag',
    palette: GLOW_PALETTE.allotopus,
    size: 1.04,
    mmRange: [68, 80],
    power: 82,
    canFly: false,
  },
  {
    id: 'rainbow',
    name: '彩虹鍬形蟲',
    tag: '虹彩漸變',
    group: 'stag',
    palette: GLOW_PALETTE.rainbow,
    size: 0.98,
    mmRange: [56, 68],
    power: 75,
    canFly: false,
  },
  {
    id: 'goliath',
    name: '大王花金龜',
    tag: '展翅嗡飛',
    group: 'flower',
    palette: GLOW_PALETTE.goliath,
    size: 1.15,
    mmRange: [94, 110],
    power: 72,
    canFly: true,
  },
];

export const BEETLE_SPECIES_MAP = Object.fromEntries(BEETLE_SPECIES.map((s) => [s.id, s]));

export function getLarvaInfo(b) {
  const duration = b.larvaDuration || LIFECYCLE_CONFIG.larvaDurationSec;
  const age = Math.max(0, b.larvaAge || 0);
  const progress = Math.max(0, Math.min(1, age / duration));
  const remainingSec = Math.max(0, duration - age);
  const instar = progress < 0.30 ? 1 : (progress < 0.67 ? 2 : 3);
  const isPrepupa = remainingSec <= 10;
  const maxWeightG = Math.round(b.species.size * b.species.size * 58);
  const weightG = Number(
    (maxWeightG * (0.10 + 0.90 * Math.pow(progress, 1.15)) * (1 + (b.careScore || 0) * 0.14)).toFixed(1)
  );
  const baseMm = b.baseLengthMm || b.lengthMm || 80;
  const careBonusMm = Number(((b.lengthMm || baseMm) - baseMm).toFixed(1));
  return { progress, remainingSec, instar, isPrepupa, weightG, careBonusMm };
}

function drawLarva(ctx, b, timeSec) {
  const sp = b.species;
  const info = getLarvaInfo(b);
  const scale = (0.56 + 0.49 * info.progress) * sp.size * (1 + (b.careScore || 0) * 0.08);
  const wiggle = (b.wiggleTimer || 0) > 0;
  const wriggleRate = wiggle ? 13 : (info.isPrepupa ? 1.8 : (b.moving ? 4.4 : 2.2));
  const wriggleAmp = wiggle ? 0.24 : (info.isPrepupa ? 0.06 : 0.12);
  const wriggle = Math.sin(timeSec * wriggleRate + b.phase) * wriggleAmp;

  ctx.save();
  ctx.translate(b.x, b.y);

  // 地下發掘土穴背景 + 淡物種色微光
  const pocketRx = 16 * scale + 5;
  const pocketRy = 10 * scale + 4;
  ctx.fillStyle = 'rgba(12, 7, 3, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 0.5, pocketRx, pocketRy, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = sp.palette.glow;
  ctx.globalAlpha = info.isPrepupa ? 0.24 + 0.1 * Math.sin(timeSec * 4 + b.phase) : 0.15;
  ctx.beginPath();
  ctx.ellipse(0, 0.5, pocketRx * 0.9, pocketRy * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (info.isPrepupa) {
    ctx.save();
    ctx.globalAlpha = 0.42 + 0.28 * Math.sin(timeSec * 5 + b.phase);
    glowStroke(ctx, '#ffe49e', '#d49a2a', 1.2, 8, () => {
      ctx.ellipse(0, 0.5, pocketRx, pocketRy, 0, 0, Math.PI * 2);
    });
    ctx.restore();
  }

  ctx.scale((b.facing || 1) * scale, scale);

  const aTail = 0.88 + wriggle;
  const aHead = Math.PI * 2 - 0.46 - wriggle;
  const r = 6.9;

  // C 字白胖幼蟲配色：L1-L2 乳白 → L3 飽滿象牙白 → 前蛹期轉金黃！
  let bodyCore = '#faf6e3';
  let bodyGlow = '#a89a6e';
  if (info.isPrepupa) {
    bodyCore = '#ffe49e';
    bodyGlow = '#d49a2a';
  } else if (info.instar === 3) {
    bodyCore = '#fff8dc';
    bodyGlow = '#c4ae6e';
  }

  // 後腹部腐植土食痕暗影
  ctx.save();
  ctx.strokeStyle = 'rgba(42, 24, 10, 0.55)';
  ctx.lineWidth = 4.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0.5, r, aTail, aTail + 1.45, false);
  ctx.stroke();
  ctx.restore();

  // C 字捲曲身體主體（發光線稿）
  glowStroke(ctx, bodyCore, bodyGlow, 5.2, info.isPrepupa ? 11 : 7, () => {
    ctx.arc(0, 0.5, r, aTail, aHead, false);
  });

  // 體節褶皺紋＋側緣呼吸氣門點
  ctx.save();
  ctx.strokeStyle = info.isPrepupa ? 'rgba(180, 120, 24, 0.55)' : 'rgba(145, 130, 92, 0.55)';
  ctx.lineWidth = 0.9;
  for (const frac of [0.18, 0.34, 0.50, 0.66, 0.80]) {
    const a = aTail + (aHead - aTail) * frac;
    const x1 = Math.cos(a) * (r - 2.1);
    const y1 = 0.5 + Math.sin(a) * (r - 2.1);
    const x2 = Math.cos(a) * (r + 2.1);
    const y2 = 0.5 + Math.sin(a) * (r + 2.1);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    glowDot(ctx, Math.cos(a) * (r - 0.3), 0.5 + Math.sin(a) * (r - 0.3), 0.7, sp.palette.core, sp.palette.glow, 3);
  }
  ctx.restore();

  // 3 對細小胸足（靠近頭胸段向 C 字內側輕微撥動）
  const legTwitch = Math.sin(timeSec * (b.moving || wiggle ? 14 : 4) + b.phase) * 0.9;
  for (let i = 0; i < 3; i++) {
    const a = aHead - 0.25 - i * 0.32;
    const bx = Math.cos(a) * (r - 1.8);
    const by = 0.5 + Math.sin(a) * (r - 1.8);
    const tx = bx - Math.cos(a) * 3.1 + legTwitch * (i % 2 ? 1 : -1);
    const ty = by - Math.sin(a) * 3.1 + 1.0;
    glowLine(ctx, bx, by, tx, ty, '#e8be80', '#8c5018', 1.1, 3);
  }

  // 琥珀褐頭部＋咀嚼小大顎
  const hx = Math.cos(aHead) * r + 1.6;
  const hy = 0.5 + Math.sin(aHead) * r - 0.4;
  glowDot(ctx, hx, hy, 2.7, '#e6964c', '#9c4610', 6);
  const chew = Math.abs(Math.sin(timeSec * 5 + b.phase)) * 0.9;
  glowStroke(ctx, '#ffd08a', '#8c3d08', 1.1, 4, () => {
    ctx.moveTo(hx + 2.0, hy - 0.9);
    ctx.lineTo(hx + 3.6, hy - 0.2 - chew * 0.4);
    ctx.moveTo(hx + 2.0, hy + 0.9);
    ctx.lineTo(hx + 3.6, hy + 0.2 + chew * 0.4);
  });

  ctx.restore();
}

function drawPupaHornSilhouette(ctx, sp, subP, timeSec) {
  const core = sp.palette.horn || sp.palette.core;
  const glow = sp.palette.glow;
  ctx.save();
  ctx.globalAlpha = 0.28 + 0.72 * subP;
  const grow = 0.45 + 0.55 * subP;
  if (sp.group === 'rhino') {
    glowStroke(ctx, core, glow, 1.9, 10, () => {
      ctx.moveTo(4, -5);
      ctx.quadraticCurveTo(13 * grow, -12 * grow, 19 * grow, -6 * grow);
      ctx.moveTo(7, 1);
      ctx.quadraticCurveTo(14 * grow, 2, 17 * grow, -4 * grow);
    });
  } else if (sp.group === 'stag') {
    const open = 1.6 + Math.sin(timeSec * 2) * 0.3;
    glowStroke(ctx, core, glow, 1.8, 10, () => {
      ctx.moveTo(7, -2);
      ctx.quadraticCurveTo(14 * grow, -6 - open, 19 * grow, -2);
      ctx.moveTo(7, 2);
      ctx.quadraticCurveTo(14 * grow, 6 + open, 19 * grow, 2);
    });
  } else if (sp.group === 'longhorn') {
    glowStroke(ctx, core, glow, 1.5, 9, () => {
      ctx.moveTo(6, -3);
      ctx.quadraticCurveTo(1, -13 * grow, -12 * grow, -9);
      ctx.moveTo(7, -1);
      ctx.lineTo(14 * grow, -3);
      ctx.moveTo(7, 2);
      ctx.lineTo(14 * grow, 4);
    });
  } else {
    glowStroke(ctx, core, glow, 1.7, 9, () => {
      ctx.moveTo(7, -2);
      ctx.lineTo(12 * grow, -4);
      ctx.moveTo(7, 1);
      ctx.lineTo(12 * grow, 3);
    });
  }
  ctx.restore();
}

function drawMetamorphosis(ctx, b, timeSec, humidity) {
  const sp = b.species;
  const dur = b.metaDuration || LIFECYCLE_CONFIG.metaDurationSec;
  const p = Math.max(0, Math.min(1, (b.metaAge || 0) / dur));
  const { cellEndRatio, pupaEndRatio } = LIFECYCLE_CONFIG;
  const chamberY = b.chamberY ?? b.y;
  const scale = sp.size * (b.sizeBonusScale || 1);
  const cellRx = 20 * scale + 6;
  const cellRy = 12 * scale + 4;

  // Phase 1: 築蛹室 (0 ~ 4s)
  if (p < cellEndRatio) {
    const subP = p / cellEndRatio;
    ctx.save();
    ctx.translate(b.x, chamberY);
    ctx.fillStyle = `rgba(16, 9, 4, ${0.65 + 0.22 * subP})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, cellRx, cellRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.45 + 0.55 * subP;
    glowStroke(ctx, '#e2b278', '#7a491d', 2.0, 10, () => {
      ctx.ellipse(0, 0, cellRx, cellRy, 0, 0, Math.PI * 2);
    });

    // 內縮黃金前蛹
    const curlWiggle = Math.sin(timeSec * 3.5 + b.phase) * 0.08;
    ctx.scale((b.facing || 1) * scale * 0.92, scale * 0.92);
    glowStroke(ctx, '#ffe49e', '#d49a2a', 4.8, 10, () => {
      ctx.arc(0, 0.5, 6.2, 0.95 + curlWiggle, Math.PI * 2 - 0.55 - curlWiggle, false);
    });
    glowDot(ctx, 5.8, -2.5, 2.3, '#e6964c', '#9c4610', 5);
    ctx.restore();
    return;
  }

  // Phase 2: 化蛹顯角 (4s ~ 12s)
  if (p < pupaEndRatio) {
    const subP = (p - cellEndRatio) / (pupaEndRatio - cellEndRatio);
    ctx.save();
    ctx.translate(b.x, chamberY);

    ctx.fillStyle = 'rgba(14, 8, 3, 0.86)';
    ctx.beginPath();
    ctx.ellipse(0, 0, cellRx, cellRy, 0, 0, Math.PI * 2);
    ctx.fill();

    glowStroke(ctx, '#e2b278', '#7a491d', 2.2, 10, () => {
      ctx.ellipse(0, 0, cellRx, cellRy, 0, 0, Math.PI * 2);
    });

    // 蛹室邊緣進度流光環
    ctx.save();
    ctx.globalAlpha = 0.72;
    glowStroke(ctx, sp.palette.core, sp.palette.glow, 1.8, 9, () => {
      ctx.ellipse(0, 0, cellRx + 2.2, cellRy + 2.2, 0, -Math.PI * 0.5, -Math.PI * 0.5 + subP * Math.PI * 2);
    });
    ctx.restore();

    // 琥珀透明甲蟲蛹體 + 逐步浮現的品種專屬巨角/巨顎輪廓！
    const abdWiggle = Math.sin(timeSec * ((b.wiggleTimer || 0) > 0 ? 12 : 4.2) + b.phase) * 0.08;
    ctx.scale((b.facing || 1) * scale * 0.9, scale * 0.9);
    ctx.rotate(abdWiggle);

    ctx.save();
    ctx.fillStyle = 'rgba(255, 196, 68, 0.22)';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    glowStroke(ctx, '#ffd970', '#d48200', 1.9, 10, () => {
      ctx.ellipse(-3, 0, 10.5, 5.8, -0.05, 0, Math.PI * 2);
      ctx.moveTo(-7, -4.5); ctx.lineTo(-7, 4.5);
      ctx.moveTo(-2, -5.2); ctx.lineTo(-2, 5.2);
      ctx.moveTo(3, -4.5);  ctx.lineTo(3, 4.5);
    });
    glowStroke(ctx, '#ffe799', '#d48200', 1.8, 8, () => {
      ctx.ellipse(6.5, -0.5, 5.0, 4.6, 0.1, 0, Math.PI * 2);
    });

    drawPupaHornSilhouette(ctx, sp, subP, timeSec);
    ctx.restore();
    return;
  }

  // Phase 3: 破蛹羽化爬出腐植土 (12s ~ 15s)
  const subE = (p - pupaEndRatio) / (1 - pupaEndRatio);
  ctx.save();
  ctx.translate(b.x, chamberY);
  ctx.globalAlpha = Math.max(0.22, 1 - subE * 0.78);
  glowStroke(ctx, '#cfa06e', '#7a491d', 1.8, 8, () => {
    ctx.ellipse(0, 0, cellRx, cellRy, 0, 0.25, Math.PI * 1.15);
    ctx.moveTo(-cellRx * 0.85, -3);
    ctx.quadraticCurveTo(-cellRx * 0.3, -cellRy * 1.15, -3, -cellRy * 0.95);
    ctx.moveTo(cellRx * 0.85, -3);
    ctx.quadraticCurveTo(cellRx * 0.3, -cellRy * 1.15, 4, -cellRy * 0.85);
  });
  ctx.restore();

  // 破土光跡
  ctx.save();
  ctx.globalAlpha = 0.35 * (1 - subE * 0.5);
  glowLine(ctx, b.x, chamberY, b.x, b.y, sp.palette.core, sp.palette.glow, 3.0, 14);
  ctx.restore();

  drawAdultBeetle(ctx, b, timeSec, humidity, {
    emergeTilt: -0.45 * (b.facing || 1) * (1 - subE * 0.5),
    emerging: true,
  });
}

export function drawBeetle(ctx, b, timeSec, humidity = 68) {
  if (b.mode === 'larva') {
    drawLarva(ctx, b, timeSec);
    return;
  }
  if (b.mode === 'pupa') {
    drawMetamorphosis(ctx, b, timeSec, humidity);
    return;
  }

  const sp = b.species;

  // 若正在底層腐植土裡鑽土藏身，畫出清晰立體、會呼吸起伏的腐植土小土丘＋微露犄角尖！
  if (b.mode === 'burrow') {
    const breath = Math.sin(timeSec * 2.8 + b.phase) * 2.8;
    const moundW = 22 + sp.size * 5;
    const moundH = 14 + sp.size * 3.5 + breath;
    ctx.save();
    ctx.translate(b.x, b.y);

    // 柔和呼吸底光（方便辨識土丘裡藏著哪隻巨甲蟲）
    ctx.fillStyle = sp.palette.glow;
    ctx.globalAlpha = 0.22 + 0.1 * Math.sin(timeSec * 2.8 + b.phase);
    ctx.beginPath();
    ctx.ellipse(0, 1, moundW * 1.08, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // 立體深色腐植土土丘本體
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = '#2d1c0d';
    ctx.beginPath();
    ctx.moveTo(-moundW, 6);
    ctx.quadraticCurveTo(-moundW * 0.45, -moundH, 0, -moundH);
    ctx.quadraticCurveTo(moundW * 0.45, -moundH, moundW, 6);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // 亮暖土丘輪廓＋表層細土紋
    glowStroke(ctx, '#e2b278', '#7a491d', 2.2, 10, () => {
      ctx.moveTo(-moundW, 6);
      ctx.quadraticCurveTo(0, -moundH * 1.18, moundW, 6);
    });
    glowStroke(ctx, '#a67648', '#4a2b10', 1.2, 4, () => {
      ctx.moveTo(-moundW * 0.55, 2);
      ctx.quadraticCurveTo(0, -moundH * 0.55, moundW * 0.52, 2);
    });
    // 土粒小碎塊
    glowDot(ctx, -moundW * 0.45, -2, 1.5, '#cfa06e', '#5c3818', 3);
    glowDot(ctx, moundW * 0.38, -3, 1.4, '#cfa06e', '#5c3818', 3);

    // 地下剖面透視：在腐植土裡隱約可見甲蟲蜷縮休息的微光剪影！
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.08 * Math.sin(timeSec * 2.8 + b.phase);
    ctx.fillStyle = sp.palette.glow;
    ctx.beginPath();
    ctx.ellipse(0, 20, 15 * sp.size, 8 * sp.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = sp.palette.core;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // 土丘頂端微露一小截甲蟲犄角／觸角尖（讓人一眼看出裡面藏著甲蟲！）
    glowStroke(ctx, sp.palette.horn || sp.palette.core, sp.palette.glow, 1.8, 9, () => {
      ctx.moveTo(-3, -moundH * 0.72);
      ctx.quadraticCurveTo(0, -moundH - 5, 4, -moundH - 3);
    });
    if (b.burrowTimer < 1.5) {
      glowDot(ctx, 0, -moundH - 4, 2.5, sp.palette.core, sp.palette.glow, 10);
    }
    ctx.restore();
    return;
  }

  drawAdultBeetle(ctx, b, timeSec, humidity);
}

function drawAdultBeetle(ctx, b, timeSec, humidity = 68, opts = {}) {
  const sp = b.species;
  const scale = sp.size * (b.sizeBonusScale || 1);
  let core = sp.palette.core;
  let glow = sp.palette.glow;
  let horn = sp.palette.horn || core;
  let glowBlur = 10;

  // 🌈 彩虹鍬形蟲：隨時間流動虹彩漸變！
  if (sp.id === 'rainbow') {
    const hue = (timeSec * 42 + b.phase * 50) % 360;
    core = `hsl(${hue}, 95%, 70%)`;
    glow = `hsl(${(hue + 50) % 360}, 90%, 45%)`;
    horn = `hsl(${(hue + 25) % 360}, 100%, 76%)`;
  }
  // ✨ 黃金鬼鍬形蟲：高濕度時甲殼變得更加透亮璀璨！
  if (sp.id === 'allotopus' && humidity > 75) {
    core = '#fff7a8';
    glow = '#ffd000';
    glowBlur = 18;
  }
  // 💧 長戟大兜蟲真實生態特性：高濕度時鞘翅會由金黃逐漸轉為深橄欖暗金！
  if (sp.id === 'hercules' && humidity > 74) {
    const t = Math.min(1, (humidity - 74) / 20);
    core = t > 0.55 ? '#8f843a' : '#c7b24c';
    glow = t > 0.55 ? '#594f14' : '#9c7800';
  }

  const isFlying = b.mode === 'fly';
  const isSumo = b.mode === 'sumo';
  const isDigging = b.mode === 'digging';
  const isTossed = b.mode === 'tossed';
  const isEmerging = Boolean(opts.emerging);
  const digProg = isDigging ? Math.max(0, Math.min(1, 1 - (b.digTimer || 0) / 0.65)) : 0;
  const rearUp = isDigging ? 0.55 : (b.rearTimer > 0 ? -0.32 : (isSumo ? -0.14 : 0));
  const walkCycle = (b.moving || isDigging || isTossed || isEmerging)
    ? timeSec * (isDigging || isTossed ? 24 : 14) + b.phase
    : b.phase;
  const jawOpen = isSumo
    ? 0.24 + Math.abs(Math.sin(timeSec * 16 + b.phase)) * 0.26
    : (b.rearTimer > 0 ? 0.34 : 0.06);

  const emergeGlow = isEmerging ? 0.55 : Math.min(1, (b.eclosionGlow || 0) / 3.0) * 0.45;
  if (emergeGlow > 0.04) {
    ctx.save();
    ctx.globalAlpha = emergeGlow * (0.75 + 0.25 * Math.sin(timeSec * 8 + b.phase));
    const haloGrad = ctx.createRadialGradient(b.x, b.y - 10 * scale, 4, b.x, b.y - 10 * scale, 34 * scale);
    haloGrad.addColorStop(0, core);
    haloGrad.addColorStop(0.45, glow);
    haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(b.x, b.y - 10 * scale, 34 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  if (isDigging) {
    ctx.globalAlpha = Math.max(0.18, 1 - digProg * 0.82);
  }
  ctx.translate(b.x, b.y + (isFlying ? Math.sin(timeSec * 22 + b.phase) * 2.5 : 0) + digProg * 22);
  if (isTossed) {
    ctx.rotate(b.spinAngle || 0);
  } else {
    ctx.rotate((b.surfaceAngle || 0) + (b.facing * rearUp) + (opts.emergeTilt || 0));
  }
  ctx.scale(b.facing * scale * (1 - digProg * 0.2), scale * (1 - digProg * 0.2));

  // ---------- 1. 六隻帶鉤跗節足（世界座標鎖腳＋兩骨解析 IK 交替步態！） ----------
  const legColor = sp.id === 'goliath' ? '#e8f4ff' : core;
  const useIK = !isFlying && !isTossed && !isEmerging && !(b.rearTimer > 0) && digProg < 0.05;
  if (useIK) {
    if (!b._gait) {
      b._gait = new ProceduralGait(BEETLE_LEG_DEFS, {
        stepThreshold: 9.5,
        stepHeight: 3.8,
        stepSpeed: 8.5,
        leadFactor: 0.34,
        liftAxis: 'up',
      });
    }
    const ikLegs = b._gait.updateAndSolve(b.x, b.y, b.surfaceAngle || 0, b.facing * scale, scale, timeSec);
    for (const lg of ikLegs) {
      glowStroke(ctx, legColor, glow, 1.5, 6, () => {
        ctx.moveTo(lg.hx, lg.hy);
        ctx.lineTo(lg.kx, lg.ky);
        ctx.lineTo(lg.fx, lg.fy);
      });
    }
  } else {
    const legs = [
      { bx: -11, dx: -16, phase: 0 },
      { bx: -1,  dx: -2,  phase: Math.PI },
      { bx: 9,   dx: 15,  phase: 0.5 },
    ];
    const activeStep = b.moving || isEmerging;
    for (const lg of legs) {
      const step = activeStep ? Math.sin(walkCycle + lg.phase) * 3.8 : 0;
      const lift = activeStep ? Math.max(0, -Math.cos(walkCycle + lg.phase)) * 3.0 : 0;
      const frontLift = (lg.bx > 5 && b.rearTimer > 0) ? -9 : 0;
      glowStroke(ctx, legColor, glow, 1.5, 6, () => {
        ctx.moveTo(lg.bx, -8);
        ctx.lineTo(lg.dx + step * 0.5, -4 + frontLift * 0.6 - lift);
        ctx.lineTo(lg.dx + step + (lg.bx > 0 ? 3 : -3), 2 + frontLift - lift * 0.6);
      });
    }
  }

  // ---------- 2. 大王花金龜展翅飛行膜翅 ----------
  if (isFlying) {
    const flap = Math.sin(timeSec * 44 + b.phase);
    const wy = -26 + flap * 16;
    ctx.save();
    ctx.globalAlpha = 0.72;
    glowStroke(ctx, '#fff6cc', '#ffaa44', 1.5, 11, () => {
      ctx.moveTo(-4, -15);
      ctx.quadraticCurveTo(-18, wy - 8, -32, wy + 2);
      ctx.quadraticCurveTo(-16, -12, -4, -11);
      ctx.moveTo(0, -16);
      ctx.quadraticCurveTo(-10, wy - 14, -22, wy - 6);
    });
    ctx.restore();
  }

  // ---------- 3. 鞘翅（腹部硬殼）＋前胸背板 ----------
  const elytraRx = (sp.id === 'titan' || sp.id === 'macrodontia') ? 17.5 : (sp.id === 'megasoma' ? 16 : 14.5);
  const elytraRy = (sp.id === 'palawan' || sp.id === 'sumatra') ? 7.6 : (sp.id === 'megasoma' ? 10.5 : 9.2);

  // 半透明發光殼底
  ctx.save();
  ctx.fillStyle = glow;
  ctx.globalAlpha = sp.id === 'allotopus' && humidity > 75 ? 0.28 : 0.14;
  ctx.beginPath();
  ctx.ellipse(-6, -12, elytraRx, elytraRy, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 鞘翅外框
  glowStroke(ctx, core, glow, 2.0, glowBlur, () => {
    ctx.ellipse(-6, -12, elytraRx, elytraRy, -0.08, 0, Math.PI * 2);
  });

  // 品種專屬鞘翅紋路
  if (sp.id === 'hercules') {
    // 長戟金黃翅面星點
    glowDot(ctx, -11, -13, 1.3, '#5c4200', glow, 3);
    glowDot(ctx, -4, -10, 1.3, '#5c4200', glow, 3);
    glowDot(ctx, -15, -10, 1.1, '#5c4200', glow, 3);
  } else if (sp.id === 'macrodontia') {
    // 長牙鹿角天牛招牌金褐幾何斜紋
    glowLine(ctx, -18, -14, -2, -16, sp.palette.accent, glow, 1.3, 5);
    glowLine(ctx, -17, -10, 2, -12, sp.palette.accent, glow, 1.3, 5);
  } else if (sp.id === 'titan') {
    // 泰坦天牛縱向裝甲肋線
    glowLine(ctx, -20, -13, 6, -13, sp.palette.accent, glow, 1.1, 4);
    glowLine(ctx, -19, -9, 5, -9, sp.palette.accent, glow, 1.0, 4);
  } else if (sp.id === 'goliath') {
    // 大王花金龜黑白條紋前胸＋酒紅鞘翅高光
    glowLine(ctx, -16, -12, 2, -12, '#ffb3c4', glow, 1.2, 5);
  }

  // 前胸背板（Pronotum）
  const proRx = sp.id === 'sumatra' ? 9.5 : (sp.id === 'palawan' ? 8.8 : 7.8);
  const proRy = sp.id === 'sumatra' ? 8.2 : 7.2;
  const proColor = (sp.id === 'hercules' || sp.id === 'goliath') ? sp.palette.accent : core;
  glowStroke(ctx, proColor, glow, 2.0, glowBlur, () => {
    ctx.ellipse(9, -12.5, proRx, proRy, 0.1, 0, Math.PI * 2);
  });

  // 泰坦天牛 & 長牙鹿角天牛：招牌棘刺前胸側緣＋長念珠觸角！
  if (sp.group === 'longhorn') {
    // 前胸小尖刺
    glowStroke(ctx, horn, glow, 1.5, 6, () => {
      ctx.moveTo(7, -19);
      ctx.lineTo(9, -22);
      ctx.lineTo(12, -19);
    });
    // 向後優雅掃出的粗壯長觸角
    const antWave = Math.sin(timeSec * 4.5 + b.phase) * 3.5;
    glowStroke(ctx, horn, glow, 1.4, 7, () => {
      ctx.moveTo(15, -14);
      ctx.quadraticCurveTo(6, -28 + antWave, -22, -24 - antWave * 0.6);
      ctx.moveTo(15, -12);
      ctx.quadraticCurveTo(9, -23 - antWave * 0.5, -16, -21 + antWave * 0.4);
    });
  }

  // ---------- 4. 頭部、複眼與 12 種招牌巨角／巨顎！ ----------
  glowCircle(ctx, 17, -11, 4.4, horn, glow, 1.7, 7);
  glowDot(ctx, 18.5, -12.5, 1.3, '#ffffff', horn, 5);

  if (sp.id === 'hercules') {
    // 長戟大兜蟲：超長上胸角（帶絨毛小齒）＋下頭角夾鉗！
    glowStroke(ctx, horn, glow, 2.3, 11, () => {
      // 上胸角（長戟！）
      ctx.moveTo(10, -17);
      ctx.quadraticCurveTo(28, -23, 45, -16);
      // 下頭角（上翹對咬）
      ctx.moveTo(19, -10);
      ctx.quadraticCurveTo(30, -8 + jawOpen * 8, 39, -14 + jawOpen * 6);
      // 內齒突
      ctx.moveTo(29, -11);
      ctx.lineTo(31, -14);
    });
  } else if (sp.id === 'caucasus') {
    // 高卡薩斯南洋大兜：霸氣三叉戟（兩根長弧側胸角＋彎頭角）
    glowStroke(ctx, horn, glow, 2.1, 11, () => {
      ctx.moveTo(9, -17);
      ctx.quadraticCurveTo(25, -27, 39, -19);
      ctx.moveTo(11, -15);
      ctx.quadraticCurveTo(23, -22, 35, -15);
      ctx.moveTo(19, -10);
      ctx.quadraticCurveTo(28, -8, 34, -17);
    });
  } else if (sp.id === 'kabuto') {
    // 獨角仙：招牌上翹 Y 字分叉頭角＋小胸角
    glowStroke(ctx, horn, glow, 2.2, 10, () => {
      ctx.moveTo(12, -16);
      ctx.lineTo(18, -20);
      ctx.moveTo(19, -10);
      ctx.quadraticCurveTo(29, -13, 33, -24);
      ctx.moveTo(30, -21);
      ctx.lineTo(37, -25);
      ctx.moveTo(31, -22);
      ctx.lineTo(29, -28);
    });
  } else if (sp.id === 'megasoma') {
    // 毛象大兜：粗壯前伸短叉角
    glowStroke(ctx, horn, glow, 2.5, 10, () => {
      ctx.moveTo(18, -11);
      ctx.quadraticCurveTo(28, -12, 34, -17);
      ctx.moveTo(31, -15);
      ctx.lineTo(36, -13);
    });
  } else if (sp.id === 'palawan') {
    // 巴拉望巨扁鍬：世界最長級「修長平直＋密集銳利內齒」巨顎！
    const spread = 3.5 + jawOpen * 10;
    glowStroke(ctx, horn, glow, 2.2, 11, () => {
      // 上顎
      ctx.moveTo(19, -12);
      ctx.lineTo(39, -12 - spread * 0.55);
      ctx.lineTo(42, -10 - spread * 0.3);
      // 下顎
      ctx.moveTo(19, -9);
      ctx.lineTo(39, -9 + spread * 0.55);
      ctx.lineTo(42, -11 + spread * 0.3);
      // 招牌基部大內齒＋中段鋸齒
      ctx.moveTo(26, -11 - spread * 0.2);
      ctx.lineTo(27, -10);
      ctx.moveTo(33, -11 - spread * 0.35);
      ctx.lineTo(34, -10);
    });
  } else if (sp.id === 'sumatra') {
    // 蘇門答臘巨扁鍬：極粗厚「重裝弧彎＋超大內齒」壓碎型巨顎！
    const spread = 4.2 + jawOpen * 11;
    glowStroke(ctx, horn, glow, 2.8, 12, () => {
      ctx.moveTo(19, -13);
      ctx.quadraticCurveTo(30, -16 - spread * 0.65, 38, -10 - spread * 0.25);
      ctx.moveTo(19, -8);
      ctx.quadraticCurveTo(30, -6 + spread * 0.65, 38, -11 + spread * 0.25);
      // 粗大基部內齒
      ctx.moveTo(25, -13 - spread * 0.25);
      ctx.lineTo(28, -10.5);
      ctx.moveTo(25, -8 + spread * 0.25);
      ctx.lineTo(28, -10.5);
    });
  } else if (sp.id === 'giraffe') {
    // 長頸鹿鋸鍬：極修長波浪鋸齒大顎
    const spread = 3.0 + jawOpen * 9;
    glowStroke(ctx, horn, glow, 1.9, 10, () => {
      ctx.moveTo(19, -12);
      ctx.quadraticCurveTo(31, -17 - spread * 0.4, 44, -11 - spread * 0.2);
      ctx.moveTo(19, -9);
      ctx.quadraticCurveTo(31, -5 + spread * 0.4, 44, -10 + spread * 0.2);
      // 鋸齒突
      ctx.moveTo(30, -14 - spread * 0.2); ctx.lineTo(31, -11);
      ctx.moveTo(36, -13 - spread * 0.2); ctx.lineTo(37, -11);
    });
  } else if (sp.id === 'allotopus' || sp.id === 'rainbow') {
    // 黃金鬼／彩虹鍬：優雅弧彎上翹大顎
    const spread = 3.2 + jawOpen * 9;
    glowStroke(ctx, horn, glow, 2.1, glowBlur, () => {
      ctx.moveTo(19, -12);
      ctx.quadraticCurveTo(28, -17 - spread * 0.5, 34, -14 - spread * 0.2);
      ctx.moveTo(19, -9);
      ctx.quadraticCurveTo(28, -7 + spread * 0.5, 34, -11 + spread * 0.2);
    });
  } else if (sp.id === 'macrodontia') {
    // 長牙鹿角天牛：招牌超霸氣「弧彎鹿角狀長鋸齒巨牙」！
    const spread = 4.0 + jawOpen * 12;
    glowStroke(ctx, horn, glow, 2.4, 12, () => {
      ctx.moveTo(19, -13);
      ctx.quadraticCurveTo(31, -20 - spread * 0.6, 43, -12 - spread * 0.25);
      ctx.moveTo(19, -8);
      ctx.quadraticCurveTo(31, -4 + spread * 0.6, 43, -10 + spread * 0.25);
      // 內側鹿角鋸齒
      ctx.moveTo(28, -16 - spread * 0.35); ctx.lineTo(30, -11);
      ctx.moveTo(35, -15 - spread * 0.3);  ctx.lineTo(36, -11);
    });
  } else if (sp.id === 'titan') {
    // 泰坦天牛：短而極粗壯的剪刀狀巨顎
    const spread = 3.5 + jawOpen * 9;
    glowStroke(ctx, horn, glow, 2.6, 10, () => {
      ctx.moveTo(19, -13);
      ctx.quadraticCurveTo(25, -16 - spread * 0.4, 29, -11);
      ctx.moveTo(19, -8);
      ctx.quadraticCurveTo(25, -5 + spread * 0.4, 29, -10);
    });
  } else {
    // 大王花金龜：小巧 Y 形盾額
    glowStroke(ctx, horn, glow, 1.8, 8, () => {
      ctx.moveTo(19, -11);
      ctx.lineTo(24, -13);
      ctx.moveTo(19, -11);
      ctx.lineTo(24, -9);
    });
  }

  ctx.restore();

  // 👑 相撲連勝霸主專屬發光金冠！
  if (b.isChampion && !isDigging && !isTossed) {
    const cy = b.y - 26 * scale + Math.sin(timeSec * 4 + b.phase) * 1.8;
    ctx.save();
    ctx.translate(b.x, cy);
    glowStroke(ctx, '#ffe866', '#ff9d00', 1.7, 10, () => {
      ctx.moveTo(-7, 2);
      ctx.lineTo(-8, -5);
      ctx.lineTo(-3, -1);
      ctx.lineTo(0, -7);
      ctx.lineTo(3, -1);
      ctx.lineTo(8, -5);
      ctx.lineTo(7, 2);
      ctx.closePath();
    });
    ctx.restore();
  }
}
