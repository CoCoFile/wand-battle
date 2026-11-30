// 메인 루프 & 시작점 (가장 마지막에 로드)

let lastTime = 0;
function gameLoop(ts) {
  if (!lastTime) lastTime = ts;
  const dt = Math.min(0.05, (ts - lastTime) / 1000);
  lastTime = ts;

  if (ENGINE.mode === 'solo') {
    // 배속: 같은 dt로 여러 번 돌림 (한 번에 큰 dt를 쓰면 충돌이 뚫림)
    const ds = ENGINE.debugSpeed || 1, sub = Math.max(1, Math.ceil(ds));   // 🧪 테스트 패널 게임 속도
    for (let i = 0; i < ENGINE.soloSpeed * sub; i++) ENGINE.update(dt * ds / sub);
    UI.updateHUD();
  } else if (ENGINE.mode === 'online' && NET.isHost) {
    // 온라인은 1.5배속 (CONFIG.ONLINE_SPEED): 작은 dt 두 번으로 나눠 돌림 (충돌 뚫림 방지)
    const sp = CONFIG.ONLINE_SPEED || 1;
    const dsp = sp * (ENGINE.debugSpeed || 1);
    ENGINE.update(dt * dsp / 2);
    ENGINE.update(dt * dsp / 2);
    NET.tickSync(dt);
    UI.updateHUD();
  } else if (ENGINE.mode === 'online' && NET.active) {
    NET.smoothClient();   // 참가자: 스냅샷 사이 보간
  }

  if (CONFIG.TEST_BUILD && typeof DEVPANEL !== 'undefined') DEVPANEL.apply(); // 🧪 패널 설정은 다시하기 해도 유지
  RENDER.draw();
  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  RENDER.init();
  DOODLE.init();   // ✏️ 낙서 모드 (저장된 설정)
  if (CONFIG.TEST_BUILD && typeof DEVPANEL !== 'undefined') DEVPANEL.init(); // 🧪 테스트 패널
  if (CONFIG.TEST_BUILD) { // 🧪 테스트 서버 표시
    document.title = '🧪 [테스트] ' + document.title;
    const tag = document.createElement('div');
    tag.textContent = `🧪 테스트 서버 · ${CONFIG.GAME_VERSION} · 랭킹·계정 저장 안 됨`;
    tag.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;padding:4px 10px;border-radius:999px;background:#7c3aed;color:#fff;font:800 12px sans-serif;pointer-events:none;opacity:.9';
    document.body.appendChild(tag);
  }
  { // 🏷️ 오른쪽 아래 버전 (11/30z20)
    const v = document.createElement('div');
    v.id = 'version-tag';
    v.textContent = `v${CONFIG.GAME_VERSION}${CONFIG.TEST_BUILD ? ' 🧪' : ''}`;
    v.style.cssText = 'position:fixed;right:4px;bottom:1px;z-index:9999;font:700 9px sans-serif;color:#64748b;background:rgba(241,245,249,.85);padding:0 4px;border-radius:4px;pointer-events:none;letter-spacing:.2px';
    document.body.appendChild(v);
  }
  UI.bindEvents();
  requestAnimationFrame(gameLoop);
};
