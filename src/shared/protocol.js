// Beetle Terrarium 跨裝置通訊協議與房號工具

export const MSG_TYPE = {
  FEED: 'feed',       // 投入果凍或樹液 ({ count, angleDeg, jellyType })
  BRUSH: 'brush',     // 逗蟲毛刷撥弄 ({ xNorm, yNorm, active })
  TORCH: 'torch',     // 誘蟲手電筒 ({ on, xNorm, yNorm })
  MIST: 'mist',       // 腐植土保濕噴霧 ({ xNorm, strength })
  KNOCK: 'knock',     // 敲擊樹幹／搖手機：震醒鑽土甲蟲或號召／助威相撲 ({ strength })
  SUMO: 'sumo',       // 缸內回饋：觸發甲蟲相撲對決 ({ a, b, winner })
  EAT: 'eat',                     // 缸內回饋：甲蟲舔食果凍／樹液 ({ species, food })
  BURROW: 'burrow',               // 缸內回饋：甲蟲鑽土或破土而出 ({ species, action })
  METAMORPHOSIS: 'metamorphosis', // 缸內回饋：幼蟲化蛹與羽化破土成蟲 ({ stage, species, lengthMm })
};

const ROOM_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function sanitizeRoomCode(raw) {
  if (!raw) return '';
  return String(raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function generateRoomCode(len = 4) {
  let out = '';
  for (let i = 0; i < len; i++) {
    out += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return out;
}

export function getOrCreateRoomCode(role) {
  const params = new URLSearchParams(window.location.search);
  const fromUrl = sanitizeRoomCode(params.get('room'));
  if (fromUrl) {
    try { sessionStorage.setItem('beetle-room', fromUrl); } catch {}
    return fromUrl;
  }

  if (role === 'tank') {
    let saved = '';
    try { saved = sanitizeRoomCode(sessionStorage.getItem('beetle-room')); } catch {}
    const code = saved || generateRoomCode(4);
    try {
      sessionStorage.setItem('beetle-room', code);
      const url = new URL(window.location.href);
      url.searchParams.set('room', code);
      window.history.replaceState({}, '', url.toString());
    } catch {}
    return code;
  }

  return '';
}

export function tankPeerId(room) {
  return `beetle-v1-${sanitizeRoomCode(room)}`;
}
