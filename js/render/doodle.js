// ✏️ 낙서 모드 (11/30x 시제품): 공책 종이 배경 + 손으로 그린 듯 떨리는 선(보일링) + 손글씨 폰트
// 캔버스 ctx 의 arc / moveTo / lineTo 를 바꿔 끼워서 모든 그림이 자동으로 삐뚤빼뚤해짐 (게임 코드 수정 없이)
// 선은 1초에 8번만 모양이 바뀜 → 손그림 애니메이션처럼 '부들부들'. 켜기/끄기는 상단 ✏️ 버튼, localStorage 에 기억

const DOODLE = {
  on: false,
  KEY: 'wb-doodle',
  FONT: "'Gaegu', 'Nanum Pen Script', 'Comic Sans MS', 'Segoe Print', cursive",
  boil: 0,
  amp: 1.6,          // 떨림 크기(px)
  _orig: null,
  _x: 0, _y: 0,

  init() {
    try { this.on = localStorage.getItem(this.KEY) === '1'; } catch (_) {}
    this.apply();
  },

  toggle() {
    this.on = !this.on;
    try { localStorage.setItem(this.KEY, this.on ? '1' : '0'); } catch (_) {}
    this.apply();
  },

  apply() {
    document.body.classList.toggle('doodle', this.on);
    const b = $('#btn-doodle');
    if (b) b.textContent = this.on ? '✏️ 낙서' : '✏️';
    const ctx = RENDER.ctx;
    if (!ctx) return;
    if (this.on) this.patch(ctx); else this.unpatch(ctx);
  },

  // 좌표·순번으로 정해지는 -1~1 난수 (같은 boil 프레임 안에선 같은 값 → 깜빡이지 않음)
  n(a, b, k) {
    let h = Math.imul((a * 73856093) ^ (b * 19349663) ^ (k * 83492791) ^ (this.boil * 2654435761), 1597334677);
    h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
    return ((h >>> 0) / 4294967295) * 2 - 1;
  },

  patch(ctx) {
    if (this._orig) return;
    const P = CanvasRenderingContext2D.prototype;
    const o = this._orig = { arc: P.arc, moveTo: P.moveTo, lineTo: P.lineTo, beginPath: P.beginPath };
    const D = this;
    ctx.beginPath = function () { o.beginPath.call(this); D._x = D._y = null; };
    ctx.moveTo = function (x, y) { D._x = x; D._y = y; o.moveTo.call(this, x, y); };
    ctx.lineTo = function (x, y) {
      if (D._x == null) { o.lineTo.call(this, x, y); D._x = x; D._y = y; return; }
      const x0 = D._x, y0 = D._y, len = Math.hypot(x - x0, y - y0);
      const seg = Math.max(1, Math.min(8, Math.round(len / 28)));
      const nx = -(y - y0) / (len || 1), ny = (x - x0) / (len || 1);
      for (let i = 1; i < seg; i++) {
        const t = i / seg, j = D.n(Math.round(x0 + x), Math.round(y0 + y), i) * D.amp;
        o.lineTo.call(this, x0 + (x - x0) * t + nx * j, y0 + (y - y0) * t + ny * j);
      }
      o.lineTo.call(this, x, y);
      D._x = x; D._y = y;
    };
    ctx.arc = function (x, y, r, a0, a1, ccw) {
      if (!(r > 2.5) || r > 2000) { o.arc.call(this, x, y, r, a0, a1, ccw); return; }
      const TAU = Math.PI * 2;
      let sweep = a1 - a0;
      if (Math.abs(sweep) >= TAU) sweep = ccw ? -TAU : TAU;
      else if (!ccw && sweep < 0) sweep += TAU;
      else if (ccw && sweep > 0) sweep -= TAU;
      const full = Math.abs(sweep) >= Math.PI * 2 - 1e-3;
      const steps = Math.max(8, Math.min(36, Math.round(r / 2.5)));
      const k0 = Math.round(x * 3 + y * 7 + r);
      const wob = Math.min(D.amp * 1.2, r * 0.12);
      const extra = full ? 0.18 : 0;                       // 원은 끝이 살짝 겹쳐서 '한 붓 그리기' 느낌
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = a0 + (sweep + Math.sign(sweep || 1) * extra) * t;
        const rr = r + D.n(k0, i, 3) * wob;
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (i === 0 && D._x == null) o.moveTo.call(this, px, py); else o.lineTo.call(this, px, py);
      }
      D._x = x + Math.cos(a0 + sweep) * r; D._y = y + Math.sin(a0 + sweep) * r;
    };
    // 글꼴: 캔버스 글씨도 손글씨로
    const fd = Object.getOwnPropertyDescriptor(P, 'font');
    Object.defineProperty(ctx, 'font', {
      configurable: true,
      get() { return fd.get.call(this); },
      set(v) { fd.set.call(this, D.on ? String(v).replace(/Inter, sans-serif|sans-serif/g, D.FONT).replace(/\b(800|900)\b/, '700') : v); }
    });
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
  },

  unpatch(ctx) {
    if (!this._orig) return;
    delete ctx.arc; delete ctx.moveTo; delete ctx.lineTo; delete ctx.beginPath; delete ctx.font;
    this._orig = null;
  },

  // 공책 종이 배경 (RENDER.draw 맨 처음)
  paper(ctx, t) {
    this.boil = Math.floor(t * 8);
    ctx.fillStyle = '#fdfaf1';
    ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);
    if (!this._paper) {                                        // 종이 결 (한 번만 그려 둠)
      const c = document.createElement('canvas'); c.width = CONFIG.W; c.height = CONFIG.H;
      const g = c.getContext('2d');
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = Math.random() < 0.5 ? 'rgba(120, 100, 60, 0.05)' : 'rgba(255, 255, 255, 0.5)';
        g.fillRect(Math.random() * CONFIG.W, Math.random() * CONFIG.H, 1 + Math.random() * 2, 1 + Math.random() * 2);
      }
      g.strokeStyle = 'rgba(96, 165, 250, 0.38)'; g.lineWidth = 1.5;   // 파란 줄
      for (let y = 64; y < CONFIG.H; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(CONFIG.W, y); g.stroke(); }
      g.strokeStyle = 'rgba(248, 113, 113, 0.55)'; g.lineWidth = 2;    // 빨간 여백 줄
      g.beginPath(); g.moveTo(92, 0); g.lineTo(92, CONFIG.H); g.stroke();
      g.fillStyle = 'rgba(203, 213, 225, 0.9)';                        // 바인더 구멍
      for (const y of [CONFIG.H * 0.2, CONFIG.H * 0.5, CONFIG.H * 0.8]) { g.beginPath(); g.arc(40, y, 13, 0, Math.PI * 2); g.fill(); }
      this._paper = c;
    }
    ctx.drawImage(this._paper, 0, 0);
  }
};
