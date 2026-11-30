// 황금카드 궁극기 6종 발동 (11/27z3: ☄️ 하늘이 무너진다! · 👥 분신술! 추가) (10초마다 자동): 멈춰!(광역 스턴) / 파괴 광선(즉사 빔) / 혼돈!파괴!망각!(장판 4개) / 폭발은 예술이다!
// 스탯 영향 (11/27h): 멈춰! 빼고 전부 — 쿨타임(×cdrMult, update.js) · 범위(×areaMult) · 공격력(혼돈·예술 피해 ×atkMult, 파괴 광선은 즉사라 무관)

Object.assign(SPELLS, {
  // n = 같은 궁극기 중복 횟수 (×n): 멈춰! 스턴 +0.5초/개(최대 5초), 파괴 광선 빔 n줄(최대 5),
  //     혼돈 장판 3+n개(최대 8)·피해 +30%/개, 예술 지뢰 6+2n개(최대 16)·피해 +30%/개
  triggerUltimate(caster, sid, world) {
    const n = Math.max(1, (caster.ultLv || {})[sid] || 1);
    ENGINE.dmgSrc = 'u:' + sid;                                // 📊 기술별 딜
    // 연출 (11/27z3): 화면 잠깐 어둡게 + 궁극기 이름 크게. 파괴 광선은 '한방 컷' 배너가 덮을 수 있음
    const U = CONFIG.ULTIMATES[sid];
    if (U) {
      // 11/27z4: 처음 쓸 때(그리고 ×2, ×3 처음)만 크게, 그 뒤로는 화면 아래 작게
      const label = `${U.icon} ${U.name}${n > 1 ? ` ×${n}` : ''}`;
      // 11/30t8: 판 전체 기준 — 내 거든 남(적·동료) 거든 그 궁극기(×n)가 처음 나올 때만 크게, 나머지는 아래 작게
      if (!world.ultShown) world.ultShown = {};
      if ((world.ultShown[sid] || 0) < n) {
        world.ultShown[sid] = n;
        world.ultDim = 0.55;
        UI.broadcastDramatic(label, U.color, caster.name, 'ult');
      } else {
        UI.broadcastUltMini(label, U.color, caster.name);
      }
    }
    const dmgUp = (1 + 0.3 * (n - 1)) * (CONFIG.ULT_POWER || 1); // 중복 ×n + 황카 배율
    if (sid === 'stop') {
      const stun = Math.min(5, 3 + 0.5 * (n - 1));
      const sd = (15 + 2.5 * (caster.lv || 1)) * (caster.atkMult || 1) * dmgUp; // 11/30t2: 멈춰! 파동에 피해도
      for (const t of world.chars) {
        if (!t.alive || t.id === caster.id || t.team === caster.team) continue;
        t.stunTimer = Math.max(t.stunTimer || 0, stun);
        ENGINE.damageChar(t, sd, caster, world);
      }
      // 시전자 중심으로 맵 끝까지 퍼지는 파동 2겹 (연출만, 판정 없음)
      const far = Math.hypot(Math.max(caster.x, CONFIG.W - caster.x), Math.max(caster.y, CONFIG.H - caster.y)) + 40;
      world.pulses = world.pulses || [];
      world.pulses.push({ x: caster.x, y: caster.y, r0: caster.r, maxR: far, life: 0.65, maxLife: 0.65, color: '#f59e0b', lw: 10 });
      world.pulses.push({ x: caster.x, y: caster.y, r0: caster.r, maxR: far, life: 0.85, maxLife: 0.85, color: '#fbbf24', lw: 5 });
      SFX.play('golden');
    }
    else if (sid === 'killray') {
      const wandLen = wandTipDist(caster);
      const len = 1450; // 방패 무시 · 경로상 전원 관통 (아레나 대각선 ≈ 1442)
      const width = CONFIG.HEAD_R * 2 * (caster.areaMult || 1); // 굵기 = 캐릭터 지름 × 범위 카드
      const beams = Math.min(5, n);
      const lines = [];
      for (let i = 0; i < beams; i++) {
        const ang = caster.angle + (i - (beams - 1) / 2) * 0.22;   // 중복되면 부채꼴로 여러 줄
        const x1 = caster.x + Math.cos(ang) * wandLen;
        const y1 = caster.y + Math.sin(ang) * wandLen;
        lines.push([x1, y1, x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len]);
      }
      // glow: 바깥 붉은 빛이 ~1초 동안 천천히 흐려지는 잔상
      for (const [x1, y1, x2, y2] of lines) world.beams.push({ x1, y1, x2, y2, width, color: '#ef4444', life: 1.0, maxLife: 1.0, glow: true });
      SFX.play('killray');

      const cut = (who) => { // "한방 컷 ㅋㅋ" 배너 (맞은 사람 + 쏜 사람)
        if (!who || who.isBot) return;
        if (who.isLocal) UI.showDramatic('한방 컷 ㅋㅋ', '#ef4444');
        else if (NET.active && NET.isHost) NET.sendToPeer(who.id, { type: 'dramatic', text: '한방 컷 ㅋㅋ', color: '#ef4444' });
      };
      let hitAny = false;
      for (const t of world.chars) {
        if (!t.alive || t.id === caster.id || t.team === caster.team) continue;
        if (lines.some(([x1, y1, x2, y2]) => distToSegment(t.x, t.y, x1, y1, x2, y2) <= t.r + width * 0.5)) {
          ENGINE.damageChar(t, 999999, caster, world, true);
          if (!t.isSmallMob) { hitAny = true; cut(t); }
        }
      }
      if (hitAny) cut(caster);
    }
    else if (sid === 'chaos') {
      const skillUid = ++world.uidSeq;
      for (let i = 0; i < Math.min(8, 3 + n); i++) {
        const zx = rand(180, CONFIG.W - 180);
        const zy = rand(150, CONFIG.H - 150);
        world.zones.push({ src: ENGINE.dmgSrc,
          kind: 'chaos', skillUid, ownerId: caster.id, team: caster.team,
          x: zx, y: zy, r: 115 * (caster.areaMult || 1), dmg: (12 + caster.lv * 2.2) * caster.atkMult * dmgUp,
          tick: 0.25, life: 4.0, maxLife: 4.0, color: '#9333ea'
        });
        this.spawnParticles(world, zx, zy, '#a855f7', 14, 180);
      }
      SFX.play('golden');
    }
    else if (sid === 'art') {
      this.castArt(caster, world, n);
    }
    else if (sid === 'meteor') { // ☄️ 하늘이 무너진다!: 절반은 적 근처, 절반은 아무 데나 (운빨)
      const M = CONFIG.METEOR;
      const cnt = Math.min(16, M.count + 2 * (n - 1));
      const foes = world.chars.filter((t) => t.alive && t.team !== caster.team);
      const R = M.r * (caster.areaMult || 1);
      const dmg = (M.dmg[0] + M.dmg[1] * (caster.lv || 1)) * (caster.atkMult || 1) * dmgUp;
      for (let i = 0; i < cnt; i++) {
        let x, y;
        if (i % 2 === 0 && foes.length) { const f = foes[randInt(0, foes.length - 1)]; x = f.x + rand(-60, 60); y = f.y + rand(-60, 60); }
        else { x = rand(80, CONFIG.W - 80); y = rand(70, CONFIG.H - 70); }
        const delay = M.delay + i * 0.12 + rand(0, 0.3);
        (world.warns = world.warns || []).push({ shape: 'circle', x: clamp(x, 40, CONFIG.W - 40), y: clamp(y, 40, CONFIG.H - 40), r: R,
          delay, maxDelay: delay, fired: false, life: 0.3, shake: 0.2, ally: true, src: 'u:meteor', ownerId: caster.id, team: caster.team, dmg });
      }
      SFX.play('golden');
    }
    else if (sid === 'clone') { // 👥 분신술!: 분신이 내 주위를 돌며 내 마법을 같이 씀 (피해 50%)
      const C = CONFIG.CLONE;
      const cnt = Math.min(4, 1 + n);
      world.clones = (world.clones || []).filter((k) => k.ownerId !== caster.id);
      for (let i = 0; i < cnt; i++) {
        world.clones.push({ ownerId: caster.id, slot: i, cnt, x: caster.x, y: caster.y, angle: caster.angle, life: C.life, maxLife: C.life });
      }
      this.spawnParticles(world, caster.x, caster.y, '#38bdf8', 22, 240);
      world.rings.push({ x: caster.x, y: caster.y, r: 10, maxR: 110, life: 0.4, maxLife: 0.4, color: '#0ea5e9' });
      SFX.play('golden');
    }
  },

  // 💥 폭발은 예술이다!: 적 하나 근처에 블랙홀 + 주변 지뢰 링. 블랙홀이 닫히면 붕괴 폭발 + 남은 지뢰 일제 폭발
  castArt(caster, world, n = 1) {
    const dmgUp = (1 + 0.3 * (n - 1)) * (CONFIG.ULT_POWER || 1); // 중복 ×n + 황카 배율
    const mines = Math.min(16, 6 + 2 * n);
    const A = CONFIG.ART;
    const enemies = world.chars.filter((t) => t.alive && t.team !== caster.team);
    let cx, cy;
    if (enemies.length) {
      const pick = enemies[randInt(0, enemies.length - 1)];
      cx = pick.x; cy = pick.y;
    } else {
      cx = rand(200, CONFIG.W - 200); cy = rand(160, CONFIG.H - 160);
    }
    cx = clamp(cx, 150, CONFIG.W - 150);
    cy = clamp(cy, 130, CONFIG.H - 130);
    const lv = caster.lv || 1;
    const holeUid = ++world.uidSeq;
    world.zones.push({ src: ENGINE.dmgSrc,
      kind: 'blackhole', skillUid: holeUid, ownerId: caster.id, team: caster.team,
      x: cx, y: cy, r: A.holeR * caster.areaMult, life: A.holeLife, maxLife: A.holeLife, tick: 999,
      color: '#4c1d95', dmg: (A.collapseDmg[0] + A.collapseDmg[1] * lv) * caster.atkMult * dmgUp
    });
    for (let i = 0; i < mines; i++) {
      const ang = (Math.PI * 2 * i) / mines + rand(-0.15, 0.15);
      const rr = A.mineRing * (caster.areaMult || 1) * rand(0.85, 1.15);
      world.zones.push({ src: ENGINE.dmgSrc,
        kind: 'mine', skillUid: ++world.uidSeq, holeUid, ownerId: caster.id, team: caster.team,
        x: clamp(cx + Math.cos(ang) * rr, 20, CONFIG.W - 20), y: clamp(cy + Math.sin(ang) * rr, 20, CONFIG.H - 20),
        r: 10, blastR: A.mineR * (caster.areaMult || 1), arm: A.mineArm, life: A.holeLife + 0.5, maxLife: A.holeLife + 0.5, tick: 999,
        color: '#ef4444', dmg: (A.mineDmg[0] + A.mineDmg[1] * lv) * caster.atkMult * dmgUp
      });
    }
    this.spawnParticles(world, cx, cy, '#7c3aed', 18, 200);
    SFX.play('golden');
  },

  // 👥 분신 위치·조준 (방장/솔로). 주인이 죽거나 시간 끝나면 사라짐
  updateClones(w, dt) {
    if (!w.clones || !w.clones.length) return;
    const C = CONFIG.CLONE;
    for (let i = w.clones.length - 1; i >= 0; i--) {
      const k = w.clones[i];
      const o = w.chars.find((c) => c.id === k.ownerId);
      k.life -= dt;
      if (!o || !o.alive || k.life <= 0) {
        this.spawnParticles(w, k.x, k.y, '#7dd3fc', 10, 160);
        w.clones.splice(i, 1);
        continue;
      }
      const a = (Math.PI * 2 * k.slot) / k.cnt + w.time * 0.9;
      const tx = clamp(o.x + Math.cos(a) * C.orbit, 20, CONFIG.W - 20), ty = clamp(o.y + Math.sin(a) * C.orbit, 20, CONFIG.H - 20);
      const f = Math.min(1, dt * 10);
      k.x += (tx - k.x) * f; k.y += (ty - k.y) * f;
      let best = null, bd = 1e9;
      for (const t of w.chars) {
        if (!t.alive || t.team === o.team) continue;
        const d = dist(k.x, k.y, t.x, t.y);
        if (d < bd) { bd = d; best = t; }
      }
      k.angle = best ? Math.atan2(best.y - k.y, best.x - k.x) : o.angle;
    }
  },

  // 블랙홀: 범위 안 적을 가운데로 끌어당김
  pullBlackhole(z, world, dt) {
    const A = CONFIG.ART;
    for (const t of world.chars) {
      if (!t.alive || t.team === z.team || t.id === z.ownerId) continue;
      const d = dist(z.x, z.y, t.x, t.y);
      if (d > z.r || d < 4) continue;
      const strength = A.pull * (0.35 + 0.65 * (1 - d / z.r));
      const step = Math.min(d - 2, strength * dt);
      t.x = clamp(t.x + ((z.x - t.x) / d) * step, t.r + 12, CONFIG.W - t.r - 12);
      t.y = clamp(t.y + ((z.y - t.y) / d) * step, t.r + 12, CONFIG.H - t.r - 12);
    }
  },

  // 범위 폭발 (칼날로 못 막음)
  explodeAt(x, y, radius, dmg, ownerId, team, skillUid, world, color = '#f97316') {
    const attacker = world.chars.find((c) => c.id === ownerId);
    world.rings.push({ x, y, r: 10, maxR: radius, life: 0.3, maxLife: 0.3, color });
    this.spawnParticles(world, x, y, color, 14, 230);
    for (const t of world.chars) {
      if (!t.alive || t.team === team || t.id === ownerId) continue;
      const d = dist(x, y, t.x, t.y);
      if (d > radius + t.r) continue;
      ENGINE.damageChar(t, dmg, attacker, world);
    }
    SFX.play('boom');
  }
});
