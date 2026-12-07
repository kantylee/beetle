// Beetle Terrarium 共用常數、甲蟲果凍食譜與色盤設定

export const BEETLE_CONFIG = {
  refWidth: 640,
  refHeight: 480,
  miniWidth: 320,
  miniHeight: 240,
  roofY: 22,
  substrateHeight: 90, // 深層發酵腐植土高度（容納甲蟲幼蟲成長、築蛹室與鑽土藏身！）
};

export const LIFECYCLE_CONFIG = {
  larvaDurationSec: 120,     // 幼蟲期 2 分鐘後進入變態過程
  starterStaggerSec: 1.5,    // 開場多隻幼蟲錯峰 1.5 秒接力變態
  metaDurationSec: 15,       // 變態演出約 15 秒（築蛹室 4s → 化蛹顯角 8s → 破土羽化 3s）
  cellEndRatio: 4 / 15,
  pupaEndRatio: 12 / 15,
  eclosionGlowSec: 4.5,
  mistCareGain: 0.22,
  mistCareCooldownSec: 2.5,
  humidCareRate: 0.004,      // 高濕度環境下每秒自然累積細微保濕照護度
  jellyCareGain: 0.05,
  maxVisualBonus: 0.10,      // 保濕照護最高提供 +10% 視覺體型加成
};

export const GLOW_PALETTE = {
  bgForestTop: '#040a07',
  bgForestBot: '#09160f',
  bgMossTop: '#070f0a',
  bgMossBot: '#111d14',
  bgDayTop: '#0d1812',
  bgDayBot: '#18291d',

  barkCore: '#cfa06e',
  barkGlow: '#6e451d',
  mossCore: '#5eff96',
  mossGlow: '#178a42',
  soilCore: '#a87c52',
  soilGlow: '#4d331a',
  sapCore: '#ffbf47',
  sapGlow: '#b86200',
  sparkCore: '#fff399',
  sparkGlow: '#ff9500',

  // 12 種世界名甲蟲專屬流光色盤
  hercules:    { core: '#ffe26a', glow: '#d49b00', accent: '#c9d6e0', horn: '#d6e2ec' },
  palawan:     { core: '#9ad8ff', glow: '#2b6cb0', accent: '#ffffff', horn: '#c4e6ff' },
  sumatra:     { core: '#c6b8ff', glow: '#5b3cc4', accent: '#ffd699', horn: '#e2d8ff' },
  titan:       { core: '#ff8a5c', glow: '#b83b14', accent: '#ffd08a', horn: '#ffb88c' },
  macrodontia: { core: '#ffc857', glow: '#b86b00', accent: '#ff6b4a', horn: '#ffe8a3' },
  caucasus:    { core: '#4effb2', glow: '#0f9960', accent: '#b8ffe0', horn: '#80ffd0' },
  kabuto:      { core: '#ff9955', glow: '#a83c10', accent: '#ffd599', horn: '#ffbb80' },
  megasoma:    { core: '#f0cf7d', glow: '#997524', accent: '#fff0bd', horn: '#ffe49e' },
  giraffe:     { core: '#80e5ff', glow: '#1478a8', accent: '#d6f7ff', horn: '#b3f0ff' },
  allotopus:   { core: '#ffe854', glow: '#e0a800', accent: '#fff9cc', horn: '#fff28c' },
  rainbow:     { core: '#72ff9e', glow: '#a84dff', accent: '#ff70d9', horn: '#ffe073' },
  goliath:     { core: '#ff5c7a', glow: '#9e1c3a', accent: '#f5faff', horn: '#ffffff' },
};

// 5 款真實甲蟲專屬果凍與天然樹液
export const JELLY_TYPES = {
  brown_sugar: {
    id: 'brown_sugar',
    name: '黑糖果凍',
    shortName: '黑糖凍',
    icon: '🍯',
    core: '#ffbe55',
    glow: '#b85c00',
    hex: 0xffbe55,
    emissive: 0x6b3300,
    size: 5.5,
    isSap: false,
    boostFight: false,
    favorites: ['hercules', 'kabuto', 'megasoma', 'palawan', 'sumatra'],
  },
  banana: {
    id: 'banana',
    name: '香蕉乳酸凍',
    shortName: '香蕉凍',
    icon: '🍌',
    core: '#fff078',
    glow: '#d4a800',
    hex: 0xfff078,
    emissive: 0x7a6200,
    size: 5.5,
    isSap: false,
    boostFight: false,
    favorites: ['megasoma', 'kabuto', 'titan', 'allotopus'],
  },
  apple: {
    id: 'apple',
    name: '蘋果樹液凍',
    shortName: '蘋果凍',
    icon: '🍎',
    core: '#ff6e84',
    glow: '#c91c42',
    hex: 0xff6e84,
    emissive: 0x730c22,
    size: 5.5,
    isSap: false,
    boostFight: false,
    favorites: ['goliath', 'rainbow', 'macrodontia', 'giraffe'],
  },
  nectar: {
    id: 'nectar',
    name: '高蛋白花蜜凍',
    shortName: '花蜜凍',
    icon: '🫐',
    core: '#b88aff',
    glow: '#6b32d4',
    hex: 0xb88aff,
    emissive: 0x3b1480,
    size: 5.5,
    isSap: false,
    boostFight: true, // 吃完精力爆棚，主動尋找對手相撲角力！
    favorites: ['palawan', 'sumatra', 'caucasus', 'hercules', 'macrodontia'],
  },
  oak_sap: {
    id: 'oak_sap',
    name: '橡樹琥珀樹液',
    shortName: '橡樹液',
    icon: '🪵',
    core: '#ffaa33',
    glow: '#c45e00',
    hex: 0xffaa33,
    emissive: 0x7a3400,
    size: 4.2,
    isSap: true, // 滴落後會黏附樹幹並緩慢流淌！
    boostFight: false,
    favorites: ['titan', 'macrodontia', 'giraffe', 'allotopus', 'kabuto'],
  },
};

export const JELLY_TYPE_ORDER = ['brown_sugar', 'banana', 'apple', 'nectar', 'oak_sap'];

export const JAR_CONFIG = {
  particleCount: 110,
  pourAngleDeg: 30,
  maxTiltDeg: 105,
  sendIntervalMs: 120,
};
