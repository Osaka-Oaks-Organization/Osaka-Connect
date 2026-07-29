# Git Workflow & Quality Control

Complete guide for managing branches, debugging, and ensuring quality on main branch.

---

## 📊 Current Repository State

### Remotes
- **github:** `git@github-osaka-connect:Osaka-Oaks-Organization/Osaka-Connect.git`
- **origin:** `git@gitlab.com:osaka-oaks-team/osaka-oaks-platform.git`

### Branches
- **Main Branches:** `main`, `master`
- **Feature Branch:** `2026-07-22-lu53` (current)
- **Other Features:** `feature/platform-monorepo-setup`

### Current Status
```bash
Branch: 2026-07-22-lu53
Status: Uncommitted changes
Changes: 
  - Modified: 8 files
  - Deleted: 9 files (moved to src/)
  - Untracked: 20+ new files (docs, routes, components)
```

---

## 🔄 Git Branch Workflow

### 1. View All Branches

```bash
# Local branches
git branch

# All branches (including remote)
git branch -a

# With last commit info
git branch -v
```

### 2. Switch Between Branches

```bash
# Switch to main
git checkout main

# Switch to feature branch
git checkout 2026-07-22-lu53

# Create and switch to new branch
git checkout -b feature/new-feature-name

# Switch to previous branch
git checkout -
```

### 3. Check Branch Status

```bash
# Current branch status
git status

# Compare with main
git diff main

# Show commits not in main
git log main..HEAD --oneline

# Show files changed from main
git diff main --name-status
```

---

## 🧪 Testing & Quality Checks

### Run All Tests

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Test all packages
pnpm test

# Test specific app
pnpm --filter @platform/ledgerlens test

# Watch mode
pnpm --filter @platform/ledgerlens test:watch
```

### Type Checking

```bash
# Check all TypeScript types
pnpm -r type-check

# Check specific app
pnpm --filter @platform/ledgerlens type-check
```

### Linting

```bash
# Lint all packages
pnpm -r lint

# Lint specific app
pnpm --filter @platform/ledgerlens lint

# Auto-fix issues
pnpm --filter @platform/ledgerlens lint --fix
```

### Build Verification

```bash
# Build all apps
pnpm -r build

# Build specific app
pnpm --filter @platform/ledgerlens build

# Check if builds succeed
pnpm -r build 2>&1 | tee build-log.txt
```

---

## ✅ Pre-Merge Checklist

Before merging to main, ensure:

```bash
# 1. All files committed
git status

# 2. Types are valid
pnpm -r type-check

# 3. Linting passes
pnpm -r lint

# 4. Builds succeed
pnpm -r build

# 5. Tests pass (if any)
pnpm -r test

# 6. No conflicts with main
git fetch origin main
git merge origin/main --no-commit --no-ff
```

---

## 🔍 Using GitLens (VS Code Extension)

### Install GitLens
```bash
code --install-extension eamodio.gitlens
```

### Key GitLens Features

**1. Line Blame**
- Hover over any line to see who changed it and when
- Shows commit message inline

**2. File History**
- Right-click file → "Open File History"
- See all changes to a file over time

**3. Compare Branches**
- GitLens: Compare References → Select branches
- Visual diff of changes

**4. Search Commits**
- GitLens: Search Commits
- Find commits by message, author, file

**5. GitLens Sidebar**
- View Repositories, File History, Branches, Remotes
- Quick navigation and actions

**6. Blame Annotations**
```
View → Command Palette → GitLens: Toggle File Blame
```

---

## 🐛 Debug & Troubleshoot

### Check for Conflicts

```bash
# Check if branch can merge cleanly
git merge-base main 2026-07-22-lu53
git merge --no-commit --no-ff main

# If conflicts, see which files
git diff --name-only --diff-filter=U

# Abort merge if needed
git merge --abort
```

### Find Breaking Changes

```bash
# See what changed since main
git diff main --stat

# Show detailed diff
git diff main

# Check specific file
git diff main -- apps/ledgerlens/package.json
```

### Git Bisect (Find Bug-Introducing Commit)

```bash
# Start bisecting
git bisect start

# Mark current as bad
git bisect bad

# Mark last known good commit
git bisect good <commit-hash>

# Git will checkout commits to test
# After testing each: git bisect good/bad

# When found, reset
git bisect reset
```

### Check Dependencies

```bash
# Verify pnpm lockfile
pnpm install --frozen-lockfile

# Update dependencies
pnpm update --latest

# Check for outdated packages
pnpm outdated
```

---

## 📦 Create Build Artifacts

### Build All Apps

```bash
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform

# Build everything
pnpm -r build

# Artifacts will be in:
# - apps/ledgerlens/.next/
# - apps/nihongo/.next/
# - apps/veterans/.next/
# - apps/vc-staff/.next/
# - apps/www/.next/
```

### Package Artifacts

```bash
# Create tarball of built app
cd apps/ledgerlens
tar -czf ledgerlens-build.tar.gz .next/ public/ package.json

# Or create zip
zip -r ledgerlens-build.zip .next/ public/ package.json

