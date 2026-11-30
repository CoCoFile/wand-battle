// 🧪 테스트 서버 전용 조작 패널 (CONFIG.TEST_BUILD 일 때만 켜짐, 11/30t2)
// 무적·레벨·마법/스탯/궁극기 지급·황카 결과 고르기·스테이지 이동·게임 속도·적 강도·CONFIG 아무 값이나 바꾸기
// 솔로·온라인 방장에서 동작 (참가자는 방장 시뮬이라 안 먹음). 본서버엔 안 나옴

const DEVPANEL = {
  open: false,
  flags: { god: false, revive: false, lv: 'normal', lock: false }, // 캐릭터가 아니라 여기 저장 → 죽고 다시하기 해도 유지 (11/30t6)

  // 매 프레임: 내 캐릭터에 패널 설정 입힘 (방장이면 내 캐릭만)
  apply() {
    const me = this.canSim() ? this.me() : null;
    if (!me) return;
    const f = this.flags;
    me.godMode = f.god; me.reviveMode = f.revive;
    me.noLevelUp = f.lv === 'off'; me.lvHpOnly = f.lv === 'hp';
    if (this.base && (this.base.me !== me || this.base.w !== ENGINE.world)) this.base = null; // 새 판 → 측정 새로
  },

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
    const gName = { ult: '🎉 궁극기', jackpot: '💎 잭팟', double: '🌟 특급(궁 2개)', stat: '📈 스탯', twist: '🎁 반전', poop: '💩 똥', enrage: '👹 적 분노', snail: '🐌 느림보' };
    this.el.innerHTML = `
      <div class="dv-h">🧪 테스트 패널 <small>(솔로·방장만)</small><button data-a="close">✕</button></div>
      <div class="dv-s">
        <label><input type="checkbox" data-a="god" ${this.flags.god ? 'checked' : ''}> 무적</label>
        <label><input type="checkbox" data-a="revive" ${this.flags.revive ? 'checked' : ''}> 죽으면 풀피 <b data-live="deaths">(사망 ${this.me()?.deaths || 0})</b></label><button data-a="d0">사망 0</button>
      </div>
      <div class="dv-s">레벨업:
        <label><input type="radio" name="dvlv" data-a="lvmode" value="normal" ${this.flags.lv === 'normal' ? 'checked' : ''}> 정상</label>
        <label><input type="radio" name="dvlv" data-a="lvmode" value="hp" ${this.flags.lv === 'hp' ? 'checked' : ''}> 체력만 (선택창 X)</label>
        <label><input type="radio" name="dvlv" data-a="lvmode" value="off" ${this.flags.lv === 'off' ? 'checked' : ''}> 막기</label>
        <button data-a="lv" data-n="1">레벨 +1</button><button data-a="lv" data-n="5">+5</button>
        <button data-a="heal">풀피</button><button data-a="kill">적 전멸</button>
      </div>
      <div class="dv-t">📈 측정 (시작부터 평균, 초당) <button data-a="mreset">측정 다시</button><button data-a="mall">전부 보기</button></div>
      <div class="dv-live" data-live="stats">-</div>
      <div class="dv-t">🎛️ 기술별 조정 (고르고 바꾸기 · 1 = 원래)</div>
      <div class="dv-s">
        <select data-f="tsrc" style="flex:1;min-width:160px">
          <optgroup label="마법">${Object.entries(M).map(([id, m]) => `<option value="${id}">${m.icon} ${m.name}</option>`).join('')}</optgroup>
          <optgroup label="조합">${CONFIG.COMBOS.map((cb) => `<option value="c:${cb.id}">${cb.icon} ${cb.name}</option>`).join('')}</optgroup>
          <optgroup label="궁극기">${Object.entries(U).map(([id, u]) => `<option value="u:${id}">${u.icon} ${u.name}</option>`).join('')}</optgroup>
        </select>
      </div>
      <div class="dv-s">
        <span>피해 ×<input type="number" step="0.1" min="0" value="1" data-f="tdmg" style="width:54px"></span>
        <span data-only="spell">크기 ×<input type="number" step="0.1" min="0.1" value="1" data-f="tsize" style="width:54px"></span>
        <span data-only="spell">속도 ×<input type="number" step="0.1" min="0.1" value="1" data-f="tspeed" style="width:54px"></span>
        <span data-only="spell">쿨 ×<input type="number" step="0.1" min="0.05" value="1" data-f="tcd" style="width:54px"></span>
      </div>
      <div class="dv-s"><button data-a="tset">적용</button><button data-a="tdel">이 기술 원래대로</button><button data-a="tclear">전부 원래대로</button></div>
      <div class="dv-live" data-live="tunes"></div>
      <div class="dv-t">🔗 조합 켜기/끄기·단계 (자동 = 원래 규칙 · 끔 = 모두에게 꺼짐 · 단계 = 내 캐릭만 그 단계로, 3개 제한 무시)</div>
      <div class="dv-s"><button data-a="cball" data-v="">전부 자동</button><button data-a="cball" data-v="off">전부 끔</button><button data-a="cball" data-v="4">전부 광기</button><span data-live="cbnow" style="flex:1;min-width:200px"></span></div>
      <div class="dv-g">${CONFIG.COMBOS.map((cb) => `<div class="dv-r"><span title="${cb.name}">${cb.icon} ${cb.name}</span><select data-f="cb" data-id="${cb.id}">${[['', '자동'], ['off', '끔'], ['1', '1단계'], ['2', '2단계'], ['3', '3단계'], ['4', '광기']].map(([v, t]) => `<option value="${v}" ${String(CONFIG.COMBO_FORCE[cb.id] ?? '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('')}</div>
      <div class="dv-t">마법 레벨</div>
      <div class="dv-g">${Object.entries(M).map(([id, m]) => `<div class="dv-r"><span>${m.icon} ${m.name}</span><button data-a="mg" data-id="${id}" data-n="-1">−</button><b data-live="mg-${id}">0</b><button data-a="mg" data-id="${id}" data-n="1">+</button><button data-a="mg" data-id="${id}" data-n="5">+5</button></div>`).join('')}</div>
      <div class="dv-t">스탯 카드</div>
      <div class="dv-s">${Object.entries(S).map(([id, s]) => `<button data-a="st" data-id="${id}">${s.icon} +1 <b data-live="st-${id}"></b></button>`).join('')}</div>
      <div class="dv-t">궁극기 (지급 = +1, ▶ = 지금 쓰기)</div>
      <div class="dv-s">${Object.entries(U).map(([id, u]) => `<span class="dv-chip"><button data-a="ult" data-id="${id}">${u.icon} ${u.name}</button><button data-a="ultnow" data-id="${id}">▶</button></span>`).join('')}</div>
      <div class="dv-t">황카 결과 고르기 (룰렛까지 그대로)</div>
      <div class="dv-s">${g.map((k) => `<button data-a="gold" data-k="${k}">${gName[k] || k}</button>`).join('')}</div>
      <div class="dv-t">난이도 · 스테이지 고정</div>
      <div class="dv-s">${Object.entries(CONFIG.DIFFICULTY).map(([k, d]) => `<label><input type="radio" name="dvdf" data-a="diff" value="${k}" ${ENGINE.difficulty === k ? 'checked' : ''}> ${d.short || k}</label>`).join('')}</div>
      <div class="dv-s"><label><input type="checkbox" data-a="lock" ${this.flags.lock ? 'checked' : ''}> 🔒 스테이지 고정 (다 잡으면 같은 스테이지 다시 나옴)</label></div>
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
    this.onTuneSrc();
    this.refreshLive();
  },

  // 측정 시작(판 시작 또는 '측정 다시')부터 평균 — 게임 시간 기준
  sample() {
    const me = this.me(), w = ENGINE.world;
    if (!me || !w) return null;
    return { t: w.time, taken: me.dmgTaken || 0, abs: me.dmgAbsorbed || 0, dealt: me.dmgDealt || 0, hp: me.hp, by: { ...(me.dmgBy || {}) }, me, w };
  },

  statsHtml() {
    const s = this.sample();
    if (!s) return '게임 중에 보여요';
    if (!this.base || this.base.me !== s.me || this.base.w !== s.w || s.t < this.base.t) this.base = s;
    const h = this.base, dt = s.t - h.t;
    if (dt < 0.5) return '측정 중…';
    const f = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(v < 10 ? 1 : 0));
    const taken = (s.taken - h.taken) / dt, abs = (s.abs - h.abs) / dt, dealt = (s.dealt - h.dealt) / dt;
    const heal = Math.max(0, (s.hp - h.hp + (s.taken - h.taken)) / dt);
    const me = s.me;
    const top = Object.keys(s.by).map((k) => [k, (s.by[k] - (h.by[k] || 0)) / dt]).filter(([, v]) => v > 0.05).sort((a, b) => b[1] - a[1]).slice(0, this.showAll ? 999 : 10);   // '전부 보기' 누르면 전부
    const name = (k) => k === 'x:shred' ? '🧊 빙결 피해증가 몫' : k.startsWith('a:') ? '🔥 ' + (CONFIG.COMBOS.find((c) => c.id === k.slice(2))?.awaken || k) : k.startsWith('c:') ? (CONFIG.COMBOS.find((c) => c.id === k.slice(2))?.name || k) : k.startsWith('u:') ? (CONFIG.ULTIMATES[k.slice(2)]?.name || k) : (CONFIG.MAGICS[k]?.name || k);
    const m = Math.floor(dt / 60), sec = Math.floor(dt % 60);
    return `<div style="font-size:1.25em">⚔️ 총 DPS <b>${f(dealt)}</b> <small>(${m ? m + '분 ' : ''}${sec}초 · 총 ${f(s.dealt - h.dealt)})</small></div>
      <div>❤️ HP ${Math.ceil(me.hp)}/${Math.ceil(me.maxHp)} · 🩸 받는 딜 <b>${f(taken)}</b> · 💚 회복 <b>${f(heal)}</b> · 🫧 흡수 <b>${f(abs)}</b></div>
      ${top.map(([k, v]) => `<div class="dv-bar"><span>${name(k)}</span><i style="width:${Math.min(100, (v / Math.max(1, top[0][1])) * 100)}%"></i><b>${f(v)} · ${Math.round((v / Math.max(0.01, dealt)) * 100)}%</b></div>`).join('')}`;
  },

  tunesHtml() {
    const e = Object.entries(CONFIG.TUNE);
    if (!e.length) return '';
    return '지금 조정: ' + e.map(([k, v]) => `${k} ${Object.entries(v).map(([a, b]) => `${{ dmg: '피해', size: '크기', speed: '속도', cd: '쿨' }[a]}×${b}`).join(' ')}`).join(' / ');
  },

  refreshLive() {
    const st = this.el.querySelector('[data-live="stats"]'); if (st) st.innerHTML = this.statsHtml();
    const tu = this.el.querySelector('[data-live="tunes"]'); if (tu) tu.textContent = this.tunesHtml();
    const me = this.me();
    const set = (k, v) => { const e = this.el.querySelector(`[data-live="${k}"]`); if (e) e.textContent = v; };
    set('deaths', `(사망 ${me?.deaths || 0})`);
    const on = me ? SPELLS.activeCombos(me) : [];
    set('cbnow', on.length ? '지금 켜짐: ' + on.map((x) => `${x.cb.icon}${x.tier >= 4 ? '광기' : x.tier + '단계'}`).join(' ') : '지금 켜진 조합 없음');
    for (const id of Object.keys(CONFIG.MAGICS)) set('mg-' + id, me?.magics?.[id] || 0);
    for (const id of Object.keys(CONFIG.STATS)) set('st-' + id, me?.statCounts?.[id] ? `(${me.statCounts[id]})` : '');
  },

  // 스테이지 n 을 바로 다시 깔기 (적 정리 후 스폰)
  goStage(n, w) {
    const keep = this.flags.lock; this.flags.lock = false; // 고정이어도 이동은 되게
    if (ENGINE.mode === 'solo') {
      ENGINE.soloPendingLevels = 0; ENGINE.soloStageCleared = false;
      ENGINE.stage = n - 1; ENGINE.nextSoloStage();
    } else {
      w.chars = w.chars.filter((c) => c.team === 1);
      ENGINE.beginPartyStage(n);
    }
    this.flags.lock = keep;
  },

  msg(t) { const e = this.el.querySelector('[data-live="msg"]'); if (e) e.textContent = t; },
  val(f) { return this.el.querySelector(`[data-f="${f}"]`)?.value; },

  getPath(path) {
    let o = CONFIG;
    for (const k of path.split('.')) { if (o == null) return undefined; o = o[k]; }
    return o;
  },

  onTuneSrc() {
    const src = this.val('tsrc') || '', t = CONFIG.TUNE[src] || {};
    const spell = !!CONFIG.MAGICS[src];
    this.el.querySelectorAll('[data-only="spell"]').forEach((x) => { x.style.opacity = spell ? 1 : 0.35; x.querySelector('input').disabled = !spell; });
    for (const [f, k] of [['tdmg', 'dmg'], ['tsize', 'size'], ['tspeed', 'speed'], ['tcd', 'cd']]) { const i = this.el.querySelector(`[data-f="${f}"]`); if (i) i.value = t[k] ?? 1; }
  },

  // 🔗 조합 강제 바꾼 뒤: 캐시 지우고 알림 갱신
  setCombo(id, v) {
    if (v === '' || v == null) delete CONFIG.COMBO_FORCE[id];
    else CONFIG.COMBO_FORCE[id] = v === 'off' ? 'off' : Number(v);
  },
  comboChanged() {
    const w = ENGINE.world;
    for (const c of (w ? w.chars : [])) c._comboSig = null;
    const me = this.me();
    if (me && w) SPELLS.comboCheck(me, w);
    this.refreshLive();
  },

  onInput(e) {
    if (e.target.dataset.f === 'cb') { this.setCombo(e.target.dataset.id, e.target.value); return this.comboChanged(); }
    if (e.target.dataset.f === 'tsrc') return this.onTuneSrc();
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
    if (a === 'tset' || a === 'tdel' || a === 'tclear') {
      const src = this.val('tsrc');
      if (a === 'tclear') { CONFIG.TUNE = {}; this.onTuneSrc(); this.refreshLive(); return this.msg('기술 조정 전부 원래대로'); }
      if (a === 'tdel') { delete CONFIG.TUNE[src]; this.onTuneSrc(); this.refreshLive(); return this.msg(`${src} 원래대로`); }
      const t = {};
      const num = (f) => { const v = Number(this.val(f)); return Number.isFinite(v) && v > 0 ? v : 1; };
      const d = Number(this.val('tdmg')); t.dmg = Number.isFinite(d) && d >= 0 ? d : 1;
      if (CONFIG.MAGICS[src]) { t.size = num('tsize'); t.speed = num('tspeed'); t.cd = num('tcd'); }
      for (const k of Object.keys(t)) if (t[k] === 1) delete t[k];
      if (Object.keys(t).length) CONFIG.TUNE[src] = t; else delete CONFIG.TUNE[src];
      this.refreshLive();
      return this.msg(`${src} 적용 — 피해는 바로, 크기·속도·쿨은 다음 시전부터`);
    }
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
    if (a === 'cball') {
      for (const cb of CONFIG.COMBOS) this.setCombo(cb.id, b.dataset.v);
      this.el.querySelectorAll('[data-f="cb"]').forEach((s) => { s.value = b.dataset.v; });
      this.comboChanged();
      return this.msg({ '': '조합 전부 원래 규칙', off: '조합 전부 끔', 4: '조합 전부 광기 (내 캐릭만)' }[b.dataset.v]);
    }
    if (a === 'mall') { this.showAll = !this.showAll; b.textContent = this.showAll ? '10개만' : '전부 보기'; return this.refreshLive(); }
    if (a === 'mreset') { this.base = null; return this.refreshLive(); }
    if (a === 'god') { this.flags.god = b.checked; this.apply(); return; }
    if (a === 'lock') { this.flags.lock = b.checked; return this.msg(b.checked ? '🔒 고정 — 다 잡으면 같은 스테이지가 다시 나와요 (엔딩도 안 남)' : '고정 풀림 — 다음부터 정상 진행'); }
    if (a === 'lvmode') {
      this.flags.lv = b.value; this.apply();
      return this.msg({ normal: '레벨업 정상', hp: '레벨업은 체력만 (선택창 없음)', off: '레벨업 막음 (경험치 안 받음, 패널 레벨 +1 은 됨)' }[b.value]);
    }
    if (a === 'revive') { this.flags.revive = b.checked; this.apply(); return this.msg(b.checked ? '죽으면 풀피로 다시 — 사망 횟수만 셈' : '죽으면 진짜 죽음'); }
    if (!this.canSim() || !me || !w) return this.msg('게임 중(솔로 또는 온라인 방장)에만 돼요');
    if (a === 'd0') { me.deaths = 0; return this.refreshLive(); }
    if (a === 'lv') { const keep = me.noLevelUp; me.noLevelUp = false; for (let i = 0; i < Number(b.dataset.n); i++) ENGINE.grantXp(me, me.nextXp - me.xp + 1, w); me.noLevelUp = keep; return; }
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
      this.goStage(n, w);
      return this.msg(`STAGE ${n}`);
    }
    if (a === 'diff') {
      const k = b.value;
      if (!CONFIG.DIFFICULTY[k]) return;
      ENGINE.difficulty = k;
      if (ENGINE.mode === 'online') NET.broadcast?.({ type: 'difficulty', difficulty: k });
      const D = CONFIG.DIFFICULTY[k];
      const ehp = this.el.querySelector('[data-f="ehp"]'), eatk = this.el.querySelector('[data-f="eatk"]');
      if (ehp) ehp.value = D.enemyHp; if (eatk) eatk.value = D.enemyAtk;
      const badge = document.querySelector('#hud-mode-badge');
      if (badge && ENGINE.mode === 'solo') badge.textContent = `SOLO · ${D.label}`;
      this.goStage(Math.max(1, ENGINE.stage || 1), w); // 지금 스테이지를 새 난이도로 다시
      return this.msg(`난이도 → ${D.label} · STAGE ${ENGINE.stage} 다시`);
    }
    if (a === 'estr') {
      const D = CONFIG.DIFFICULTY[ENGINE.difficulty];
      D.enemyHp = Number(this.val('ehp')) || D.enemyHp;
      D.enemyAtk = Number(this.val('eatk')) || D.enemyAtk;
      return this.msg(`적 체력 ×${D.enemyHp} · 공격 ×${D.enemyAtk} (다음 스테이지부터)`);
    }
  }
};
