// 12 種世界經典巨型甲蟲原創發光線稿繪製引擎：
// 巴拉望巨扁鍬、蘇門答臘巨扁鍬、泰坦天牛、長牙鹿角天牛、長戟大兜蟲、高卡薩斯南洋大兜、
// 獨角仙、毛象大兜蟲、長頸鹿鋸鍬、黃金鬼鍬形蟲（高濕透亮金光）、彩虹鍬形蟲（虹彩漸變）、大王花金龜（展翅低飛）

import { GLOW_PALETTE } from '../shared/config.js';
import { glowCircle, glowDot, glowLine, glowStroke } from './glow-draw.js';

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

export function drawBeetle(ctx, b, timeSec, humidity = 68) {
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

  const scale = sp.size;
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
  const digProg = isDigging ? Math.max(0, Math.min(1, 1 - (b.digTimer || 0) / 0.65)) : 0;
  const rearUp = isDigging ? 0.55 : (b.rearTimer > 0 ? -0.32 : (isSumo ? -0.14 : 0));
  const walkCycle = (b.moving || isDigging || isTossed) ? timeSec * (isDigging || isTossed ? 24 : 14) + b.phase : b.phase;
  const jawOpen = isSumo
    ? 0.24 + Math.abs(Math.sin(timeSec * 16 + b.phase)) * 0.26
    : (b.rearTimer > 0 ? 0.34 : 0.06);

  ctx.save();
  ctx.translate(b.x, b.y + (isFlying ? Math.sin(timeSec * 22 + b.phase) * 2.5 : 0) + digProg * 14);
  if (isTossed) {
    ctx.rotate(b.spinAngle || 0);
  } else {
    ctx.rotate((b.surfaceAngle || 0) + (b.facing * rearUp));
  }
  ctx.scale(b.facing * scale * (1 - digProg * 0.2), scale * (1 - digProg * 0.2));

  // ---------- 1. 六隻帶鉤跗節足（交替步態！） ----------
  const legColor = sp.id === 'goliath' ? '#e8f4ff' : core;
  const legs = [
    { bx: -11, dx: -16, phase: 0 },
    { bx: -1,  dx: -2,  phase: Math.PI },
    { bx: 9,   dx: 15,  phase: 0.5 },
  ];
  for (const lg of legs) {
    const step = b.moving ? Math.sin(walkCycle + lg.phase) * 3.8 : 0;
    const lift = b.moving ? Math.max(0, -Math.cos(walkCycle + lg.phase)) * 3.0 : 0;
    const frontLift = (lg.bx > 5 && b.rearTimer > 0) ? -9 : 0;
    glowStroke(ctx, legColor, glow, 1.5, 6, () => {
      ctx.moveTo(lg.bx, -8);
      ctx.lineTo(lg.dx + step * 0.5, -4 + frontLift * 0.6 - lift);
      ctx.lineTo(lg.dx + step + (lg.bx > 0 ? 3 : -3), 2 + frontLift - lift * 0.6);
    });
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
