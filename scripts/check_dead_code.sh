#!/bin/bash
"""
=============================================================================
check-dead-code
=============================================================================
PURPOSE : Find unused Python code, scripts, and stale files
OWNER   : @m1876041
TYPE    : check (read-only analysis)
RUN     : just check-dead-code
WRITES  : None (read-only)
CREATED : 2026-07-14
EXPIRES : n/a (permanent utility)
=============================================================================
"""

set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
BOLD='\033[1m'
NC='\033[0m'

echo -e "\n${CYAN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}           ${BOLD}DEAD CODE DETECTION REPORT${NC}                  ${CYAN}║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════╝${NC}\n"

# Layer 1: Python dead code detection (vulture equivalent to Knip)
echo -e "${BOLD}📊 Layer 1: Static Analysis (unreferenced code)${NC}\n"

# Check for vulture (venv first, then system)
VULTURE_CMD=""
if [ -f ".venv/bin/vulture" ]; then
    VULTURE_CMD=".venv/bin/vulture"
    echo -e "${GREEN}✓ vulture installed (venv)${NC}"
elif command -v vulture &> /dev/null; then
    VULTURE_CMD="vulture"
    echo -e "${GREEN}✓ vulture installed (system)${NC}"
fi

if [ -n "$VULTURE_CMD" ]; then
    echo -e "${YELLOW}Running vulture...${NC}\n"
    $VULTURE_CMD scripts/ --min-confidence 80 || true
else
    echo -e "${YELLOW}⚠️  vulture not installed (Python's Knip equivalent)${NC}"
    echo -e "   Install: ${CYAN}just install-dead-code-tools${NC}\n"
fi

# Manual checks for unused imports
echo -e "\n${BOLD}Checking for unused imports...${NC}"

# Check for autoflake (venv first, then system)
AUTOFLAKE_CMD=""
if [ -f ".venv/bin/autoflake" ]; then
    AUTOFLAKE_CMD=".venv/bin/autoflake"
    echo -e "${GREEN}✓ autoflake installed (venv)${NC}"
elif command -v autoflake &> /dev/null; then
    AUTOFLAKE_CMD="autoflake"
    echo -e "${GREEN}✓ autoflake installed (system)${NC}"
fi

if [ -n "$AUTOFLAKE_CMD" ]; then
    echo -e "${YELLOW}Running autoflake...${NC}\n"
    $AUTOFLAKE_CMD --check --remove-all-unused-imports -r scripts/ 2>&1 | grep -v "No issues detected" || echo -e "${GREEN}✓ No unused imports${NC}"
else
    echo -e "${YELLOW}⚠️  autoflake not installed${NC}"
    echo -e "   Install: ${CYAN}just install-dead-code-tools${NC}"
fi

# Layer 2: Git-based "last touched" analysis
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "${BOLD}📅 Layer 2: Last Modified (git history)${NC}\n"

