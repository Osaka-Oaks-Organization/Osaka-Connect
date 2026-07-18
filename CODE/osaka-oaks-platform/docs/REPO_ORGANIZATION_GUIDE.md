# 🗂️ Repository Organization Guide

Keep your codebase clean, organized, and maintainable.

---

## 🎯 Quick Start

**Check what needs organizing:**
```bash
just check-repo
```

**Preview what will be organized:**
```bash
just organize-repo
```

**Apply organization:**
```bash
just organize-repo-apply
```

---

## 📊 Current Analysis

### Issues Found

Your repo has **3 organizational issues**:

#### 1. **Misplaced Documentation** (Medium)
- **Problem:** 3 markdown files in `scripts/` folder
- **Impact:** Hard to find documentation
- **Fix:** Move to `docs/` folder

Files:
- `scripts/ENV_DESCRIBE_GUIDE.md`
- `scripts/README.md` (duplicate)
- `scripts/QUICK_START.md` (duplicate)

#### 2. **History Files Not Ignored** (Low)
- **Problem:** `.history/` folder tracked by git
- **Impact:** Clutters git status/diffs
- **Fix:** Add to `.gitignore`

#### 3. **History File Bloat** (Low)
- **Problem:** 82 history files from IDE
- **Impact:** Takes up disk space
- **Fix:** Clean files older than 7 days

---

## 📁 Recommended Structure

### ✅ Best Practice Structure

```
CODE/
├── docs/                    # ✓ All documentation
│   ├── README.md           # Documentation index
│   ├── QUICK_START.md      # Getting started
│   └── ...
├── scripts/                 # ✓ Only Python/shell scripts
│   ├── _template_script.py
│   ├── add-credentials.py
│   └── ...
├── tests/                   # ← CREATE THIS
│   ├── test_env.py
│   ├── test_credentials.py
│   └── fixtures/
├── examples/                # ← CREATE THIS
│   ├── .env.example
│   ├── sample-config.yml
│   └── README.md
├── templates/               # ← CREATE THIS
│   ├── script-template.py
│   ├── ci-template.yml
│   └── README.md
├── env/                     # ← CREATE THIS
│   ├── .env.prod          # (move from root)
│   ├── .env.metadata      # (move from root)
│   └── README.md
├── .env.template           # ✓ Keep in root
├── .env.local              # ✓ Keep in root
├── .gitignore              # ✓ Update with .history/
├── README.md               # ✓ Main readme
├── justfile                # ✓ Commands
└── requirements.txt        # ✓ Dependencies
```

### ❌ What Gets Fixed

```
CODE/
├── scripts/
│   ├── ENV_DESCRIBE_GUIDE.md  ← MOVE to docs/
│   ├── README.md              ← REMOVE (duplicate)
│   └── QUICK_START.md         ← REMOVE (duplicate)
├── .history/                  ← ADD to .gitignore
│   └── (82 files)             ← CLEAN old files
├── .env.prod                  ← MOVE to env/
└── .env.metadata              ← MOVE to env/
```

---

## 🚀 What the Script Does

### 1. Move Documentation

**From:**
```
scripts/ENV_DESCRIBE_GUIDE.md
scripts/README.md (duplicate)
scripts/QUICK_START.md (duplicate)
```

**To:**
```
docs/ENV_DESCRIBE_GUIDE.md
(duplicates removed)
```

**Why:** Documentation belongs in `docs/`, not `scripts/`

---

### 2. Update .gitignore

**Adds:**
```gitignore
# Local history (cursor/IDE)
.history/
```

**Why:** IDE history files shouldn't be tracked by git

---

### 3. Create Folder Structure

**Creates:**
- `tests/` - Unit tests and test fixtures
- `examples/` - Example configurations
- `templates/` - Reusable templates

**Each with a README.md**

**Why:** Standard project structure for maintainability

---

### 4. Organize Environment Files

**Keeps in root:**
- `.env.template` (reference)
- `.env.local` (your values)

**Moves to env/:**
- `.env.prod`
- `.env.metadata`

**Why:** Keep root clean, group related configs

---

### 5. Clean History Files

**Removes:**
- Files older than 7 days in `.history/`

**Keeps:**
- Recent history (last 7 days)

**Why:** Reclaim disk space, keep repo lean

---

## 📝 Commands

### Check Commands

| Command | Description |
|---------|-------------|
| `just check-repo` | Analyze organization and get recommendations |
| `python3 scripts/organize-repo.py --check` | Same, with full output |

### Organization Commands

