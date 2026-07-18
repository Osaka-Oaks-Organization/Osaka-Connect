# Knip vs Python Dead Code Detection

## ❌ Why `npx knip` Failed

```bash
$ npx knip
ERROR: Unable to find package.json
```

**Knip is for JavaScript/TypeScript projects only.**

Your project is Python, so Knip won't work.

---

## ✅ Python Equivalents (What to Use Instead)

| JavaScript Tool | Python Tool | Command | Free? |
|----------------|-------------|---------|-------|
| **Knip** | **vulture** | `vulture scripts/` | ✅ Yes |
| ESLint (unused imports) | **autoflake** | `autoflake --check -r scripts/` | ✅ Yes |
| - | **pylint** | `pylint scripts/` | ✅ Yes |

---

## 🚀 What Works RIGHT NOW (No Installation)

### 1. Git-Based Analysis (Built-in)

```bash
# Find stale scripts (6+ months old)
for f in scripts/*.py; do
  [ -f "$f" ] && \
  d=$(git log -1 --format=%ct -- "$f" 2>/dev/null) && \
  days=$(( ($(date +%s) - d) / 86400 )) && \
  [ $days -gt 180 ] && echo "$days days - $f"
done

# Last modified dates
for f in scripts/*.py; do
  echo "$(git log -1 --format='%ad' --date=short -- "$f" 2>/dev/null)  $f"
done | sort
```

### 2. Unreferenced Files (Built-in)

```bash
# Find scripts not mentioned anywhere
for f in scripts/*.py; do
  name=$(basename "$f" .py)
  refs=$(grep -rl "$name" --exclude-dir=.git . 2>/dev/null | grep -v "$f" | wc -l)
  [ $refs -eq 0 ] && echo "Not referenced: $f"
done
```

### 3. Usage Tracking (Already Set Up!)

```bash
# Add to any script:
from scripts._usage_tracker import track
track("script-name")

# View most used:
sort -k2 .script-usage.log | awk '{print $2}' | uniq -c | sort -rn
```

---

## 🔧 Install Python Tools (If You Want)

### Option A: Use venv (Recommended)

```bash
# Create virtual environment
python3 -m venv .venv

# Activate it
source .venv/bin/activate

# Install tools
pip install vulture autoflake pylint

# Run analysis
vulture scripts/ --min-confidence 80
autoflake --check --remove-all-unused-imports -r scripts/

# Deactivate when done
deactivate
```

### Option B: System-wide (If PEP 668 Allows)

```bash
pip install vulture autoflake pylint
```

---

## 📊 Quick Comparison

### JavaScript/TypeScript Project

```bash
# Has package.json
$ npx knip
✓ Finding unused files...
✓ Finding unused dependencies...
✓ Finding unused exports...
```

### Python Project (You!)

```bash
# No package.json needed
$ vulture scripts/
unused function 'old_helper' (scripts/utils.py:45)
unused variable 'TEMP' (scripts/config.py:12)

$ autoflake --check -r scripts/
Would remove unused imports from scripts/env_setup.py
```

---

## ✅ What You Have Now

| Feature | Status | Command |
|---------|--------|---------|
| Git history analysis | ✅ Works now | `git log -1 --format=%ad -- file.py` |
| Unreferenced files | ✅ Works now | `grep -rl "script-name" .` |
| Usage tracking | ✅ Set up | `_usage_tracker.py` |
| Static analysis (vulture) | ⚠️ Need install | `vulture scripts/` |
| Unused imports (autoflake) | ⚠️ Need install | `autoflake -r scripts/` |

---

## 🎯 Recommended Workflow

### For Quick Check (No Installation)

```bash
# 1. Find stale files (git)
for f in scripts/*.py; do
  echo "$(git log -1 --format='%ad' --date=short -- "$f")  $f"
done | sort | head -5

# 2. Find unreferenced files
for f in scripts/*.py; do
  name=$(basename "$f" .py)
  grep -rl "$name" . 2>/dev/null | grep -v "$f" | wc -l
done

# 3. Check usage log
cat .script-usage.log 2>/dev/null | sort -k2 | awk '{print $2}' | uniq -c
```

### For Deep Analysis (With Tools)

```bash
# Use venv to avoid PEP 668 issues
python3 -m venv .venv
source .venv/bin/activate
pip install vulture autoflake

# Run analysis
vulture scripts/ --min-confidence 80
autoflake --check --remove-all-unused-imports -r scripts/

deactivate
```

---

## 💡 Key Takeaway

| You tried | Why it failed | What to use instead |
|-----------|---------------|---------------------|
| `npx knip` | JavaScript tool, needs package.json | `vulture` (Python) |
| - | Your project is Python | Git + usage tracking + vulture |

---

## 🚀 Try This Now

```bash
# 1. See scripts by last modified date
for f in scripts/*.py; do
  echo "$(git log -1 --format='%ad' --date=short -- "$f" 2>/dev/null || echo 'never')  $f"
done | sort

# 2. Count your Python scripts
find scripts/ -name "*.py" -type f | wc -l

# 3. Check which are tracked
[ -f .script-usage.log ] && echo "Tracked scripts:" && cat .script-usage.log || echo "No usage tracking yet"
```

---

**Summary:** Knip = JavaScript. Your project = Python. Use **vulture** instead (Python's Knip equivalent).
