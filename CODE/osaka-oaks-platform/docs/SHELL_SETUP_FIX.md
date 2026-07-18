# Shell Setup Fix - P10k Instant Prompt

Quick fix for Powerlevel10k instant prompt warning.

---

## 🔧 Fix Powerlevel10k Warning

### **Option 1: Quiet Mode (Recommended)**

Add this to the **TOP** of your `~/.zshrc` (after P10k instant prompt line):

```bash
# Suppress instant prompt warnings
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet
```

**Full example:**
```bash
# ~/.zshrc

# Enable Powerlevel10k instant prompt. Should stay close to the top of ~/.zshrc.
if [[ -r "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh" ]]; then
  source "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh"
fi

# Suppress warnings
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet

# ... rest of your .zshrc
```

---

### **Option 2: Silence Hub Aliases Message**

If you have hub aliases loading, silence them by redirecting output:

**Find the line that loads hub aliases** (usually in `.zshrc`):
```bash
# Look for something like:
source ~/scripts/hub.sh
# or
source ~/.oh-my-zsh/custom/hub-aliases.zsh
```

**Change it to:**
```bash
# Silent load
source ~/scripts/hub.sh >/dev/null 2>&1
```

---

### **Option 3: Move Noisy Commands After P10k**

**Structure your `.zshrc` like this:**

```bash
# 1. P10k instant prompt (MUST be first)
if [[ -r "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh" ]]; then
  source "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh"
fi

# 2. Quiet mode
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet

# 3. Silent plugin loads
ZSH_DISABLE_COMPFIX=true
source $ZSH/oh-my-zsh.sh >/dev/null 2>&1

# 4. Zsh plugins/theme (SILENT)
plugins=(git zsh-autosuggestions zsh-syntax-highlighting)
source ~/.oh-my-zsh/oh-my-zsh.sh 2>/dev/null

# 5. P10k config
[[ ! -f ~/.p10k.zsh ]] || source ~/.p10k.zsh

# 6. Your custom stuff (after P10k)
# Now you can have console output safely
alias ll='ls -lah'
alias gs='git status'

# Load hub aliases AFTER P10k
if [ -f ~/scripts/hub.sh ]; then
  source ~/scripts/hub.sh
fi
```

---

## ✅ Quick Fix Commands

**Apply fix:**
```bash
# Add quiet mode to top of .zshrc
echo 'typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet' >> ~/.zshrc

# Reload shell
source ~/.zshrc
```

**Or edit manually:**
```bash
code ~/.zshrc
# Add: typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet
# Right after the P10k instant prompt block
```

---

## 🎯 Recommended .zshrc Structure

```bash
# ~/.zshrc - Optimized for P10k Instant Prompt

# ============================================================================
# 1. INSTANT PROMPT (MUST BE FIRST!)
# ============================================================================
if [[ -r "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh" ]]; then
  source "${XDG_CACHE_HOME:-$HOME/.cache}/p10k-instant-prompt-${(%):-%n}.zsh"
fi

# Quiet mode for instant prompt
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet

# ============================================================================
# 2. OH-MY-ZSH SETUP (SILENT)
# ============================================================================
export ZSH="$HOME/.oh-my-zsh"
ZSH_THEME="powerlevel10k/powerlevel10k"
plugins=(git zsh-autosuggestions zsh-syntax-highlighting)
source $ZSH/oh-my-zsh.sh 2>/dev/null

# ============================================================================
# 3. P10K CONFIG
# ============================================================================
[[ ! -f ~/.p10k.zsh ]] || source ~/.p10k.zsh

# ============================================================================
# 4. ENVIRONMENT VARIABLES
# ============================================================================
export PATH="$HOME/bin:$PATH"
export EDITOR="code"

# ============================================================================
# 5. ALIASES & FUNCTIONS (SAFE - AFTER P10K)
# ============================================================================
alias ll='ls -lah'
alias gs='git status'
alias gp='git push'

# Project shortcuts
alias code-home='cd ~/Documents/MYHOME/CODE'
alias vault='cd ~/Documents/MYHOME/VAULTS/Jarrel\ Knowledge\ Hub'

# ============================================================================
# 6. CUSTOM SCRIPTS (AFTER P10K)
# ============================================================================
# Load hub aliases (silent)
[ -f ~/scripts/hub.sh ] && source ~/scripts/hub.sh 2>/dev/null

# Load custom functions
[ -f ~/.zsh_functions ] && source ~/.zsh_functions

# ============================================================================
# 7. FINAL SETUP
# ============================================================================
# Nothing here - keep clean!
```

---

## 🚀 Test After Fix

```bash
# Reload shell
source ~/.zshrc

# Should see NO warning now
# Prompt should appear instantly
```

---

## 💡 Pro Tips

### **1. Keep P10k Instant Prompt Fast**
- Put slow commands AFTER P10k config
- Use `>/dev/null 2>&1` for noisy commands
- Avoid echo/print statements before P10k

### **2. Debug What's Printing**
```bash
# Find what's making noise during init
zsh -xv 2>&1 | grep -i "hub\|loaded\|aliases"
```

### **3. Benchmark Shell Startup**
```bash
# Check startup time
time zsh -i -c exit

# Should be < 0.1 seconds with instant prompt
```

---

## 📊 Summary

**The warning happens because:**
- Something prints during zsh initialization
- P10k instant prompt wants a clean, fast startup
- Output causes prompt to "jump"

**Quick fix:**
```bash
# Add to top of ~/.zshrc (after instant prompt block)
typeset -g POWERLEVEL9K_INSTANT_PROMPT=quiet
```

**Best fix:**
- Move all echo/print statements after P10k config
- Load scripts silently: `source script.sh 2>/dev/null`
- Keep instant prompt block at the very top

---

**Last updated:** 2026-07-15