# Create artifacts for all apps
cd /Users/m1876041/Documents/MYHOME/CODE/CODE/osaka-oaks-platform/platform
./scripts/create-artifacts.sh
```

### Export Static Sites

```bash
# For static export (if applicable)
cd apps/ledgerlens
pnpm build
pnpm next export
# Creates 'out' directory with static files
```

---

## 🚀 Merge Feature Branch to Main

### Safe Merge Process

```bash
# 1. Commit all changes in feature branch
git add .
git commit -m "feat: complete routing structure and deployment setup"

# 2. Switch to main and update
git checkout main
git pull origin main

# 3. Merge feature branch
git merge 2026-07-22-lu53

# 4. Run tests
pnpm -r type-check
pnpm -r build

# 5. Push to remote
git push origin main
git push github main
```

### Squash Merge (Clean History)

```bash
# Switch to main
git checkout main
git pull origin main

# Squash merge feature branch
git merge --squash 2026-07-22-lu53

# Create single commit
git commit -m "feat: add routing structure, navigation, and deployment configs

- Created comprehensive routing for all 5 apps
- Added Navigation component with active states
- Set up Vercel and Firebase deployment
- Created deployment documentation
- Fixed TypeScript errors
- Added deployment scripts to package.json"

# Push
git push origin main
git push github main
```

### Rebase Workflow (Advanced)

```bash
# Update feature branch with latest main
git checkout 2026-07-22-lu53
git fetch origin main
git rebase origin/main

# If conflicts, resolve them
# Then continue: git rebase --continue

# Force push feature branch (if already pushed)
git push origin 2026-07-22-lu53 --force-with-lease

# Merge to main
git checkout main
git merge 2026-07-22-lu53
git push origin main
```

---

## 📋 Quality Gates Script

Create automated quality check:

```bash
#!/bin/bash
# scripts/quality-check.sh

set -e

echo "🔍 Running Quality Checks..."

echo "📝 Checking TypeScript types..."
pnpm -r type-check

echo "🎨 Running linters..."
pnpm -r lint

echo "🏗️  Building all packages..."
pnpm -r build

echo "✅ All quality checks passed!"
```

Run before merging:

```bash
chmod +x scripts/quality-check.sh
./scripts/quality-check.sh
```

---

## 🎯 Continuous Integration

### GitHub Actions Workflow

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 8
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'
      
      - name: Install dependencies
        run: pnpm install --frozen-lockfile
      
      - name: Type check
        run: pnpm -r type-check
      
      - name: Lint
        run: pnpm -r lint
      
      - name: Build
        run: pnpm -r build
      
      - name: Test
        run: pnpm -r test
```

---

## 🔧 Common Git Commands

### Stash Changes

```bash
# Save current work
git stash

# List stashes
git stash list

# Apply latest stash
git stash apply

# Apply and remove stash
git stash pop

# Stash with message
git stash save "WIP: navigation component"
```

### Undo Changes

```bash
# Discard local changes
git restore <file>

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes)
git reset --hard HEAD~1

# Revert a commit (creates new commit)
git revert <commit-hash>
```

### Clean Up

```bash
# Remove untracked files (dry run)
git clean -n

# Remove untracked files
git clean -f

# Remove untracked directories
git clean -fd
```

---

## 📊 Branch Status Report

Generate report of current state:

```bash
#!/bin/bash
# scripts/branch-report.sh

echo "=== Branch Report ==="
echo ""
echo "Current Branch:"
git branch --show-current
echo ""
echo "Status:"
git status --short
echo ""
echo "Commits ahead of main:"
git log main..HEAD --oneline | wc -l
echo ""
echo "Files changed from main:"
git diff main --name-only | wc -l
echo ""
echo "TypeScript Status:"
pnpm -r type-check 2>&1 | grep -E "(error|success|✓|✗)" || echo "No output"
```

---

## ✅ Main Branch Protection

Ensure main branch is always deployable:

### Rules:
1. ✅ All tests must pass
2. ✅ All type checks must pass
3. ✅ All builds must succeed
4. ✅ Code review required (if team)
5. ✅ No direct commits to main
6. ✅ Use feature branches

### Automation:
- Pre-commit hooks (Husky)
- Pre-push hooks
- CI/CD pipeline
- Branch protection rules on GitHub/GitLab

---

## 🎯 Quick Command Reference

```bash
# Status & Info
git status                    # Current changes
git log --oneline -10        # Recent commits
git diff main               # Changes from main

# Branch Operations
git checkout main           # Switch to main
git checkout -b feature/x   # Create new branch
git branch -d feature/x     # Delete local branch

# Quality Checks
pnpm -r type-check          # Check TypeScript
pnpm -r lint                # Lint code
pnpm -r build               # Build all

# Merge to Main
git checkout main
git pull origin main
git merge feature-branch
git push origin main

# Create Artifacts
pnpm -r build
tar -czf artifacts.tar.gz apps/*/. next/
```

---

## ✨ Summary

**Current State:**
- Branch: `2026-07-22-lu53` (feature)
- Changes: Routing, navigation, deployment setup
- Status: Ready to commit and merge

**Before Merging to Main:**
1. Commit all changes
2. Run quality checks
3. Test builds
4. Merge to main
5. Push to both remotes

**Next Steps:**
1. Review uncommitted changes
2. Run `pnpm -r type-check`
3. Run `pnpm -r build`
4. Commit with descriptive message
5. Merge to main branch

Your code is ready for main branch! 🎉
