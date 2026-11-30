#!/bin/bash
# 🚀 본서버 반영: 지금 작업본(dev)의 index.html·css·js 를 main 루트로 (test/ 는 그대로)
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd)
MAIN=${MAIN_DIR:-/home/claude/wb-main}
[ -e "$MAIN/.git" ] || git -C "$SRC" worktree add "$MAIN" main
cd "$MAIN" && git pull -q --rebase origin main || true
rm -rf "$MAIN/css" "$MAIN/js" && cp -r "$SRC/css" "$SRC/js" "$SRC/index.html" "$MAIN/"
# 🚫 본서버엔 치트(테스트 패널) 절대 안 올림: 파일 삭제 + index.html 에서 스크립트 줄 삭제 + 남아 있으면 중단
rm -f "$MAIN/js/ui/devpanel.js"
sed -i '/js\/ui\/devpanel\.js/d' "$MAIN/index.html"
if [ -e "$MAIN/js/ui/devpanel.js" ] || grep -q "devpanel" "$MAIN/index.html" || grep -q "WB_TEST=true" "$MAIN/index.html"; then echo "❌ 치트 패널이 남아 있어서 중단"; exit 1; fi
cd "$MAIN" && git add -A css js index.html && (git diff --cached --quiet || git commit -qm "🚀 live: $(grep -o "GAME_VERSION: '[^']*'" "$SRC/js/config.js" | cut -d"'" -f2)") && git push -q origin main
echo "본서버 반영: https://cocofile.github.io/wand-battle/"
