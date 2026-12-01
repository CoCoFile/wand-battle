// SPELLS 본체: 파티클 생성, 마법별 기본 쿨타임 표, 시전 디스패처
// 나머지 SPELLS 기능은 shield.js / choices.js / ultimates.js 에서 Object.assign 으로 붙임

const SPELLS = {
  // 🚀 11/30z30 렉 줄이기: 같은 주인·종류 장판이 거의 같은 자리에 또 깔리면 새로 안 만들고 기존 걸 갱신
  // (적은 같은 주인·종류 장판을 0.3초에 한 번만 맞아서 겹쳐 깔아도 딜은 안 늘었음 → 딜 그대로, 장판 수만 줄어듦)
  addZone(w, z) {
    if (!w) return z;
    if (z._zid == null) z._zid = (w._zidSeq = (w._zidSeq || 0) + 1);
    if (z.kind === 'mine' || z.kind === 'blackhole') { w.zones.push(z); return z; }
    const key = `${z.ownerId}:${z.kind}:${z.stack || ''}:${z.src || ''}`;
    const idx = w._zoneIdx || (w._zoneIdx = new Map());
    let arr = idx.get(key);
    if (!arr) idx.set(key, (arr = []));
    if (arr.length > 24) { arr = arr.filter((e) => e.life > 0); idx.set(key, arr); }
    for (const e of arr) {
      if (e.life <= 0) continue;
      const near = Math.max(e.r, z.r) * 0.55;
      if (Math.abs(e.x - z.x) < near && Math.abs(e.y - z.y) < near) {
        // 12/01b: 내 편 장판은 겹치면 딜이 쌓임 → 합칠 때 '겹(parts)'으로 들고 있다가 살아 있는 겹의 피해를 다 더함
        if (!e.parts) e.parts = [{ dmg: e.dmg || 0, life: e.life }];
        e.parts.push({ dmg: z.dmg || 0, life: z.life });
        e.dmg = e.parts.reduce((s, p) => s + p.dmg, 0);
        e.r = Math.max(e.r, z.r);
        e.life = Math.max(e.life, z.life); e.maxLife = Math.max(e.maxLife || 0, z.maxLife || 0);
        if (z.shred) e.shred = Math.max(e.shred || 0, z.shred);
        return e;
      }
    }
    if (arr.length >= 40) { let o = null; for (const e of arr) if (e.life > 0 && (!o || e.life < o.life)) o = e; if (o) o.life = 0; }   // 한 종류 최대 40개
    arr.push(z);
    w.zones.push(z);
    return z;
  },

  spawnParticles(world, x, y, color, count = 8, speed = 130) {
    if (!world) return;
    const np = world.particles.length;                         // 🚀 11/30z30: 파티클 많으면 줄이고, 너무 많으면 생략
    if (np > 900) return;
    if (np > 450) count = Math.min(count, 2);
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(speed * 0.35, speed);
      const life = rand(0.25, 0.5);
      world.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: rand(2.5, 5),
        color,
        life,
        maxLife: life
      });
    }
  },

  baseCooldown(mid, lv) {
    const table = {
      laser: 1.05,
      fireball: 1.45,
      frost: 1.8,
      poison: 1.9,
      boomerang: 1.5,
      scatter: 1.35
    };
    const base = table[mid] || 1.3;
    return Math.max(0.45, base * Math.pow(0.96, Math.max(0, lv - 1)));
  },

  cast(c, mid, lv, world) {
    const caster = SPELL_CASTERS[mid];
    if (!caster) return;
    ENGINE.dmgSrc = mid;                                       // 📊 기술별 딜
    const wandLen = wandTipDist(c);
    const ox = c.x + Math.cos(c.angle) * wandLen;
    const oy = c.y + Math.sin(c.angle) * wandLen;
    const shots = spellShotCount(lv) + (ENGINE.isHellFoe(c) ? ENGINE.hellMod('shots') : 0); // 😈 탄막 +1
    // Lv.8부터는 모양·크기·한 발 피해는 Lv.7 그대로, 남는 레벨은 over 배율로만 (화력이 레벨에 비례하게, 11/27r)
    const lvEff = Math.min(lv, CONFIG.MAX_SHOTS - 1);
    const over = spellOverMult(lv) * spellLevelDamp(mid, lvEff);
    const skillUid = ++world.uidSeq;
    const spreadStep = (count, baseStep, maxTotal) =>
      count <= 1 ? 0 : Math.min(baseStep, maxTotal / (count - 1));
    const tSize = ENGINE.tuneOf(mid, 'size', c), tSpd = ENGINE.tuneOf(mid, 'speed', c); // 🧪 크기·속도 조정
    const areaKeep = c.areaMult, nProj = world.projs.length;
    if (tSize !== 1) c.areaMult = (c.areaMult || 1) * tSize;
    caster(c, lvEff, world, { wandLen, ox, oy, shots, over, skillUid, spreadStep });
    c.areaMult = areaKeep;
    if (tSpd !== 1) for (let i = nProj; i < world.projs.length; i++) { world.projs[i].vx *= tSpd; world.projs[i].vy *= tSpd; }
    // 👥 분신술: 분신마다 그 자리에서 같은 마법을 피해 50%로 한 번 더 (11/27z3)
    if (!c._inClone && world.clones && world.clones.length) {
      const mine = world.clones.filter((k) => k.ownerId === c.id);
      if (mine.length) {
        const sx = c.x, sy = c.y, sa = c.angle, sk = c.atkMult;
        c._inClone = true;
        c.atkMult = sk * CONFIG.CLONE.dmg;
        try {
          for (const k of mine) { c.x = k.x; c.y = k.y; c.angle = k.angle; this.cast(c, mid, lv, world); }
        } finally {
          c.x = sx; c.y = sy; c.angle = sa; c.atkMult = sk; c._inClone = false;
        }
      }
    }
  }
};
