// 甲蟲群體生態 AI：
// - 上下層有機聯通攀爬：腐植土地面 ↔ 主相撲橫幹 ↔ 上層橡樹分枝 ↔ 右側青苔斜坡
// - 鮮明晝夜反應：☀️ 晨光白天時夜行巨甲蟲主動爬回地面鑽土藏身睡覺（冒 z），🌙 深夜切換立刻集體破土而出巡邏角力！
// - 強烈手電筒趨光反應：🔦 開啟手電筒時，地面與樹幹甲蟲即時朝光斑靠攏、土裡甲蟲被光喚醒、大王花金龜飛向光圈！
// - ⚔️ 甲蟲友好相撲 ＋ 🪥 逗蟲毛刷撥弄反應

import { BEETLE_CONFIG, LIFECYCLE_CONFIG } from '../shared/config.js';
import { computeMatrixForce } from '../shared/species-matrix.js';
import { BEETLE_SPECIES, BEETLE_SPECIES_MAP, drawBeetle, getLarvaInfo } from './species.js';

const BEETLE_MATRIX = {
  palawan: { palawan: 0.35, sumatra: 0.35, hercules: 0.35, caucasus: 0.35, goliath: -0.2 },
  sumatra: { palawan: 0.35, sumatra: 0.35, hercules: 0.3, caucasus: 0.3 },
  hercules: { palawan: 0.35, caucasus: 0.35, hercules: 0.25 },
  caucasus: { hercules: 0.35, palawan: 0.35, caucasus: 0.25 },
  titan: { '*': -0.45 },
  macrodontia: { '*': -0.4 },
  goliath: { palawan: -0.55, sumatra: -0.55, hercules: -0.5, caucasus: -0.5 },
};

export class BeetleColony {
  constructor(habitat, jellySystem, callbacks = {}) {
    this.habitat = habitat;
    this.jellies = jellySystem;
    this.onSumo = callbacks.onSumo || (() => {});
    this.onEat = callbacks.onEat || (() => {});
    this.onBurrow = callbacks.onBurrow || (() => {});
    this.onHiss = callbacks.onHiss || (() => {});
    this.onBuzz = callbacks.onBuzz || (() => {});
    this.onClash = callbacks.onClash || (() => {});
    this.onPupate = callbacks.onPupate || (() => {});
    this.onMetamorphosis = callbacks.onMetamorphosis || (() => {});

    this.beetles = [];
    this.totalEaten = 0;
    this.sumoCount = 0;
    this.maxBeetles = 10;

    // 首發陣容全數從地下幼蟲階段開始培育，滿 2 分鐘陸續變態羽化成巨甲蟲！
    const starters = ['palawan', 'sumatra', 'titan', 'macrodontia', 'hercules', 'allotopus', 'goliath'];
    starters.forEach((id, i) => {
      this._spawnById(id, true, {
        slotIndex: i,
        slotTotal: starters.length,
        staggerSec: i * LIFECYCLE_CONFIG.starterStaggerSec,
        depthRatio: 0.30 + (i % 3) * 0.20 + Math.random() * 0.08,
      });
    });
  }

  _depthToY(depthRatio) {
    const clamped = Math.max(0.18, Math.min(0.84, depthRatio));
    return this.habitat.groundY + 14 + clamped * (BEETLE_CONFIG.substrateHeight - 28);
  }

  _computeProjectedLengthMm(b) {
    const [mmMin, mmMax] = b.species.mmRange || [80, 100];
    const maxBonus = (mmMax - mmMin) * 0.55 + 4;
    return Number((b.baseLengthMm + b.careScore * maxBonus).toFixed(1));
  }

  _spawnById(speciesId, initial = false, opts = {}) {
    const sp = BEETLE_SPECIES_MAP[speciesId] || BEETLE_SPECIES[0];
    const hab = this.habitat;
    const minX = 58;
    const maxX = Math.max(120, hab.w - 58);
    let spawnX;
    if (opts.slotIndex !== undefined && opts.slotTotal > 0) {
      const span = maxX - minX;
      const baseX = minX + ((opts.slotIndex + 0.5) / opts.slotTotal) * span;
      spawnX = Math.max(minX, Math.min(maxX, baseX + (Math.random() - 0.5) * 36));
    } else {
      spawnX = minX + Math.random() * (maxX - minX);
    }
    const depthRatio = opts.depthRatio ?? (0.28 + Math.random() * 0.48);
    const spawnY = this._depthToY(depthRatio);

    const [mmMin, mmMax] = sp.mmRange || [80, 100];
    const baseLengthMm = Number((mmMin + Math.random() * (mmMax - mmMin) * 0.65).toFixed(1));

    const b = {
      id: `${speciesId}-${Math.random().toString(36).slice(2, 7)}`,
      species: sp,
      baseLengthMm,
      lengthMm: baseLengthMm,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      surfaceAngle: 0,
      phase: Math.random() * Math.PI * 2,

      // 'larva' | 'pupa' | 'log' | 'ground' | 'sumo' | 'digging' | 'burrow' | 'fly' | 'tossed'
      mode: 'larva',
      logIdx: -1,
      logU: 0.5,
      targetLogU: 0.5,
      targetX: spawnX,
      moving: false,
      wantBurrow: false,
      digTimer: 0,

      // 幼蟲期與變態期生命週期狀態
      larvaAge: 0,
      larvaDuration: LIFECYCLE_CONFIG.larvaDurationSec + (opts.staggerSec || 0),
      metaAge: 0,
      metaDuration: LIFECYCLE_CONFIG.metaDurationSec,
      pupaPhase: null,
      chamberY: spawnY,
      depthRatio,
      larvaTargetX: spawnX,
      larvaTargetDepth: depthRatio,
      larvaMoveTimer: 1.5 + Math.random() * 2.5,
      careScore: 0,
      careMistCooldown: 0,
      isRecordGiant: false,
      sizeBonusScale: 1,
      powerBonus: 0,
      eclosionGlow: 0,
      wiggleTimer: 0,
      _sizeFinalized: false,
      _pupaShedDone: false,
      _emergeBurstDone: false,

      flyTarget: null,
      spin: 0,
      spinAngle: 0,

      sumoPartner: null,
      sumoTimer: 0,
      sumoPush: 0,
      sumoWins: 0,
      isChampion: false,
      sumoCooldown: 3 + Math.random() * 4,
      fightBoost: 0,

      burrowTimer: 0,
      burrowCooldown: 6 + Math.random() * 8,

      rearTimer: 0,
      eatCooldown: 0,
      stateTimer: 2 + Math.random() * 4,
    };

    this.beetles.push(b);
    return b;
  }

