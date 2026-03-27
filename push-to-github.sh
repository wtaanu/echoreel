#!/bin/bash
# ============================================================
#  EchoReel — Push all code to GitHub
#  Run this from INSIDE the EchoReel folder on your computer:
#    cd /path/to/EchoReel
#    bash push-to-github.sh
# ============================================================

set -e

REMOTE="https://github.com/wtaanu/echoreel.git"
BRANCH="main"

echo ""
echo "🎬  EchoReel → GitHub Push Script"
echo "=================================="

# 1. Make sure git is initialized
if [ ! -d ".git" ]; then
  echo "▶  git init -b main"
  git init -b main
fi

# 2. Set remote
if git remote | grep -q "origin"; then
  git remote set-url origin "$REMOTE"
  echo "✓  Remote already exists — URL updated to $REMOTE"
else
  git remote add origin "$REMOTE"
  echo "✓  Remote added: $REMOTE"
fi

# 3. Stage everything (excluding common junk)
echo ""
echo "▶  Staging all files..."
git add \
  backend/ \
  frontend/ \
  SETUP.md \
  start.sh \
  start-backend.sh \
  start-frontend.sh \
  2>/dev/null || true

# 4. Commit only if there are changes
if git diff --cached --quiet; then
  echo "✓  Nothing new to commit — already up to date"
else
  git commit -m "chore: sync EchoReel workspace to GitHub"
  echo "✓  Committed new changes"
fi

# 5. Push
echo ""
echo "▶  Pushing to $REMOTE ($BRANCH)..."
git push -u origin "$BRANCH"

echo ""
echo "✅  Done! Your code is live at:"
echo "    https://github.com/wtaanu/echoreel"
echo ""
