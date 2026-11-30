#!/bin/bash
# 🧪 테스트 서버 올리기: 지금 작업본(dev)을 main 브랜치의 test/ 폴더로 복사 → cocofile.github.io/wand-battle/test/
# 본서버(main 루트)는 안 건드림. 본서버 반영은 publish-live.sh
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd)
MAIN=${MAIN_DIR:-/home/claude/wb-main}
[ -d "$MAIN/.git" ] || git -C "$SRC" worktree add "$MAIN" main
cd "$MAIN" && git pull -q --rebase origin main || true
rm -rf "$MAIN/test" && mkdir -p "$MAIN/test"
cp -r "$SRC/css" "$SRC/js" "$MAIN/test/"
# 테스트 표시 켜기 (첫 로컬 스크립트 앞에)
python3 - "$SRC/index.html" "$MAIN/test/index.html" <<'PY'
import sys,re
s=open(sys.argv[1]).read()
m=re.search(r'<script src="js/', s)
s=s[:m.start()]+'<script>window.WB_TEST=true</script>\n  '+s[m.start():]
s=s.replace('<meta name="robots"','<meta name="robots-x"')
s=s.replace('</head>','  <meta name="robots" content="noindex" />\n</head>',1)
open(sys.argv[2],'w').write(s)
PY
cd "$MAIN" && git add -A test && (git diff --cached --quiet || git commit -qm "🧪 test: $(grep -o "GAME_VERSION: '[^']*'" "$SRC/js/config.js" | cut -d"'" -f2)") && git push -q origin main
echo "테스트 서버 올림: https://cocofile.github.io/wand-battle/test/"
