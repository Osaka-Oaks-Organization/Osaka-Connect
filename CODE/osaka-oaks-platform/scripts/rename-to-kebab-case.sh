#!/bin/bash
"""
=============================================================================
rename-to-kebab-case
=============================================================================
PURPOSE : Rename scripts to verb-first kebab-case convention
OWNER   : @m1876041
TYPE    : one-time (safe to run, uses git mv)
RUN     : bash scripts/rename-to-kebab-case.sh
WRITES  : Git index (renames files)
CREATED : 2026-07-14
EXPIRES : after-rename-complete
=============================================================================
"""

set -e

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "\n${CYAN}╔══════════════════════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║${NC}       ${YELLOW}RENAME SCRIPTS TO VERB-FIRST KEBAB-CASE${NC}          ${CYAN}║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════════════════════════╝${NC}\n"

echo -e "${YELLOW}📋 Changes that will be made:${NC}\n"

# Show what will change
cat << 'CHANGES'
   env_describe.py           → describe-env.py
   env_manager.py            → manage-env.py
   env_setup.py              → setup-env.py
   env_validator.py          → validate-env.py
   env_validator_simple.py   → validate-env-simple.py
   obsidian_cli.py           → run-obsidian-cli.py
   obsidian_create.py        → create-obsidian-note.py
   repo_bridge.py            → bridge-repo.py
   vault_bridge.py           → bridge-vault.py
CHANGES

echo -e "\n${YELLOW}⚠️  This will:${NC}"
echo -e "  • Use ${CYAN}git mv${NC} to preserve history"
echo -e "  • Update all references in justfile"
echo -e "  • Keep file contents unchanged"
echo -e "  • Commit the changes\n"

read -p "$(echo -e ${YELLOW}Continue? [y/N]:${NC} )" -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}❌ Cancelled${NC}\n"
    exit 1
fi

echo -e "\n${BLUE}🔄 Renaming files...${NC}\n"

# Rename using git mv
git mv scripts/env_describe.py scripts/describe-env.py && echo "  ✓ describe-env.py"
git mv scripts/env_manager.py scripts/manage-env.py && echo "  ✓ manage-env.py"
git mv scripts/env_setup.py scripts/setup-env.py && echo "  ✓ setup-env.py"
git mv scripts/env_validator.py scripts/validate-env.py && echo "  ✓ validate-env.py"
git mv scripts/env_validator_simple.py scripts/validate-env-simple.py && echo "  ✓ validate-env-simple.py"
git mv scripts/obsidian_cli.py scripts/run-obsidian-cli.py && echo "  ✓ run-obsidian-cli.py"
git mv scripts/obsidian_create.py scripts/create-obsidian-note.py && echo "  ✓ create-obsidian-note.py"
git mv scripts/repo_bridge.py scripts/bridge-repo.py && echo "  ✓ bridge-repo.py"
git mv scripts/vault_bridge.py scripts/bridge-vault.py && echo "  ✓ bridge-vault.py"

echo -e "\n${BLUE}📝 Updating justfile references...${NC}\n"

# Update justfile
sed -i.bak 's/env_describe\.py/describe-env.py/g' justfile
sed -i.bak 's/env_manager\.py/manage-env.py/g' justfile
sed -i.bak 's/env_setup\.py/setup-env.py/g' justfile
sed -i.bak 's/env_validator\.py/validate-env.py/g' justfile
sed -i.bak 's/env_validator_simple\.py/validate-env-simple.py/g' justfile
sed -i.bak 's/obsidian_cli\.py/run-obsidian-cli.py/g' justfile
rm justfile.bak

echo "  ✓ justfile updated"

# Update add_credentials scripts that reference env_manager
sed -i.bak 's/env_manager\.py/manage-env.py/g' scripts/add_credentials.py
sed -i.bak 's/env_manager\.py/manage-env.py/g' scripts/add_credentials_cli.py
sed -i.bak 's/env_manager\.py/manage-env.py/g' scripts/add_credentials_enhanced.py
rm scripts/add_credentials*.bak

echo "  ✓ credential scripts updated"

echo -e "\n${BLUE}💾 Committing changes...${NC}\n"

git add justfile scripts/add_credentials*.py
git commit -m "Rename scripts to verb-first kebab-case convention

- env_describe.py → describe-env.py
- env_manager.py → manage-env.py
- env_setup.py → setup-env.py
- env_validator.py → validate-env.py
- env_validator_simple.py → validate-env-simple.py
- obsidian_cli.py → run-obsidian-cli.py
- obsidian_create.py → create-obsidian-note.py
- repo_bridge.py → bridge-repo.py
- vault_bridge.py → bridge-vault.py

All files now follow verb-first kebab-case naming convention."

echo -e "\n${GREEN}✅ Rename complete!${NC}\n"
echo -e "${CYAN}Now run:${NC} just check-dead-code\n"