  addSpecies(speciesId) {
    if (this.beetles.length >= this.maxBeetles) {
      return { ok: false, reason: `甲蟲缸已達上限（最多 ${this.maxBeetles} 隻）` };
    }
    const b = this._spawnById(speciesId, false, { staggerSec: 0 });
    return { ok: true, beetle: b };
  }

  removeSpecies(speciesId) {
    for (let i = this.beetles.length - 1; i >= 0; i--) {
      if (this.beetles[i].species.id === speciesId) {
        const rem = this.beetles[i];
        if (rem.sumoPartner) {
          rem.sumoPartner.sumoPartner = null;
          rem.sumoPartner.mode = rem.sumoPartner.logIdx >= 0 ? 'log' : 'ground';
        }
        this.beetles.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  getSpeciesCounts() {
    const counts = {};
    for (const b of this.beetles) {
      counts[b.species.id] = (counts[b.species.id] || 0) + 1;
    }
    return counts;
  }

  applyPreset(speciesIds) {
    const list = speciesIds.slice(0, this.maxBeetles);
    this.beetles = [];
    list.forEach((id, i) => {
      this._spawnById(id, true, {
        slotIndex: i,
        slotTotal: list.length,
        staggerSec: i * LIFECYCLE_CONFIG.starterStaggerSec,
        depthRatio: 0.30 + (i % 3) * 0.20 + Math.random() * 0.08,
      });
    });
  }

  // 💦 保濕噴霧滋潤腐植土，給成長中的幼蟲營養與羽化體型加成！
  onMist(xNorm = 0.5, strength = 1.0) {
    let nourished = 0;
    for (const b of this.beetles) {
      if (b.mode !== 'larva') continue;
      if (b.careMistCooldown <= 0) {
        b.careScore = Math.min(1, b.careScore + LIFECYCLE_CONFIG.mistCareGain * strength);
        b.careMistCooldown = LIFECYCLE_CONFIG.mistCareCooldownSec;
        b.lengthMm = this._computeProjectedLengthMm(b);
        b.wiggleTimer = 0.9;
        this.habitat.spawnFloatingIcon(b.x, b.y - 12, '💧', '#8ef5ff');
        nourished++;
      }
    }
    return nourished;
  }

  // 🪵 敲木震動讓地底幼蟲微微蠕動回應
  onKnockHumus() {
    let nudged = 0;
    for (const b of this.beetles) {
      if (b.mode === 'larva' || b.mode === 'pupa') {
        b.wiggleTimer = 1.0;
        if (b.mode === 'larva') {
          this.habitat.spawnSoilPuff(b.x, this.habitat.groundY);
        }
        nudged++;
      }
    }
    return nudged;
  }

  // ☀️/🌙 日夜切換時的即時鮮明反應！
  onDayNightChange(isDay) {
    if (isDay) {
      // 白天：大王花金龜愛曬太陽繼續活動，其餘夜行兜鍬天牛主動下樹鑽進腐植土躲光睡覺！
      for (const b of this.beetles) {
        if (b.mode === 'larva' || b.mode === 'pupa' || b.mode === 'burrow' || b.mode === 'digging') continue;
        const diurnal = b.species.id === 'goliath';
        if (diurnal) {
          b.wantBurrow = false;
          continue;
        }
        // 停止相撲，準備鑽土休息
        if (b.mode === 'sumo' && b.sumoPartner) {
          b.sumoPartner.sumoPartner = null;
          b.sumoPartner.mode = b.sumoPartner.logIdx >= 0 ? 'log' : 'ground';
          b.sumoPartner = null;
          b.mode = b.logIdx >= 0 ? 'log' : 'ground';
        }
        b.wantBurrow = true;
        b.burrowCooldown = 0;
        b.stateTimer = 0.15;
        if (b.mode === 'log') {
          // 立刻快步朝向連通地面的樹幹端點爬下去！
          b.targetLogU = b.logIdx === 2 ? 0.94 : 0.06;
        } else if (b.mode === 'ground') {
          // 地面甲蟲 0.15~0.55 秒內直接低頭開挖鑽進腐植土！
          b.targetX = b.x;
          b.stateTimer = 0.15 + Math.random() * 0.4;
        }
      }
    } else {
      // 深夜：全體鑽土中的夜行巨甲蟲立刻集體破土而出、元氣滿滿巡邏上樹！
      for (const b of this.beetles) {
        if (b.mode === 'larva' || b.mode === 'pupa') continue;
        b.wantBurrow = false;
      }
      this.wakeBurrowed(this.beetles.length, '🌙');
    }
  }

  _beginDigging(b) {
    b.mode = 'digging';
    b.digTimer = 0.65;
    b.moving = true;
    this.habitat.spawnSoilPuff(b.x, this.habitat.groundY);
  }

  // 喚醒鑽土中的甲蟲（破土而出＋泥屑飛濺！）
  wakeBurrowed(limit = 3, icon = '✨') {
    let woken = 0;
    for (const b of this.beetles) {
      if ((b.mode === 'burrow' || b.mode === 'digging') && woken < limit) {
        b.mode = 'ground';
        b.wantBurrow = false;
        b.y = this.habitat.groundY - 1;
        b.burrowCooldown = 14 + Math.random() * 10;
        b.rearTimer = 1.0;
        b.targetX = Math.max(45, Math.min(this.habitat.w - 45, b.x + (Math.random() - 0.5) * 140));
        this.habitat.spawnSoilPuff(b.x, this.habitat.groundY);
        this.habitat.spawnFloatingIcon(b.x, b.y - 26, icon, b.species.palette.core);
        this.onBurrow({ species: b.species.name, action: '破土而出！' });
        woken++;
      }
    }
  }

  // 🔦 手電筒開啟／移動時，立刻觸發趨光反應！
  onTorchUpdated() {
    if (!this.habitat.torch.on) return;
    this.wakeBurrowed(3, '🔦');
    // 若有大王花金龜，被強光吸引立刻展翅飛向光束！
    for (const b of this.beetles) {
      if (b.mode === 'larva' || b.mode === 'pupa') continue;
      if (b.species.canFly && b.mode !== 'fly' && Math.random() < 0.6) {
        this._launchGoliathFlight(b);
      }
    }
  }

  // 🪥 逗蟲毛刷撥弄互動
  handleBrush(x, y, active) {
    this.habitat.setBrush(x, y, active);
    if (!active) return false;

    let hit = null;
    let bestD = 44;
    for (const b of this.beetles) {
      if (b.mode === 'fly') continue;
      const cy = (b.mode === 'larva' || b.mode === 'pupa') ? b.y : b.y - 10;
      const d = Math.hypot(b.x - x, cy - y);
      if (d < bestD) { bestD = d; hit = b; }
    }
    if (!hit) return false;

    if (hit.mode === 'larva') {
      hit.wiggleTimer = 1.0;
      const pushDir = hit.x >= x ? 1 : -1;
      hit.larvaTargetX = Math.max(48, Math.min(this.habitat.w - 48, hit.x + pushDir * 24));
      this.habitat.spawnSoilPuff(hit.x, this.habitat.groundY);
      return true;
    }

    if (hit.mode === 'pupa') {
      hit.wiggleTimer = 0.6;
      this.habitat.spawnMetamorphosisSparks(hit.x, hit.chamberY ?? hit.y, '#ffe49e', '#d49a2a', 2);
      return true;
    }

    if (hit.mode === 'burrow') {
      hit.mode = 'ground';
      hit.wantBurrow = false;
      hit.y = this.habitat.groundY - 1;
      hit.burrowCooldown = 15;
      hit.rearTimer = 1.2;
      this.habitat.spawnSoilPuff(hit.x, this.habitat.groundY);
      this.onBurrow({ species: hit.species.name, action: '被毛刷逗出腐植土了！' });
      return true;
    }

    hit.rearTimer = 1.1;
    hit.fightBoost = Math.max(hit.fightBoost, 6.0);
    if (hit.species.hisses) this.onHiss();

    const pushDir = hit.x >= x ? 1 : -1;
    hit.facing = pushDir;
    if (hit.mode === 'log') {
      hit.targetLogU = Math.max(0.1, Math.min(0.9, hit.logU + pushDir * 0.22));
    } else if (hit.mode === 'ground') {
      hit.targetX = Math.max(40, Math.min(this.habitat.w - 40, hit.x + pushDir * 85));
    }
    return true;
  }

  _refreshChampion() {
    let best = null;
    for (const b of this.beetles) {
      b.isChampion = false;
      if (b.sumoWins > 0 && (!best || b.sumoWins > best.sumoWins)) best = b;
    }
    if (best) best.isChampion = true;
  }

  hasActiveSumo() {
    return this.beetles.some((b) => b.mode === 'sumo');
  }

  // 觀眾點擊或搖晃手機替相撲甲蟲助威！
  cheerSumo(x = null) {
    const fighters = this.beetles.filter((b) => b.mode === 'sumo');
    if (fighters.length === 0) return false;
    let target = fighters[0];
    if (x !== null && x !== undefined) {
      let bestD = Infinity;
      for (const f of fighters) {
        const d = Math.abs(f.x - x);
        if (d < bestD) { bestD = d; target = f; }
      }
    } else {
      target = fighters[Math.floor(Math.random() * fighters.length)];
    }
    const partner = target.sumoPartner;
    target.fightBoost = Math.max(target.fightBoost, 8);
    if (partner) {
      // 朝對手方向大力推進！
      const pushDir = target.id < partner.id ? 1 : -1;
      const leader = target.id < partner.id ? target : partner;
      leader.sumoPush = Math.max(-42, Math.min(42, (leader.sumoPush || 0) + pushDir * 11));
      this.habitat.spawnClashSparks((target.x + partner.x) * 0.5, (target.y + partner.y) * 0.5 - 12, 8);
    }
    this.habitat.spawnFloatingIcon(target.x, target.y - 34, '🔥', '#ff9e44');
    this.onClash();
    return true;
  }

  pickBeetleAt(x, y, maxDist = 42) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.beetles) {
      const cy = (b.mode === 'larva' || b.mode === 'pupa')
        ? b.y
        : (b.mode === 'burrow' ? b.y - 4 : b.y - 12);
      const d = Math.hypot(b.x - x, cy - y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  getBeetleStatus(b) {
    if (b.mode === 'larva') {
      const info = getLarvaInfo(b);
      if (info.isPrepupa) return '前蛹準備築蛹室中';
      if (info.instar === 3) return '三齡巨幼蟲腐植土大口進食中';
      if (info.instar === 2) return '二齡幼蟲穩健成長中';
      return '初齡幼蟲土中萌芽中';
    }
    if (b.mode === 'pupa') {
      if (b.pupaPhase === 'cell') return '正在壓實構築橢圓蛹室';
      if (b.pupaPhase === 'pupa') return '蛹室羽化變態中（漸顯巨角）';
      return '破蛹掀開土層羽化而出！';
    }
    if (b.mode === 'sumo') return '樹幹相撲角力中';
    if (b.mode === 'burrow') return '腐植土熟睡中';
    if (b.mode === 'digging') return '低頭刨土藏身中';
    if (b.mode === 'fly') return '展翅嗡嗡低飛中';
    if (b.mode === 'tossed') return '被撬飛翻滾中！';
    if ((b.eclosionGlow || 0) > 0.5) return '剛羽化破土！甲殼閃耀固化中';
    if (b.eatCooldown > 0.4) return '大口舔食果凍中';
    if (this.habitat.torch.on) return '被手電筒吸引聚集';
    return b.mode === 'log' ? '樹幹霸氣巡邏中' : '腐植土表層探索中';
  }

  // 一鍵號召「樹幹相撲賽」
  triggerSumoShowdown() {
    this.wakeBurrowed(2, '⚔️');
    const candidates = this.beetles.filter(
      (b) => b.mode !== 'larva' && b.mode !== 'pupa' && b.mode !== 'sumo' && b.mode !== 'fly' && b.mode !== 'tossed' && b.species.id !== 'goliath'
    );
    if (candidates.length < 2) return false;
    const a = candidates[0];
    const b = candidates[1];
    a.mode = 'log'; a.logIdx = 0; a.logU = 0.42; a.targetLogU = 0.48; a.facing = 1; a.wantBurrow = false;
    b.mode = 'log'; b.logIdx = 0; b.logU = 0.58; b.targetLogU = 0.52; b.facing = -1; b.wantBurrow = false;
    const pta = this.habitat.getLogPoint(0, a.logU);
    const ptb = this.habitat.getLogPoint(0, b.logU);
    a.x = pta.x; a.y = pta.y; a.surfaceAngle = pta.angle;
    b.x = ptb.x; b.y = ptb.y; b.surfaceAngle = ptb.angle;
    a.sumoCooldown = 0;
    b.sumoCooldown = 0;
    a.fightBoost = 10;
    b.fightBoost = 10;
    this._startSumo(a, b);
    return true;
  }

  _startSumo(a, b) {
    a.mode = 'sumo';
    b.mode = 'sumo';
    a.sumoPartner = b;
    b.sumoPartner = a;
    a.sumoTimer = 3.0;
    b.sumoTimer = 3.0;
    a.sumoPush = 0;
    b.sumoPush = 0;
    a.facing = b.x >= a.x ? 1 : -1;
    b.facing = -a.facing;
    this.sumoCount++;
    this.onClash();
    this.habitat.spawnClashSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 12, 12);
    this.habitat.spawnFloatingIcon((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 32, '⚔️', '#ffe566');
  }

  _finishSumo(a, b) {
    const pushBias = (a.sumoPush || 0) * 0.8;
    const scoreA = a.species.power + (a.powerBonus || 0) + Math.random() * 18 + (a.fightBoost > 0 ? 10 : 0) + pushBias;
    const scoreB = b.species.power + (b.powerBonus || 0) + Math.random() * 18 + (b.fightBoost > 0 ? 10 : 0) - pushBias;
    const winner = scoreA >= scoreB ? a : b;
    const loser = winner === a ? b : a;

    winner.sumoWins = (winner.sumoWins || 0) + 1;
    this._refreshChampion();
    winner.rearTimer = 1.8;
    this.habitat.spawnClashSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 12, 16);
    this.habitat.spawnFloatingIcon(winner.x, winner.y - 38, '👑', '#ffe566');
    this.onClash();
    this.onSumo({ a: a.species.name, b: b.species.name, winner: winner.species.name, wins: winner.sumoWins });

    const pushDir = loser.x >= winner.x ? 1 : -1;
    winner.sumoPartner = null;
    winner.sumoCooldown = 9 + Math.random() * 8;
    winner.mode = winner.logIdx >= 0 ? 'log' : 'ground';

    // 勝方把敗方霸氣「撬飛翻滾」落回鬆軟腐植土（無傷害、彈一下爬起來）！
    loser.sumoPartner = null;
    loser.sumoCooldown = 10 + Math.random() * 8;
    loser.mode = 'tossed';
    loser.logIdx = -1;
    loser.vx = pushDir * (105 + Math.random() * 45);
    loser.vy = -(135 + Math.random() * 45);
    loser.spin = pushDir * (7.5 + Math.random() * 3.5);
    loser.spinAngle = 0;
  }

  update(dt, timeSec) {
    const hab = this.habitat;

    for (const b of this.beetles) {
      if (b.rearTimer > 0) b.rearTimer = Math.max(0, b.rearTimer - dt);
      if (b.sumoCooldown > 0) b.sumoCooldown = Math.max(0, b.sumoCooldown - dt);
      if (b.burrowCooldown > 0) b.burrowCooldown = Math.max(0, b.burrowCooldown - dt);
      if (b.eatCooldown > 0) b.eatCooldown = Math.max(0, b.eatCooldown - dt);
      if (b.fightBoost > 0) b.fightBoost = Math.max(0, b.fightBoost - dt);
      if (b.eclosionGlow > 0) b.eclosionGlow = Math.max(0, b.eclosionGlow - dt);
      b.moving = false;

      if (b.mode === 'larva') {
        this._updateLarva(b, dt);
      } else if (b.mode === 'pupa') {
        this._updatePupa(b, dt);
      } else if (b.mode === 'sumo') {
        this._updateSumo(b, dt, timeSec);
      } else if (b.mode === 'tossed') {
        this._updateTossed(b, dt);
      } else if (b.mode === 'digging') {
        b.digTimer -= dt;
        b.moving = true;
        if (Math.random() < dt * 10) hab.spawnSoilPuff(b.x, hab.groundY);
        if (b.digTimer <= 0) {
          b.mode = 'burrow';
          b.y = hab.groundY + 2;
          b.burrowTimer = hab.isDay ? 22 : (6 + Math.random() * 5);
          b.burrowElapsed = 0;
          hab.spawnSoilPuff(b.x, hab.groundY);
          this.onBurrow({ species: b.species.name, action: '鑽進腐植土裡休息了' });
        }
      } else if (b.mode === 'burrow') {
        b.burrowTimer -= dt;
        b.burrowElapsed = (b.burrowElapsed || 0) + dt;
        // 在呼吸小土丘裡睡覺時持續冒出可愛的 z 符號！
        if (Math.random() < dt * (hab.isDay ? 0.55 : 0.35)) {
          hab.spawnFloatingIcon(b.x + 8, b.y - 20, 'z', '#e8f5c8');
        }
        // 夜間／手電筒照到附近／夜間果凍香氣飄來，立刻破土而出！（白天不會被舊果凍秒彈回地面）
        const torchNear = hab.torch.on && Math.abs(b.x - hab.torch.x) < 185;
        const aromaJelly = (!hab.isDay || b.burrowElapsed > 3.5)
          ? this.jellies.items.find((it) => Math.abs(it.x - b.x) < (hab.isDay ? 95 : 230) && (!hab.isDay || (it.age || 0) < 2.2))
          : null;
        if ((!hab.isDay && !b.wantBurrow && b.burrowTimer <= 0) || torchNear || aromaJelly) {
          b.mode = 'ground';
          b.wantBurrow = false;
          b.y = hab.groundY - 1;
          b.burrowCooldown = 14 + Math.random() * 10;
          b.rearTimer = 0.9;
          if (aromaJelly) b.targetX = aromaJelly.x;
          else if (torchNear) b.targetX = hab.torch.x;
          hab.spawnSoilPuff(b.x, hab.groundY);
          const wakeIcon = aromaJelly ? (aromaJelly.spec.icon || '🍯') : (torchNear ? '🔦' : '🌙');
          hab.spawnFloatingIcon(b.x, b.y - 28, wakeIcon, b.species.palette.core);
          this.onBurrow({ species: b.species.name, action: '破土鑽出來活動！' });
        }
      } else if (b.mode === 'fly') {
        this._updateFly(b, dt);
      } else if (b.mode === 'log') {
        this._updateLog(b, dt);
      } else {
        this._updateGround(b, dt);
      }

      if ((b.mode === 'log' || b.mode === 'ground') && b.eatCooldown <= 0) {
        this._tryEatNearby(b);
      }
    }

    // 夜間或有高蛋白鬥志加成時才自動開戰相撲（白天溫和休息）
    if (!hab.isDay) {
      this._checkSumoEncounters();
    }
  }

  _updateLarva(b, dt) {
    const hab = this.habitat;
    if (b.wiggleTimer > 0) b.wiggleTimer = Math.max(0, b.wiggleTimer - dt);
    if (b.careMistCooldown > 0) b.careMistCooldown = Math.max(0, b.careMistCooldown - dt);

    b.larvaAge += dt;

    if (hab.humidity >= 76 && b.careScore < 1) {
      b.careScore = Math.min(1, b.careScore + LIFECYCLE_CONFIG.humidCareRate * dt);
      b.lengthMm = this._computeProjectedLengthMm(b);
    }

    for (const it of this.jellies.items) {
      if (!it.settled || it.onLogIdx !== -1) continue;
      if (Math.abs(it.x - b.x) < 44) {
        if (!it._fedLarvae) it._fedLarvae = new Set();
        if (!it._fedLarvae.has(b.id)) {
          it._fedLarvae.add(b.id);
          b.careScore = Math.min(1, b.careScore + LIFECYCLE_CONFIG.jellyCareGain);
          b.lengthMm = this._computeProjectedLengthMm(b);
          b.wiggleTimer = Math.max(b.wiggleTimer, 0.55);
          hab.spawnFloatingIcon(b.x, b.y - 14, '✨', it.spec.core);
        }
      }
    }

    b.x = Math.max(44, Math.min(hab.w - 44, b.x));
    for (const other of this.beetles) {
      if (other === b || (other.mode !== 'larva' && other.mode !== 'pupa')) continue;
      const sepX = b.x - other.x;
      if (Math.abs(sepX) < 34 && Math.abs((b.depthRatio || 0.5) - (other.depthRatio || 0.5)) < 0.25) {
        const push = sepX >= 0 ? 1 : -1;
        b.x = Math.max(44, Math.min(hab.w - 44, b.x + push * 14 * dt));
      }
    }

    if (hab.torch.on && Math.abs(b.x - hab.torch.x) < 110 && hab.torch.y > hab.groundY - 60) {
      b.larvaTargetDepth = Math.min(0.82, Math.max(b.larvaTargetDepth, 0.72));
      const away = b.x >= hab.torch.x ? 1 : -1;
      b.larvaTargetX = Math.max(48, Math.min(hab.w - 48, b.x + away * 55));
    }

    const dx = b.larvaTargetX - b.x;
    const dd = b.larvaTargetDepth - b.depthRatio;
    if (Math.abs(dx) > 4 || Math.abs(dd) > 0.02) {
      const spd = 6.5;
      if (Math.abs(dx) > 4) {
        const dir = dx > 0 ? 1 : -1;
        b.x = Math.max(44, Math.min(hab.w - 44, b.x + dir * spd * dt));
        b.facing = dir;
      }
      if (Math.abs(dd) > 0.02) {
        b.depthRatio += Math.sign(dd) * Math.min(Math.abs(dd), 0.14 * dt);
      }
      b.moving = true;
    } else {
      b.larvaMoveTimer -= dt;
      if (b.larvaMoveTimer <= 0) {
        b.larvaMoveTimer = 2.4 + Math.random() * 3.5;
        b.larvaTargetX = Math.max(48, Math.min(hab.w - 48, b.x + (Math.random() - 0.5) * 90));
        b.larvaTargetDepth = 0.24 + Math.random() * 0.54;
      }
    }

    b.y = this._depthToY(b.depthRatio);

    const remaining = b.larvaDuration - b.larvaAge;
    if (remaining <= 10 && remaining > 0 && Math.random() < dt * 1.4) {
      hab.spawnMetamorphosisSparks(b.x, b.y, '#ffe49e', '#d49a2a', 1);
    }

    if (b.larvaAge >= b.larvaDuration) {
      b.mode = 'pupa';
      b.metaAge = 0;
      b.pupaPhase = 'cell';
      b.chamberY = b.y;
      b.moving = false;
      b._emergeBurstDone = false;
      b._pupaShedDone = false;
      hab.spawnSoilPuff(b.x, hab.groundY);
      hab.spawnFloatingIcon(b.x, b.y - 16, '🥚', '#ffe49e');
      this.onPupate({ species: b.species.name, speciesId: b.species.id });
    }
  }

  _updatePupa(b, dt) {
    const hab = this.habitat;
    if (b.wiggleTimer > 0) b.wiggleTimer = Math.max(0, b.wiggleTimer - dt);
    b.metaAge += dt;
    b.x = Math.max(44, Math.min(hab.w - 44, b.x));
    b.chamberY = this._depthToY(b.depthRatio);

    const p = Math.min(1, b.metaAge / b.metaDuration);
    if (p < LIFECYCLE_CONFIG.cellEndRatio) {
      b.pupaPhase = 'cell';
      b.y = b.chamberY;
      if (Math.random() < dt * 2.2) {
        hab.spawnSoilPuff(b.x, hab.groundY);
      }
    } else if (p < LIFECYCLE_CONFIG.pupaEndRatio) {
      b.pupaPhase = 'pupa';
      b.y = b.chamberY;
      if (!b._pupaShedDone) {
        b._pupaShedDone = true;
        hab.spawnMetamorphosisSparks(b.x, b.chamberY, '#ffe49e', '#d49a2a', 8);
      }
      if (Math.random() < dt * 1.8) {
        hab.spawnMetamorphosisSparks(b.x, b.chamberY, b.species.palette.core, b.species.palette.glow, 1);
      }
    } else {
      b.pupaPhase = 'emerging';
      if (!b._emergeBurstDone) {
        b._emergeBurstDone = true;
        if (!b._sizeFinalized) {
          b._sizeFinalized = true;
          b.lengthMm = this._computeProjectedLengthMm(b);
          const [, mmMax] = b.species.mmRange || [80, 100];
          b.isRecordGiant = b.lengthMm >= mmMax;
          b.sizeBonusScale = 1 + b.careScore * LIFECYCLE_CONFIG.maxVisualBonus;
          b.powerBonus = Math.round(b.careScore * 6);
        }
        hab.spawnMetamorphosisSparks(b.x, b.chamberY, b.species.palette.core, b.species.palette.glow, 12);
        hab.spawnSoilPuff(b.x, hab.groundY);
      }
      const subE = Math.min(1, (p - LIFECYCLE_CONFIG.pupaEndRatio) / (1 - LIFECYCLE_CONFIG.pupaEndRatio));
      const ease = 1 - Math.pow(1 - subE, 2);
      b.y = b.chamberY + (hab.groundY - 1 - b.chamberY) * ease;
      if (Math.random() < dt * 8) {
        hab.spawnSoilPuff(b.x, hab.groundY);
      }
    }

    if (b.metaAge >= b.metaDuration) {
      b.mode = 'ground';
      b.pupaPhase = null;
      b.y = hab.groundY - 1;
      b.surfaceAngle = 0;
      b.rearTimer = 1.6;
      b.eclosionGlow = LIFECYCLE_CONFIG.eclosionGlowSec;
      const diurnal = b.species.id === 'goliath';
      if (hab.isDay && !diurnal) {
        b.wantBurrow = true;
        b.burrowCooldown = 0;
        b.stateTimer = 2.4;
        b.targetX = b.x;
      } else {
        b.burrowCooldown = 18 + Math.random() * 10;
        b.stateTimer = 2 + Math.random() * 3;
        b.targetX = Math.max(48, Math.min(hab.w - 48, b.x + b.facing * (45 + Math.random() * 65)));
      }
      b.sumoCooldown = 5 + Math.random() * 4;
      hab.spawnSoilPuff(b.x, hab.groundY);
      hab.spawnMetamorphosisSparks(b.x, b.y - 10, b.species.palette.core, b.species.palette.glow, 18);
      hab.spawnFloatingIcon(b.x, b.y - 28, '✨', b.species.palette.core);
      this.onMetamorphosis({
        species: b.species.name,
        speciesId: b.species.id,
        lengthMm: b.lengthMm,
        isRecordGiant: b.isRecordGiant,
        careBonusMm: Number((b.lengthMm - b.baseLengthMm).toFixed(1)),
      });
    }
  }

  _updateTossed(b, dt) {
    const hab = this.habitat;
    b.vy += 420 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.spinAngle += b.spin * dt;
    if (b.x < 34) { b.x = 34; b.vx = Math.abs(b.vx) * 0.45; }
    if (b.x > hab.w - 34) { b.x = hab.w - 34; b.vx = -Math.abs(b.vx) * 0.45; }
    if (b.y >= hab.groundY - 1) {
      b.y = hab.groundY - 1;
      b.vx = 0;
      b.vy = 0;
      b.spin = 0;
      b.spinAngle = 0;
      b.surfaceAngle = 0;
      b.mode = 'ground';
      b.rearTimer = 0.4;
      b.targetX = Math.max(45, Math.min(hab.w - 45, b.x + (Math.random() - 0.5) * 140));
      hab.spawnSoilPuff(b.x, hab.groundY);
    }
  }

  _updateSumo(b, dt, timeSec) {
    const p = b.sumoPartner;
    if (!p || p.sumoPartner !== b) {
      b.mode = b.logIdx >= 0 ? 'log' : 'ground';
      return;
    }

    if (b.id < p.id) {
      b.sumoTimer -= dt;
      p.sumoTimer = b.sumoTimer;
      // 真實角力互相推拉（力量＋高蛋白加成＋毛象重甲穩定度）
      const powDiff = (b.species.power + (b.powerBonus || 0) + (b.fightBoost > 0 ? 8 : 0))
        - (p.species.power + (p.powerBonus || 0) + (p.fightBoost > 0 ? 8 : 0));
      const sway = Math.sin(timeSec * 5.2 + b.phase) * 12 + powDiff * 0.45;
      const damp = (b.species.id === 'megasoma' || p.species.id === 'megasoma') ? 0.55 : 1.0;
      b.sumoPush = Math.max(-42, Math.min(42, (b.sumoPush || 0) + sway * damp * dt));

      const shake = Math.sin(timeSec * 30) * 1.6;
      const midX = Math.max(90, Math.min(this.habitat.w - 90, (b.x + p.x) * 0.5 + b.sumoPush * dt * 2.2));
      const desiredGap = (b.species.size + p.species.size) * 25;
      const dir = p.x >= b.x ? 1 : -1;
      b.x += ((midX - dir * desiredGap * 0.5 + shake) - b.x) * Math.min(1, dt * 9);
      p.x += ((midX + dir * desiredGap * 0.5 - shake) - p.x) * Math.min(1, dt * 9);

      if (Math.random() < dt * 4.2) {
        this.habitat.spawnClashSparks(midX, (b.y + p.y) * 0.5 - 12, 5);
        this.onClash();
      }
      if (b.sumoTimer <= 0 || Math.abs(b.sumoPush) >= 40) {
        this._finishSumo(b, p);
      }
    }
  }

  _updateFly(b, dt) {
    const t = b.flyTarget;
    if (!t) { b.mode = 'ground'; return; }
    const dx = t.x - b.x;
    const dy = t.y - b.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) {
      b.x = t.x;
      b.y = t.y;
      b.vx = 0;
      b.vy = 0;
      if (t.logIdx >= 0) {
        b.mode = 'log';
        b.logIdx = t.logIdx;
        b.logU = t.u;
        b.targetLogU = t.u;
        b.surfaceAngle = t.angle;
      } else {
        b.mode = 'ground';
        b.logIdx = -1;
        b.surfaceAngle = 0;
        b.targetX = t.x;
      }
      b.flyTarget = null;
      b.stateTimer = 4 + Math.random() * 5;
      return;
    }
    const spd = 170;
    b.vx += ((dx / dist) * spd - b.vx) * Math.min(1, dt * 5.5);
    b.vy += ((dy / dist) * spd - b.vy) * Math.min(1, dt * 5.5);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.surfaceAngle = Math.max(-0.25, Math.min(0.25, b.vy / 240));
    if (Math.abs(b.vx) > 6) b.facing = b.vx > 0 ? 1 : -1;
  }

  _updateLog(b, dt) {
    const hab = this.habitat;
    const logFood = this.jellies.items.find((it) => it.settled && it.onLogIdx === b.logIdx);

    if (b.wantBurrow) {
      // 白天想鑽土的夜行甲蟲：快步沿樹幹爬往通往地面的端點！
      b.targetLogU = b.logIdx === 2 ? 0.94 : 0.06;
    } else if (logFood) {
      b.targetLogU = logFood.logU;
    } else if (hab.torch.on) {
      // 🔦 強趨光性：即時把目標設為該木幹上最接近手電筒光斑的點！
      const near = hab.findNearestLogPoint(hab.torch.x, hab.torch.y, 400);
      if (near && near.logIdx === b.logIdx) {
        b.targetLogU = near.u;
      }
    }

    const diff = b.targetLogU - b.logU;
    if (Math.abs(diff) > 0.012) {
      const dir = diff > 0 ? 1 : -1;
      const baseSpd = b.species.id === 'megasoma' ? 0.068 : 0.095;
      const spd = baseSpd * (b.wantBurrow ? 2.4 : (hab.isDay ? 0.55 : (hab.torch.on ? 1.25 : 1.0)));
      b.logU = Math.max(0.05, Math.min(0.95, b.logU + dir * spd * dt));
      b.facing = dir;
      b.moving = true;
    } else {
      // 到達與其他樹幹或地面的交界點時，自然上下跨層移動！
      if (b.logIdx === 1 && b.logU <= 0.10) {
        // 上層橡樹分枝左端 → 沿老橡樹主幹下爬至主相撲橫幹 (log 0)！
        b.logIdx = 0;
        b.logU = 0.24;
        b.targetLogU = b.wantBurrow ? 0.06 : (0.35 + Math.random() * 0.45);
      } else if (b.logIdx === 0 && b.logU <= 0.09) {
        // 主橫幹左端 → 直達腐植土地面！
        b.mode = 'ground';
        b.logIdx = -1;
        b.surfaceAngle = 0;
        b.x = hab.logs[0].p0.x + 12;
        b.y = hab.groundY - 1;
        b.targetX = b.wantBurrow ? b.x : (80 + Math.random() * (hab.w - 160));
        if (b.wantBurrow) b.stateTimer = 0.12;
        return;
      } else if (b.logIdx === 2 && b.logU >= 0.90) {
        // 右側斜坡朽木右端 → 直達腐植土地面！
        b.mode = 'ground';
        b.logIdx = -1;
        b.surfaceAngle = 0;
        b.x = hab.logs[2].p2.x - 14;
        b.y = hab.groundY - 1;
        b.targetX = b.wantBurrow ? b.x : (80 + Math.random() * (hab.w - 160));
        if (b.wantBurrow) b.stateTimer = 0.12;
        return;
      }

      b.stateTimer -= dt;
      // 巨型天牛停在樹幹上偶爾啃木頭掉木屑！
      if (b.species.group === 'longhorn' && !b.wantBurrow && Math.random() < dt * 0.35) {
        hab.spawnWoodChips(b.x + b.facing * 16, b.y - 6);
      }
      if (b.stateTimer <= 0 && !b.wantBurrow) {
        b.stateTimer = 2.2 + Math.random() * 3.8;
        if (b.species.canFly && Math.random() < (hab.torch.on ? 0.65 : 0.4)) {
          this._launchGoliathFlight(b);
          return;
        }
        // 在主橫幹靠近老橡樹主幹處，可往上爬去上層橡樹枝 (log 1)！
        if (b.logIdx === 0 && b.logU > 0.16 && b.logU < 0.34 && Math.random() < 0.4) {
          b.logIdx = 1;
          b.logU = 0.10;
          b.targetLogU = 0.35 + Math.random() * 0.5;
        } else if (b.logIdx === 0 && b.logU > 0.72 && Math.random() < 0.45) {
          // 主橫幹右端 → 切換到右側青苔斜坡 (log 2) 下地面
          b.logIdx = 2;
          b.logU = 0.10;
          b.targetLogU = 0.92;
        } else {
          b.targetLogU = 0.08 + Math.random() * 0.84;
        }
      }
    }

    const pt = hab.getLogPoint(b.logIdx, b.logU);
    b.x = pt.x;
    b.y = pt.y;
    b.surfaceAngle = pt.angle;
  }

  _updateGround(b, dt) {
    const hab = this.habitat;
    b.y = hab.groundY - 1;
    b.surfaceAngle = 0;

    const gFood = this.jellies.items.find((it) => it.settled && it.onLogIdx === -1);
    if (!b.wantBurrow) {
      if (gFood) {
        b.targetX = gFood.x;
      } else if (hab.torch.on) {
        // 🔦 強趨光性：直接朝向手電筒聚光點走去！
        b.targetX = Math.max(36, Math.min(hab.w - 36, hab.torch.x));
      }
    }

    const dx = b.targetX - b.x;
    let matrixPush = 0;
    if (!b.wantBurrow && !gFood) {
      const mf = computeMatrixForce(b.species.id, b.x, b.y, this.beetles, BEETLE_MATRIX, {
        rMin: 34,
        rMax: 135,
        strength: 12,
        getId: (o) => o.species.id,
        skip: (o) => o === b || o.mode !== 'ground',
      });
      matrixPush = mf.fx;
    }
    if (Math.abs(dx) > 10 || Math.abs(matrixPush) > 4) {
      const baseSpd = b.species.id === 'megasoma' ? 30 : 44;
      const spd = baseSpd * (b.wantBurrow ? 1.25 : (hab.isDay ? 0.55 : (hab.torch.on ? 1.3 : 1.0)));
      const dirVx = Math.abs(dx) > 10 ? Math.sign(dx) * spd : 0;
      const netVx = dirVx + matrixPush;
      b.x += netVx * dt;
      if (Math.abs(netVx) > 2) b.facing = netVx > 0 ? 1 : -1;
      b.moving = true;
    } else {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.stateTimer = 2.0 + Math.random() * 3.5;

        // 白天想躲光或夜間休息的甲蟲：低頭刨土鑽進底層腐植土！
        if (b.wantBurrow || (b.burrowCooldown <= 0 && !gFood && !hab.torch.on && Math.random() < (hab.isDay ? 0.8 : 0.16))) {
          this._beginDigging(b);
          return;
        }

        if (b.species.canFly && Math.random() < (hab.torch.on ? 0.65 : 0.45)) {
          this._launchGoliathFlight(b);
          return;
        }

        // 若靠近主橫木左端或右側斜坡右端，主動爬上樹幹探索！
        if (Math.abs(b.x - hab.logs[0].p0.x) < 75 && Math.random() < 0.65) {
          b.mode = 'log';
          b.logIdx = 0;
          b.logU = 0.08;
          b.targetLogU = 0.38 + Math.random() * 0.45;
          return;
        }
        if (Math.abs(b.x - hab.logs[2].p2.x) < 75 && Math.random() < 0.65) {
          b.mode = 'log';
          b.logIdx = 2;
          b.logU = 0.90;
          b.targetLogU = 0.12;
          return;
        }

        b.targetX = 40 + Math.random() * (hab.w - 80);
      }
    }
  }

  _launchGoliathFlight(b) {
    const hab = this.habitat;
    b.mode = 'fly';
    this.onBuzz();
    if (hab.torch.on) {
      const near = hab.findNearestLogPoint(hab.torch.x, hab.torch.y, 90);
      if (near) {
        b.flyTarget = { x: near.x, y: near.y, logIdx: near.logIdx, u: near.u, angle: near.angle };
      } else {
        b.flyTarget = { x: hab.torch.x, y: Math.min(hab.groundY - 2, hab.torch.y), logIdx: -1, u: 0, angle: 0 };
      }
      return;
    }
    if (Math.random() < 0.65) {
      const lIdx = Math.floor(Math.random() * hab.logs.length);
      const u = 0.18 + Math.random() * 0.64;
      const pt = hab.getLogPoint(lIdx, u);
      b.flyTarget = { x: pt.x, y: pt.y, logIdx: lIdx, u, angle: pt.angle };
    } else {
      b.flyTarget = { x: hab.jellyDish.x + (Math.random() - 0.5) * 32, y: hab.groundY - 1, logIdx: -1, u: 0, angle: 0 };
    }
  }

  _tryEatNearby(b) {
    for (const it of this.jellies.items) {
      if (!it.settled || it.bitesLeft <= 0) continue;
      if (Math.hypot(it.x - b.x, it.y - b.y) < 28 * b.species.size) {
        it.bitesLeft--;
        b.eatCooldown = 2.2;
        this.totalEaten++;
        const isFavorite = Array.isArray(it.spec.favorites) && it.spec.favorites.includes(b.species.id);
        if (it.spec.boostFight || b.species.id === 'palawan' || b.species.id === 'sumatra') {
          b.fightBoost = Math.max(b.fightBoost, it.spec.boostFight ? 14.0 : 5.0);
          if (it.spec.boostFight) b.rearTimer = 0.9;
        }
        this.habitat.spawnFloatingIcon(
          b.x,
          b.y - 28,
          isFavorite ? '💛' : (it.spec.icon || '🍯'),
          isFavorite ? '#ffe866' : it.spec.core
        );
        this.onEat({ species: b.species.name, food: it.spec.shortName, isFavorite });
        break;
      }
    }
  }

  _checkSumoEncounters() {
    for (let i = 0; i < this.beetles.length; i++) {
      const a = this.beetles[i];
      if ((a.mode !== 'log' && a.mode !== 'ground') || a.sumoCooldown > 0 || a.species.id === 'goliath') continue;
      for (let j = i + 1; j < this.beetles.length; j++) {
        const b = this.beetles[j];
        if (b.mode !== a.mode || b.logIdx !== a.logIdx || b.sumoCooldown > 0 || b.species.id === 'goliath') continue;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < (a.species.size + b.species.size) * 28) {
          this._startSumo(a, b);
          break;
        }
      }
    }
  }