echo -e "${YELLOW}Scripts last modified (oldest first):${NC}\n"
for f in scripts/*.py; do
    if [ -f "$f" ]; then
        last_date=$(git log -1 --format='%ad' --date=short -- "$f" 2>/dev/null || echo "unknown")
        echo -e "   ${last_date}  $f"
    fi
done | sort

echo -e "\n${RED}⚠️  Scripts untouched in 6+ months:${NC}\n"
git ls-files scripts/*.py 2>/dev/null | while read f; do
    if [ -f "$f" ]; then
        d=$(git log -1 --format=%ct -- "$f" 2>/dev/null || echo 0)
        if [ $d -gt 0 ]; then
            days_ago=$(( ($(date +%s) - d) / 86400 ))
            if [ $days_ago -gt 180 ]; then
                echo -e "   ${RED}$days_ago days ago${NC} - $f"
            fi
        fi
    fi
done

# Layer 3: Runtime usage tracking
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "${BOLD}🔧 Layer 3: Actual Usage (runtime telemetry)${NC}\n"

if [ -f ".script-usage.log" ]; then
    echo -e "${GREEN}✓ Usage log exists${NC}\n"
    echo -e "${YELLOW}Most frequently run scripts:${NC}\n"
    sort -k2 .script-usage.log | awk '{print $2}' | uniq -c | sort -rn | head -10 | sed 's/^/   /'
    
    echo -e "\n${YELLOW}Scripts never run (no usage records):${NC}\n"
    for f in scripts/*.py; do
        script_name=$(basename "$f" .py)
        if ! grep -q "$script_name" .script-usage.log 2>/dev/null; then
            echo -e "   ${RED}✗${NC} $f ${YELLOW}(never tracked)${NC}"
        fi
    done
else
    echo -e "${YELLOW}⚠️  No usage log found (.script-usage.log)${NC}"
    echo -e "   Add to scripts: ${CYAN}from scripts._usage_tracker import track; track('script-name')${NC}\n"
fi

# Layer 4: Unreferenced scripts
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "${BOLD}🔍 Layer 4: Unreferenced Files${NC}\n"

echo -e "${YELLOW}Scripts not mentioned anywhere in repo:${NC}\n"
for f in scripts/*.py; do
    if [ -f "$f" ]; then
        script_name=$(basename "$f" .py)
        # Skip library files
        if [[ $script_name == _* ]]; then
            continue
        fi
        
        # Check if mentioned anywhere else
        mentions=$(grep -rl "$script_name" --exclude-dir=node_modules --exclude="*.pyc" --exclude-dir=.git . 2>/dev/null | grep -v "$f" | wc -l)
        
        if [ $mentions -eq 0 ]; then
            echo -e "   ${RED}✗${NC} $f ${RED}(not referenced)${NC}"
        fi
    fi
done

# Layer 5: Naming convention checks
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
echo -e "${BOLD}📝 Layer 5: Naming Convention Compliance${NC}\n"

echo -e "${YELLOW}Files not following kebab-case verb-first convention:${NC}\n"
for f in scripts/*.py; do
    if [ -f "$f" ]; then
        filename=$(basename "$f" .py)
        
        # Skip library files and special cases
        if [[ $filename == _* ]] || [[ $filename == __* ]]; then
            continue
        fi
        
        # Check for camelCase or snake_case
        if [[ $filename =~ [A-Z] ]] || [[ $filename =~ ^[^_]*_[^_]*_[^_]*_[^_]* ]]; then
            echo -e "   ${YELLOW}⚠️${NC}  $f ${YELLOW}(should be kebab-case)${NC}"
        fi
        
        # Check if starts with a verb
        first_word=$(echo "$filename" | cut -d- -f1 | cut -d_ -f1)
        verbs="add|check|create|delete|deploy|describe|bridge|manage|generate|get|import|init|list|migrate|reset|run|setup|sync|update|validate|view|backfill|build|export|fetch|load|purge|seed|verify"
        
        if ! echo "$first_word" | grep -qE "^($verbs)"; then
            echo -e "   ${YELLOW}⚠️${NC}  $f ${YELLOW}(should start with verb: add, check, create, etc.)${NC}"
        fi
    fi
done

# Summary
echo -e "\n${CYAN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}                      ${BOLD}SUMMARY${NC}                           ${CYAN}║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════╝${NC}\n"

total_scripts=$(find scripts/ -name "*.py" -type f | wc -l | xargs)
echo -e "${BOLD}Total scripts:${NC} $total_scripts\n"

echo -e "${YELLOW}Recommended actions:${NC}"
echo -e "  1. ${CYAN}Install tools:${NC} pip install vulture autoflake"
echo -e "  2. ${CYAN}Add usage tracking:${NC} Import _usage_tracker in your scripts"
echo -e "  3. ${CYAN}Fix naming:${NC} Rename to verb-first kebab-case"
echo -e "  4. ${CYAN}Delete unused:${NC} Remove scripts flagged in all layers"
echo -e "  5. ${CYAN}Run quarterly:${NC} Add to calendar for cleanup\n"

echo -e "${GREEN}✅ Dead code analysis complete${NC}\n"
