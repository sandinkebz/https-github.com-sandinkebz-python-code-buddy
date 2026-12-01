#!/usr/bin/env bash
# ==============================================================================
# AZANIA BOS/H & FAM HUB Marketplace GitHub Merge Automation Script
# Targets: https://github.com/sandinkebz/python-code-buddy/pull/1
# Branch:  base44/setup-c22ba722 -> main
# ==============================================================================

set -e

REPO_URL="https://github.com/sandinkebz/python-code-buddy.git"
BASE44_BRANCH="base44/setup-c22ba722"
MAIN_BRANCH="main"

echo "================================================================="
echo "🔄 AZANIA BOS/H & FAM HUB Marketplace Git Merge Helper"
echo "================================================================="
echo "Target Repository: ${REPO_URL}"
echo "Base44 Setup Branch: ${BASE44_BRANCH}"
echo "Target Branch: ${MAIN_BRANCH}"
echo "================================================================="

# Check git status
git status -s

# Stage all files
echo "📦 Staging all FAM HUB Marketplace and BOSH integration files..."
git add -A

# Check if there are changes to commit
if ! git diff-index --quiet HEAD -- 2>/dev/null; then
  echo "💾 Committing local build state..."
  git commit -m "feat(marketplace-bosh): merge FAM HUB Marketplace with AZANIA BOS/H setup-c22ba722

- Unified Base44 SDK integration & config.jsonc
- Synced BOSH healthcare catalog and HPCSA doctor booking
- Implemented ECT Act §22 and POPIA compliance receipts
- Activated AI agent cluster with MAXI, P Maker, and BOSH AI"
else
  echo "✅ Working tree already clean and committed."
fi

echo ""
echo "🚀 If you have a GitHub Personal Access Token (PAT), you can push directly:"
echo "   git remote set-url origin https://<YOUR_GITHUB_PAT>@github.com/sandinkebz/python-code-buddy.git"
echo "   git push -u origin main"
echo "   git push origin main:${BASE44_BRANCH} --force-with-lease"
echo ""
echo "Or merge PR #1 directly on GitHub:"
echo "   1. Open: https://github.com/sandinkebz/python-code-buddy/pull/1"
echo "   2. Review files and click 'Merge pull request' (or 'Squash and merge')"
echo "   3. Export the latest build from Google AI Studio settings menu -> Export to GitHub"
echo "================================================================="
