// 레벨업 카드: 시작 마법 3지선다, 일반 레벨업 3지선다(대성공 +2 / 황금카드 10%), 선택 적용, 황금카드 50:50 추첨

Object.assign(SPELLS, {
  // 시작 시 3회 연속 마법 선택용 3지선다 생성
  // 11/30z5: 기본 레이저 없음 → 첫 마법 고르기 전(마법 0개)엔 3장 다 대성공 (Lv.0→2, 리롤해도)
  generateInitialSpellChoices(c) {
    const ids = Object.keys(CONFIG.MAGICS);
    const first = !Object.values(c.magics || {}).some((v) => v > 0);
    const picked = [];
    while (picked.length < 3 && ids.length > 0) {
      const idx = randInt(0, ids.length - 1);
      const id = ids.splice(idx, 1)[0];
      const cur = c.magics[id] || 0;
      const info = CONFIG.MAGICS[id];
      if (first) {
        picked.push({
          type: 'magic', id, isEpic: true, gain: 2,
          name: info.name, icon: info.icon, color: '#7e22ce', bg: '#f3e8ff',
          badge: '대성공! Lv.0→2', desc: info.desc
        });
        continue;
      }
      picked.push({
        type: 'magic', id, isEpic: false, gain: 1,
        name: info.name, icon: info.icon, color: info.color, bg: info.bg,
        badge: cur === 0 ? '신규' : `Lv.${cur}→${cur + 1}`,
        desc: cur === 0 ? info.desc : info.up
      });
    }
    return picked;
  },

  // 일반 레벨업 3지선다 (10% 확률로 황금 카드 포함, +2단계 업그레이드는 보라색)
  generateChoices(c) {
    const pool = [];
    for (const id of Object.keys(CONFIG.MAGICS)) {
      const cur = c.magics[id] || 0;
      const info = CONFIG.MAGICS[id];
      const isEpic = cur > 0 && Math.random() < (CONFIG.EPIC_CHANCE ?? 0.22);   // 마법 대성공은 가진 것만 (11/30z5)
      const gain = isEpic ? 2 : 1;
      const nextLv = cur + gain;
      pool.push({
        type: 'magic', id, isEpic, gain,
        name: info.name, icon: info.icon, color: isEpic ? '#7e22ce' : info.color, bg: isEpic ? '#f3e8ff' : info.bg,
        badge: cur === 0 ? '신규' : isEpic ? `대성공! Lv.${cur}→${nextLv}` : `Lv.${cur}→${nextLv}`,
        desc: cur === 0 ? info.desc : info.up
      });
    }
    for (const id of Object.keys(CONFIG.STATS)) {
      const st = CONFIG.STATS[id];
      const isEpic = Math.random() < (CONFIG.EPIC_CHANCE ?? 0.22);   // 11/30z4: 스탯도 대성공 +2
      pool.push({
        type: 'stat', id, isEpic, gain: isEpic ? 2 : 1,
        name: st.name, icon: st.icon, color: isEpic ? '#7e22ce' : st.color, bg: isEpic ? '#f3e8ff' : st.bg,
        badge: isEpic ? '대성공! 스탯 +2' : '스탯',
        desc: st.desc   // 수치는 안 보여줌 (11/27)
      });
    }

    const choices = [];
    while (choices.length < 3 && pool.length > 0) {
      const idx = randInt(0, pool.length - 1);
      choices.push(pool.splice(idx, 1)[0]);
    }

    const golden = () => ({
      type: 'golden', id: 'golden', isGolden: true,
      name: '황금 카드', icon: '🃏', color: '#B45309', bg: '#FEF3C7',
      badge: '도박',
      desc: '궁극기 / 잭팟 / 스탯 / 꽝 여러 가지'
    });
    // 🃏 황카만 뽑기 모드 (온라인 옵션): 레벨업 선택지 3장이 전부 황금 카드
    if (ENGINE.mode === 'online' && ENGINE.goldenOnly) return [golden(), golden(), golden()];
    // 11/30h: 기본 3장 안에는 황금 카드 없음 → 선택창 위 '보너스 황금 카드'(rollLevelBonus)로만 뜸
    return choices;
  },

  applyChoice(c, choice, world) {
    if (!choice) return;
    if (choice.type === 'magic') {
      const gain = choice.gain || 1;
      c.magics[choice.id] = (c.magics[choice.id] || 0) + gain;
      if (!c.cooldowns[choice.id]) c.cooldowns[choice.id] = 0.08;
      if (choice.id === 'blades') this.ensureShieldSlots(c);
      this.comboCheck(c, world);   // 🔗 조합 켜짐/단계업 알림
    } else if (choice.type === 'stat') {
      if (!c.statCounts) c.statCounts = {};
      const gain = choice.gain || 1;   // 대성공 = +2
      c.statCounts[choice.id] = (c.statCounts[choice.id] || 0) + gain;
      if (choice.id === 'regen') c.regen = (c.regen || 0) + CONFIG.STAT_VALUES.regen * gain;
      this.recalcStats(c);
    } else if (choice.type === 'golden') {
      this.resolveGoldenCard(c, world);
    }
  },

  // 스탯 카드 장수 + 유물 보너스 → 실제 배율 다시 계산
  // 공격·범위: 1 + 0.25n (덧셈), 방어·쿨감: max × n/(n+k) (수렴). 유물(%)은 각각 더하기/곱하기로 얹음
  statParts(n, id) {
    const V = CONFIG.STAT_VALUES;
    if (id === 'atk') return V.atk * n;
    if (id === 'area') return V.area * n;
    if (id === 'armor') return V.armorPer ? Math.min(V.armorMax, 1 - Math.pow(V.armorPer, n)) : V.armorMax * n / (n + V.armorK);
    if (id === 'cdr') return V.cdrMax * n / (n + V.cdrK);
    return 0;
  },

  recalcStats(c) {
    if (!c) return;
    const V = CONFIG.STAT_VALUES;
    const n = (id) => (c.statCounts && c.statCounts[id]) || 0;
    const rb = c.relicBonus || {};
    if (c.baseAtk == null) { c.baseAtk = c.atkMult || 1; c.baseArea = c.areaMult || 1; c.baseCdr = c.cdrMult || 1; c.baseArmor = c.armor || 0; }
    c.atkMult = c.baseAtk * (1 + this.statParts(n('atk'), 'atk') + (rb.atk || 0) / 100);
    c.areaMult = c.baseArea * (1 + this.statParts(n('area'), 'area') + (rb.area || 0) / 100);
    const arm = 1 - (1 - c.baseArmor) * (1 - this.statParts(n('armor'), 'armor')) * (1 - (rb.armor || 0) / 100);
    c.armor = Math.min(V.armorMax, arm);
    // 11/30z15: 85% 꽉 찬 뒤로 더 받은 방어력 카드는 한 방마다 고정 피해 감소 (최소 1은 들어감)
    const capCards = V.armorPer ? Math.ceil(Math.log(1 - V.armorMax) / Math.log(V.armorPer)) : 99;
    c.armorFlat = Math.max(0, n('armor') - capCards) * (V.armorFlat || 0);
    const cdrRed = 1 - (1 - this.statParts(n('cdr'), 'cdr')) * (1 - (rb.cdr || 0) / 100);
    c.cdrMult = c.baseCdr * (1 - Math.min(V.cdrMax, cdrRed));
  },

  // 🃏 황금 카드 결과 (11/27z3): CONFIG.GOLDEN_ODDS — 궁극기 30 / 💎잭팟 5 / 스탯 30 / 🎁반전 5 | 💩똥 15 / 👹적 분노 8 / 🐌느림보 7
  // 이미 있는 궁극기가 또 나오면 ×2, ×3 … (개수·피해 ↑, ultimates.js)
  rollGolden() {
    const O = CONFIG.GOLDEN_ODDS;
    const total = Object.values(O).reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (const [k, v] of Object.entries(O)) { if ((r -= v) < 0) return k; }
    return 'stat';
  },

  // 🎁 레벨업 보너스 황금 카드 (11/30g): 레벨업 선택창 위에 일정 확률로 뜸 → 누르면 룰렛, 스킵 가능 (선택과 별개)
  rollLevelBonus(c) {
    if (ENGINE.mode === 'online' && ENGINE.goldenOnly) return false;   // 황카만 모드는 이미 전부 황카
    return Math.random() < (CONFIG.LEVEL_BONUS_GOLDEN || 0) + ((c && c.goldenBonus) || 0); // goldenBonus: 운명의 금화 유물 +5%p
  },

  resolveGoldenCard(c, world, bonus = false) {
    const kind = this.rollGolden();
    const ultKeys = Object.keys(CONFIG.ULTIMATES);
    const pickedUlt = ultKeys[randInt(0, ultKeys.length - 1)];
    const statKeys = Object.keys(CONFIG.STATS);
    const pickedStat = statKeys[randInt(0, statKeys.length - 1)];
    // 💎 잭팟 (11/30z3): 가진 마법만 → 마법 8종 + 스탯 전부 중 아무거나 +2
    const jackPool = [...Object.keys(CONFIG.MAGICS).map((id) => ['magic', id]), ...statKeys.map((id) => ['stat', id])];
    const [jackType, jackId] = jackPool[randInt(0, jackPool.length - 1)];
    const pickedMagic = jackType === 'magic' ? jackId : null;
    const JK = jackType === 'magic' ? CONFIG.MAGICS[jackId] : CONFIG.STATS[jackId];
    // 🌟 특급 (11/30z3): 궁극기 2개 — 따로 뽑아서 같은 게 나오면 ×2
    const pickedUlt2 = ultKeys[randInt(0, ultKeys.length - 1)];
    const nextLv = ((c.ultLv || {})[pickedUlt] || 0) + 1;
    const U = CONFIG.ULTIMATES[pickedUlt];
    const ultLabel = `${U.icon} ${U.name}${nextLv > 1 ? ` ×${nextLv}` : ''}`;
    const ultTag = (id, plus) => { const u = CONFIG.ULTIMATES[id], lv = ((c.ultLv || {})[id] || 0) + plus; return `${u.icon} ${u.name}${lv > 1 ? ` ×${lv}` : ''}`; };
    const doubleLabel = pickedUlt2 === pickedUlt ? ultTag(pickedUlt, 2) : `${ultTag(pickedUlt, 1)} + ${ultTag(pickedUlt2, 1)}`;
    const label = {
      double: `🌟 특급! ${doubleLabel}`,
      ult: `🎉 ${ultLabel}`,
      twist: `🎁 꽝인 줄 알았지? ${ultLabel}`,
      jackpot: `💎 잭팟! ${JK.icon || ''} ${JK.name || jackId} +2`,
      stat: `📈 ${CONFIG.STATS[pickedStat].icon} ${CONFIG.STATS[pickedStat].name} +1`,
      poop: '💩 꽝!',
      enrage: '👹 적 분노!',
      snail: '🐌 느림보!'
    }[kind];
    const tone = (kind === 'jackpot' || kind === 'double') ? 'jackpot' : (kind === 'poop' || kind === 'enrage' || kind === 'snail') ? 'bust' : 'win';

    if (c.isLocal) {
      UI.playRoulette(label, tone, kind === 'twist', bonus);
    } else if (!c.isBot && typeof NET !== 'undefined' && NET.active && NET.isHost) {
      // 참가자 화면에서도 룰렛이 돌고 멈춘 뒤 결과 공개 (11/27z7: 전엔 결과 배너가 바로 떠서 미리 보였음)
      NET.sendToPeer(c.id, { type: 'roulette', label, tone, twist: kind === 'twist', bonus });
    }
    const tell = (text, color, sub) => { // 본인에게 큰 배너
      if (c.isLocal) UI.showDramatic(text, color, sub);
      else if (!c.isBot && NET.active && NET.isHost) NET.sendToPeer(c.id, { type: 'dramatic', text, color, sub });
    };

    const applyResult = () => {
      // 11/30: 죽어 있어도 보상은 줌 (전엔 '!c.alive면 return' → 파티에서 죽은 채 고르거나 룰렛 도는 2초 사이에 죽으면 보상이 사라졌음)
      const say = (text, color) => { if (world && c.alive) world.texts.push({ x: c.x, y: c.y - c.r - 22, text, color, life: 1.4 }); };
      const giveUlt = (id) => {
        if (!c.ultLv) c.ultLv = {};
        if (!c.ultimates.includes(id)) c.ultimates.push(id);
        c.ultLv[id] = (c.ultLv[id] || 0) + 1;
        c.ultCooldowns[id] = 0.4;
      };
      if (kind === 'ult' || kind === 'twist') {
        giveUlt(pickedUlt);
        SFX.play('golden');
        const n = c.ultLv[pickedUlt];
        say(`${U.name}${n > 1 ? ` ×${n}` : ''}!`, '#d97706');
      } else if (kind === 'double') {   // 🌟 특급: 궁극기 2개
        giveUlt(pickedUlt); giveUlt(pickedUlt2);
        SFX.play('golden');
        say(`🌟 ${doubleLabel}`, '#d97706');
        if (world) for (let k = 0; k < 3; k++) world.rings.push({ x: c.x, y: c.y, r: 10, maxR: 90 + k * 50, life: 0.35 + k * 0.12, maxLife: 0.35 + k * 0.12, color: '#f59e0b' });
      } else if (kind === 'jackpot') {
        if (jackType === 'magic') this.applyChoice(c, { type: 'magic', id: jackId, gain: 2 }, world);
        else { this.applyChoice(c, { type: 'stat', id: jackId }, world); this.applyChoice(c, { type: 'stat', id: jackId }, world); }
        SFX.play('golden');
        say(`💎 ${JK.name || jackId} +2`, '#d97706');
        if (world) { // 동전 파티클 + 금색 링
          for (let k = 0; k < 3; k++) world.rings.push({ x: c.x, y: c.y, r: 10, maxR: 90 + k * 50, life: 0.35 + k * 0.12, maxLife: 0.35 + k * 0.12, color: '#f59e0b' });
          this.spawnParticles(world, c.x, c.y, '#fbbf24', 30, 300);
          this.spawnParticles(world, c.x, c.y, '#f59e0b', 20, 200);
        }
      } else if (kind === 'stat') {
        this.applyChoice(c, { type: 'stat', id: pickedStat }, world);
        SFX.play('golden');
        say(`${CONFIG.STATS[pickedStat].name} +1`, '#16a34a');
      } else if (kind === 'poop') {
        if (c.alive) c.poopTimer = 5.0;
        if (c.isLocal) SFX.play('poop');
        tell('똥!똥!똥!', '#92400e', '5초간 행동 불가');
      } else if (kind === 'enrage') { // 👹 적(상대) 전원 10초간 공격 속도 ×1.5
        for (const t of (world ? world.chars : [])) {
          if (!t.alive || t.team === c.team) continue;
          t.enrageT = 10;
          if (!t.isSmallMob) world.texts.push({ x: t.x, y: t.y - t.r - 16, text: '👹', color: '#dc2626', life: 1.2 });
        }
        if (c.isLocal) SFX.play('poop');
        tell('적 분노!', '#dc2626', '10초간 적 공격 속도 ×1.5');
      } else if (kind === 'snail') { // 🐌 8초간 내 마법 쿨타임 2배
        c.snailT = 8;
        if (c.isLocal) SFX.play('poop');
        say('🐌', '#78350f');
        tell('느림보!', '#78350f', '8초간 내 마법 쿨타임 2배');
      }
    };

    if (c.isBot) applyResult();
    else setTimeout(applyResult, kind === 'twist' ? 2750 : 1950); // 룰렛 멈춘 뒤 (참가자도 같은 타이밍)
  }
});
