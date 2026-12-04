// 甲蟲群體生態 AI：
// - 沿著 3 根立體橡樹幹與腐植土表層穩健攀爬
// - ⚔️ 甲蟲友好相撲（Beetle Sumo）：兩隻巨甲蟲相遇亮角對峙 → 頂撞迸出微光火花 → 勝者頂退對手高舉前足炫耀！
// - 🕳️ 深層腐植土鑽土藏身（Burrowing）：白天或想休息時鑽進腐植土留下呼吸土丘，夜晚／手電筒／果凍香氣喚醒破土！
// - ✈️ 大王花金龜展翅低飛巡航（唯一會飛的巨型甲蟲！）
// - 🪥 逗蟲毛刷撥弄反應（泰坦／長牙天牛警戒嘶鳴、巨扁鍬／長戟舉前足亮巨顎！）

import { BEETLE_SPECIES, BEETLE_SPECIES_MAP, drawBeetle } from './species.js';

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

    this.beetles = [];
    this.totalEaten = 0;
    this.sumoCount = 0;
    this.maxBeetles = 10;

    // 首發霸氣陣容：包含巴拉望巨扁、蘇門答臘巨扁、泰坦天牛、長牙鹿角天牛＋長戟、黃金鬼、大王花金龜！
    const starters = ['palawan', 'sumatra', 'titan', 'macrodontia', 'hercules', 'allotopus', 'goliath'];
    for (const id of starters) {
      this._spawnById(id, true);
    }
  }

  _spawnById(speciesId, initial = false) {
    const sp = BEETLE_SPECIES_MAP[speciesId] || BEETLE_SPECIES[0];
    const onLog = Math.random() < 0.65;
    const logIdx = onLog ? Math.floor(Math.random() * this.habitat.logs.length) : -1;
    const logU = 0.16 + Math.random() * 0.68;
    const pt = onLog
      ? this.habitat.getLogPoint(logIdx, logU)
      : { x: 50 + Math.random() * (this.habitat.w - 100), y: this.habitat.groundY - 1, angle: 0 };

    const b = {
      id: `${speciesId}-${Math.random().toString(36).slice(2, 7)}`,
      species: sp,
      x: initial ? pt.x : this.habitat.w * (0.2 + Math.random() * 0.6),
      y: initial ? pt.y : this.habitat.groundY - 2,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      surfaceAngle: pt.angle || 0,
      phase: Math.random() * Math.PI * 2,

      // 'log' | 'ground' | 'sumo' | 'burrow' | 'fly'
      mode: initial ? (onLog ? 'log' : 'ground') : 'ground',
      logIdx,
      logU,
      targetLogU: logU,
      targetX: pt.x,
      moving: false,

      // 飛行目標（大王花金龜專屬）
      flyTarget: null,

      // 相撲角力狀態
      sumoPartner: null,
      sumoTimer: 0,
      sumoCooldown: 3 + Math.random() * 4,
      fightBoost: 0, // 吃了高蛋白花蜜凍後精力充沛！

      // 鑽土狀態
      burrowTimer: 0,
      burrowCooldown: 8 + Math.random() * 10,

      // 互動反應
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
    const b = this._spawnById(speciesId, false);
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
    this.beetles = [];
    for (const id of speciesIds.slice(0, this.maxBeetles)) {
      this._spawnById(id, true);
    }
  }

  // 喚醒所有鑽土中的甲蟲（例如切回深夜、投果凍、開手電筒）
  wakeBurrowed(limit = 3) {
    let woken = 0;
    for (const b of this.beetles) {
      if (b.mode === 'burrow' && woken < limit) {
        b.mode = 'ground';
        b.y = this.habitat.groundY - 1;
        b.burrowCooldown = 14 + Math.random() * 10;
        b.rearTimer = 0.8;
        this.habitat.spawnFloatingIcon(b.x, b.y - 24, '✨', b.species.palette.core);
        this.onBurrow({ species: b.species.name, action: '破土而出！' });
        woken++;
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
      const d = Math.hypot(b.x - x, (b.y - 10) - y);
      if (d < bestD) { bestD = d; hit = b; }
    }
    if (!hit) return false;

    // 若刷到藏在土裡的小土丘，直接把甲蟲逗出地面！
    if (hit.mode === 'burrow') {
      hit.mode = 'ground';
      hit.y = this.habitat.groundY - 1;
      hit.burrowCooldown = 15;
      hit.rearTimer = 1.2;
      this.onBurrow({ species: hit.species.name, action: '被毛刷逗出腐植土了！' });
      return true;
    }

    hit.rearTimer = 1.1;
    hit.fightBoost = Math.max(hit.fightBoost, 6.0);
    // 泰坦天牛與長牙鹿角天牛被撥弄會發出招牌摩擦嘶鳴！
    if (hit.species.hisses) {
      this.onHiss();
    }
    // 輕輕順著刷子方向推動甲蟲移動
    const pushDir = hit.x >= x ? 1 : -1;
    hit.facing = pushDir;
    if (hit.mode === 'log') {
      hit.targetLogU = Math.max(0.1, Math.min(0.9, hit.logU + pushDir * 0.22));
    } else if (hit.mode === 'ground') {
      hit.targetX = Math.max(40, Math.min(this.habitat.w - 40, hit.x + pushDir * 85));
    }
    return true;
  }

  // 一鍵號召「樹幹相撲賽」（挑選兩隻精力最好的霸氣甲蟲上主橫木對決！）
  triggerSumoShowdown() {
    const candidates = this.beetles.filter((b) => b.mode !== 'sumo' && b.mode !== 'fly' && b.species.id !== 'goliath');
    if (candidates.length < 2) return false;
    const a = candidates[0];
    const b = candidates[1];
    a.mode = 'log'; a.logIdx = 0; a.logU = 0.42; a.targetLogU = 0.48; a.facing = 1;
    b.mode = 'log'; b.logIdx = 0; b.logU = 0.58; b.targetLogU = 0.52; b.facing = -1;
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
    a.sumoTimer = 2.6;
    b.sumoTimer = 2.6;
    a.facing = b.x >= a.x ? 1 : -1;
    b.facing = -a.facing;
    this.sumoCount++;
    this.onClash();
    this.habitat.spawnClashSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 12, 12);
    this.habitat.spawnFloatingIcon((a.x + b.x) * 0.5, Math.min(a.y, b.y) - 32, '⚔️', '#ffe566');
  }

  _finishSumo(a, b) {
    const scoreA = a.species.power + Math.random() * 24 + (a.fightBoost > 0 ? 10 : 0);
    const scoreB = b.species.power + Math.random() * 24 + (b.fightBoost > 0 ? 10 : 0);
    const winner = scoreA >= scoreB ? a : b;
    const loser = winner === a ? b : a;

    winner.rearTimer = 1.6;
    this.habitat.spawnClashSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 12, 14);
    this.habitat.spawnFloatingIcon(winner.x, winner.y - 36, '★', '#ffe566');
    this.onClash();
    this.onSumo({ a: a.species.name, b: b.species.name, winner: winner.species.name });

    // 敗者溫和後退讓出地盤
    const pushDir = loser.x >= winner.x ? 1 : -1;
    for (const bt of [winner, loser]) {
      bt.sumoPartner = null;
      bt.sumoCooldown = 9 + Math.random() * 8;
      bt.mode = bt.logIdx >= 0 ? 'log' : 'ground';
    }
    if (loser.mode === 'log') {
      loser.targetLogU = Math.max(0.1, Math.min(0.9, loser.logU + pushDir * 0.25));
    } else {
      loser.targetX = Math.max(40, Math.min(this.habitat.w - 40, loser.x + pushDir * 95));
    }
  }

  update(dt, timeSec) {
    const hab = this.habitat;

    for (const b of this.beetles) {
      if (b.rearTimer > 0) b.rearTimer = Math.max(0, b.rearTimer - dt);
      if (b.sumoCooldown > 0) b.sumoCooldown = Math.max(0, b.sumoCooldown - dt);
      if (b.burrowCooldown > 0) b.burrowCooldown = Math.max(0, b.burrowCooldown - dt);
      if (b.eatCooldown > 0) b.eatCooldown = Math.max(0, b.eatCooldown - dt);
      if (b.fightBoost > 0) b.fightBoost = Math.max(0, b.fightBoost - dt);
      b.moving = false;

      if (b.mode === 'sumo') {
        this._updateSumo(b, dt, timeSec);
      } else if (b.mode === 'burrow') {
        b.burrowTimer -= dt;
        if (b.burrowTimer <= 0 && (!hab.isDay || Math.random() < dt * 0.4)) {
          b.mode = 'ground';
          b.y = hab.groundY - 1;
          b.burrowCooldown = 16 + Math.random() * 14;
          b.rearTimer = 0.7;
          this.onBurrow({ species: b.species.name, action: '破土鑽出來活動！' });
        }
      } else if (b.mode === 'fly') {
        this._updateFly(b, dt);
      } else if (b.mode === 'log') {
        this._updateLog(b, dt);
      } else {
        this._updateGround(b, dt);
      }

      // 檢查是否碰到附近果凍或樹液可以舔食！
      if ((b.mode === 'log' || b.mode === 'ground') && b.eatCooldown <= 0) {
        this._tryEatNearby(b);
      }
    }

    // 自動偵測樹幹／地面相遇觸發友好甲蟲相撲！
    this._checkSumoEncounters();
  }

  _updateSumo(b, dt, timeSec) {
    const p = b.sumoPartner;
    if (!p || p.sumoPartner !== b) {
      b.mode = b.logIdx >= 0 ? 'log' : 'ground';
      return;
    }

    // 只有 id 較小的一方負責推進倒數與特效（避免重複）
    if (b.id < p.id) {
      b.sumoTimer -= dt;
      p.sumoTimer = b.sumoTimer;
      const shake = Math.sin(timeSec * 28) * 1.4;
      const midX = (b.x + p.x) * 0.5;
      const desiredGap = (b.species.size + p.species.size) * 26;
      const dir = p.x >= b.x ? 1 : -1;
      b.x += ((midX - dir * desiredGap * 0.5 + shake) - b.x) * Math.min(1, dt * 8);
      p.x += ((midX + dir * desiredGap * 0.5 - shake) - p.x) * Math.min(1, dt * 8);

      if (Math.random() < dt * 3.8) {
        this.habitat.spawnClashSparks(midX, (b.y + p.y) * 0.5 - 12, 5);
        this.onClash();
      }
      if (b.sumoTimer <= 0) {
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
    if (dist < 12) {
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
    const spd = 165;
    b.vx += ((dx / dist) * spd - b.vx) * Math.min(1, dt * 5.5);
    b.vy += ((dy / dist) * spd - b.vy) * Math.min(1, dt * 5.5);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.surfaceAngle = Math.max(-0.25, Math.min(0.25, b.vy / 240));
    if (Math.abs(b.vx) > 6) b.facing = b.vx > 0 ? 1 : -1;
  }

  _updateLog(b, dt) {
    const hab = this.habitat;
    // 若附近樹幹上有樹液／果凍，主動爬過去！
    const logFood = this.jellies.items.find((it) => it.settled && it.onLogIdx === b.logIdx);
    if (logFood) {
      b.targetLogU = logFood.logU;
    } else if (hab.torch.on && Math.random() < dt * 0.7) {
      // 趨光性：朝向手電筒水平位置靠近
      const near = hab.findNearestLogPoint(hab.torch.x, hab.torch.y, 140);
      if (near && near.logIdx === b.logIdx) b.targetLogU = near.u;
    }

    const diff = b.targetLogU - b.logU;
    if (Math.abs(diff) > 0.008) {
      const dir = diff > 0 ? 1 : -1;
      const spd = b.species.id === 'megasoma' ? 0.055 : 0.075;
      b.logU += dir * spd * dt;
      b.facing = dir;
      b.moving = true;
    } else {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.stateTimer = 2.5 + Math.random() * 4.0;
        // 大王花金龜偶爾展翅嗡嗡起飛！
        if (b.species.canFly && Math.random() < 0.45) {
          this._launchGoliathFlight(b);
          return;
        }
        // 在主橫木左下端可爬回腐植土地面
        if (b.logIdx === 0 && b.logU < 0.22 && Math.random() < 0.5) {
          b.mode = 'ground';
          b.logIdx = -1;
          b.surfaceAngle = 0;
          b.y = hab.groundY - 1;
          b.targetX = 80 + Math.random() * (hab.w - 160);
          return;
        }
        b.targetLogU = 0.10 + Math.random() * 0.80;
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

    // 優先朝向地面或果凍台上的果凍移動
    const gFood = this.jellies.items.find((it) => it.settled && it.onLogIdx === -1);
    if (gFood) {
      b.targetX = gFood.x;
    } else if (hab.torch.on && Math.random() < dt * 0.5) {
      b.targetX = Math.max(40, Math.min(hab.w - 40, hab.torch.x + (Math.random() - 0.5) * 60));
    }

    const dx = b.targetX - b.x;
    if (Math.abs(dx) > 8) {
      const dir = dx > 0 ? 1 : -1;
      const spd = b.species.id === 'megasoma' ? 28 : 38;
      b.x += dir * spd * dt;
      b.facing = dir;
      b.moving = true;
    } else {
      b.stateTimer -= dt;
      if (b.stateTimer <= 0) {
        b.stateTimer = 2.5 + Math.random() * 4.0;
        // 大王花金龜起飛！
        if (b.species.canFly && Math.random() < 0.45) {
          this._launchGoliathFlight(b);
          return;
        }
        // 白天或休息冷卻到時，有機率鑽進底層腐植土藏身！
        const burrowChance = hab.isDay ? 0.52 : 0.10;
        if (b.burrowCooldown <= 0 && !gFood && Math.random() < burrowChance) {
          b.mode = 'burrow';
          b.y = hab.groundY + 2;
          b.burrowTimer = hab.isDay ? (10 + Math.random() * 8) : (5 + Math.random() * 5);
          this.onBurrow({ species: b.species.name, action: '鑽進腐植土裡休息了' });
          return;
        }
        // 若靠近主橫木起點，爬上樹幹！
        if (Math.abs(b.x - hab.logs[0].p0.x) < 75 && Math.random() < 0.55) {
          b.mode = 'log';
          b.logIdx = 0;
          b.logU = 0.08;
          b.targetLogU = 0.35 + Math.random() * 0.5;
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
    // 優先飛向開啟中的手電筒或樹枝／果凍台
    if (hab.torch.on && Math.random() < 0.65) {
      b.flyTarget = { x: hab.torch.x, y: Math.min(hab.groundY - 4, hab.torch.y), logIdx: -1, u: 0, angle: 0 };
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
        if (it.spec.boostFight) {
          b.fightBoost = 14.0;
          b.rearTimer = 0.9;
        }
        this.habitat.spawnFloatingIcon(b.x, b.y - 28, it.spec.icon || '🍯', it.spec.core);
        this.onEat({ species: b.species.name, food: it.spec.shortName });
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
    const burrowed = this.beetles.filter((b) => b.mode === 'burrow').length;
    const fighting = this.beetles.some((b) => b.mode === 'sumo');
    return {
      beetles: this.beetles.length,
      burrowed,
      jellyCount: this.jellies.items.length,
      totalEaten: this.totalEaten,
      sumoCount: this.sumoCount,
      fighting,
      tempC: this.habitat.tempC,
      humidity: this.habitat.humidity,
    };
  }

  draw(ctx, timeSec) {
    const hum = this.habitat.humidity;
    // 先畫藏土小丘，再畫樹幹與地面甲蟲，最後畫飛行中的大王花金龜
    for (const b of this.beetles) {
      if (b.mode === 'burrow') drawBeetle(ctx, b, timeSec, hum);
    }
    for (const b of this.beetles) {
      if (b.mode !== 'burrow' && b.mode !== 'fly') drawBeetle(ctx, b, timeSec, hum);
    }
    for (const b of this.beetles) {
      if (b.mode === 'fly') drawBeetle(ctx, b, timeSec, hum);
    }
  }
}