  getStats() {
    const larvae = this.beetles.filter((b) => b.mode === 'larva').length;
    const pupae = this.beetles.filter((b) => b.mode === 'pupa').length;
    const burrowed = this.beetles.filter((b) => b.mode === 'burrow').length;
    const adults = this.beetles.length - larvae - pupae;
    let nextMetaSec = null;
    if (pupae > 0) {
      nextMetaSec = 0;
    } else if (larvae > 0) {
      let minRem = Infinity;
      for (const b of this.beetles) {
        if (b.mode === 'larva') {
          const rem = Math.max(0, (b.larvaDuration || LIFECYCLE_CONFIG.larvaDurationSec) - (b.larvaAge || 0));
          if (rem < minRem) minRem = rem;
        }
      }
      nextMetaSec = minRem < Infinity ? minRem : null;
    }
    return {
      beetles: this.beetles.length,
      adults,
      larvae,
      pupae,
      burrowed,
      nextMetaSec,
      jellyCount: this.jellies.items.length,
      totalEaten: this.totalEaten,
      sumoCount: this.sumoCount,
      tempC: this.habitat.tempC,
      humidity: this.habitat.humidity,
    };
  }

  draw(ctx, timeSec) {
    const hum = this.habitat.humidity;
    for (const b of this.beetles) {
      if (b.mode === 'larva' || (b.mode === 'pupa' && b.pupaPhase !== 'emerging')) {
        drawBeetle(ctx, b, timeSec, hum);
      }
    }
    for (const b of this.beetles) {
      if (b.mode === 'burrow') drawBeetle(ctx, b, timeSec, hum);
    }
    for (const b of this.beetles) {
      if (b.mode !== 'larva' && !(b.mode === 'pupa' && b.pupaPhase !== 'emerging') && b.mode !== 'burrow' && b.mode !== 'fly') {
        drawBeetle(ctx, b, timeSec, hum);
      }
    }
    for (const b of this.beetles) {
      if (b.mode === 'fly') drawBeetle(ctx, b, timeSec, hum);
    }
  }
}
