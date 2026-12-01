// 게임 상수 & 데이터 테이블: 아레나 크기, 색상, 마법 8종 / 스탯 카드 5종 / 궁극기 3종 정보
// 크기·속도·체력·이름은 여기서 조정. ※ 마법별 피해·속도 등 수치는 js/spells/casters.js, 쿨타임은 js/spells/spells.js(baseCooldown)에 있음

const CONFIG = {
  // 🧪 테스트 서버(/test/)면 true — index.html 앞에서 window.WB_TEST 를 켬. 랭킹 등록·계정 저장 안 함, 기록엔 -test 표시
  TEST_BUILD: typeof window !== 'undefined' && !!window.WB_TEST,
  GAME_VERSION: '2026.12.01b', // 11/30t5: 테스트 패널 레벨업 체력만·죽으면 풀피(사망 횟수) / 11/30t4: 테스트 패널 레벨업 막기 / 11/30t3: 테스트 패널 — 초당 받는 딜·회복·흡수·주는 딜, 기술별 피해·크기·속도·쿨 조정 / 11/30t2: 황카 궁극기 피해 ×2.5(멈춰!도 피해, 분신 80%), 🧪 테스트 패널 / 11/30 테스트 서버(/test/) 분리 — 랭킹·계정 저장 X / 11/30z: 낙서 모드 형광펜 뺌 / 11/30y: 낙서 모드 글꼴 주아 + 형광펜 / 11/30x: ✏️ 낙서 모드 시제품(공책 배경·떨리는 선·손글씨) / 11/30w: 📊 기술별 딜 수집(dmg 열) / 11/30v: 조합 4단계 이름 각성 → 광기 / 11/30u: 조합은 가장 센 3개만 켜짐(단계→레벨 합 순) / 11/30t: 솔로·파티 일반 몹 조합 금지(보스만) / 11/30s: 광기 30단계 이후 적 체력 1.2%·공격 0.8% 단계마다 복리 / 11/30r: 광기 991~999 대마왕만, 보스 스테이지 졸병 최대 11 / 11/30p: 광기 🖤 30단계마다, 31·61·91… 적 특별 강화(😈) / 11/30o: 광기 지옥 최대 999단계 → 돌파하면 '내가 졌다' 엔딩 / 11/30m: 🔗 대규모 — 조합 20종 추가(마법 8종 모든 2개 조합 28종, combos2.js) / 11/30l: HP바:경험치바 폭 3:2 / 11/30k: 하단 HUD에 스탯 표시(아이콘×장수), 배지 짧게·줄바꿈, 화면 칸 크기 바뀌면 캔버스 맞춤 / 11/30j: 보너스 황카 줄 자리 고정(선택창 크기 안 흔들림) / 11/30i: 보너스 황카 버튼 정중앙, 스킵은 오른쪽 / 11/30h: 기본 선택지 속 황카 제거(보너스 줄로만, 10%+금화), 보너스 버튼 가운데·작게 / 11/30g: 보너스 황카를 레벨업 선택창 위 카드로(누르면 룰렛/스킵), 체력 재생 카드 2.5→5 / 11/30f: 계정 adminRev(관리자 변경 덮어쓰기 방지) / 11/30e: 칭호 스타일 blood(붉은 그라데이션), 서버 resetRanking·giveGaepaTitle / 11/30d: 보호막 받는 피해 감소 제거 / 11/30c: 보호막 흡수 Lv1 30% → Lv8 100% / 11/30b: 레벨업 보너스 황카 8%, 보호막 상향(방어·체젠 추가) / 11/30a: 황카 보상 안 들어오던 버그(죽은 상태면 결과 버림 → 죽어도 지급) / 11/27z9: 👀 온라인 관전(대기실 관전하기, 경기 중 입장은 자동 관전→다음 판 참가, 최대 12명) / 11/27z8: 레이저 부메랑 빔 유도 제거(튕긴 방향/옆), 빔 ×0.2·×0.42 / 11/27z7: 룰렛 결과 미리 안 보이게(유물 목록은 멈춘 뒤 반영·감속 룰렛, 황카는 참가자도 룰렛 후 공개) / 11/27z6: 궁극기 아래 알림 = 큰 배너와 같은 테두리 글씨(28~50px), 최대 2개 / 11/27z5: 궁극기 아래 알림 중간 크기(18~28px) / 11/27z4: 궁극기 처음(×n 처음)만 크게, 이후 화면 아래 작게 / 11/27z3: 황카 개편(궁30 잭팟5 스탯30 반전5 / 똥15 적분노8 느림보7), 궁극기 ☄️하늘이 무너진다!·👥분신술!, 룰렛 감속·잭팟 번쩍·궁극기 화면 어둡게, 폰 위 잘림·1위 배너 줄바꿈 / 11/27z2: 레이저 벽 맞으면 불꽃, 레이저 부메랑 빔 굵기=내 레이저·벽까지 / 11/27z: 레이저 부메랑 벽 튕길 때마다 레이저(부메랑마다, 빔 ×0.17) / 11/27y: 3조합 딜 폭발 버그(화염병 추가폭발 적수² → 1번, 조합 장판엔 냉동독 ×2 안 겹침) / 11/27x: 시즌0 마법의 혁명, 조합 딜 상향(불폭발 제외), 텔레메트리 조합 / 11/27w: 황카 35/35/30 / 11/27v: 황카 모드 = 선택지 3장 전부 황금 카드 / 11/27u: 참가 안정화(재시도·방장 재연결·게임 중 대기) / 11/27t: 온라인 끊김 개선(보간·데이터 1/3·json), 레이저 부메랑 보라 빔 / 11/27s: 온라인 1.5배속, 황카만 뽑기 모드, 파티 딜량표 / 11/27r: 🔗 조합 시스템 / 11/27q: 보호막 추가 / 11/27p: 칼날 안 깨짐, 적 투사체 지움 / 11/27n: 마력 방패 삭제 → 회전 칼날(최대 3, 닿으면 깨짐, 투사체 막음), 쉼터 적 ×0.92 / 11/27m: 리롤 원래대로(스테이지마다 +1) / 11/27k: 부메랑 방패 관통, 산탄 폭발 / 11/27j: 적·적 장판 눈 편한 색 / 11/27i: 궁극기 중복 ×n, 황카 똥 30%·스탯 20% / 11/27h: 황카 궁극기 스탯 영향(멈춰! 제외) / 11/27g: 부메랑 벽 난반사 후 늦게 귀환 / 11/27f: 장판 중첩 피해 제거 / 11/27e: 빙결 딜 절반 / 11/27d: 부메랑 빠르게·멀리·벽 반사 / 11/27c: 마법 7종 평균딜 맞춤 / 11/27b: 리롤 한 판 1번(금화 2번), 스탯 카드 수치 숨김 / 11/27a: 스탯 덧셈/수렴, 빙결 장판·회전 칼날, 보스 필살기, 만용 30엔딩 + 광기(무한)  // 밸런스 바꿀 때마다 올리기 (수집 데이터에서 버전별 비교용)
  // 플레이 기록 수집 주소 (구글 Apps Script 웹 앱 /exec URL). 비워두면 수집 안 함
  TELEMETRY_URL: 'https://script.google.com/macros/s/AKfycbyCRCqR5cZPodxsXFBUpEwNUSXvQBr1qMMGUGpo5E41HJxSlZWXWgDIqgjhjf8iHdieVQ/exec',

  W: 1200,
  H: 800,

  // ── 크기 · 이동 ──────────────────────────────
  HEAD_R: 30,          // 마법사 몸 반지름
  SLIME_R: 18,         // 작은 슬라임
  BOSS_R: 46,          // 보스
  BASE_SPEED: 240,     // 이동 속도(px/s) — 아레나 가로 1200을 약 5초에 횡단 (빠르게 하고 싶으면 배속 사용)
  SHIELD_R: [50, 68],  // 마력 방패 궤도 반지름 [안쪽(Lv1~3), 바깥(Lv4~6)]
  // 완드 모양 (머리 반지름 r의 배수). tip = 마법이 나가는 위치
  SOLO_NEXT_DELAY: 0,      // 솔로 스테이지 클리어 후 다음 스테이지까지(초, 게임 시간). 0 = 바로 (다음 프레임)
  SOLO_SPEEDS: [1, 2, 3], // 솔로 배속 단계 (⏩ 버튼 / F키로 순환)
  NAME_FONT_PX: 18,    // 머리 위 이름 글자 크기 (아레나 1200px 기준)
  WAND: { base: 1.25, tip: 2.45, width: 0.22, tipSize: 0.36, tipColor: '#F07F2E' },

  // ── 체력 ──────────────────────────────────────
  HP: {
    solo: 150,         // 솔로 플레이어 시작 HP
    online: 340,       // 온라인 시작 HP
    perLevel: 12       // 레벨업마다 최대 HP 증가 (레벨업 시 HP 전부 회복)
  },

  PLAYER_COLOR: '#FACC15', // 내 캐릭터 전용 색 (내 화면에서 나만 이 색). 아래 COLORS에 노란 계열 넣지 말 것
  COLORS: ['#2563EB', '#DC2626', '#16A34A', '#9333EA', '#EA580C', '#0891B2'],
  // 솔로·파티 적 색: 눈 안 아프게 채도 낮춘 색 (11/27j 의견: 눈이 아프다). 대전 플레이어는 COLORS 그대로
  ENEMY_COLORS: ['#8E9AAF', '#A68A8A', '#8FA58A', '#9C8FB0', '#B09A7A', '#7FA3A6'],
  BOSS_COLOR: '#7D6B99',
  ONLINE_SPEED: 1.5,   // 온라인(대전·파티) 게임 속도 배율 (방장 시뮬레이션, 11/27s)
  CHAR_COLLISION: true,    // 캐릭터끼리 겹치면 밀어내기 (무거울수록 덜 밀림: 반지름²)
  MAGICS: {
    laser:     { id: 'laser',     name: '레이저',      color: '#0EA5E9', bg: '#E0F2FE', icon: '⚡', desc: '즉발 관통 빔',          up: '굵기·피해·빔 수 ↑' },
    fireball:  { id: 'fireball',  name: '화염구',      color: '#F97316', bg: '#FFEDD5', icon: '🔥', desc: '튕기다 터지는 불덩이',  up: '폭발·피해·발사 수 ↑' },
    frost:     { id: 'frost',     name: '빙결 장판',   color: '#0EA5E9', bg: '#E0F2FE', icon: '🧊', desc: '얼음 장판: 감속 + 받는 피해 ↑', up: '장판·방깍·개수 ↑' },
    poison:    { id: 'poison',    name: '독 플라스크', color: '#16A34A', bg: '#DCFCE7', icon: '🧪', desc: '독 장판 투척',          up: '장판·피해·발사 수 ↑' },
    boomerang: { id: 'boomerang', name: '부메랑 칼날', color: '#8B5CF6', bg: '#EDE9FE', icon: '🪃', desc: '갔다가 돌아오는 칼날',  up: '사거리·피해·발사 수 ↑' },
    blades:    { id: 'blades',    name: '회전 칼날',   color: '#64748B', bg: '#F1F5F9', icon: '🗡️', desc: '도는 칼날: 투사체를 지우고 닿으면 벰', up: '칼날·피해 ↑' },
    scatter:   { id: 'scatter',   name: '산탄 파편',   color: '#57534E', bg: '#F5F5F4', icon: '▲', desc: '튕기는 산탄',           up: '파편·피해 ↑' },
    // 🛡 마력 방패는 11/27n 삭제 → 회전 칼날이 투사체를 막고, 보호막이 피해를 흡수
    barrier:  { id: 'barrier',   name: '보호막',      color: '#0891B2', bg: '#CFFAFE', icon: '🫧', desc: '피해 흡수 + 체력 재생, 깨지면 터짐', up: '흡수·재생 ↑' }
  },
  // 스탯 카드 효과 (11/27: 무한 성장용 — 공격·범위는 덧셈, 방어·쿨감은 상한으로 수렴)
  // 방어 = 1 - 1/(1 + armorK×n), 쿨감 = cdrMax × n/(n+cdrK)  (n = 카드 장수)
  // 시뮬(11/27): +25%p·K4는 예전(곱연산)보다 쉼터 클리어율이 절반 → +35%p·쿨감K3으로 맞춤
  STAT_VALUES: {
    atk: 0.35,                   // 피해 +35%p (덧셈: 1 + 0.35n)
    armorK: 0.2, armorMax: 0.95,   // 11/30z23: 받는 피해 = 1 ÷ (1 + 0.2×장수) → 카드 한 장 = 언제나 실질 체력 +20% (1장 17%, 4장 44%, 8장 62%, 12장 71%, 20장 80%, 30장 86%). 상한·고정감소 없음 (0.95 는 유물 합산 안전장치)
    regen: 5,                    // 초당 HP 회복 + (11/30g: 2.5 → 5, 사용자 '의미가 없다')
    area: 0.22,                  // 범위 +22%p (덧셈)
    cdrMax: 0.7, cdrK: 3         // 쿨타임 감소 최대 70% (1장 17.5%, 3장 35%, 9장 52.5%)
  },
  MAX_SHOTS: 8,      // 마법 동시 발사 수 상한. 넘는 레벨은 피해량으로 (Lv.n → ×(n+1)/8)
  // 레벨 성장 완만화 (11/27r, 조합 시스템용): Lv.3 넘으면 피해 ×(3/Lv)^d — 화력이 레벨의 거의 제곱 → 거의 비례로
  // d = 마법별로 (원래 성장이 가파른 마법일수록 큼). 몰아찍기(Lv.9)보다 조합(Lv.5+5)이 이득이 되게
  LEVEL_DAMP: { laser: 0.77, fireball: 0.76, boomerang: 0.76, scatter: 0.72, blades: 0, poison: 0.33, frost: 0.11, barrier: 0.3 },
  STATS: {
    atk:   { id: 'atk',   name: '공격력',     icon: '⚔️', color: '#DC2626', bg: '#FEE2E2', desc: '피해 증가' },
    armor: { id: 'armor', name: '방어력',     icon: '🛡️', color: '#2563EB', bg: '#DBEAFE', desc: '받는 피해 감소' },
    regen: { id: 'regen', name: '체력 재생',  icon: '💚', color: '#059669', bg: '#D1FAE5', desc: '초당 HP 회복' },
    area:  { id: 'area',  name: '마법 크기',  icon: '🔮', color: '#7C3AED', bg: '#EDE9FE', desc: '마법 범위 증가' },
    cdr:   { id: 'cdr',   name: '쿨타임',     icon: '⏱️', color: '#D97706', bg: '#FEF3C7', desc: '쿨타임 감소' }
  },
  ULTIMATES: {
    stop:    { id: 'stop',    name: '멈춰!',             icon: '⏱', color: '#F59E0B', desc: '적 전체 3초 스턴' },
    killray: { id: 'killray', name: '파괴 광선',         icon: '⚡', color: '#EF4444', desc: '맞으면 즉사' },
    chaos:   { id: 'chaos',   name: '혼돈! 파괴! 망각!', icon: '🌀', color: '#9333EA', desc: '혼돈 장판 4개' },
    art:     { id: 'art',     name: '폭발은 예술이다!',   icon: '💥', color: '#EA580C', desc: '블랙홀 + 지뢰밭' },
    meteor:  { id: 'meteor',  name: '하늘이 무너진다!',   icon: '☄️', color: '#DC2626', desc: '메테오 8개 낙하' },     // 11/27z3
    clone:   { id: 'clone',   name: '분신술!',            icon: '👥', color: '#0EA5E9', desc: '8초간 분신 2명이 같이 싸움' }
  },
  // 🃏 황금 카드 결과 확률 (%) — 좋은 것 70 / 꽝 30 (11/27z3)
  GOLDEN_ODDS: { ult: 30, jackpot: 5, double: 3, stat: 30, twist: 5, poop: 15, enrage: 8, snail: 7 }, // double = 🌟 특급: 궁극기 2개 (같은 게 2번일 수도) (11/30z3)
  // 🧪 기술별 미세 조정 (테스트 패널에서 씀, 평소엔 비어 있음): { 출처: { dmg, size, speed, cd } }
  //   출처 = 마법 id / 'c:조합' / 'u:궁극기'. dmg 는 내 편이 주는 피해에만, size·speed·cd 는 마법 8종만
  TUNE: {},
  ULT_POWER: 2.5,  // 🃏 황카 궁극기 피해 배율 (11/30t2: 확 올림 — 혼돈 장판·폭발은 예술이다·메테오·멈춰! 파동)
  CLONE: { life: 8, dmg: 0.8, orbit: 70 },   // 분신 피해 50% → 80% (11/30t2)          // 분신술: 지속(초), 분신 피해 배율, 나와의 거리
  METEOR: { count: 8, r: 95, dmg: [40, 8], delay: 0.9 }, // 하늘이 무너진다!: 개수(+2/중복), 반경, 피해 40+8×레벨

  // ── 솔로 난이도 ─────────────────────────────
  // healOrbLife: 회복 구슬 유지 시간(초). null = 안 사라짐, 0 = 회복 구슬 없음(경험치 구슬만)
  // enemyHp / enemyAtk: 일반 적 HP·공격력 배율, enemyCdr: 쿨타임 배율(작을수록 자주 쏨, 보스에도 적용)
  // bossHp / bossAtk: 보스 전용 배율 (보스엔 약하게 — 어려움 첫 보스가 벽이던 문제 11/26)
  // lateMult/lateFrom: 이 난이도만 후반 성장 완화를 따로 (없으면 SOLO 값)
  // manual: true인 난이도만 수동 조작(🕹️) 가능 (11/26: 쉼터만)
  // ending: true면 ENDING_STAGE 클리어 시 엔딩 (광기는 끝없음 — 30 넘기면 winText 배너만 뜨고 계속)
  // winText: 엔딩(광기는 30 돌파) 문구, loseText: 게임오버·전멸 문구
  ENDING_STAGE: 30,
  DIFFICULTY: {
    easy:   { label: '겁쟁이들의 쉼터', short: '쉼터', manual: true, ending: true,  winText: '겁쟁이들의 왕',        loseText: '이걸?ㅋㅋㅋㅋㅋㅋ',           healOrbLife: null, enemyHp: 0.92, enemyAtk: 0.92, enemyCdr: 1.0,  bossHp: 1.0,  bossAtk: 1.0,  lateMult: 0.5 },
    normal: { label: '현실에 타협',     short: '타협', ending: true,  winText: '현실에 안주한놈',      loseText: '걍 쉼터 가셈',               healOrbLife: 6,    enemyHp: 1.15, enemyAtk: 1.12, enemyCdr: 0.95, bossHp: 1.1,  bossAtk: 1.05, lateMult: 0.7 },
    hard:   { label: '만용 그자체',     short: '만용', ending: true,  endless: 'inf',  winText: '인정 무한모드 ㄱ?',    loseText: '용기와 만용은 한끗차이다',   healOrbLife: 0,    enemyHp: 1.5, enemyAtk: 1.45, enemyCdr: 0.85, bossHp: 1.25, bossAtk: 1.15, lateMult: 1.0 },
    // ♾️ 무한모드 (11/30t13): 따로 고르는 난이도가 아님 — 만용 30단계 엔딩 창에서 '무한모드 진입' 누르면 이걸로 바뀜 (hidden: 목록에 안 나옴)
    // 기록·랭킹·심장은 만용(base)으로. 999까지, 특별 강화 X, 30단계 뒤 광기 절반 복리, 991~999 대마왕만, 999 클리어 만용 심장 3
    inf:    { label: '만용 ♾️ 무한모드', short: '무한', hidden: true, base: 'hard', ending: false, maxStage: 999, finalText: '아직 한발 남았다', heart: 'hard', fragAt: [], finalFrags: 3, postScale: { from: 30, hp: 0.006, atk: 0.004 }, loseText: '용기와 만용은 한끗차이다', healOrbLife: 0, enemyHp: 1.5, enemyAtk: 1.45, enemyCdr: 0.85, bossHp: 1.25, bossAtk: 1.15, lateMult: 1.0 },
    hell:   { label: '광기라 불리우는 지옥', short: '광기', ending: false, maxStage: 999, finalText: '내가 졌다', fragEvery: 30, enrageEvery: 30, postScale: { from: 30, hp: 0.012, atk: 0.008 }, /* 11/30s: 30단계 뒤 단계마다 체력 ×1.012·공격 ×1.008 복리 */ winText: '아직 숨 쉬고 있음 ㄷㄷ', loseText: '여긴 사람 올 데가 아니다', healOrbLife: 0,  enemyHp: 1.75, enemyAtk: 1.65, enemyCdr: 0.8, bossHp: 1.4, bossAtk: 1.25, lateMult: 1.0 }
  },

  // ── 화염구 ─────────────────────────────────
  FIREBALL: {
    life: 1.0,         // 비행 시간(초) → 사거리 ≈ 속도(410+15lv) × life. 끝나면 그 자리에서 폭발
    fuse: 36           // 근접 신관: 적 몸에서 이 거리(px) 안에 들어오면 폭발
  },

  // ── 바운스 지뢰 (맵 곳곳, 피해 없음, 밟으면 튕겨나감, 1회용) ──
  // 솔로·파티: 스테이지마다 새로 깔림 / 대전: 경기 시작 때 깔림
  BOUNCE_MINES: {
    count: 7,
    r: 14,
    power: 950,        // 튕겨나가는 초기 속도(px/s)
    decay: 5           // 감속 (클수록 빨리 멈춤). 이동 거리 ≈ power / decay
  },

  // ── 궁극기 '폭발은 예술이다!' (블랙홀 + 지뢰) ──
  // 피해 = (기본 + 레벨당 × 시전자Lv) × 공격력 배율
  ART: {
    holeR: 180,        // 블랙홀 끌어당김 반경
    holeLife: 2.6,     // 블랙홀 유지 시간 → 끝나면 붕괴 대폭발
    pull: 300,         // 끌어당기는 속도(px/s, 가운데 가까울수록 셈)
    collapseR: 150, collapseDmg: [28, 4],
    mines: 8, mineRing: 110,          // (지뢰 개수는 6+2×중복수, 최대 16 — ultimates.js), 블랙홀 중심에서 거리
    mineR: 85, mineDmg: [18, 3],      // 지뢰 폭발 반경/피해
    mineArm: 0.35                     // 지뢰 설치 후 작동까지(초)
  },

  // ── 계정 & 유물 ────────────────────────────
  // 계정 서버 = TELEMETRY_URL 의 Apps Script (tools/sheets-collector.gs 최신 버전 배포 필요)
  RANKING_ENABLED: true,     // 서버 스크립트(랭킹 버전) 배포됨 (11/26)
  ACCOUNTS_ENABLED: true,    // 서버 스크립트(계정 기능 버전) 배포됨 (11/26)
  RELIC_SLOTS: 3,            // 장착 가능 개수
  RELIC_MAX_LV: 3,
  RELIC_BLANK_CHANCE: 0.25,  // 뽑기 꽝 확률 (뽑기권은 소모됨)
  RELIC_BLANKS: ['💩 똥', '🧦 냄새나는 양말', '🪨 그냥 돌멩이', '🥄 녹슨 숟가락', '📄 심규형의 반성문', '🦴 누군가의 뼈다귀'],
  // 심장 조각: 엔딩(광기는 30스테이지 돌파 + 이후 10스테이지마다) 때 1개. perTicket개 = 뽑기권 1장
  HEARTS: {
    easy:   { name: '겁쟁이의 심장 조각',     icon: '💛', perTicket: 5 },
    normal: { name: '타협한 자의 심장 조각',  icon: '💙', perTicket: 3 },
    hard:   { name: '만용의 심장 조각',       icon: '❤️‍🔥', perTicket: 1 },
    hell:   { name: '광인의 심장 조각',       icon: '🖤', perTicket: 1 }
  },
  // 유물: 솔로·파티에만 적용 (대전 X). v = Lv.1/2/3 수치
  RELICS: {
    // 11/30z27 밸런스: Lv.3 ≈ 같은 스탯 카드 1장 (오늘 스탯 카드 상향으로 유물이 존재감 없어서)
    staff:  { name: '파멸의 지팡이',     icon: '🪄', v: [12, 22, 35],  desc: (x) => `총 피해 ×${(1 + x / 100).toFixed(2)}` },   // 11/30z28: 카드와 따로 곱하기
    cloak:  { name: '불멸의 망토',       icon: '🧥', v: [7, 12, 17],   desc: (x) => `받는 피해 ×${(1 - x / 100).toFixed(2)}` },   // 원래부터 카드와 따로 곱하기
    herb:   { name: '세계수의 잎',       icon: '🍃', v: [0.4, 0.7, 1], desc: (x) => `초당 최대 HP의 ${x}% 회복` },   // 11/30z29: 비율 (체젠 카드 1장 = 5 ≈ 체력 600의 0.8%)
    coffee: { name: '시간술사의 모래시계', icon: '⏳', v: [7, 12, 17],   desc: (x) => `쿨타임 ×${(1 - x / 100).toFixed(2)}` },   // 11/30z29: 카드(최대 70%)와 따로 곱하기
    lens:   { name: '현자의 눈',         icon: '👁️', v: [8, 15, 22],   desc: (x) => `범위 ×${(1 + x / 100).toFixed(2)}` },   // 11/30z29: 카드와 따로 곱하기
    heart:  { name: '거인의 심장',       icon: '🫀', v: [8, 15, 22],   desc: (x) => `최대 HP ×${(1 + x / 100).toFixed(2)}` },   // 11/30z29: 비율 (레벨업으로 늘어나는 HP 에도 적용)
    coin:   { name: '운명의 금화',       icon: '🪙', v: [1, 2, 3],     desc: (x) => `리롤 +${x >= 3 ? 2 : 1}${x >= 2 ? ', 황금카드 +5%p' : ''}` },
    shoes:  { name: '질풍의 장화',       icon: '🌪️', v: [5, 10, 15],   desc: (x) => `이동속도 ×${(1 + x / 100).toFixed(2)}` },
    book:   { name: '고대 마도서',       icon: '📜', v: [10, 18, 25],  desc: (x) => `경험치 ×${(1 + x / 100).toFixed(2)}` },
    magnet: { name: '탐욕의 손아귀',     icon: '✋', v: [90, 160, 240], desc: (x) => `범위 ${x} 안 구슬이 빨려옴` }   // 11/30z28: 20/40/60 → 크게 + 끌어당김
  },

  // ── 파티 모드 (온라인 협동) ─────────────────
  PARTY: {
    prepTime: 5,       // 시작 후 첫 스테이지까지 준비 시간(초) — 시작 마법 고르기
    clearDelay: 3,     // 클리어 후 다음 스테이지까지(초)
    reviveHp: 0.5,     // 쓰러진 동료 부활 시 HP 비율
    enemyCountPer: 0.5, // 인원 1명 늘 때마다 적 마법사 수 +50%
    bossHpPer: 0.6      // 인원 1명 늘 때마다 보스 HP +60%
  },

  // ── 경험치 곡선 ─────────────────────────────
  // 다음 레벨 필요 경험치 = 이전 × mult + add (Lv.1→2는 start)
  XP: { start: 60, mult: 1.1, add: 25 },   // 11/26: 1.24+18 → 후반 성장이 멈춰서 완화

  // ── 솔로 스테이지 밸런스 (= 쉬움 기준, 난이도 배율이 위에 곱해짐) ──
  // [기본값, 스테이지당 증가] → 스테이지 n 값 = 기본값 + 증가 × (n−1)
  SOLO: {
    // 후반 성장 완화: lateFrom 스테이지 이후엔 적 HP·공격력·쿨타임의 스테이지당 증가폭 × lateMult (경험치·마리 수는 그대로)
    lateFrom: 7, lateMult: 0.5,
    mage: {
      count: [2, 0.75], countMax: 7,  // 일반 스테이지 마법사 수 (11/27: +1/스테이지 → +0.75, 7스테이지 벽 완화)
      bossStageCount: [2, 0.34], bossStageMax: 11, // 보스 스테이지 마법사 수 (보스와 함께). 11/30r: 30단계 값(11)에서 멈춤 — 광기에서 990단계 338명 되던 것
      hp: [40, 20],
      atk: [0.45, 0.07],
      cdr: [1.55, -0.06], cdrMin: 0.8, // 클수록 느리게 쏨
      xp: [46, 7],                    // 11/27: 40+6 → 46+7 (마리 수 증가가 느려진 만큼 보충)
      extraMagicFrom: 3, extraMagicEvery: 3, extraMagicMax: 3 // 3스테이지부터 레이저 외 랜덤 마법, 3스테이지마다 +1 (최대 3)
    },
    boss: {
      every: 3,
      hp: [420, 110],                  // n = 스테이지 번호 그대로 (3, 6, 9...)에 적용
      atk: [0.42, 0.06],              // 밸런스(11/26): 0.6+0.05 → 첫 보스 약하게, 후반 보스는 비슷
      cdr: 1.15,
      xp: 130,
      magics: { laser: 2, fireball: 2, blades: 2 }
    },
    slime: { count: 4, hp: [14, 4], xp: 20 }
  },

  // ── 회전 칼날 ───────────────────────────────
  // 칼날 수 = min(3, Lv+1), 넘는 레벨은 피해 ×(Lv+1)/3. 안 깨짐, 적 투사체를 지움
  // 쿨타임 카드 → 회전 빨라짐 (÷cdrMult), 범위 카드 → 크기·궤도 절반만 적용
  BLADES: { max: 3, orbit: 62, len: 22, omega: 2.6, hitGap: 0.35, dmg: [6, 6], enemyMult: 0.3 }, // 11/27p (딜은 평균의 절반, 유틸 겸용): 최대 3개, 안 깨짐, 적 투사체를 지움, 같은 적은 hitGap초에 1번. enemyMult = 솔로·파티 적이 쓸 때 피해 배율

  // ── 🔗 조합 (11/27r): 두 마법이 둘 다 tiers[k] 이상이면 조합 단계 k+1 (Lv.2/5/8/12)
  // 단계가 오를수록 특수효과가 커짐. 4단계(각성)는 awakenEvery초마다 한 번 크게 터지는 발동형
  // 연쇄는 이어질 때마다 피해 ×chainDecay. 로직: js/spells/combos.js
  COMBO_TIERS: [2, 5, 8, 12],
  COMBO_AWAKEN_EVERY: 12,
  AWAKEN_POWER: 3,   // 11/30z31: 광기(4단계) 발동 기술 피해 × (약하다고 해서). 조합 배율 DMG_BAL 은 안 곱함 (센 조합 너프가 광기까지 깎던 것)
  COMBO_CHAIN_DECAY: 0.6,
  // 🧪 테스트 패널 조합 강제 (평소엔 비어 있음): { 조합id: 'off' | 1~4 } — off 는 모두에게 꺼짐, 숫자는 내 캐릭만 그 단계로 강제 (마법 레벨·3개 제한 무시)
  COMBO_FORCE: {},
  LASER_DMG: [45, 5.4],   // 플레이어 레이저 한 줄 피해 = [기본, 레벨당] (밸런스는 아래 DMG_BAL 로)
  // ⚖️ 밸런스 배율 (11/30z7): 출처(마법 / c:조합 / u:궁극기)별 피해 × — 플레이어 쪽만 (솔로·파티 내 편, 대전은 전원). 없으면 ×1
  // 기준 데이터: 광기 100, 마법 8종 Lv.15 + 조합 28개 전부 광기, 309초 (11/30 테스트). 마법은 Lv.15 기준 ~150~200, 조합은 150 쪽으로 (차이의 절반만 좁힘)
  DMG_BAL: {
    laser: 0.6, scatter: 1.2, poison: 0.7, blades: 2.2,   // 12/01b: 독 1.15→0.7 (내 장판 중첩딜이 되면서 독 빌드가 2배 넘게 셌음)   // frost 는 ×1 (11/30z9: 받는 피해 증가 몫 x:shred 가 전체 딜의 ~25% — 이미 최강 서포터)
    'c:firepoison': 0.55, 'c:bladeboom': 0.45, 'c:prism': 0.7, 'c:boom': 0.8, 'c:laserboom': 0.8, 'c:splitboom': 0.8,
    'c:steam': 0.85, 'c:lastox': 0.85, 'c:lasfire': 0.9, 'c:hail': 1.1, 'c:zerobeam': 1.15, 'c:toxboom': 0.7,
    'c:fireboom': 1.2, 'c:bladeshard': 1.25, 'c:toxblade': 1.15, 'c:toxscatter': 1.65, 'c:frostboom': 1.8,
    'c:fireblade': 2.05, 'c:lasblade': 2.5
    // 보호막 조합 7개(thorns·lasbarrier·firebarrier·frostbarrier·toxbarrier·catchshield·counterscatter)는 무적 측정이라 발동이 안 돼서 데이터 없음 → 그대로
  },
  HIT_CAP: 0.6,    // 🛡️ 솔로·파티 내 편: 한 방은 최대체력의 60% 까지만 (11/30z19: 0.3초 무적이 있으니 높게 — 꽉 찬 체력이면 어떤 한 방도 즉사 X, 보스 필살기는 여전히 아픔)
  IFRAME: { time: 0.3, trigger: 0.1 },   // 🛡️ 솔로·파티 내 편: 한 번에 최대체력 10% 이상 맞으면 0.3초 무적 (깜빡임) (11/30z13, z16 뺐다가 z18 다시 켬 — 한 방 상한은 없음)
  FROSTPOISON_MULT: 2,   // 🧊🧪 냉동 독살: 빙결 걸린 적에게 독 피해 × (11/30z10: 2→3, 12/01b: 내 장판 중첩딜 생겨서 다시 2)
  EPIC_CHANCE: 0.22,   // 레벨업 카드 대성공(+2) 확률 — 마법은 가진 것만, 스탯은 전부 (11/30z5)
  COMBO_MAX: 99,   // 11/30z12: 3개 제한 해제 (조건 맞으면 전부 켜짐). 솔로·파티 일반 몹은 여전히 조합 X   // 11/30u: 동시에 켜지는 조합 수 (단계 높은 순 → 두 마법 레벨 합 큰 순)
  COMBOS: [
    { id: 'boom',        a: 'fireball',  b: 'scatter',   name: '불! 화염! 폭발!', icon: '🔥▲', color: '#ea580c', awaken: '광기의 폭발' },
    { id: 'frostpoison', a: 'frost',     b: 'poison',    name: '냉동 독살',       icon: '🧊🧪', color: '#0d9488', awaken: '빙독의 늪' },
    { id: 'zerobeam',    a: 'laser',     b: 'frost',     name: '절대영도 빔',     icon: '⚡🧊', color: '#0284c7', awaken: '절대영도' },
    { id: 'firepoison',  a: 'fireball',  b: 'poison',    name: '독불 화염병',     icon: '🔥🧪', color: '#65a30d', awaken: '불바다' },
    { id: 'bladeboom',   a: 'boomerang', b: 'blades',    name: '칼춤 부메랑',     icon: '🪃🗡️', color: '#7c3aed', awaken: '칼날 지옥' },
    { id: 'thorns',      a: 'barrier',   b: 'blades',    name: '가시 갑옷',       icon: '🫧🗡️', color: '#0891b2', awaken: '고슴도치' },
    { id: 'prism',       a: 'laser',     b: 'scatter',   name: '프리즘',          icon: '⚡▲', color: '#db2777', awaken: '무지개 감옥' },
    { id: 'laserboom',   a: 'boomerang', b: 'laser',     name: '레이저 부메랑',   icon: '🪃⚡', color: '#2563eb', awaken: '회전 레이저 원반' },
    // ── 11/30m: 남은 20쌍 (combos2.js) ──
    { id: 'lasfire',        a: 'laser',     b: 'fireball',  name: '열선 폭격',   icon: '⚡🔥', color: '#ea580c', awaken: '태양광 집속' },
    { id: 'lastox',         a: 'laser',     b: 'poison',    name: '부식 광선',   icon: '⚡🧪', color: '#16a34a', awaken: '부식의 빛' },
    { id: 'lasblade',       a: 'laser',     b: 'blades',    name: '광검',        icon: '⚡🗡️', color: '#ca8a04', awaken: '거대 광검' },
    { id: 'lasbarrier',     a: 'laser',     b: 'barrier',   name: '반사막',      icon: '⚡🫧', color: '#0e7490', awaken: '거울성' },
    { id: 'steam',          a: 'fireball',  b: 'frost',     name: '증기 폭발',   icon: '🔥🧊', color: '#64748b', awaken: '열충격' },
    { id: 'fireboom',       a: 'fireball',  b: 'boomerang', name: '불 부메랑',   icon: '🔥🪃', color: '#dc2626', awaken: '불의 고리' },
    { id: 'fireblade',      a: 'fireball',  b: 'blades',    name: '화염 칼날',   icon: '🔥🗡️', color: '#c2410c', awaken: '불칼 회오리' },
    { id: 'firebarrier',    a: 'fireball',  b: 'barrier',   name: '화염 장막',   icon: '🔥🫧', color: '#d97706', awaken: '태양의 방패' },
    { id: 'frostboom',      a: 'frost',     b: 'boomerang', name: '빙결 원반',   icon: '🧊🪃', color: '#0369a1', awaken: '빙하 회오리' },
    { id: 'frostblade',     a: 'frost',     b: 'blades',    name: '서리 칼날',   icon: '🧊🗡️', color: '#0ea5e9', awaken: '얼음 폭풍' },
    { id: 'hail',           a: 'frost',     b: 'scatter',   name: '우박',        icon: '🧊▲', color: '#38bdf8', awaken: '블리자드' },
    { id: 'frostbarrier',   a: 'frost',     b: 'barrier',   name: '얼음 갑옷',   icon: '🧊🫧', color: '#0891b2', awaken: '빙벽' },
    { id: 'toxboom',        a: 'poison',    b: 'boomerang', name: '독 부메랑',   icon: '🧪🪃', color: '#4d7c0f', awaken: '독 폭풍' },
    { id: 'toxblade',       a: 'poison',    b: 'blades',    name: '독 칼날',     icon: '🧪🗡️', color: '#15803d', awaken: '맹독 회전' },
    { id: 'toxscatter',     a: 'poison',    b: 'scatter',   name: '독침 산탄',   icon: '🧪▲', color: '#65a30d', awaken: '독비' },
    { id: 'toxbarrier',     a: 'poison',    b: 'barrier',   name: '독 보호막',   icon: '🧪🫧', color: '#047857', awaken: '역병의 성' },
    { id: 'splitboom',      a: 'boomerang', b: 'scatter',   name: '분열 부메랑', icon: '🪃▲', color: '#7c3aed', awaken: '부메랑 폭우' },
    { id: 'catchshield',    a: 'boomerang', b: 'barrier',   name: '회수 방패',   icon: '🪃🫧', color: '#6d28d9', awaken: '방패 원반' },
    { id: 'bladeshard',     a: 'blades',    b: 'scatter',   name: '칼날 파편',   icon: '🗡️▲', color: '#475569', awaken: '칼비' },
    { id: 'counterscatter', a: 'scatter',   b: 'barrier',   name: '반격 산탄',   icon: '▲🫧', color: '#57534e', awaken: '산탄 요새' }
  ],
  // 새 조합 20종 수치 (각 마법 한 발 피해 baseDmg 의 배율. 배열 = 단계 1~4). combos2.js
  COMBO2: {
    lasfire: { blast: [0.5, 0.65, 0.8, 1.0], burn: 0.3 },
    lastox: { tox: [1.5, 2.0, 4.2, 5.5], burst: 3 },
    lasblade: { beam: 0.65 },
    lasbarrier: { reflect: 1.8, burst: 1.5 },
    steam: { mult: 0.75 },
    fireboom: { trail: 0.3, catch: 1.0 },
    fireblade: { blast: [0.7, 1.0, 1.3, 1.5] },
    firebarrier: { ring: 1.5, aura: 1.0 },
    frostboom: {},
    frostblade: {},
    hail: { shard: 0.6 },
    frostbarrier: {},
    toxboom: { tox: [1.2, 1.6, 2.1, 2.4], trail: 0.8 },
    toxblade: { tox: [1.2, 1.8, 2.0, 2.0], extra: 1.2 },
    toxscatter: { tox: [1, 1.8, 2.4, 2.6], shard: 0.6 },
    toxbarrier: { tox: [2, 4, 5, 5], zone: 2 },
    splitboom: { bounce: 0.5, ring: 0.5 },
    catchshield: { boom: 2.5, wave: [0.5, 0.7, 0.9, 0.9] }, // wave = 부메랑 받을 때 파동 (부메랑 피해 ×)
    bladeshard: { shard: 0.7, counter: 0.8 },
    counterscatter: { shot: 1.8, ring: 1.0 }
  },

  // ── 보호막 (11/27q, 방패 빠진 자리 유틸) ─────
  // 흡수량 = 최대 HP × min(capMax, cap[0] + cap[1]×Lv). 다 깨지면 주변 폭발 → delay초(×쿨감) 뒤 다시 꽉 참
  // 11/30b 상향: 흡수 7.5%+3%/Lv(최대 34%), 재충전 7-0.3Lv초 + 🛡️ 보호막 켜져 있는 동안 받는 피해 -(6%+1.8%/Lv, 최대 18%) + 💚 초당 최대 HP (0.4%+0.1%/Lv, 최대 1.4%) 회복(상시)
  // (첫 버전 10%+4%·최대 50%·6초는 쉼터 7→14/20으로 너무 셌음 → 11/27q 6%+2.5%·30%·8초는 너무 약했음). 30판 시뮬: 쉬움 16/30 그대로, 중간 중앙값 10→12
  BARRIER: { cap: [0.2, 0.1], capMax: 99,   // 11/30z13: 최대체력 100% 제한 해제 → 레벨마다 +10%p 계속 (Lv8 100%, Lv15 170%)
    delay: [7, 0.3], delayMin: 2,   /* 11/30z13: 재충전 최소 3 → 2초 */
    regenShare: 1, /* 11/30z15: 안 깨진 보호막은 계속 참 — 초당 내 체력 재생량 × regenShare. 그리고 1이라도 남아 있으면 한 방은 전부 막음 */ burstR: 120, dmg: [12, 4],
    armor: [0, 0], armorMax: 0, /* 11/30d: 받는 피해 감소 뺌(사용자) */ regen: [0.004, 0.001], regenMax: 0.014, enemyMult: 0.5 },
  // 😈 광기 특별 강화 (11/30p): 30단계 보스를 깨고 31·61·91… 단계 시작할 때 하나씩 (랜덤, 다 나오면 다시 겹쳐서)
  HELL_MODS: [
    { id: 'shots',  icon: '🎯', text: '이제 모든 적의 탄막이 1발 늘어납니다' },
    { id: 'area',   icon: '⭕', text: '이제 모든 적의 스킬 범위가 25% 커집니다' },
    { id: 'echo',   icon: '💥', text: '이제 모든 적들의 폭발 스킬은 두 번 터집니다' },
    { id: 'cdr',    icon: '⏩', text: '이제 모든 적의 마법이 15% 빨라집니다' },
    { id: 'boom',   icon: '💣', text: '이제 적이 쓰러질 때 폭발합니다' },
    { id: 'hp',     icon: '❤️', text: '이제 모든 적의 체력이 30% 늘어납니다' },
    { id: 'speed',  icon: '💨', text: '이제 모든 적의 이동 속도가 20% 빨라집니다' }
  ],
  LEVEL_BONUS_GOLDEN: 0.1,   // 🎁 레벨업 선택창 위에 이 확률로 보너스 황금 카드 (누르면 룰렛 / 스킵, 선택과 별개). 11/30h: 기본 3장 속 황카(10%)를 없애고 여기로만

  // ── 빙결 장판 ───────────────────────────────
  // 방깍(받는 피해 증가) = shredMax × Lv/(Lv+4), 감속 slow
  FROST: { slow: 0.6, shredMax: 0.4, dmg: [2.9, 0.01] }, // 11/27e: 유틸기라 딜은 다른 마법의 절반 수준 (5.4 → 2.9 고정). 감속·방깍은 그대로

  // ── 보스 필살기 (보스마다 1개, 경고 표시 후 발동 — 자동 이동은 안 피함: 운빨) ──
  // dmg = k × 보스 공격력 배율 × 난이도 ultMult. cd = 쿨타임(초, 난이도 enemyCdr 곱함), first = 등장 후 첫 사용
  BOSS_ULT: {
    cd: 10, first: 4,
    ultMult: { easy: 0.6, normal: 0.9, hard: 1.15, inf: 1.15, hell: 1.25 },
    list: [ // k: 한 번 맞으면 그 스테이지 평균 HP의 약 12~30% (여러 번 맞을 수 있는 건 낮게)
      { id: 'dash',     name: '동네 한 바퀴!',       icon: '🛵', k: 63 },
      { id: 'assembly', name: '전교생 집합!',        icon: '📢', k: 88 },
      { id: 'cane',     name: '아직 현역이다!',      icon: '🦯', k: 45 },
      { id: 'trophy',   name: '트로피 세례',         icon: '🏆', k: 40 },
      { id: 'drink',    name: '2차 가자!',           icon: '🍺', k: 32 },
      { id: 'rent',     name: '월세 올린다!',        icon: '💸', k: 78 },
      { id: 'sword',    name: '간부의 칼춤',         icon: '⚔️', k: 77 },
      { id: 'cross',    name: '사천왕 진형 (혼자임)', icon: '🌀', k: 73 },
      { id: 'king',     name: '마왕의 왕레이저',     icon: '🔴', k: 85 },
      { id: 'doom',     name: '종말의 메테오',       icon: '☄️', k: 33 }
    ]
  },

  // ── 칭호 (구글 시트 titles 탭에서 직접 수여: id | title | style | memo) ──
  // style 키 → 글자 그라데이션 색. 새 스타일은 여기 추가 + css/style.css 에 .title-<키> 추가
  TITLE_STYLES: {
    shock: ['#7C3AED', '#C084FC', '#E9D5FF', '#C084FC', '#7C3AED'],
    blood: ['#7F1D1D', '#DC2626', '#FCA5A5', '#DC2626', '#7F1D1D']   // 붉은 그라데이션 (11/30e: [개파조사])
  },

  // ── 적 이름 (솔로 적 · 온라인 봇) ─────────────
  ENEMY_NAMES: [
    '86세 마법사 오덕세', '3수생 마법사 김재수', '야근 마법사 박과장', '주식 물린 최존버',
    '자칭 대마법사 허세왕', '할부 남은 윤지팡이', '월세 밀린 강체납', '3대 500 마동팔',
    '칼퇴 마법사 정시퇴', '마법 유튜버 구독좀', '거북목 마법사 한목뼈', '길치 마법사 어디야',
    '주문 까먹은 어버버', '코인 몰빵 떡상각', '102세 현역 정정해', '다이어트 중 치킨각',
    '와이파이 찾는 연결중', '짠돌이 마법사 영수증', 'MBTI 신봉자 엔프피', '잠 못 잔 피곤해',
    '퇴사각 마법사 사표씀', '마법학교 중퇴 장퇴학', '냥집사 마법사 츄르', '알람 끈 마법사 늦잠왕'
  ],
  BOSS_NAMES: [
    '👑 동네 대마왕 심규형', '👑 교장선생님 심규형', '👑 은퇴 거부 심규형',
    '👑 랭킹 1위 심규형', '👑 회식왕 심규형', '👑 건물주 심규형',
    '👑 마왕 간부 심규형', '👑 사천왕 심규형', '👑 마왕 심규형', '👑 대마왕 심규형' // 마지막 이름은 이후 계속 유지
  ]
};