| Command | Description |
|---------|-------------|
| `just organize-repo` | Preview all changes (dry run) |
| `just organize-repo-apply` | Apply all changes |
| `just clean-history` | Clean old history files |

### Granular Options

```bash
# Just check structure
python3 scripts/organize-repo.py --check

# Just organize files (dry run)
python3 scripts/organize-repo.py --organize

# Apply organization
python3 scripts/organize-repo.py --organize --apply

# Just clean history
python3 scripts/organize-repo.py --clean-history --apply

# Do everything (dry run)
python3 scripts/organize-repo.py --all

# Do everything (apply)
python3 scripts/organize-repo.py --all --apply
```

---

## 🔄 Typical Workflow

### One-Time Setup

```bash
# 1. Check what needs organizing
just check-repo

# 2. Preview changes
just organize-repo

# 3. Review output, then apply
just organize-repo-apply

# 4. Commit changes
git add -A
git commit -m "Organize repository structure"
```

### Maintenance

```bash
# Weekly: Clean old history files
just clean-history

# Monthly: Check for organization issues
just check-repo

# As needed: Re-run organization
just organize-repo-apply
```

---

## 📊 Example Output

### Check Command

```bash
$ just check-repo

======================================================================
🔍 Repository Organization Analysis
======================================================================

Issues Found:

1. MISPLACED_DOCS
   Severity: medium
   Files: 3 markdown files in scripts/
     • ENV_DESCRIBE_GUIDE.md
     • README.md
     • QUICK_START.md
   Fix: Move to docs/ folder

2. HISTORY_NOT_IGNORED
   Severity: low
   Fix: Add .history/ to .gitignore

3. HISTORY_BLOAT
   Severity: low
   Files: 83 history files
   Fix: Clean up 83 old history files

Recommendations:

1. Create tests/ folder for unit tests
2. Consider organizing 4 config files into .config/ or config/
3. Keep .env.template and .env.local, move others to env/ folder
```

### Organize Command (Dry Run)

```bash
$ just organize-repo

======================================================================
🗂️  Organizing Repository
======================================================================

[DRY RUN MODE - No changes will be made]

Moving documentation files:
  + ENV_DESCRIBE_GUIDE.md → docs/
  ○ README.md (already in docs/)
  ○ QUICK_START.md (already in docs/)

Updating .gitignore:
  + Add .history/ to .gitignore

Creating recommended folders:
  + tests/ - Unit tests and test fixtures
  + examples/ - Example configurations and usage
  + templates/ - Reusable templates

Organizing environment files:
  → .env.metadata → env/
  → .env.prod → env/

──────────────────────────────────────────────────────────────────────
Summary:
  Changes made: 9

💡 Run with --apply to make changes
```

### Apply Command

```bash
$ just organize-repo-apply

======================================================================
🗂️  Organizing Repository
======================================================================

Moving documentation files:
  + ENV_DESCRIBE_GUIDE.md → docs/

Updating .gitignore:
  + Add .history/ to .gitignore

Creating recommended folders:
  + tests/ - Unit tests and test fixtures
  + examples/ - Example configurations and usage
  + templates/ - Reusable templates

Organizing environment files:
  → .env.metadata → env/
  → .env.prod → env/

──────────────────────────────────────────────────────────────────────
Summary:
  Changes made: 9

✅ Repository organized!
```

---

## 🎨 Best Practices

### 1. **Documentation in docs/**
- ✅ All `.md` files (except root README)
- ✅ Organized by topic
- ✅ Index in `docs/README.md`
- ❌ No docs in `scripts/` or root

### 2. **Scripts in scripts/**
- ✅ Only executable code
- ✅ Follow naming convention (verb-first kebab-case)
- ✅ Include header blocks
- ❌ No markdown files

### 3. **Tests in tests/**
- ✅ Unit tests for all scripts
- ✅ Test fixtures and sample data
- ✅ Named `test_*.py`
- ❌ No test files in scripts/

### 4. **Examples in examples/**
- ✅ Sample configurations
- ✅ Usage examples
- ✅ Copy-paste ready
- ❌ No actual credentials

### 5. **Templates in templates/**
- ✅ Reusable templates
- ✅ Script templates
- ✅ Config templates
- ❌ No user-specific files

### 6. **Environment Files**
- ✅ `.env.template` in root (reference)
- ✅ `.env.local` in root (your values)
- ✅ Other `.env.*` in `env/` folder
- ❌ No `.env` files in subdirectories

### 7. **Config Files**
- ✅ Keep essential configs in root:
  - `.gitignore`
  - `justfile`
  - `requirements.txt`
  - `Makefile`
