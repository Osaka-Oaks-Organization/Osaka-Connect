#!/bin/bash
# Demo script to show how credentials system works

set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo -e "\n${CYAN}============================================================${NC}"
echo -e "${BOLD}🎯 CREDENTIALS SYSTEM DEMO${NC}"
echo -e "${CYAN}============================================================${NC}\n"

echo -e "${BOLD}📚 Understanding the Files:${NC}\n"

echo -e "${YELLOW}1. .env.template${NC} (454 lines) = ${CYAN}Documentation & Reference${NC}"
echo -e "   - Complete guide with examples"
echo -e "   - Shows what each variable means"
echo -e "   - Has 🔒 secret markers"
echo -e "   - Shows format and validation rules"
echo -e "   ${RED}⚠️  DON'T EDIT THIS - IT'S YOUR GUIDE!${NC}\n"

echo -e "${YELLOW}2. .env.local${NC} (52 lines) = ${GREEN}Your Actual Values${NC}"
echo -e "   - Where you put REAL API keys"
echo -e "   - Where you put REAL passwords"
echo -e "   - This is what your app loads"
echo -e "   ${GREEN}✓ EDIT THIS - ADD YOUR VALUES!${NC}\n"

echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo -e "${BOLD}🔍 Current Status:${NC}\n"

# Count variables
EMPTY_COUNT=$(grep -c "=$" .env.local || true)
FILLED_COUNT=$(grep "=.." .env.local | grep -v "=test-value" | wc -l | xargs)

echo -e "   Empty variables:  ${RED}${EMPTY_COUNT}${NC}"
echo -e "   Filled variables: ${GREEN}${FILLED_COUNT}${NC}\n"

if [ "$FILLED_COUNT" -lt 2 ]; then
    echo -e "${RED}⚠️  Your .env.local is mostly empty!${NC}\n"
fi

echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo -e "${BOLD}✨ DEMO: Let's add a credential!${NC}\n"

echo -e "${YELLOW}Before:${NC}"
echo -e "   DEMO_CREDENTIAL=${RED}${NC} ${RED}← Empty!${NC}\n"

# Add a demo credential
echo -e "${BLUE}⏳ Running: python3 scripts/env_manager.py --env local add DEMO_CREDENTIAL \"demo-value-12345\"${NC}\n"

python3 scripts/env_manager.py --env local add DEMO_CREDENTIAL "demo-value-12345"

echo -e "\n${YELLOW}After:${NC}"
DEMO_VALUE=$(grep "^DEMO_CREDENTIAL=" .env.local | cut -d= -f2)
echo -e "   DEMO_CREDENTIAL=${GREEN}${DEMO_VALUE}${NC} ${GREEN}← Filled!${NC}\n"

echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo -e "${BOLD}🚀 How to Add Your Real Credentials:${NC}\n"

echo -e "${YELLOW}Method 1: Interactive (Easiest)${NC}"
echo -e "   ${CYAN}just add-credentials-basic${NC}"
echo -e "   - Follow the menu"
echo -e "   - Choose credential type"
echo -e "   - Enter your value (hidden)\n"

echo -e "${YELLOW}Method 2: CLI (Fastest)${NC}"
echo -e "   ${CYAN}just cred-add api-key CLAUDE_API_KEY \"sk-ant-api03-YOUR-KEY\" local${NC}"
echo -e "   ${CYAN}just cred-add api-key OPENAI_API_KEY \"sk-proj-YOUR-KEY\" local${NC}\n"

echo -e "${YELLOW}Method 3: Manual Edit${NC}"
echo -e "   ${CYAN}nano .env.local${NC}"
echo -e "   - Find the variable"
echo -e "   - Add your value after the ="
echo -e "   - Save and exit\n"

echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

echo -e "${BOLD}📖 What to Do Next:${NC}\n"

echo -e "${GREEN}1.${NC} Look at the template to see what you need:"
echo -e "   ${CYAN}cat .env.template | less${NC}\n"

echo -e "${GREEN}2.${NC} Add your first real credential:"
echo -e "   ${CYAN}just cred-add api-key CLAUDE_API_KEY \"your-actual-key\" local${NC}\n"

echo -e "${GREEN}3.${NC} Verify it was added:"
echo -e "   ${CYAN}grep CLAUDE_API_KEY .env.local${NC}\n"

echo -e "${GREEN}4.${NC} Load the environment:"
echo -e "   ${CYAN}set -a; source .env.local; set +a${NC}\n"

echo -e "${GREEN}5.${NC} Test it:"
echo -e "   ${CYAN}echo \$CLAUDE_API_KEY${NC}\n"

echo -e "${CYAN}============================================================${NC}\n"

echo -e "${BOLD}💡 Key Points:${NC}\n"
echo -e "   ${GREEN}✓${NC} .env.template = Reference guide (don't edit)"
echo -e "   ${GREEN}✓${NC} .env.local = Your actual values (edit this)"
echo -e "   ${GREEN}✓${NC} Empty variables don't work - add values!"
echo -e "   ${GREEN}✓${NC} Use 'just cred-add' for easy credential addition\n"

# Cleanup demo
python3 scripts/env_manager.py --env local delete DEMO_CREDENTIAL > /dev/null 2>&1 || true

echo -e "${GREEN}✅ Demo complete!${NC}\n"
