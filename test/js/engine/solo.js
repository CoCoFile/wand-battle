// 솔로 아케이드: 시작, 스테이지별 적/보스/슬라임 스폰, 레벨업 선택 모달 흐름, 다음 스테이지

Object.assign(ENGINE, {
  startSolo() {
    SFX.init();
    PROFILE.touch(PROFILE.currentId());
    this.matchStartedAt = Date.now();
    this.usedManual = false;
    this.mode = 'solo';
    this.stage = 1;
    this.paused = false;
    this.userPaused = false;
    this.runEnded = false;
    this.localId = 'player';
    this.resetHellMods();      // 😈 광기 특별 강화 초기화
    this.soloRerolls = 1;      // 🎲 시작 1장 + 스테이지 클리어마다 +1 (쌓임), 금화 유물 +1~2
    this.soloInitialDrafts = 3;
    this.soloPendingLevels = 0;
    this.soloStageCleared = false;
    this.soloNextStageTimer = 0;
    this.soloCurrentChoices = [];

    const w = this.createEmptyWorld();
    const playerName = sanitizeName($('#input-name').value, '나(마법사)');
    const player = this.makeChar({
      id: 'player',
      name: playerName,
      color: CONFIG.PLAYER_COLOR,
      team: 1,
      isLocal: true,
      x: CONFIG.W * 0.5,
      y: CONFIG.H * 0.5,
      maxHp: CONFIG.HP.solo,
      magics: {},
      noBaseLaser: true,
      title: ACCOUNT.myTitle()   // 🏷️
    });
    w.chars.push(player);
    if (ACCOUNT.loggedIn()) {
      RELICS.apply(player, ACCOUNT.equippedList()); // 🎒 유물
      this.soloRerolls += player.extraRerolls || 0;
    }
    this.world = w;

    this.spawnSoloStageEnemies(1);

    UI.hideAllModals();
    UI.showScreen('game');
    $('#online-bottom-dock').classList.add('hidden');
    $('#btn-manual-toggle').classList.toggle('hidden', !this.manualAllowed()); // 수동 조작은 쉼터만
    $('#btn-speed').classList.remove('hidden');
    $('#btn-pause').classList.remove('hidden');      // ⏸️ (중단은 일시정지 창에서)
    $('#btn-quit-game').classList.add('hidden');
    $('#modal-pause').classList.add('hidden');
    this.cycleSoloSpeed(this.soloSpeed);
    this.toggleManualControl(this.manualControl);
    $('#hud-mode-badge').textContent = `SOLO · ${(CONFIG.DIFFICULTY[this.difficulty] || {}).label || ''}`;
    $('#hud-mode-badge').className = 'px-2 py-0.5 rounded-lg bg-orange-500 text-white text-[11px] font-black shrink-0';
    RENDER.resize();
    UI.updateHUD();
    this.openNextSoloChoice();
  },

  spawnSoloStageEnemies(stage) {
    const w = this.world;
    if (!w) return;
    const B = CONFIG.SOLO;
    const D = CONFIG.DIFFICULTY[this.difficulty] || CONFIG.DIFFICULTY.normal;
    const at = ([base, inc]) => base + inc * (stage - 1);
    // 후반 완화된 '체감 스테이지': lateFrom 이후는 lateMult 배속으로만 증가 (HP·공격력·쿨타임에만 사용)
    const lateFrom = D.lateFrom ?? B.lateFrom;
    const lateMult = D.lateMult ?? B.lateMult; // 난이도별로 덮어쓸 수 있음 (만용은 완화 덜 함)
    const eff = stage <= lateFrom ? stage : lateFrom + (stage - lateFrom) * lateMult;
    const atP = ([base, inc]) => base + inc * (eff - 1);
    const allies = w.chars.filter((c) => c.alive && c.team === 1 && !c.isSmallMob);
    const extra = Math.max(0, allies.length - 1); // 파티 인원 추가분
    // 🖤 광기 마지막 9단계 (991~999): 30단계 묶음이 끝나고 남는 구간 → 대마왕만 (11/30r)
    const finale = !!(D.maxStage && stage > D.maxStage - (D.maxStage % (D.enrageEvery || 30)));
    if (finale && stage === D.maxStage - (D.maxStage % (D.enrageEvery || 30)) + 1) {
      UI.broadcastDramatic('👑 최후의 구간', '#7f1d1d', `${D.maxStage}단계까지 대마왕만 나옵니다`, 'ult');
    }
    const isBossStage = finale || stage % B.boss.every === 0;
    const baseCount = isBossStage
      ? Math.min(B.mage.bossStageMax || 99, Math.floor(at(B.mage.bossStageCount)))
      : Math.min(B.mage.countMax, Math.floor(at(B.mage.count)));
    const enemyCount = finale ? 0 : Math.round(baseCount * (1 + CONFIG.PARTY.enemyCountPer * extra));
    const farFromAllies = () => {
      for (let tries = 0; tries < 12; tries++) {
        const x = rand(120, CONFIG.W - 120);
        const y = rand(120, CONFIG.H - 120);
        if (allies.every((a) => dist(x, y, a.x, a.y) >= 220)) return [x, y];
      }
      return [rand(120, CONFIG.W - 120), rand(120, CONFIG.H - 120)];
    };
    const allMagicIds = Object.keys(CONFIG.MAGICS);
    const usedNames = [];

    for (let i = 0; i < enemyCount; i++) {
      const [ex, ey] = farFromAllies();
      const magics = { laser: 1 };
      if (stage >= B.mage.extraMagicFrom) {
        // 3스테이지 1개 → 6스테이지 2개 → 9스테이지 3개 (11/27: 2스테이지마다 → 3스테이지마다, 7스테이지 벽 완화)
        const extraCnt = Math.min(B.mage.extraMagicMax, 1 + Math.floor((stage - B.mage.extraMagicFrom) / B.mage.extraMagicEvery));
        for (let k = 0; k < extraCnt; k++) {
          const mid = allMagicIds[randInt(0, allMagicIds.length - 1)];
          magics[mid] = (magics[mid] || 0) + 1;
        }
      }
      const name = pickName(CONFIG.ENEMY_NAMES, usedNames);
      usedNames.push(name);
      const enemy = this.makeChar({
        id: `enemy_${stage}_${i}_${Date.now()}`,
        name,
        color: CONFIG.ENEMY_COLORS[i % CONFIG.ENEMY_COLORS.length],
        team: 2,
        isBot: true,
        x: ex,
        y: ey,
        maxHp: Math.round(atP(B.mage.hp) * D.enemyHp),
        atkMult: atP(B.mage.atk) * D.enemyAtk,
        cdrMult: Math.max(B.mage.cdrMin, atP(B.mage.cdr)) * D.enemyCdr,
        xpReward: Math.round(at(B.mage.xp)),
        magics
      });
      SPELLS.ensureShieldSlots(enemy);
      w.chars.push(enemy);
    }

    if (isBossStage) {
      const bossTier = Math.min(stage / B.boss.every - 1, CONFIG.BOSS_NAMES.length - 1); // 0 = 동네 대마왕 … 9 = 대마왕
      const boss = this.makeChar({
        id: `boss_${stage}_${Date.now()}`,
        name: CONFIG.BOSS_NAMES[bossTier],
        color: CONFIG.BOSS_COLOR,
        team: 2,
        isBot: true,
        isBoss: true,
        x: CONFIG.W * 0.5,
        y: 130,
        maxHp: Math.round((B.boss.hp[0] + B.boss.hp[1] * (eff - B.boss.every)) * (D.bossHp ?? D.enemyHp) * (1 + CONFIG.PARTY.bossHpPer * extra)),
        atkMult: (B.boss.atk[0] + B.boss.atk[1] * (eff - B.boss.every)) * (D.bossAtk ?? D.enemyAtk),
        cdrMult: B.boss.cdr * D.enemyCdr,
        xpReward: B.boss.xp,
        magics: { ...B.boss.magics }
      });
      boss.bossTier = bossTier;       // 👑 왕관 모양 + 필살기 종류
      SPELLS.ensureShieldSlots(boss);
      w.chars.push(boss);
    }

    // 작은 슬라임 (공격 안 함, 처치 시 회복 구슬)
    for (let s = 0; s < (finale ? 0 : B.slime.count); s++) {
      w.chars.push(this.makeChar({
        id: `slime_${stage}_${s}_${Date.now()}`,
        name: '작은 슬라임',
        color: '#22C55E',
        team: 2,
        isBot: true,
        isSmallMob: true,
        noAttack: true,
        x: rand(120, CONFIG.W - 120),
        y: rand(120, CONFIG.H - 120),
        maxHp: Math.round(at(B.slime.hp)),
        xpReward: B.slime.xp
      }));
    }

    // 📈 광기 30단계 이후: 단계마다 조금씩 복리로 세짐 (11/30s)
    const PS = D.postScale;
    if (PS && stage > PS.from) {
      const hpM = Math.pow(1 + PS.hp, stage - PS.from), atkM = Math.pow(1 + PS.atk, stage - PS.from);
      for (const c of w.chars) {
        if (c.team === 1 || c.isSmallMob || c.postScaled) continue;
        c.postScaled = true;
        c.maxHp = Math.round(c.maxHp * hpM); c.hp = c.maxHp;
        c.atkMult = (c.atkMult || 1) * atkM;
      }
    }
    for (const c of w.chars) if (c.team !== 1) this.applyHellMods(c); // 😈 특별 강화
    this.spawnBouncers(w); // 바운스 지뢰 새로 깔기
  },

  openNextSoloChoice() {
    const player = this.getLocalChar();
    if (!player || !player.alive) return;

    const titleEl = $('#solo-choice-title');
    const subEl = $('#solo-choice-sub');

    if (this.soloInitialDrafts > 0) {
      this.paused = true;
      const step = 4 - this.soloInitialDrafts;
      if (titleEl) titleEl.textContent = `시작 마법 선택 (${step} / 3)`;
      this.soloBonusGolden = false;
      this.soloCurrentChoices = SPELLS.generateInitialSpellChoices(player);
      this.renderSoloChoiceModal();
      return;
    }

    if (this.soloPendingLevels > 0) {
      this.paused = true;
      if (titleEl) titleEl.textContent = `레벨 업! Lv.${player.lv}`;
      this.soloCurrentChoices = SPELLS.generateChoices(player);
      this.soloBonusGolden = SPELLS.rollLevelBonus(player);          // 🎁 보너스 황카 (11/30g)
      this.renderSoloChoiceModal();
      return;
    }

    $('#modal-solo-choice')?.classList.add('hidden');
    this.paused = false;
    this.showSoloStageClearIfReady();
  },

  // ♾️ 만용 30단계 엔딩에서 '무한모드 진입' (11/30t13): 난이도를 inf 로 바꾸고 31단계로 이어감
  enterEndless() {
    const D = CONFIG.DIFFICULTY[this.difficulty] || {};
    if (!D.endless || !CONFIG.DIFFICULTY[D.endless]) return;
    this.difficulty = D.endless;
    const E = CONFIG.DIFFICULTY[this.difficulty];
    if (this.mode === 'solo') {
      $('#modal-solo-ending').classList.add('hidden');
      this.runEnded = false; this.paused = false;
      $('#hud-mode-badge').textContent = `SOLO · ${E.label}`;
      this.soloNextStageTimer = Math.max(0.001, CONFIG.SOLO_NEXT_DELAY);
      UI.showDramatic('♾️ 무한모드', '#0f172a', `${E.maxStage}단계까지 · 클리어하면 심장 ${E.finalFrags}개`, 'ult');
    } else if (this.isParty() && NET.isHost && this.world) {
      NET.broadcast({ type: 'endless', difficulty: this.difficulty });
      this.onEndlessJoined();
      this.world.nextStage = this.stage + 1;
      this.world.nextStageTimer = CONFIG.PARTY.clearDelay;
      UI.broadcastDramatic('♾️ 무한모드', '#0f172a', `${E.maxStage}단계까지 다 같이`, 'ult');
    }
  },

  // 파티: 결과창 닫고 다시 진행 상태로 (방장·참가자 공통)
  onEndlessJoined() {
    $('#modal-on-over').classList.add('hidden');
    this.runEnded = false;
    this.recordSubmitted = false;   // 무한모드 끝나면 기록 다시 저장
    this.recordIsNew = false;
  },

  // 이 스테이지 클리어하면 심장 조각? (끝없는 난이도: 광기 = 30부터 fragEvery 마다, 무한 = fragAt 목록만)
  fragStage(D, stage) {
    if (D.ending || stage < CONFIG.ENDING_STAGE) return false;
    if (D.fragAt) return D.fragAt.includes(stage);
    return (stage - CONFIG.ENDING_STAGE) % (D.fragEvery || 10) === 0;
  },

  // 스테이지 클리어 창: 레벨업 선택이 남아 있으면 미뤘다가, 선택이 다 끝나면 띄움
  showSoloStageClearIfReady() {
    if (!this.soloStageCleared) return;
    if (this.soloInitialDrafts > 0 || this.soloPendingLevels > 0) return;
    if (this.soloNextStageTimer > 0) return; // 이미 넘어가는 중
    const D = CONFIG.DIFFICULTY[this.difficulty] || {};
    const finalHell = D.maxStage && this.stage >= D.maxStage;  // 🖤 광기 999 돌파 → '내가 졌다' (11/30o)
    const locked = CONFIG.TEST_BUILD && typeof DEVPANEL !== 'undefined' && DEVPANEL.flags.lock; // 🧪 스테이지 고정: 엔딩 없이 계속
    if (!locked && ((D.ending && this.stage >= CONFIG.ENDING_STAGE) || finalHell)) { // 🎉 엔딩
      this.paused = true;
      this.runEnded = true;
      const me = this.getLocalChar();
      const endStage = (finalHell ? D.maxStage : CONFIG.ENDING_STAGE) + 1;
      const r = PROFILE.submit(PROFILE.currentId(), 'solo', this.difficulty, endStage, me.lv);
      TELEMETRY.record(me, { mode: 'solo', cleared: true });
      RANKING.submit({ difficulty: this.difficulty, stage: endStage, lv: me.lv, cleared: true });
      const nFrag = finalHell ? (D.finalFrags || 1) : 1;   // ♾️ 무한 999 = 만용 심장 3개
      const frag = ACCOUNT.addFragment(this.difficulty, nFrag); // 💛 심장 조각
      $('#solo-ending-title').textContent = finalHell ? D.finalText : (D.winText || '대마왕 심규형 토벌!');
      $('#solo-ending-desc').textContent = finalHell
        ? `${D.label} · STAGE ${D.maxStage} 돌파 · Lv.${me.lv}${r.isNew ? '  🏆 신기록!' : ''}`
        : `${D.label} · 대마왕 심규형 토벌 · Lv.${me.lv}${r.isNew ? '  🏆 신기록!' : ''}`;
      UI.renderBuildSummary($('#solo-ending-build'), me);
      $('#solo-ending-reward').textContent = frag ? `+${nFrag} ${frag.icon} ${frag.name}` : (ACCOUNT.enabled() ? '로그인하면 심장 조각을 모아 유물을 뽑을 수 있어요' : '');
      $('#btn-ending-endless').classList.toggle('hidden', !(D.endless && !finalHell));   // ♾️ 만용 30 엔딩 → 무한모드 선택
      $('#modal-solo-ending').classList.remove('hidden');
      SFX.play('golden');
      return;
    }
    if (!D.ending && this.stage === CONFIG.ENDING_STAGE && D.winText) {
      UI.showDramatic(D.winText, '#dc2626', `${CONFIG.ENDING_STAGE}스테이지 돌파`); // 광기: 배너만, 계속 진행
    }
    if (this.fragStage(D, this.stage)) { // 🖤 광기 30단계마다 / ♾️ 무한 30단계 한 번
      const frag = ACCOUNT.addFragment(this.difficulty); // 🖤 광기: 30 돌파 + 10스테이지마다
      if (frag) UI.toast(`+1 ${frag.icon} ${frag.name}`);
    }
    // 클리어 창 대신 위쪽 작은 알림 → CONFIG.SOLO_NEXT_DELAY초 뒤 자동으로 다음 스테이지 (update.js에서 카운트)
    this.paused = false;
    UI.toast(`✅ STAGE ${this.stage} 클리어 · 리롤 +1`);
    this.soloNextStageTimer = Math.max(0.001, CONFIG.SOLO_NEXT_DELAY); // 0이어도 다음 프레임에 넘김 (전투 처리 도중 월드를 바꾸지 않게)
  },

  renderSoloChoiceModal() {
    $('#solo-reroll-count').textContent = String(this.soloRerolls);
    const rerollBtn = $('#btn-solo-reroll');
    if (rerollBtn) rerollBtn.disabled = this.soloRerolls <= 0;

    UI.renderChoiceCards($('#solo-choice-cards'), this.soloCurrentChoices, (idx) => {
      this.pickSoloChoice(idx);
    });
    UI.renderBonusGolden($('#solo-bonus-golden'), this.soloBonusGolden, (take) => this.takeSoloBonus(take));
    UI.lockChoices($('#solo-choice-cards'), this.soloBonusGolden);
    $('#modal-solo-choice').classList.remove('hidden');
  },

  pickSoloChoice(idx) {
    const player = this.getLocalChar();
    const choice = this.soloCurrentChoices[idx];
    if (!player || !choice) return;
    if (this.soloBonusGolden) return;   // 🃏 11/30t8: 보너스 황카 떴으면 뽑기/스킵 먼저

    SPELLS.applyChoice(player, choice, this.world);
    if (this.soloInitialDrafts > 0) {
      this.soloInitialDrafts--;
    } else if (this.soloPendingLevels > 0) {
      this.soloPendingLevels--;
    }
    this.soloBonusGolden = false;   // 안 누르고 카드 고르면 보너스는 지나감
    UI.updateHUD();
    this.openNextSoloChoice();
  },

  // 🎁 보너스 황카: 누르면 룰렛(선택창은 그대로), 스킵하면 사라짐
  takeSoloBonus(take) {
    const player = this.getLocalChar();
    if (!player || !this.soloBonusGolden) return;
    this.soloBonusGolden = false;
    UI.renderBonusGolden($('#solo-bonus-golden'), false);
    UI.lockChoices($('#solo-choice-cards'), false);
    if (take) SPELLS.resolveGoldenCard(player, this.world, true);
  },

  rerollSoloChoice() {
    const player = this.getLocalChar();
    if (!player || this.soloRerolls <= 0) return;
    this.soloRerolls--;
    if (this.soloInitialDrafts > 0) {
      this.soloCurrentChoices = SPELLS.generateInitialSpellChoices(player);
    } else {
      this.soloCurrentChoices = SPELLS.generateChoices(player);
    }
    this.renderSoloChoiceModal();
  },

  nextSoloStage() {
    const player = this.getLocalChar();
    if (!player || !player.alive) return;
    if (this.soloPendingLevels > 0) { this.openNextSoloChoice(); return; } // 안전장치: 선택 먼저
    this.soloStageCleared = false;
    this.soloNextStageTimer = 0;
    if (!(CONFIG.TEST_BUILD && typeof DEVPANEL !== 'undefined' && DEVPANEL.flags.lock)) this.stage++; // 🧪 고정이면 같은 스테이지 다시
    this.soloRerolls++;
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.35);
    this.world.chars = this.world.chars.filter((c) => c.alive || c.isLocal); // 죽은 적 정리
    this.world.projs = [];
    this.world.beams = [];
    this.world.waves = [];
    this.world.zones = []; this.world._zoneIdx = null;   // 🚀 장판 합치기 목록도 새로
    this.world.warns = [];
    this.world.clones = [];
    this.world.bossTimers = [];
    this.world.comboTimers = [];
    this.maybeHellMod(this.stage);   // 😈 31·61·91… 특별 강화
    this.spawnSoloStageEnemies(this.stage);
    $('#modal-solo-stage').classList.add('hidden');
    this.paused = false;
    UI.updateHUD();
  },

  // ── 😈 광기 특별 강화 (11/30p) ──
  resetHellMods() { this.hellMods = {}; this.hellModLog = []; },

  // n단계 시작 직전: 31·61·91… 이면 강화 하나 추가 + 알림
  maybeHellMod(n) {
    const D = CONFIG.DIFFICULTY[this.difficulty] || {};
    if (!D.enrageEvery || n <= D.enrageEvery || (n - 1) % D.enrageEvery !== 0) return;
    if (!this.hellMods) this.resetHellMods();
    const pool = CONFIG.HELL_MODS;
    const unused = pool.filter((m) => !this.hellMods[m.id]);
    const src = unused.length ? unused : pool;           // 다 나오면 겹쳐서 또
    const m = src[randInt(0, src.length - 1)];
    this.hellMods[m.id] = (this.hellMods[m.id] || 0) + 1;
    this.hellModLog.push(m.id);
    const lvTxt = this.hellMods[m.id] > 1 ? ` (×${this.hellMods[m.id]})` : '';
    UI.broadcastDramatic(`😈 특별 강화! ${m.icon}`, '#7f1d1d', m.text + lvTxt, 'ult');
  },

  hellMod(id) { return (this.hellMods && this.hellMods[id]) || 0; },

  // 적 생성 직후 강화 적용 (체력·범위·쿨·속도). 탄막·폭발 두 번·처치 폭발은 시전/폭발/사망 때 확인
  applyHellMods(c) {
    if (!this.hellMods || c.team === 1 || c.isSmallMob || c.hellApplied) return;
    c.hellApplied = true;                                   // 한 번만
    const k = (id) => this.hellMod(id);
    if (k('hp')) { c.maxHp = Math.round(c.maxHp * Math.pow(1.3, k('hp'))); c.hp = c.maxHp; }
    if (k('area')) c.areaMult = (c.areaMult || 1) * Math.pow(1.25, k('area'));
    if (k('cdr')) c.cdrMult = (c.cdrMult || 1) * Math.pow(0.85, k('cdr'));
    if (k('speed')) c.speed = (c.speed || CONFIG.BASE_SPEED) * Math.pow(1.2, k('speed'));
  },

  isHellFoe(c) { return !!(c && this.hellMods && this.isStageMode() && c.team !== 1 && !c.isSmallMob); },

  // 💥 '폭발 두 번': 적의 폭발이 0.3초 뒤 한 번 더 (단계 겹치면 그만큼 더)
  hellEcho(c, w, x, y, r, dmg) {
    if (!this.isHellFoe(c)) return;
    const n = this.hellMod('echo');
    for (let k = 1; k <= n; k++) SPELLS.comboLater(w, 0.3 * k, () => SPELLS.comboBlast(c, w, x, y, r, dmg, '#b91c1c'));
  },

  // 💣 '쓰러질 때 폭발': 0.6초 뒤 그 자리 폭발 (경고 링 먼저)
  hellDeathBoom(t, w) {
    if (!this.isHellFoe(t) || !this.hellMod('boom')) return;
    const R = 95, dmg = (14 + this.stage * 0.25) * (CONFIG.DIFFICULTY[this.difficulty]?.enemyAtk || 1) * this.hellMod('boom');
    const x = t.x, y = t.y, team = t.team, id = t.id;
    w.rings.push({ x, y, r: 6, maxR: R, life: 0.6, maxLife: 0.6, color: '#dc2626' });
    SPELLS.comboLater(w, 0.6, () => { ENGINE.dmgSrc = 'hellboom'; SPELLS.explodeAt(x, y, R, dmg, id, team, ++w.uidSeq, w, '#dc2626'); });
  }
});
