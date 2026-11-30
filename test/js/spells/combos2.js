// 🔗 조합 2차 (11/30m): 남은 20쌍 — 마법 8종 모든 2개 조합 (총 28)
// 규칙은 combos.js 와 같음: 두 마법 다 Lv.2/5/8/12 → 1~4단계, 4단계(각성)는 12초마다.
// 기존 훅(onLaserHit 등)은 감싸서 원래 효과 뒤에 새 효과를 붙임. 새 훅: onFireBlast / onScatterHit / onBoomerangCatch / onBladeHit / onBladeBlock
// 폭주 방지: 조합으로 생긴 폭발·빔·파편은 다른 조합 훅을 다시 부르지 않음 (comboBlast/comboBeam/shootThorn). 대상·시전자별 쿨 있음
// 수치는 CONFIG.COMBO2 (시뮬로 맞춤)

Object.assign(SPELLS, {
  // 쿨 체크: obj 에 key 별 다음 가능 시간 저장. 준비됐으면 true 하고 쿨 시작
  cdReady(obj, key, w, sec) {
    if (!obj._ccd) obj._ccd = {};
    if ((obj._ccd[key] || 0) > w.time) return false;
    obj._ccd[key] = w.time + sec;
    return true;
  },

  K2(id) { return CONFIG.COMBO2[id] || {}; },

  // ☠️ 중독 (조합용 지속 피해): 같은 대상엔 가장 센 것 하나만, 시간은 갱신
  applyTox(c, t, dps, dur, w) {
    if (!t || !t.alive || !(dps > 0)) return;
    if (!(t.toxT > 0) || dps >= (t.toxDps || 0)) { t.toxDps = dps; t.toxOwner = c.id; t.toxSrc = ENGINE.dmgSrc; }
    t.toxT = Math.max(t.toxT || 0, dur);
  },

  updateTox(w, dt) {
    for (const t of w.chars) {
      if (!(t.toxT > 0)) continue;
      if (!t.alive) { t.toxT = 0; continue; }
      t.toxT -= dt;
      t.toxAcc = (t.toxAcc || 0) + dt;
      if (t.toxAcc >= 0.25) {
        const owner = w.chars.find((ch) => ch.id === t.toxOwner);
        ENGINE.dmgSrc = t.toxSrc || 'tox';
        ENGINE.damageChar(t, t.toxDps * t.toxAcc, owner, w);
        t.toxAcc = 0;
        if (Math.random() < 0.5) this.spawnParticles(w, t.x, t.y - t.r * 0.5, '#4ade80', 2, 60);
      }
      if (t.toxT <= 0) { t.toxT = 0; t.toxDps = 0; t.toxAcc = 0; }
    }
  },

  // 조합 장판 (불 자국·서리 자국·독 자국 등). stack:'combo' 라 원래 장판과 따로 피해
  comboZone(c, w, kind, x, y, r, dmg, life, color, extra = {}) {
    w.zones.push(Object.assign({ kind, stack: 'combo', src: ENGINE.dmgSrc, skillUid: ++w.uidSeq, ownerId: c.id, team: c.team,
      x: clamp(x, 10, CONFIG.W - 10), y: clamp(y, 10, CONFIG.H - 10), r, dmg, tick: 0.1, life, maxLife: life, color }, extra));
  },

  slowT(t, mult, dur) {
    t.slowTimer = Math.max(t.slowTimer || 0, dur);
    t.slowMult = Math.min(t.slowMult || 1, mult);
  },

  shredT(t, amt, dur) {
    t.shred = Math.max(t.shredTimer > 0 ? (t.shred || 0) : 0, amt);
    t.shredTimer = Math.max(t.shredTimer || 0, dur);
  },

  stunT(t, dur) { t.stunTimer = Math.max(t.stunTimer || 0, dur); },

  // 진짜 부메랑 투사체 (회수 방패)
  shootBoomerang(c, w, ang, dmg) {
    const lv = Math.min(Math.max(1, c.magics?.boomerang || 1), CONFIG.MAX_SHOTS - 1);
    const spd = 720 + lv * 20, life = 1.2;
    w.projs.push({ kind: 'boomerang', skillUid: ++w.uidSeq, ownerId: c.id, team: c.team, x: c.x, y: c.y,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: (11 + lv * 0.7) * (c.areaMult || 1), dmg, color: '#0891b2',
      life, maxLife: life, returning: false, spin: 0, hitIds: [], comboMade: true, src: ENGINE.dmgSrc });
  },

  ring(c, w, n, fn, off = rand(0, Math.PI * 2)) {
    for (let k = 0; k < n; k++) fn(off + (Math.PI * 2 * k) / n);
  },

  // 내 빙결 장판 위인지
  onMyFrost(c, w, x, y, pad = 0) {
    return w.zones.some((z) => z.kind === 'frost' && z.ownerId === c.id && dist(z.x, z.y, x, y) <= z.r + pad);
  },

  // ── 새 훅 ──

  // 🔥 화염구 폭발 (직격·사거리 끝 둘 다)
  onFireBlast(c, w, x, y, r, dmg) {
    if (!c) return;
    const ar = c.areaMult || 1;
    const ts = this.comboTier(c, 'steam');             // 🔥🧊 증기 폭발
    if (ts > 0 && this.onMyFrost(c, w, x, y, r * 0.5)) {
      const K = this.K2('steam');
      const hit = this.comboBlast(c, w, x, y, r * (ts >= 2 ? 1.7 : 1.4), dmg * K.mult, '#e2e8f0');
      for (const t of hit) this.stunT(t, ts >= 3 ? 0.45 : 0.25);
      this.spawnParticles(w, x, y, '#f8fafc', 10, 200);
    }
  },

  // ▲ 산탄 파편이 적에 맞음 (진짜 산탄만, 조합 파편 X)
  onScatterHit(c, t, w, p) {
    if (!c || !t) return;
    const th = this.comboTier(c, 'hail');              // 🧊▲ 우박
    if (th > 0) {
      this.slowT(t, 0.65, 1.0);
      if (th >= 2) this.shredT(t, 0.2, 1.0);
      if (th >= 3 && t.alive && this.cdReady(t, 'hail' + c.id, w, 0.4)) {
        const d = this.baseDmg(c, 'scatter') * this.K2('hail').shard;
        for (let k = 0; k < 2; k++) this.shootThorn(c, w, t.x, t.y, rand(0, Math.PI * 2), d);
      }
    }
    const tp = this.comboTier(c, 'toxscatter');        // 🧪▲ 독침 산탄
    if (tp > 0) this.applyTox(c, t, this.baseDmg(c, 'poison') * this.K2('toxscatter').tox[tp - 1], 2.5, w);
  },

  // 🪃 부메랑이 주인 손에 돌아옴
  onBoomerangCatch(c, p, w) {
    if (!c || p.comboMade) return;
    const ar = c.areaMult || 1;
    const tf = this.comboTier(c, 'fireboom');          // 🔥🪃 불 부메랑 3단계+: 돌아올 때 폭발
    if (tf >= 3 && this.cdReady(c, 'fbCatch', w, 0.5)) this.comboBlast(c, w, c.x, c.y, 110 * ar, this.baseDmg(c, 'fireball') * this.K2('fireboom').catch, '#f97316');
    const ts = this.comboTier(c, 'splitboom');         // 🪃▲ 분열 부메랑 3단계+: 돌아올 때 원형 산탄
    if (ts >= 3 && this.cdReady(c, 'sbCatch', w, 0.6)) {
      const d = this.baseDmg(c, 'scatter') * this.K2('splitboom').ring;
      this.ring(c, w, 10, (a) => this.shootThorn(c, w, c.x, c.y, a, d));
    }
    const tc = this.comboTier(c, 'catchshield');       // 🪃🫧 회수 방패: 보호막 조금 회복
    if (tc > 0 && (c.magics?.barrier || 0) > 0) {
      const cfg = this.barrierCfg(c);
      const add = cfg.max * [0, 0.06, 0.09, 0.12, 0.12][tc];
      if (c.barrier > 0) c.barrier = Math.min(cfg.max, c.barrier + add);
      else if (c.barrierCd > 0) c.barrierCd = Math.max(0, c.barrierCd - 0.5);
    }
  },

  // 🗡️ 칼날이 적을 벰 (bx,by = 칼날 위치)
  onBladeHit(c, t, w, bx, by) {
    if (!c) return;
    const ar = c.areaMult || 1;
    const tf = this.comboTier(c, 'fireblade');         // 🔥🗡️ 화염 칼날
    if (tf > 0 && this.cdReady(c, 'fireblade', w, 0.25)) {
      this.comboBlast(c, w, bx, by, (tf >= 2 ? 70 : 50) * ar, this.baseDmg(c, 'fireball') * this.K2('fireblade').blast[tf - 1], '#fb923c');
    }
    const tr = this.comboTier(c, 'frostblade');        // 🧊🗡️ 서리 칼날
    if (tr > 0 && t.alive) {
      this.slowT(t, 0.6, 1.2);
      if (tr >= 2) this.shredT(t, 0.25, 1.0);
      if (tr >= 3 && this.cdReady(t, 'frz' + c.id, w, 1.5)) { this.stunT(t, 0.4); t.frozenTimer = 0.4; }
    }
    const tx = this.comboTier(c, 'toxblade');          // 🧪🗡️ 독 칼날
    if (tx > 0 && t.alive) {
      if (tx >= 3 && t.toxT > 0) ENGINE.damageChar(t, this.baseDmg(c, 'blades') * this.K2('toxblade').extra, c, w);
      const mult = (c.toxBoostT > 0 ? 3 : 1);
      this.applyTox(c, t, this.baseDmg(c, 'poison') * this.K2('toxblade').tox[tx - 1] * mult, 3, w);
    }
    const tb = this.comboTier(c, 'bladeshard');        // 🗡️▲ 칼날 파편
    if (tb > 0 && t.alive && this.cdReady(c, 'bshard', w, 0.2)) {
      const d = this.baseDmg(c, 'scatter') * this.K2('bladeshard').shard;
      const a0 = Math.atan2(t.y - c.y, t.x - c.x);
      const n = tb >= 2 ? 3 : 2;
      for (let k = 0; k < n; k++) this.shootThorn(c, w, t.x, t.y, a0 + (k - (n - 1) / 2) * 0.4, d);
    }
  },

  // 🗡️ 칼날이 적 투사체를 지움 (owner = 칼날 주인)
  onBladeBlock(owner, w, x, y) {
    if (!owner) return;
    if (this.comboTier(owner, 'bladeshard') >= 3 && this.cdReady(owner, 'bblock', w, 0.2)) {
      const tg = this.nearestEnemy(owner, w, x, y);
      const a = tg ? Math.atan2(tg.y - y, tg.x - x) : rand(0, Math.PI * 2);
      const d = this.baseDmg(owner, 'scatter') * this.K2('bladeshard').counter;
      for (let k = -1; k <= 1; k++) this.shootThorn(owner, w, x, y, a + k * 0.2, d);
    }
  },

  // ── 기존 훅에 붙이는 새 효과 ──

  x2LaserHit(c, t, w) {
    const ar = c.areaMult || 1;
    const tf = this.comboTier(c, 'lasfire');           // ⚡🔥 열선 폭격
    if (tf > 0 && this.cdReady(t, 'lf' + c.id, w, 0.3)) {
      const K = this.K2('lasfire');
      this.comboBlast(c, w, t.x, t.y, (tf >= 2 ? 75 : 55) * ar, this.baseDmg(c, 'fireball') * K.blast[tf - 1], '#f97316');
      if (tf >= 3) this.comboZone(c, w, 'fire', t.x, t.y, 60 * ar, this.baseDmg(c, 'fireball') * K.burn, 2, '#f97316');
    }
    const tx = this.comboTier(c, 'lastox');            // ⚡🧪 부식 광선
    if (tx > 0) this.applyTox(c, t, this.baseDmg(c, 'poison') * this.K2('lastox').tox[tx - 1], 3, w);
  },

  x2BoomerangHit(c, t, w) {
    const tf = this.comboTier(c, 'frostboom');         // 🧊🪃 빙결 원반
    if (tf > 0 && t.alive) { this.slowT(t, 0.6, 1.5); this.shredT(t, tf >= 2 ? 0.35 : 0.25, 1.5); }
    const tx = this.comboTier(c, 'toxboom');           // 🧪🪃 독 부메랑
    if (tx > 0) this.applyTox(c, t, this.baseDmg(c, 'poison') * this.K2('toxboom').tox[tx - 1], 3, w);
  },

  x2BoomerangBounce(c, p, w) {
    const ts = this.comboTier(c, 'splitboom');         // 🪃▲ 분열 부메랑: 벽에 튕길 때 산탄
    if (ts > 0 && !p.comboMade && !(p.splitCd > w.time)) {
      p.splitCd = w.time + 0.08;
      const n = ts >= 2 ? 5 : 3;
      const dir = Math.atan2(p.vy || 0, p.vx || 1);
      const d = this.baseDmg(c, 'scatter') * this.K2('splitboom').bounce;
      for (let k = 0; k < n; k++) this.shootThorn(c, w, p.x, p.y, dir + (k - (n - 1) / 2) * 0.3, d);
    }
  },

  x2BoomerangFly(c, p, w, dt) {
    if (p.comboMade) return;
    const ar = c.areaMult || 1;
    p.trailT = (p.trailT || 0) - dt;
    if (p.trailT > 0) return;
    let dropped = false;
    const tf = this.comboTier(c, 'fireboom');          // 🔥🪃 불 자국
    if (tf > 0) { this.comboZone(c, w, 'fire', p.x, p.y, (tf >= 2 ? 44 : 34) * ar, this.baseDmg(c, 'fireball') * this.K2('fireboom').trail, 1.5, '#f97316'); dropped = true; }
    if (this.comboTier(c, 'frostboom') >= 3) { this.comboZone(c, w, 'frost', p.x, p.y, 40 * ar, this.baseDmg(c, 'frost'), 2, '#38BDF8', { shred: 0.3 }); dropped = true; }
    if (this.comboTier(c, 'toxboom') >= 3) { this.comboZone(c, w, 'poison', p.x, p.y, 40 * ar, this.baseDmg(c, 'poison') * this.K2('toxboom').trail, 2, '#16A34A'); dropped = true; }
    p.trailT = dropped ? 0.15 : 0.3;
  },

  x2BarrierAbsorb(c, attacker, w) {
    if (!w) return;
    const foe = attacker && attacker.alive && attacker.team !== c.team ? attacker : null;
    const tl = this.comboTier(c, 'lasbarrier');        // ⚡🫧 반사막
    if (tl > 0 && foe && this.cdReady(c, 'lasbar', w, [0, 0.4, 0.3, 0.25, 0.25][tl])) {
      this.comboBeam(c, w, c.x, c.y, Math.atan2(foe.y - c.y, foe.x - c.x), 1500, 9, this.baseDmg(c, 'laser') * this.K2('lasbarrier').reflect, '#67e8f9', true);
    }
    const tf = this.comboTier(c, 'frostbarrier');      // 🧊🫧 얼음 갑옷
    if (tf > 0 && foe) { this.slowT(foe, 0.6, 1.0); if (tf >= 2) this.shredT(foe, 0.25, 1.0); }
    const tx = this.comboTier(c, 'toxbarrier');        // 🧪🫧 독 보호막
    if (tx > 0 && foe) this.applyTox(c, foe, this.baseDmg(c, 'poison') * this.K2('toxbarrier').tox[tx - 1], 3, w);
    const ts = this.comboTier(c, 'counterscatter');    // ▲🫧 반격 산탄
    if (ts > 0 && this.cdReady(c, 'cscat', w, ts >= 2 ? 0.4 : 0.5)) {
      const tg = foe || this.nearestEnemy(c, w, c.x, c.y);
      const a = tg ? Math.atan2(tg.y - c.y, tg.x - c.x) : rand(0, Math.PI * 2);
      const n = ts >= 2 ? 5 : 3;
      const d = this.baseDmg(c, 'scatter') * this.K2('counterscatter').shot;
      for (let k = 0; k < n; k++) this.shootThorn(c, w, c.x, c.y, a + (k - (n - 1) / 2) * 0.22, d);
    }
  },

  x2BarrierBreak(c, w) {
    const ar = c.areaMult || 1;
    if (this.comboTier(c, 'lasbarrier') >= 3) {        // 6방향 레이저
      const d = this.baseDmg(c, 'laser') * this.K2('lasbarrier').burst;
      this.ring(c, w, 6, (a) => this.comboBeam(c, w, c.x, c.y, a, 600, 10, d, '#67e8f9', true));
    }
    const tf = this.comboTier(c, 'firebarrier');       // 🔥🫧 화염 장막: 사방 화염 폭발
    if (tf > 0) {
      const n = tf >= 2 ? 12 : 8, d = this.baseDmg(c, 'fireball') * this.K2('firebarrier').ring;
      const R = 120 * ar;
      this.ring(c, w, n, (a) => {
        const x = c.x + Math.cos(a) * R, y = c.y + Math.sin(a) * R;
        this.comboLater(w, 0.05, () => this.comboBlast(c, w, x, y, 60 * ar, d, '#f97316'));
      });
    }
    if (this.comboTier(c, 'frostbarrier') >= 3) this.comboZone(c, w, 'frost', c.x, c.y, 140 * ar, this.baseDmg(c, 'frost'), 3, '#38BDF8', { shred: 0.4 });
    if (this.comboTier(c, 'toxbarrier') >= 3) this.comboZone(c, w, 'poison', c.x, c.y, 150 * ar, this.baseDmg(c, 'poison') * this.K2('toxbarrier').zone, 3, '#16A34A');
    if (this.comboTier(c, 'catchshield') >= 3) {       // 부메랑 4개
      const d = this.baseDmg(c, 'boomerang') * this.K2('catchshield').boom;
      this.ring(c, w, 4, (a) => this.shootBoomerang(c, w, a, d));
    }
    if (this.comboTier(c, 'counterscatter') >= 3) {
      const d = this.baseDmg(c, 'scatter') * this.K2('counterscatter').ring;
      this.ring(c, w, 16, (a) => this.shootThorn(c, w, c.x, c.y, a, d));
    }
  },

  x2Kill(killer, t, w) {
    if (!killer || !w || t.toxOwner !== killer.id || !(t.toxT > 0)) return;
    const ar = killer.areaMult || 1;
    if (this.comboTier(killer, 'lastox') >= 3) {       // 부식 광선: 중독 적이 죽으면 독 터짐
      this.comboBlast(killer, w, t.x, t.y, 80 * ar, this.baseDmg(killer, 'poison') * this.K2('lastox').burst, '#22c55e');
    }
    if (this.comboTier(killer, 'toxscatter') >= 3) {   // 독침 산탄: 독 파편 5개
      const d = this.baseDmg(killer, 'scatter') * this.K2('toxscatter').shard;
      this.ring(killer, w, 5, (a) => this.shootThorn(killer, w, t.x, t.y, a, d));
    }
  },

  // 매 프레임 (상시형): 광검 · 화염 장막 오라 · 각성 지속 효과 시간
  x2Tick(c, dt, w) {
    const ar = c.areaMult || 1;
    const tl = this.comboTier(c, 'lasblade');          // ⚡🗡️ 광검: 칼날에서 바깥으로 짧은 레이저
    if (tl > 0 && (c.magics?.blades || 0) > 0) {
      c.lbT = (c.lbT || 0) - dt;
      if (c.lbT <= 0) {
        c.lbT = [0, 1.2, 0.9, 0.7, 0.7][tl];
        const g = this.bladeGeom(c), len = [0, 180, 240, 300, 300][tl] * ar;
        const d = this.baseDmg(c, 'laser') * this.K2('lasblade').beam;
        for (let i = 0; i < g.n; i++) {
          const a = (c.bladeAngle || 0) + (Math.PI * 2 * i) / g.n;
          this.comboBeam(c, w, c.x + Math.cos(a) * g.R, c.y + Math.sin(a) * g.R, a, len, 8, d, '#fde047', true);
        }
      }
    }
    const tf = this.comboTier(c, 'firebarrier');       // 🔥🫧 2단계+: 보호막 있는 동안 주변 화상
    if (tf >= 2 && c.barrier > 0) {
      c.fbT = (c.fbT || 0) - dt;
      if (c.fbT <= 0) {
        c.fbT = 0.5;
        const R = 90 * ar, d = this.baseDmg(c, 'fireball') * this.K2('firebarrier').aura;
        for (const t of this.enemiesOf(c, w)) if (dist(c.x, c.y, t.x, t.y) <= R + t.r) ENGINE.damageChar(t, d, c, w);
        w.rings.push({ x: c.x, y: c.y, r: c.r + 4, maxR: R, life: 0.25, maxLife: 0.25, color: '#fb923c' });
      }
    }
    if (c.bladeBoostT > 0) c.bladeBoostT -= dt;        // 얼음 폭풍 (칼날 2배)
    if (c.toxBoostT > 0) c.toxBoostT -= dt;            // 맹독 회전
  },

  // ── 4단계 각성 (새 20종) ──
  awaken2(c, cb, w) {
    const foes = this.enemiesOf(c, w);
    const pick = () => foes[randInt(0, foes.length - 1)];
    const ar = c.areaMult || 1;
    const B = (id) => this.baseDmg(c, id);
    switch (cb.id) {
      case 'lasfire': { // ☀️ 태양광 집속: 하늘에서 굵은 빔 3줄
        for (let k = 0; k < 3; k++) { const t = pick(); this.comboLater(w, 0.2 * k, () => this.comboBeam(c, w, t.x, 0, Math.PI / 2, 1500, 56 * ar, B('laser') * 1.5, '#fbbf24', true)); }
        break;
      }
      case 'lastox': { // 부식의 빛: 1.6초 동안 독 빔이 내 주위를 훑음
        const a0 = rand(0, Math.PI * 2);
        for (let k = 0; k < 8; k++) this.comboLater(w, 0.2 * k, () => {
          const a = a0 + k * (Math.PI / 4);
          const [x2, y2] = this.comboBeam(c, w, c.x, c.y, a, 900, 14, B('laser') * 0.5, '#4ade80', true);
          for (const t of this.enemiesOf(c, w)) if (distToSegment(t.x, t.y, c.x, c.y, x2, y2) <= t.r + 10) this.applyTox(c, t, B('poison') * 3, 4, w);
        });
        break;
      }
      case 'lasblade': { // 거대 광검 한 바퀴
        for (let k = 0; k < 12; k++) this.comboLater(w, 0.1 * k, () => {
          const g = this.bladeGeom(c);
          for (let i = 0; i < g.n; i++) this.comboBeam(c, w, c.x, c.y, (c.bladeAngle || 0) + (Math.PI * 2 * i) / g.n, 380 * ar, 18, B('laser') * 0.3, '#fde047', true);
        });
        break;
      }
      case 'lasbarrier': { // 거울성: 2초간 6방향 레이저 회전
        const a0 = rand(0, Math.PI * 2);
        for (let k = 0; k < 8; k++) this.comboLater(w, 0.25 * k, () => this.ring(c, w, 6, (a) => this.comboBeam(c, w, c.x, c.y, a, 700, 10, B('laser') * 0.35, '#67e8f9', true), a0 + k * 0.2));
        break;
      }
      case 'steam': { // 열충격: 적 위치 6곳 증기 폭발 + 기절
        for (let k = 0; k < 6; k++) { const t = pick(); this.comboLater(w, 0.1 * k, () => { for (const h of this.comboBlast(c, w, t.x, t.y, 130 * ar, B('fireball') * 1.5, '#e2e8f0')) this.stunT(h, 0.5); }); }
        break;
      }
      case 'fireboom': { // 불의 고리: 내 주위 불 장판 10개
        this.ring(c, w, 10, (a) => this.comboZone(c, w, 'fire', c.x + Math.cos(a) * 200 * ar, c.y + Math.sin(a) * 200 * ar, 70 * ar, B('fireball') * 0.5, 4, '#f97316'));
        break;
      }
      case 'fireblade': { // 불칼 회오리: 3초간 칼날 자리마다 폭발
        for (let k = 0; k < 10; k++) this.comboLater(w, 0.3 * k, () => {
          const g = this.bladeGeom(c);
          for (let i = 0; i < g.n; i++) {
            const a = (c.bladeAngle || 0) + (Math.PI * 2 * i) / g.n;
            this.comboBlast(c, w, c.x + Math.cos(a) * g.R, c.y + Math.sin(a) * g.R, 90 * ar, B('fireball') * 0.6, '#f97316');
          }
        });
        break;
      }
      case 'firebarrier': { // 태양의 방패: 보호막 꽉 + 큰 폭발
        if ((c.magics?.barrier || 0) > 0) { c.barrier = this.barrierCfg(c).max; c.barrierCd = 0; }
        this.comboBlast(c, w, c.x, c.y, 200 * ar, B('fireball') * 2, '#fbbf24');
        break;
      }
      case 'frostboom': { // 빙하 회오리: 나선으로 빙결 장판 8개
        for (let k = 0; k < 8; k++) {
          const a = k * 0.8, R = (60 + k * 30) * ar;
          this.comboZone(c, w, 'frost', c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, 90 * ar, B('frost'), 4, '#38BDF8', { shred: 0.4 });
        }
        break;
      }
      case 'frostblade': { // 얼음 폭풍: 6초간 칼날 2배
        c.bladeBoostT = 6;
        break;
      }
      case 'hail': { // 블리자드: 4초간 우박
        for (let k = 0; k < 20; k++) this.comboLater(w, 0.2 * k, () => {
          const f = this.enemiesOf(c, w); if (!f.length) return;
          const t = f[randInt(0, f.length - 1)];
          for (const h of this.comboBlast(c, w, t.x + rand(-40, 40), t.y + rand(-40, 40), 50 * ar, B('scatter') * 0.6, '#bae6fd')) this.slowT(h, 0.5, 1);
        });
        break;
      }
      case 'frostbarrier': { // 빙벽: 빙결 장판 6개 고리 + 보호막 절반 회복
        this.ring(c, w, 6, (a) => this.comboZone(c, w, 'frost', c.x + Math.cos(a) * 130 * ar, c.y + Math.sin(a) * 130 * ar, 80 * ar, B('frost'), 4, '#38BDF8', { shred: 0.4 }));
        if ((c.magics?.barrier || 0) > 0) { const m = this.barrierCfg(c).max; c.barrier = Math.min(m, (c.barrier || 0) + m * 0.5); c.barrierCd = 0; }
        break;
      }
      case 'toxboom': { // 독 폭풍: 적 위치 큰 독 장판 6개
        for (let k = 0; k < 6; k++) { const t = pick(); this.comboZone(c, w, 'poison', t.x, t.y, 110 * ar, B('poison') * 1.5, 4, '#16A34A'); }
        break;
      }
      case 'toxblade': { // 맹독 회전: 5초간 칼날 중독 3배 + 내 주위 독 장판
        c.toxBoostT = 5;
        this.comboZone(c, w, 'poison', c.x, c.y, 170 * ar, B('poison') * 1.5, 5, '#16A34A');
        break;
      }
      case 'toxscatter': { // 독비: 4초간 독 방울
        for (let k = 0; k < 16; k++) this.comboLater(w, 0.25 * k, () => {
          const f = this.enemiesOf(c, w); if (!f.length) return;
          const t = f[randInt(0, f.length - 1)];
          for (const h of this.comboBlast(c, w, t.x, t.y, 50 * ar, B('poison') * 2, '#4ade80')) this.applyTox(c, h, B('poison') * 2, 3, w);
        });
        break;
      }
      case 'toxbarrier': { // 역병의 성: 큰 독 장판 + 범위 안 전원 중독
        this.comboZone(c, w, 'poison', c.x, c.y, 220 * ar, B('poison') * 2, 5, '#16A34A');
        for (const t of this.enemiesOf(c, w)) if (dist(c.x, c.y, t.x, t.y) <= 220 * ar + t.r) this.applyTox(c, t, B('poison') * 3, 5, w);
        break;
      }
      case 'splitboom': { // 부메랑 폭우: 파편 3바퀴
        for (let k = 0; k < 3; k++) this.comboLater(w, 0.25 * k, () => this.ring(c, w, 16, (a) => this.shootThorn(c, w, c.x, c.y, a, B('scatter') * 0.5)));
        break;
      }
      case 'catchshield': { // 방패 원반: 보호막 꽉 + 부메랑 8개
        if ((c.magics?.barrier || 0) > 0) { c.barrier = this.barrierCfg(c).max; c.barrierCd = 0; }
        this.ring(c, w, 8, (a) => this.shootBoomerang(c, w, a, B('boomerang')));
        break;
      }
      case 'bladeshard': { // 칼비: 파편 5바퀴
        for (let k = 0; k < 5; k++) this.comboLater(w, 0.2 * k, () => this.ring(c, w, 12, (a) => this.shootThorn(c, w, c.x, c.y, a, B('scatter') * 0.45)));
        break;
      }
      case 'counterscatter': { // 산탄 요새: 원형 산탄 4번
        for (let k = 0; k < 4; k++) this.comboLater(w, 0.3 * k, () => this.ring(c, w, 20, (a) => this.shootThorn(c, w, c.x, c.y, a, B('scatter') * 0.5)));
        break;
      }
      default: return false;
    }
    return true;
  }
});

