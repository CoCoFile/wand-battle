// 온라인 레벨업 선택 처리 (방장 PC에서 실행; 클라이언트는 pick/reroll 메시지만 보냄)

Object.assign(ENGINE, {
  applyOnlinePick(charId, idx) {
    if (!this.world) return;
    const c = this.world.chars.find((ch) => ch.id === charId);
    if (!c || c.choiceQueue.length === 0) return;
    const item = c.choiceQueue[0];
    if (item.bonusGolden) return;   // 🃏 11/30t8: 보너스 황카 뽑기/스킵 먼저
    const chosen = item.choices[idx];
    if (!chosen) return;

    SPELLS.applyChoice(c, chosen, this.world);
    c.choiceQueue.shift();

    if (c.initialDrafts > 0) {
      c.initialDrafts--;
      if (c.initialDrafts > 0) {
        c.choiceQueue.unshift({
          isInitial: true,
          rerolls: 1 + (c.extraRerolls || 0),
          choices: SPELLS.generateInitialSpellChoices(c)
        });
      }
    }
  },

  // 🎁 보너스 황카 (11/30g): 맨 앞 선택지에 붙은 보너스 황카를 누르거나(take) 스킵
  takeOnlineBonus(charId, take) {
    if (!this.world) return;
    const c = this.world.chars.find((ch) => ch.id === charId);
    const item = c && c.choiceQueue[0];
    if (!item || !item.bonusGolden) return;
    item.bonusGolden = false;
    if (take) SPELLS.resolveGoldenCard(c, this.world, true);
  },

  rerollOnlinePick(charId) {
    if (!this.world) return;
    const c = this.world.chars.find((ch) => ch.id === charId);
    if (!c || c.choiceQueue.length === 0) return;
    const item = c.choiceQueue[0];
    if ((item.rerolls || 0) <= 0) return;
    item.rerolls--;                                      // 선택창마다 따로 (안 쓰면 사라짐)
    item.choices = item.isInitial
      ? SPELLS.generateInitialSpellChoices(c)
      : SPELLS.generateChoices(c);
  }
});
