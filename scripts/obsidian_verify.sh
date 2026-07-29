#!/bin/bash
# Obsidian CLI Verification Script

set -euo pipefail

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo ""
echo "🔮 Obsidian CLI Verification"
echo "=============================="
echo ""

# 1. Check if obsidian command exists
echo -n "Checking if Obsidian CLI is installed... "
if command -v obsidian &> /dev/null; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${RED}✗${NC}"
    echo ""
    echo "❌ Obsidian CLI is not installed or not in PATH"
    echo ""
    echo "To install:"
    echo "  1. Update to Obsidian 1.12.7+"
    echo "  2. Settings → General → Enable 'Command line interface'"
    echo "  3. Follow the prompt to register"
    echo "  4. Restart your terminal"
    echo ""
    exit 1
fi

# 2. Check symlink location (macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo -n "Checking symlink at /usr/local/bin/obsidian... "
    if [ -L "/usr/local/bin/obsidian" ]; then
        echo -e "${GREEN}✓${NC}"
        TARGET=$(readlink /usr/local/bin/obsidian)
        echo "   → $TARGET"
    else
        echo -e "${YELLOW}⚠${NC}"
        echo "   Symlink not found but command exists"
    fi
fi

# 3. Check Obsidian version
echo -n "Checking Obsidian version... "
VERSION=$(obsidian version 2>&1 || echo "unknown")
if [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+ ]]; then
    echo -e "${GREEN}✓${NC}"
    echo "   $VERSION"
else
    echo -e "${YELLOW}⚠${NC}"
    echo "   Could not detect version"
fi

# 4. Check if Obsidian is running
echo -n "Checking if Obsidian app is running... "
if pgrep -x "Obsidian" > /dev/null; then
    echo -e "${GREEN}✓${NC}"
else
    echo -e "${YELLOW}⚠${NC}"
    echo ""
    echo "   Obsidian app is not running"
    echo "   Note: CLI requires the app to be running"
fi

echo ""
echo "🗂️  Vault Information"
echo "===================="
echo ""

# 5. List available vaults
echo "Available vaults:"
obsidian vaults 2>/dev/null | while IFS=$'\t' read -r name path; do
    if [ -n "$name" ]; then
        echo "  • $name"
        echo "    $path"
    fi
done

# 6. Check specific vault (Jarrel Knowledge Hub)
echo ""
echo -n "Checking 'Jarrel Knowledge Hub' vault... "
if obsidian vault="Jarrel Knowledge Hub" vault &> /dev/null; then
    echo -e "${GREEN}✓${NC}"
    echo ""
    obsidian vault="Jarrel Knowledge Hub" vault | sed 's/^/   /'
else
    echo -e "${RED}✗${NC}"
    echo "   Vault not accessible"
fi

echo ""
echo "🧪 Test Commands"
echo "================"
echo ""

# 7. Test basic commands
TESTS=(
    "help:List available commands"
    "vaults total:Count vaults"
    "vault='Jarrel Knowledge Hub' files total:Count files in vault"
    "vault='Jarrel Knowledge Hub' folders total:Count folders in vault"
)

for test in "${TESTS[@]}"; do
    cmd="${test%%:*}"
    desc="${test#*:}"
    
    echo -n "Testing: $desc... "
    
    if output=$(eval "obsidian $cmd" 2>&1); then
        echo -e "${GREEN}✓${NC}"
        # Show first line of output if it's short
        first_line=$(echo "$output" | head -1)
        if [ ${#first_line} -lt 60 ]; then
            echo "   → $first_line"
        fi
    else
        echo -e "${RED}✗${NC}"
        echo "   Failed: $cmd"
    fi
done

echo ""
echo "📋 Summary"
echo "=========="
echo ""

# Overall status
if command -v obsidian &> /dev/null && pgrep -x "Obsidian" > /dev/null; then
    echo -e "${GREEN}✓ Obsidian CLI is fully operational${NC}"
    echo ""
    echo "Try these commands:"
    echo "  obsidian help                                # Show all commands"
    echo "  obsidian vault='Jarrel Knowledge Hub' files  # List files"
    echo "  obsidian vault='Jarrel Knowledge Hub' tags   # List tags"
    echo "  obsidian vault='Jarrel Knowledge Hub' daily  # Open daily note"
    echo ""
    echo "Integration with vault_bridge.py:"
    echo "  python3 scripts/vault_bridge.py info         # Show vault structure"
    echo "  python3 scripts/obsidian_cli.py vault-stats  # Obsidian CLI stats"
else
    echo -e "${YELLOW}⚠ Obsidian CLI is partially working${NC}"
    echo ""
    if ! pgrep -x "Obsidian" > /dev/null; then
        echo "Action needed: Start the Obsidian application"
    fi
fi

echo ""
