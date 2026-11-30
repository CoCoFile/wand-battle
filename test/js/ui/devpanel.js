// 🧪 테스트 서버 전용 조작 패널 (CONFIG.TEST_BUILD 일 때만 켜짐, 11/30t2)
// 무적·레벨·마법/스탯/궁극기 지급·황카 결과 고르기·스테이지 이동·게임 속도·적 강도·CONFIG 아무 값이나 바꾸기
// 솔로·온라인 방장에서 동작 (참가자는 방장 시뮬이라 안 먹음). 본서버엔 안 나옴

const DEVPANEL = {
  open: false,

  init() {
    const btn = document.createElement('button');
    btn.id = 'dev-toggle';
    btn.textContent = '🧪 치트';
    btn.addEventListener('click', () => this.toggle());
    document.body.appendChild(btn);
    const p = document.createElement('div');
    p.id = 'dev-panel';
    p.className = 'hidden';
    document.body.appendChild(p);
    this.el = p;
    p.addEventListener('click', (e) => this.onClick(e));
    p.addEventListener('input', (e) => this.onInput(e));
    setInterval(() => { if (this.open) this.refreshLive(); }, 500);
  },

  toggle() {
    this.open = !this.open;
    this.el.classList.toggle('hidden', !this.open);
    if (this.open) this.render();
  },

  me() { return ENGINE.getLocalChar(); },
  canSim() { return ENGINE.mode === 'solo' || (ENGINE.mode === 'online' && NET.isHost); },

  render() {
    const M = CONFIG.MAGICS, S = CONFIG.STATS, U = CONFIG.ULTIMATES;
    const D = CONFIG.DIFFICULTY[ENGINE.difficulty] || {};
    const g = Object.keys(CONFIG.GOLDEN_ODDS);
    const gName = { ult: '🎉 궁극기', jackpot: '💎 잭팟', stat: '📈 스탯', twist: '🎁 반전', poop: '💩 똥', enrage: '👹 적 분노', snail: '🐌 느림보' };
    this.el.innerHTML = `
      <div class="dv-h">🧪 테스트 패널 <small>(솔로·방장만)</small><button data-a="close">✕</button></div>
      <div class="dv-s">
        <label><input type="checkbox" data-a="god" ${this.me()?.godMode ? 'checked' : ''}> 무적</label>
        <button data-a="lv" data-n="1">레벨 +1</button><button data-a="lv" data-n="5">+5</button>
        <button data-a="heal">풀피</button><button data-a="kill">적 전멸</button>
      </div>
      <div class="dv-t">마법 레벨</div>
      <div class="dv-g">${Object.entries(M).map(([id, m]) => `<div class="dv-r"><span>${m.icon} ${m.name}</span><button data-a="mg" data-id="${id}" data-n="-1">−</button><b data-live="mg-${id}">0</b><button data-a="mg" data-id="${id}" data-n="1">+</button><button data-a="mg" data-id="${id}" data-n="5">+5</button></div>`).join('')}</div>
      <div class="dv-t">스탯 카드</div>
      <div class="dv-s">${Object.entries(S).map(([id, s]) => `<button data-a="st" data-id="${id}">${s.icon} +1 <b data-live="st-${id}"></b></button>`).join('')}</div>
      <div class="dv-t">궁극기 (지급 = +1, ▶ = 지금 쓰기)</div>
      <div class="dv-s">${Object.entries(U).map(([id, u]) => `<span class="dv-chip"><button data-a="ult" data-id="${id}">${u.icon} ${u.name}</button><button data-a="ultnow" data-id="${id}">▶</button></span>`).join('')}</div>
      <div class="dv-t">황카 결과 고르기 (룰렛까지 그대로)</div>
      <div class="dv-s">${g.map((k) => `<button data-a="gold" data-k="${k}">${gName[k] || k}</button>`).join('')}</div>
      <div class="dv-t">스테이지 · 속도</div>
      <div class="dv-s">
        <input type="number" min="1" max="999" value="${Math.max(1, ENGINE.stage || 1)}" data-f="stage" style="width:70px"><button data-a="stage">이동</button>
        <span>게임 속도 <input type="range" min="0.25" max="5" step="0.25" value="${ENGINE.debugSpeed || 1}" data-f="speed"> <b data-live="speed">${ENGINE.debugSpeed || 1}×</b></span>
      </div>
      <div class="dv-t">적 강도 (지금 난이도, 다음 스테이지부터)</div>
      <div class="dv-s">
        <span>체력 ×<input type="number" step="0.1" value="${D.enemyHp ?? 1}" data-f="ehp" style="width:60px"></span>
        <span>공격 ×<input type="number" step="0.1" value="${D.enemyAtk ?? 1}" data-f="eatk" style="width:60px"></span>
        <button data-a="estr">적용</button>
      </div>
      <div class="dv-t">CONFIG 아무 값 (예: ULT_POWER, COMBO2.lasfire.blast, BARRIER.cap)</div>
      <div class="dv-s">
        <input data-f="path" placeholder="경로" style="flex:1;min-width:150px">
        <button data-a="cget">보기</button>
      </div>
      <div class="dv-s">
        <input data-f="val" placeholder="값 (숫자·[배열]·{객체}·true)" style="flex:1;min-width:150px">
        <button data-a="cset">바꾸기</button>
      </div>
      <div class="dv-msg" data-live="msg"></div>
      <div class="dv-s"><button data-a="reset">CONFIG 원래대로 (새로고침)</button></div>`;
    this.refreshLive();
  },

  refreshLive() {
    const me = this.me();
    const set = (k, v) => { const e = this.el.querySelector(`[data-live="${k}"]`); if (e) e.textContent = v; };
    for (const id of Object.keys(CONFIG.MAGICS)) set('mg-' + id, me?.magics?.[id] || 0);
    for (const id of Object.keys(CONFIG.STATS)) set('st-' + id, me?.statCounts?.[id] ? `(${me.statCounts[id]})` : '');
  },

  msg(t) { const e = this.el.querySelector('[data-live="msg"]'); if (e) e.textContent = t; },
  val(f) { return this.el.querySelector(`[data-f="${f}"]`)?.value; },

  getPath(path) {
    let o = CONFIG;
    for (const k of path.split('.')) { if (o == null) return undefined; o = o[k]; }
    return o;
  },

  onInput(e) {
    if (e.target.dataset.f === 'speed') {
      ENGINE.debugSpeed = Number(e.target.value) || 1;
      const b = this.el.querySelector('[data-live="speed"]'); if (b) b.textContent = ENGINE.debugSpeed + '×';
    }
  },

  onClick(e) {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a, me = this.me(), w = ENGINE.world;
    if (a === 'close') return this.toggle();
    if (a === 'reset') return location.reload();
    if (a === 'cget' || a === 'cset') {
      const path = (this.val('path') || '').trim();
      if (!path) return this.msg('경로를 적어주세요');
      if (a === 'cset') {
        const raw = (this.val('val') || '').trim();
        let v; try { v = JSON.parse(raw); } catch (_) { v = raw; }
        const ks = path.split('.'), last = ks.pop();
        const parent = ks.length ? this.getPath(ks.join('.')) : CONFIG;
        if (parent == null || typeof parent !== 'object') return this.msg('그 경로는 없어요');
        parent[last] = v;
        if (me) { me._comboSig = null; SPELLS.recalcStats?.(me); }
      }
      const cur = this.getPath(path);
      return this.msg(`${path} = ${cur === undefined ? '(없음)' : JSON.stringify(cur)}`);
    }
    if (!this.canSim() || !me || !w) return this.msg('게임 중(솔로 또는 온라인 방장)에만 돼요');
    if (a === 'god') { me.godMode = b.checked; return; }
    if (a === 'lv') { for (let i = 0; i < Number(b.dataset.n); i++) ENGINE.grantXp(me, me.nextXp - me.xp + 1, w); return; }
    if (a === 'heal') { me.hp = me.maxHp; return; }
    if (a === 'kill') { for (const t of w.chars) if (t.alive && t.team !== me.team) ENGINE.damageChar(t, 1e12, me, w, true); return; }
    if (a === 'mg') {
      const id = b.dataset.id, n = Number(b.dataset.n);
      me.magics[id] = Math.max(0, (me.magics[id] || 0) + n);
      if (!me.magics[id]) delete me.magics[id];
      else if (!me.cooldowns[id]) me.cooldowns[id] = 0.1;
      if (id === 'blades') SPELLS.ensureShieldSlots(me);
      SPELLS.comboCheck(me, w);
      return this.refreshLive();
    }
    if (a === 'st') { SPELLS.applyChoice(me, { type: 'stat', id: b.dataset.id }, w); return this.refreshLive(); }
    if (a === 'ult' || a === 'ultnow') {
      const id = b.dataset.id;
      if (!me.ultLv) me.ultLv = {};
      if (a === 'ult' || !me.ultimates.includes(id)) {
        if (!me.ultimates.includes(id)) me.ultimates.push(id);
        me.ultLv[id] = (me.ultLv[id] || 0) + 1;
      }
      me.ultCooldowns[id] = a === 'ultnow' ? 0.05 : (me.ultCooldowns[id] ?? 0.5);
      return this.msg(`${CONFIG.ULTIMATES[id].name} ×${me.ultLv[id]}`);
    }
    if (a === 'gold') {
      const k = b.dataset.k, orig = SPELLS.rollGolden;
      SPELLS.rollGolden = function () { SPELLS.rollGolden = orig; return k; };
      SPELLS.resolveGoldenCard(me, w);
      return;
    }
    if (a === 'stage') {
      const n = Math.max(1, Math.min(999, Math.floor(Number(this.val('stage')) || 1)));
      if (ENGINE.mode === 'solo') {
        ENGINE.soloPendingLevels = 0; ENGINE.soloStageCleared = false;
        ENGINE.stage = n - 1; ENGINE.nextSoloStage();
      } else {
        w.chars = w.chars.filter((c) => c.team === 1);
        ENGINE.beginPartyStage(n);
      }
      return this.msg(`STAGE ${n}`);
    }
    if (a === 'estr') {
      const D = CONFIG.DIFFICULTY[ENGINE.difficulty];
      D.enemyHp = Number(this.val('ehp')) || D.enemyHp;
      D.enemyAtk = Number(this.val('eatk')) || D.enemyAtk;
      return this.msg(`적 체력 ×${D.enemyHp} · 공격 ×${D.enemyAtk} (다음 스테이지부터)`);
    }
  }
};