// 기존 훅 감싸기 (원래 효과 → 새 효과)
(() => {
  const wrap = (name, extra) => {
    const orig = SPELLS[name];
    SPELLS[name] = function (...args) {
      const r = orig.apply(this, args);
      extra.apply(this, args);
      return r;
    };
  };
  wrap('onLaserHit', function (c, t, w) { if (c && t) this.x2LaserHit(c, t, w); });
  wrap('onBoomerangHit', function (c, t, w) { if (c && t) this.x2BoomerangHit(c, t, w); });
  wrap('onBoomerangBounce', function (c, p, w) { if (c) this.x2BoomerangBounce(c, p, w); });
  wrap('onBoomerangFly', function (c, p, w, dt) { if (c) this.x2BoomerangFly(c, p, w, dt); });
  wrap('onBarrierAbsorb', function (c, a, w) { if (c) this.x2BarrierAbsorb(c, a, w); });
  wrap('onBarrierBreak', function (c, w) { if (c) this.x2BarrierBreak(c, w); });
  wrap('onKill', function (k, t, w) { this.x2Kill(k, t, w); });
  wrap('updateCombos', function (c, dt, w) { if (c.magics) this.x2Tick(c, dt, w); });
  // 📊 훅 안에서만 조합 이름을 딜 출처로 (끝나면 원래 출처로 되돌림)
  for (const name of ['onExplosion', 'onFireBlast', 'onScatterHit', 'onBoomerangCatch', 'onBladeHit', 'onBladeBlock', 'onLaserHit', 'onLaserCast',
    'onBoomerangHit', 'onBoomerangBounce', 'onBoomerangFly', 'onBarrierBreak', 'onBarrierAbsorb', 'onKill', 'updateCombos', 'poisonTickMult']) {
    const orig = SPELLS[name];
    SPELLS[name] = function (...args) {
      const prev = ENGINE.dmgSrc, prevOn = this.srcOn;
      this.srcOn = true;
      try { return orig.apply(this, args); } finally { ENGINE.dmgSrc = prev; this.srcOn = prevOn; }
    };
  }
  const origAwaken = SPELLS.awaken;
  SPELLS.awaken = function (c, cb, w) {
    ENGINE.dmgSrc = 'c:' + cb.id;
    if (CONFIG.COMBO2[cb.id]) {
      if (!this.enemiesOf(c, w).length) return;
      w.shake = Math.max(w.shake || 0, 0.35);
      if (!c.isBot) {
        if (c.isLocal) UI.showDramatic(cb.awaken, cb.color, cb.name);
        else if (NET.active && NET.isHost) NET.sendToPeer(c.id, { type: 'dramatic', text: cb.awaken, color: cb.color, sub: cb.name });
      }
      this.awaken2(c, cb, w);
      return;
    }
    return origAwaken.call(this, c, cb, w);
  };
})();
