// 전투 공통: 경험치/레벨업 처리, 피해 적용 & 사망 처리(드랍, 스테이지 클리어, 온라인 승자 판정)

Object.assign(ENGINE, {
  grantXp(c, amount, world) {
    if (!c || !c.alive || c.isSmallMob) return;
    if (this.isStageMode() && c.team !== 1) return; // 솔로·파티의 적은 레벨업(=풀회복) 안 함
    if (c.noLevelUp) return;                        // 🧪 테스트 패널: 레벨업 막기 (경험치 안 받음)
    c.xp += amount * (c.xpMult || 1); // xpMult: 고대 마도서 유물
    while (c.xp >= c.nextXp) {
      c.xp -= c.nextXp;
      c.lv++;
      c.nextXp = Math.round(c.nextXp * CONFIG.XP.mult + CONFIG.XP.add);
      c.maxHp += CONFIG.HP.perLevel * (c.hpMult || 1);   // 🫀 거인의 심장: 레벨업 HP 에도 배율
      c.hp = c.maxHp; // 레벨업 시 최대 HP 증가 + 풀회복

      if (c.isLocal) SFX.play('levelup');
      if (world) {
        world.rings.push({ x: c.x, y: c.y, r: c.r, maxR: c.r + 52, life: 0.38, maxLife: 0.38, color: '#f59e0b' });
        world.texts.push({ x: c.x, y: c.y - c.r - 18, text: 'LEVEL UP', color: '#d97706', life: 1.0 });
      }
      if (c.lvHpOnly) continue;                     // 🧪 테스트 패널: 레벨업은 체력만 (선택창 없음)

      if (this.mode === 'solo' && c.isLocal) {
        this.soloPendingLevels++;
        if (!this.paused) {
          this.openNextSoloChoice();
        }
      } else if (this.mode === 'online') {   // (🃏 황카만 뽑기 모드면 generateChoices 가 황금 카드 3장을 줌)
        if (c.isBot) {
          const botChoices = SPELLS.generateChoices(c);
          const pick = botChoices[randInt(0, botChoices.length - 1)];
          SPELLS.applyChoice(c, pick, world);
          if (SPELLS.rollLevelBonus(c)) SPELLS.resolveGoldenCard(c, world, true);   // 🎁 봇은 보너스 황카 바로 뽑음
        } else {
          c.choiceQueue.push({
            isInitial: false,
            rerolls: 1 + (c.extraRerolls || 0),
            choices: SPELLS.generateChoices(c),
            bonusGolden: SPELLS.rollLevelBonus(c)   // 🎁 보너스 황카 (11/30g)
          });
          if (c.isLocal) UI.renderOnlineChoiceSlot();
        }
      }
    }
  },

  // 💀 사인 (11/30z14): 내 편이 맞은 걸 최근 3초만 기억 → 죽으면 '뭐에 맞았는지' 보여줌
  hitLabel(src, a) {
    const who = a ? String(a.name || '').replace(/^👑\s*/, '') : '';
    let what = '';
    if (!src || src === '?') what = '';
    else if (src.startsWith('b:')) { const d = CONFIG.BOSS_ULT.list.find((x) => x.id === src.slice(2)); what = d ? `${d.icon} ${d.name}` : '필살기'; }
    else if (src === 'boss') what = '필살기';
    else if (src.startsWith('c:')) { const cb = CONFIG.COMBOS.find((x) => x.id === src.slice(2)); what = cb ? `${cb.icon} ${cb.name}` : src; }
    else if (src.startsWith('a:')) { const cb = CONFIG.COMBOS.find((x) => x.id === src.slice(2)); what = cb ? `${cb.icon} ${cb.awaken}` : src; }
    else if (src.startsWith('u:')) { const u = CONFIG.ULTIMATES[src.slice(2)]; what = u ? `${u.icon} ${u.name}` : src; }
    else if (CONFIG.MAGICS[src]) what = `${CONFIG.MAGICS[src].icon} ${CONFIG.MAGICS[src].name}`;
    else if (src === 'hellboom') what = '💥 시체 폭발';
    else what = src;
    if (!who && !what) return '정체불명의 무언가';
    return who ? (what ? `${who}의 ${what}` : who) : what;
  },
  recordHit(t, dmg, a, w) {
    if (!w || !(dmg > 0)) return;
    const h = t.recentHits || (t.recentHits = []);
    h.push({ t: w.time, dmg, label: this.hitLabel(this.dmgSrc, a), boss: !!(a && a.isBoss) });
    while (h.length && (w.time - h[0].t > 3 || h.length > 60)) h.shift();
  },
  deathRecap(t, w) {
    const h = (t.recentHits || []).filter((x) => w && w.time - x.t <= 3);
    if (!h.length) return null;
    const last = h[h.length - 1];
    const g = {};
    for (const x of h) { const k = x.label; (g[k] = g[k] || { label: k, n: 0, dmg: 0 }); g[k].n++; g[k].dmg += x.dmg; }
    const list = Object.values(g).sort((a, b) => b.dmg - a.dmg).slice(0, 4).map((x) => [x.label, x.n, Math.round(x.dmg)]);
    return { cause: last.label, last: Math.round(last.dmg), total: Math.round(h.reduce((s, x) => s + x.dmg, 0)), list };
  },

  // 솔로 한 판 끝 (사망 or 🏳️ 중단): 기록 저장 + 결산 창
  endSoloRun(me, quit) {
    if (this.runEnded) return;
    this.runEnded = true;
    this.paused = true;
    this.userPaused = false;
    $('#modal-pause')?.classList.add('hidden');
    const D = CONFIG.DIFFICULTY[this.difficulty] || {};
    $('#solo-over-desc').textContent = `${D.label || ''} · STAGE ${this.stage} · Lv.${me.lv}`;
    UI.renderBuildSummary($('#solo-over-build'), me);
    const r = PROFILE.submit(PROFILE.currentId(), 'solo', this.difficulty, this.stage, me.lv);
    TELEMETRY.record(me, { mode: 'solo', cleared: false, result: quit ? 'quit' : '' });
    RANKING.submit({ difficulty: this.difficulty, stage: this.stage, lv: me.lv, cleared: false }); // 중단도 도달 스테이지로 랭킹 반영
    $('#solo-over-icon').textContent = quit ? '🏳️' : '💀';
    $('#solo-over-title').textContent = quit ? '🏳️ 중단' : (D.loseText || '전투 불능!');
    UI.renderDeathRecap($('#solo-over-cause'), quit ? null : me.deathRecap);   // 💀 사인
    if (r.isNew) $('#solo-over-desc').textContent += '  🏆 신기록!';
    else if (r.prev) $('#solo-over-desc').textContent += ` (최고 ${D.ending && r.prev.stage > CONFIG.ENDING_STAGE ? '👑' : 'STAGE ' + r.prev.stage})`;
    $('#modal-solo-choice')?.classList.add('hidden');
    $('#modal-solo-over').classList.remove('hidden');
  },

  // 🧪 조정값을 받는 쪽: 내 캐릭터와 같은 팀 (대전이면 나만)
  isTuned(c) {
    const me = this.getLocalChar();
    return !!c && (c === me || (me && c.team === me.team && this.isStageMode()));
  },
  tuneOf(src, k, c) {
    const t = CONFIG.TUNE[src];
    return t && t[k] != null && this.isTuned(c) ? t[k] : 1;
  },

  damageChar(target, rawDmg, attacker, world, ignoreArmor = false) {
    if (!target || !target.alive) return;
    if (target.godMode) return;                         // 🧪 테스트 패널 무적
    const guard = CONFIG.IFRAME && target.team === 1 && !target.isSmallMob && this.isStageMode();   // 🛡️ 내 편 (솔로·파티)
    if (guard && target.iframeT > 0) return;           // 🛡️ 0.3초 무적 중 (장판 틱 포함 전부 무시)
    const tune = CONFIG.TUNE[this.dmgSrc];                // 🧪 기술별 피해 조정 (내 편만)
    if (tune && tune.dmg != null && attacker && this.isTuned(attacker)) rawDmg *= tune.dmg;
    const src0 = this.dmgSrc || '';
    const bal = src0.startsWith('a:') ? (CONFIG.AWAKEN_POWER || 1) : CONFIG.DMG_BAL[src0];   // ⚖️ 밸런스 배율 (플레이어 쪽만). a: = 광기 발동 (조합 배율과 별개)
    if (bal != null && attacker && (this.isStageMode() ? attacker.team === 1 : !attacker.isSmallMob)) rawDmg *= bal;
    const shred = target.shredTimer > 0 ? (target.shred || 0) : 0; // 🧊 빙결 장판: 받는 피해 +%
    const dmgMult = (ignoreArmor ? 1.0 : (1 - (target.armor || 0)) * (target.barrier > 0 ? 1 - (target.barrierArmor || 0) : 1)) * (1 + shred); // 🛡️ 보호막 방어
    let finalDmg = Math.max(1, rawDmg * dmgMult);
    if (!ignoreArmor && target.armorFlat > 0) finalDmg = Math.max(1, finalDmg - target.armorFlat);   // 🛡️ 방어력 85% 넘은 카드 = 고정 감소
    const beforeBarrier = finalDmg;
    if (!ignoreArmor && target.barrier > 0) finalDmg = SPELLS.absorbBarrier(target, finalDmg, world, attacker); // 🫧 보호막 먼저
    // 🛡️ 한 방 상한 (11/30z11): 솔로·파티 내 편은 한 번에 체력이 최대체력의 HIT_CAP 까지만 깎임. 11/30z25: 보호막 흡수 뒤 '체력으로 가는 몫'에만 (보호막은 다 받음). 대전은 그대로
    if (CONFIG.HIT_CAP && finalDmg > 0 && target.team === 1 && !target.isSmallMob && this.isStageMode()) finalDmg = Math.min(finalDmg, target.maxHp * CONFIG.HIT_CAP);
    if (finalDmg <= 0) {
      if (world) world.texts.push({ x: target.x + rand(-14, 14), y: target.y - target.r - 6, text: `🫧${Math.round(beforeBarrier)}`, color: '#0891b2', life: 0.5 });
      return;
    }
    if (attacker && attacker !== target && attacker.team !== target.team && !target.isSmallMob) {
      const got = Math.min(finalDmg, Math.max(0, target.hp));
      attacker.dmgDealt = (attacker.dmgDealt || 0) + got; // 📊 딜량표
      const src = this.dmgSrc || '?';                     // 📊 기술별 딜 (11/30w, 밸런스 수집용)
      if (!attacker.dmgBy) attacker.dmgBy = {};
      const amp = shred > 0 && !ignoreArmor ? got * shred / (1 + shred) : 0;   // 📊 11/30z9: 빙결 '받는 피해 증가'로 늘어난 몫은 따로 (x:shred)
      attacker.dmgBy[src] = (attacker.dmgBy[src] || 0) + got - amp;
      if (amp > 0) attacker.dmgBy['x:shred'] = (attacker.dmgBy['x:shred'] || 0) + amp;
    }
    if (target.team === 1 && !target.isSmallMob && this.isStageMode()) this.recordHit(target, finalDmg, attacker, world);   // 💀 사인 기록
    target.hp -= finalDmg;
    target.dmgTaken = (target.dmgTaken || 0) + finalDmg;   // 🧪 받은 피해 누적 (테스트 패널 초당 표시)
    target.hurtTimer = 0.14;
    if (guard && finalDmg >= target.maxHp * CONFIG.IFRAME.trigger) target.iframeT = CONFIG.IFRAME.time;   // 🛡️ 크게 맞으면 잠깐 무적

    if (world && !ignoreArmor) {
      world.texts.push({
        x: target.x + rand(-14, 14),
        y: target.y - target.r - 6,
        text: `-${Math.round(finalDmg)}`,
        color: target.isLocal ? '#dc2626' : '#0f172a',
        life: 0.55
      });
    }

    if (target.hp <= 0 && target.reviveMode) {      // 🧪 테스트 패널: 죽으면 풀피로 다시 (사망 횟수만 셈)
      target.deaths = (target.deaths || 0) + 1;
      target.hp = target.maxHp;
      if (world) world.texts.push({ x: target.x, y: target.y - target.r - 26, text: `💀×${target.deaths}`, color: '#dc2626', life: 1.4 });
      return;
    }
    if (target.hp <= 0) {
      if (target.team === 1 && !target.isSmallMob && this.isStageMode()) target.deathRecap = this.deathRecap(target, world);   // 💀 사인
      target.hp = 0;
      target.alive = false;
      SPELLS.spawnParticles(world, target.x, target.y, target.color, 18, 210);
      SPELLS.onKill(attacker, target, world); // 🔗 냉동 독살 3단계
      this.hellDeathBoom(target, world);      // 😈 광기 '쓰러질 때 폭발'

      // 작은 슬라임 처치 시 구슬 드랍 (솔로는 난이도에 따라 회복 구슬 유지시간/없음)
      if (target.isSmallMob && world) {
        const healLife = this.isStageMode()
          ? (CONFIG.DIFFICULTY[this.difficulty] || CONFIG.DIFFICULTY.normal).healOrbLife
          : null;
        if (healLife === 0) {
          world.orbs.push({ x: target.x, y: target.y, r: 11, xp: 24, hp: 0, isHeal: false, color: '#f59e0b' });
        } else {
          world.orbs.push({
            x: target.x, y: target.y, r: 13, xp: 24, hp: 18, isHeal: true, color: '#10b981',
            life: healLife ?? undefined, maxLife: healLife ?? undefined
          });
        }
      }

      if (attacker && attacker.alive) {
        this.grantXp(attacker, target.xpReward || 45, world);
      }

      if (this.mode === 'solo') {
        if (target.isLocal) {
          this.endSoloRun(target, false);
        } else {
          const remainEnemies = world.chars.filter((ch) => ch.alive && ch.team !== 1);
          if (remainEnemies.length === 0) {
            this.soloStageCleared = true;
            this.showSoloStageClearIfReady(); // 레벨업 선택 중이면 선택 끝난 뒤에 뜸
          }
        }
      } else if (this.isParty() && NET.isHost) {
        this.onPartyDeath(target, world);
      } else if (this.mode === 'online' && NET.isHost) {
        const alivePlayers = world.chars.filter((ch) => ch.alive && !ch.isSmallMob);
        if (alivePlayers.length <= 1) {
          const winner = alivePlayers[0];
          const title = winner ? `🏆 ${winner.name} 우승!` : '무승부!';
          const desc = winner ? '' : '';
          NET.broadcast({ type: 'gameover', title, desc });
          UI.showOnlineGameOver(title, desc);
        }
      }
    }
  }
});