- ✅ Group IDE configs if many
- ❌ Don't overorganize

### 8. **History Files**
- ✅ Add `.history/` to `.gitignore`
- ✅ Clean periodically
- ✅ Let IDE manage them
- ❌ Don't commit to git

---

## 🔍 What to Organize

### High Priority

1. **Misplaced documentation**
   - Move all `.md` from `scripts/` to `docs/`
   - Remove duplicates

2. **Gitignore updates**
   - Add `.history/`
   - Add `__pycache__/`
   - Add `.pytest_cache/`

3. **Duplicate files**
   - Remove duplicates
   - Keep single source of truth

### Medium Priority

4. **Folder structure**
   - Create `tests/` folder
   - Create `examples/` folder
   - Create `templates/` folder

5. **Environment files**
   - Move extra `.env.*` to `env/`
   - Keep `.env.template` and `.env.local` in root

### Low Priority

6. **History cleanup**
   - Clean files older than 7 days
   - Reclaim disk space

7. **Config organization**
   - Consider grouping many configs
   - Only if 5+ config files

---

## ⚠️ Safety Features

### Non-Destructive
- ✅ Only moves/creates files
- ✅ Never deletes important files
- ✅ Dry-run mode by default
- ✅ Shows preview before applying

### Git-Friendly
- ✅ Use `git mv` for tracked files
- ✅ Preserves file history
- ✅ Safe to commit

### Rollback
```bash
# If you don't like changes, before committing:
git reset --hard HEAD

# If already committed:
git revert HEAD
```

---

## 🛠️ Troubleshooting

### "File already exists"
```bash
○ README.md (already in docs/)
```
**Fix:** Duplicate removed automatically

### "Permission denied"
```bash
❌ Permission denied
```
**Fix:** Check file permissions:
```bash
chmod 644 docs/*.md
chmod 755 scripts/*.py
```

### "History files not cleaned"
```bash
History files found: 82
Older than 7 days: 0
```
**Reason:** All files are recent (< 7 days)
**Fix:** Run again after 7 days, or adjust age in script

### Changes didn't apply
**Check:** Did you use `--apply` flag?
```bash
# Without --apply = dry run (no changes)
just organize-repo

# With --apply = changes applied
just organize-repo-apply
```

---

## 📚 Related Guides

### Documentation
- [`docs/README.md`](README.md) - Documentation index
- [`DOCS_SYNC_GUIDE.md`](DOCS_SYNC_GUIDE.md) - Sync docs to Obsidian

### Code Quality
- [`DEAD_CODE_GUIDE.md`](DEAD_CODE_GUIDE.md) - Dead code detection
- [`KNIP_VS_PYTHON.md`](KNIP_VS_PYTHON.md) - Code quality tools

### Setup
- [`QUICK_START.md`](QUICK_START.md) - Get started
- [`SETUP.md`](SETUP.md) - Complete setup

---

## 💡 Pro Tips

### 1. Run Before Commits
```bash
# Add to your workflow
just check-repo && git status
```

### 2. Periodic Maintenance
```bash
# Weekly cleanup script
#!/bin/bash
just clean-history
just check-repo
```

### 3. Git Hooks
```bash
# .git/hooks/pre-commit
#!/bin/bash
python3 scripts/organize-repo.py --check
```

### 4. CI/CD Integration
```yaml
# .gitlab-ci.yml
check-organization:
  script:
    - python3 scripts/organize-repo.py --check
  only:
    - merge_requests
```

### 5. Use with Dead Code Checks
```bash
# Complete cleanup
just organize-repo-apply
just check-dead-code
git add -A
git commit -m "Clean and organize codebase"
```

---

## 📊 Summary

| Task | Command |
|------|---------|
| **Check organization** | `just check-repo` |
| **Preview changes** | `just organize-repo` |
| **Apply changes** | `just organize-repo-apply` |
| **Clean history** | `just clean-history` |

---

## 🎯 Quick Reference

```bash
# ANALYZE → PREVIEW → APPLY workflow

# 1. Analyze
just check-repo

# 2. Preview
just organize-repo

# 3. Apply
just organize-repo-apply

# 4. Verify
git status
tree -L 2 -a
```

---

**Keep your repository clean and organized!** 🗂️

**What gets organized:**
- ✅ Documentation moved to `docs/`
- ✅ Folder structure created
- ✅ Environment files organized
- ✅ History files cleaned
- ✅ `.gitignore` updated

**Last updated:** 2026-07-15
