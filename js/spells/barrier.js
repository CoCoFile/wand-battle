// 🫧 보호막 (상시 유지형, 11/27q): 최대 HP의 일부만큼 받는 피해를 먼저 흡수 (방어력 계산 뒤)
// 11/30b: + 켜져 있는 동안 받는 피해 감소(barrierArmor) + 상시 체력 재생
// 다 깨지면 주변 적에게 폭발 피해 → delay초 뒤(레벨·쿨타임 카드로 빨라짐) 다시 꽉 참
// 흡수는 combat.js damageChar 에서. 파괴 광선(즉사)은 못 막음

Object.assign(SPELLS, {
  barrierCfg(c) {
    const B = CONFIG.BARRIER;
    const lv = c.magics?.barrier || 0;
    const em = ENGINE.isStageMode() && c.team !== 1 ? B.enemyMult : 1;   // 솔로·파티의 적은 방어·회복 절반
    return {
      max: Math.round(c.maxHp * Math.min(B.capMax, B.cap[0] + B.cap[1] * lv) * em),   // 적은 흡수량도 절반 (11/30c: 최대 100%라)
      delay: Math.max(B.delayMin, B.delay[0] - B.delay[1] * lv) * (c.cdrMult || 1),
      armor: Math.min(B.armorMax, B.armor[0] + B.armor[1] * lv) * em,        // 🛡️ 켜져 있는 동안 받는 피해 감소
      regen: Math.min(B.regenMax, B.regen[0] + B.regen[1] * lv) * em         // 💚 초당 최대 HP 비율 회복 (상시)
    };
  },

  updateBarrier(c, dt, world) {
    if (!((c.magics?.barrier || 0) > 0)) { c.barrier = 0; c.barrierMax = 0; c.barrierArmor = 0; return; }
    const cfg = this.barrierCfg(c);
    c.barrierMax = cfg.max;
    c.barrierArmor = c.barrier > 0 ? cfg.armor : 0;
    if (c.alive && c.hp < c.maxHp) c.hp = Math.min(c.maxHp, c.hp + c.maxHp * cfg.regen * dt); // 💚 체젠
    if (c.barrier == null) c.barrier = cfg.max;             // 처음 얻으면 바로 꽉 참
    if (c.barrier > cfg.max) c.barrier = cfg.max;
    // 11/30z15: 안 깨진 보호막은 계속 천천히 참 — 초당 = 내 체력 재생량(체젠 카드·유물 + 보호막 자체 체젠) × regenShare
    const B = CONFIG.BARRIER;
    if (c.barrier > 0 && c.barrier < cfg.max) {
      const hpRegen = (c.regen || 0) + c.maxHp * ((c.regenPct || 0) + cfg.regen);
      c.barrier = Math.min(cfg.max, c.barrier + hpRegen * (B.regenShare ?? 1) * dt);
    }
    if (c.barrierCd > 0) {
      c.barrierCd = Math.max(0, c.barrierCd - dt);
      if (c.barrierCd === 0) {
        c.barrier = cfg.max;                                  // 재충전
        if (world) world.rings.push({ x: c.x, y: c.y, r: c.r, maxR: c.r + 22, life: 0.3, maxLife: 0.3, color: '#22d3ee' });
        if (c.isLocal) SFX.play('shieldUp');
      }
    }
  },

  // damageChar 에서 호출: 흡수하고 남은 피해 반환
  // 11/30z15: 보호막이 1이라도 남아 있으면 그 한 방은 전부 막음 (넘친 피해도 안 들어옴) → 모자라면 깨짐
  absorbBarrier(c, dmg, world, attacker) {
    if (!(c.barrier > 0)) return dmg;
    const src = ENGINE.dmgSrc || '';
    if (src === 'boss' || src.startsWith('b:')) {          // 11/30z24: 보스 필살기는 예외 — 남은 만큼만 막고 넘친 피해는 체력으로
      const used = Math.min(c.barrier, dmg);
      c.barrier -= used;
      c.dmgAbsorbed = (c.dmgAbsorbed || 0) + used;
      SPELLS.onBarrierAbsorb(c, attacker, world);
      if (c.barrier <= 0.5) this.breakBarrier(c, world);
      return dmg - used;
    }
    c.barrier -= dmg;
    c.dmgAbsorbed = (c.dmgAbsorbed || 0) + dmg;              // 🧪 흡수 누적
    SPELLS.onBarrierAbsorb(c, attacker, world);             // 🔗 가시 갑옷 3단계
    if (c.barrier <= 0.5) this.breakBarrier(c, world);
    return 0;
  },

  // 다 깨짐 → 주변 폭발 + 재충전 대기
  breakBarrier(c, world) {
    const B = CONFIG.BARRIER;
    const prevSrc = ENGINE.dmgSrc;
    ENGINE.dmgSrc = 'barrier';
    const lv = c.magics?.barrier || 1;
    c.barrier = 0;
    c.barrierCd = this.barrierCfg(c).delay;
    if (!world) return;
    const R = B.burstR * (c.areaMult || 1);
    const enemySide = ENGINE.isStageMode() && c.team !== 1;
    const dmg = (B.dmg[0] + B.dmg[1] * lv) * (c.atkMult || 1) * spellLevelDamp('barrier', lv) * (enemySide ? 0.5 : 1);
    world.rings.push({ x: c.x, y: c.y, r: c.r, maxR: R, life: 0.3, maxLife: 0.3, color: '#06b6d4' });
    this.spawnParticles(world, c.x, c.y, '#67e8f9', 14, 220);
    world.texts.push({ x: c.x, y: c.y - c.r - 20, text: '팡!', color: '#0891b2', life: 0.6 });
    for (const t of world.chars) {
      if (!t.alive || t.team === c.team || t.id === c.id) continue;
      if (dist(c.x, c.y, t.x, t.y) <= R + t.r) ENGINE.damageChar(t, dmg, c, world);
    }
    this.onExplosion(c, world, c.x, c.y, R, dmg);            // 🔗 불!화염!폭발! (보호막 팡도 폭발)
    this.onBarrierBreak(c, world);                           // 🔗 가시 갑옷
    if (c.isLocal) SFX.play('shieldHit');
    ENGINE.dmgSrc = prevSrc;
  }
});
