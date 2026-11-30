#!/bin/bash
# 🚀 본서버 반영: 지금 작업본(dev)의 index.html·css·js 를 main 루트로 (test/ 는 그대로)
set -e
SRC=$(cd "$(dirname "$0")/.." && pwd)
MAIN=${MAIN_DIR:-/home/claude/wb-main}
[ -e "$MAIN/.git" ] || git -C "$SRC" worktree add "$MAIN" main
cd "$MAIN" && git pull -q --rebase origin main || true
rm -rf "$MAIN/css" "$MAIN/js" && cp -r "$SRC/css" "$SRC/js" "$SRC/index.html" "$MAIN/"
cd "$MAIN" && git add -A css js index.html && (git diff --cached --quiet || git commit -qm "🚀 live: $(grep -o "GAME_VERSION: '[^']*'" "$SRC/js/config.js" | cut -d"'" -f2)") && git push -q origin main
echo "본서버 반영: https://cocofile.github.io/wand-battle/"
