#!/bin/bash

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VAULT_DIR="$SCRIPT_DIR/Vault"
GITHUB_REMOTE="git@github.com:Osaka-Oaks-Organization/Osaka-Connect.git"
LOG_FILE="$SCRIPT_DIR/sync.log"

log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a "$LOG_FILE"
}

print_header() {
    clear
    echo -e "${MAGENTA}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${MAGENTA}║                                                            ║${NC}"
    echo -e "${MAGENTA}║         🔄 VAULT & REPOSITORY SYNC MANAGER 🔄              ║${NC}"
    echo -e "${MAGENTA}║                                                            ║${NC}"
    echo -e "${MAGENTA}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_section() {
    echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

confirm_action() {
    local message="$1"
    read -p "  ${YELLOW}?${NC} $message (y/n): " -n 1 -r
    echo ""
    [[ $REPLY =~ ^[Yy]$ ]]
}

show_menu() {
    print_header
    echo -e "${BLUE}Please select a sync option:${NC}\n"
    echo -e "  ${GREEN}1.${NC} 📤 Push Vault to GitHub (Vault → GitHub)"
    echo -e "  ${GREEN}2.${NC} 📥 Pull from GitHub to Vault (GitHub → Vault)"
    echo -e "  ${GREEN}3.${NC} 🔄 Sync Main Repo to GitHub (Root → GitHub)"
    echo -e "  ${GREEN}4.${NC} 📊 View Vault Status"
    echo -e "  ${GREEN}5.${NC} 📊 View Main Repo Status"
    echo -e "  ${GREEN}6.${NC} 🔍 View Sync History"
    echo -e "  ${GREEN}7.${NC} 🚀 Complete Sync (Vault → Root → GitHub)"
    echo -e "  ${GREEN}8.${NC} ❌ Exit"
    echo ""
}

check_vault_exists() {
    if [ ! -d "$VAULT_DIR" ]; then
        echo -e "${RED}✗ Vault directory not found at: $VAULT_DIR${NC}"
        exit 1
    fi
    
    if [ ! -d "$VAULT_DIR/.git" ]; then
        echo -e "${RED}✗ Vault is not a git repository${NC}"
        if confirm_action "Initialize Vault as a git repository?"; then
            cd "$VAULT_DIR"
            git init
            git remote add origin "$GITHUB_REMOTE" 2>/dev/null || true
            echo -e "${GREEN}✓ Vault initialized${NC}"
        else
            exit 1
        fi
    fi
}

push_vault_to_github() {
    print_section "📤 PUSH VAULT TO GITHUB"
    
    cd "$VAULT_DIR"
    
    echo -e "${BLUE}Checking Vault status...${NC}"
    if [ -z "$(git status --porcelain)" ]; then
        echo -e "${YELLOW}⚠️  No changes to commit in Vault${NC}"
        
        echo -e "\n${BLUE}Checking if push is needed...${NC}"
        git fetch origin 2>/dev/null || true
        LOCAL=$(git rev-parse HEAD 2>/dev/null || echo "")
        REMOTE=$(git rev-parse origin/main 2>/dev/null || echo "")
        
        if [ "$LOCAL" = "$REMOTE" ]; then
            echo -e "${GREEN}✓ Vault is already in sync with GitHub${NC}"
            return
        fi
    fi
    
    echo -e "\n${BLUE}Changes detected:${NC}"
    git status --short
    
    echo ""
    if ! confirm_action "Commit and push these changes?"; then
        echo -e "${YELLOW}Push cancelled${NC}"
        return
    fi
    
    local commit_msg
    read -p "  ${BLUE}→${NC} Enter commit message [default: 'Update vault $(date +%Y-%m-%d)']: " commit_msg
    commit_msg=${commit_msg:-"Update vault $(date +%Y-%m-%d)"}
    
    echo -e "\n${BLUE}Adding files...${NC}"
    git add .
    
    echo -e "${BLUE}Committing...${NC}"
    git commit -m "$commit_msg" || echo -e "${YELLOW}Nothing to commit${NC}"
    
    echo -e "${BLUE}Pushing to GitHub...${NC}"
    if git push origin main; then
        echo -e "${GREEN}✓ Vault pushed to GitHub successfully${NC}"
        log_message "Vault pushed to GitHub: $commit_msg"
    else
        echo -e "${RED}✗ Push failed${NC}"
        echo -e "${YELLOW}Try: git pull origin main --rebase${NC}"
        log_message "Vault push failed"
        return 1
    fi
}

pull_github_to_vault() {
    print_section "📥 PULL FROM GITHUB TO VAULT"
    
    cd "$VAULT_DIR"
    
    echo -e "${BLUE}Checking for local changes...${NC}"
    if [ -n "$(git status --porcelain)" ]; then
        echo -e "${YELLOW}⚠️  You have uncommitted changes in Vault:${NC}"
        git status --short
        echo ""
        if confirm_action "Stash these changes before pulling?"; then
            git stash push -m "Auto-stash before pull $(date +%Y-%m-%d)"
            echo -e "${GREEN}✓ Changes stashed${NC}"
        else
            echo -e "${RED}✗ Cannot pull with uncommitted changes${NC}"
            return 1
        fi
    fi
    
    echo -e "\n${BLUE}Pulling from GitHub...${NC}"
    if git pull origin main; then
        echo -e "${GREEN}✓ Vault updated from GitHub${NC}"
        log_message "Vault pulled from GitHub"
    else
        echo -e "${RED}✗ Pull failed${NC}"
        log_message "Vault pull failed"
        return 1
    fi
    
    if git stash list | grep -q "Auto-stash"; then
        echo ""
        if confirm_action "Apply stashed changes?"; then
            git stash pop
            echo -e "${GREEN}✓ Stashed changes applied${NC}"
        fi
    fi
}

sync_main_repo_to_github() {
    print_section "🔄 SYNC MAIN REPO TO GITHUB"
    
    cd "$SCRIPT_DIR"
    
    if [ ! -d ".git" ]; then
        echo -e "${RED}✗ Main directory is not a git repository${NC}"
        if confirm_action "Initialize main repo?"; then
            git init
            git remote add origin "$GITHUB_REMOTE" 2>/dev/null || true
            echo -e "${GREEN}✓ Main repo initialized${NC}"
        else
            return 1
        fi
    fi
    
    echo -e "${BLUE}Checking main repo status...${NC}"
    if [ -z "$(git status --porcelain)" ]; then
        echo -e "${YELLOW}⚠️  No changes to commit${NC}"
    else
        echo -e "\n${BLUE}Changes detected:${NC}"
        git status --short
    fi
    
    echo ""
    if ! confirm_action "Commit and push main repo changes?"; then
        echo -e "${YELLOW}Push cancelled${NC}"
        return
    fi
    
    local commit_msg
    read -p "  ${BLUE}→${NC} Enter commit message [default: 'Update $(date +%Y-%m-%d)']: " commit_msg
    commit_msg=${commit_msg:-"Update $(date +%Y-%m-%d)"}
    
    echo -e "\n${BLUE}Adding files...${NC}"
    git add .
    
    echo -e "${BLUE}Committing...${NC}"
    git commit -m "$commit_msg" || echo -e "${YELLOW}Nothing to commit${NC}"
    
    echo -e "${BLUE}Pushing to GitHub...${NC}"
    if git push -u origin main; then
        echo -e "${GREEN}✓ Main repo pushed to GitHub successfully${NC}"
        log_message "Main repo pushed to GitHub: $commit_msg"
    else
        echo -e "${YELLOW}⚠️  Push failed, trying with force (if confirmed)${NC}"
        if confirm_action "Force push? This will overwrite remote."; then
            git push -u origin main --force
            echo -e "${GREEN}✓ Force pushed to GitHub${NC}"
            log_message "Main repo force pushed to GitHub: $commit_msg"
        else
            echo -e "${RED}✗ Push cancelled${NC}"
            return 1
        fi
    fi
}

view_vault_status() {
    print_section "📊 VAULT STATUS"
    
    cd "$VAULT_DIR"
    
    echo -e "${CYAN}=== Local Changes ===${NC}"
    git status
    
    echo -e "\n${CYAN}=== Recent Commits ===${NC}"
    git log --oneline -5
    
    echo -e "\n${CYAN}=== Remote Status ===${NC}"
    git fetch origin 2>/dev/null || true
    LOCAL=$(git rev-parse HEAD 2>/dev/null || echo "none")
    REMOTE=$(git rev-parse origin/main 2>/dev/null || echo "none")
    
    if [ "$LOCAL" = "$REMOTE" ]; then
        echo -e "${GREEN}✓ In sync with remote${NC}"
    else
        echo -e "${YELLOW}⚠️  Out of sync with remote${NC}"
        echo -e "  Local:  $LOCAL"
        echo -e "  Remote: $REMOTE"
    fi
}

view_main_status() {
    print_section "📊 MAIN REPO STATUS"
    
    cd "$SCRIPT_DIR"
    
    if [ ! -d ".git" ]; then
        echo -e "${RED}✗ Not a git repository${NC}"
        return
    fi
    
    echo -e "${CYAN}=== Local Changes ===${NC}"
    git status
    
    echo -e "\n${CYAN}=== Recent Commits ===${NC}"
    git log --oneline -5 2>/dev/null || echo "No commits yet"
    
    echo -e "\n${CYAN}=== Remote Status ===${NC}"
    git fetch origin 2>/dev/null || true
    LOCAL=$(git rev-parse HEAD 2>/dev/null || echo "none")
    REMOTE=$(git rev-parse origin/main 2>/dev/null || echo "none")
    
    if [ "$LOCAL" = "$REMOTE" ]; then
        echo -e "${GREEN}✓ In sync with remote${NC}"
    else
        echo -e "${YELLOW}⚠️  Out of sync with remote${NC}"
        echo -e "  Local:  $LOCAL"
        echo -e "  Remote: $REMOTE"
    fi
}

view_sync_history() {
    print_section "🔍 SYNC HISTORY"
    
    if [ -f "$LOG_FILE" ]; then
        echo -e "${CYAN}=== Recent Sync Operations ===${NC}\n"
        tail -20 "$LOG_FILE"
    else
        echo -e "${YELLOW}No sync history found${NC}"
    fi
}

complete_sync() {
    print_section "🚀 COMPLETE SYNC"
    
    echo -e "${BLUE}This will:${NC}"
    echo -e "  1. Commit and push Vault to GitHub"
    echo -e "  2. Commit and push Main Repo to GitHub"
    echo ""
    
    if ! confirm_action "Proceed with complete sync?"; then
        echo -e "${YELLOW}Complete sync cancelled${NC}"
        return
    fi
    
    echo -e "\n${CYAN}Step 1: Syncing Vault...${NC}"
    if push_vault_to_github; then
        echo -e "${GREEN}✓ Vault synced${NC}"
    else
        echo -e "${YELLOW}⚠️  Vault sync had issues${NC}"
    fi
    
    echo -e "\n${CYAN}Step 2: Syncing Main Repo...${NC}"
    if sync_main_repo_to_github; then
        echo -e "${GREEN}✓ Main repo synced${NC}"
    else
        echo -e "${YELLOW}⚠️  Main repo sync had issues${NC}"
    fi
    
    print_section "✅ COMPLETE SYNC FINISHED"
    echo -e "${GREEN}All repositories synced to GitHub${NC}"
    log_message "Complete sync finished"
}

main() {
    touch "$LOG_FILE"
    check_vault_exists
    
    while true; do
        show_menu
        read -p "  ${BLUE}→${NC} Enter your choice [1-8]: " choice
        
        case $choice in
            1)
                push_vault_to_github
                read -p "Press Enter to continue..."
                ;;
            2)
                pull_github_to_vault
                read -p "Press Enter to continue..."
                ;;
            3)
                sync_main_repo_to_github
                read -p "Press Enter to continue..."
                ;;
            4)
                view_vault_status
                read -p "Press Enter to continue..."
                ;;
            5)
                view_main_status
                read -p "Press Enter to continue..."
                ;;
            6)
                view_sync_history
                read -p "Press Enter to continue..."
                ;;
            7)
                complete_sync
                read -p "Press Enter to continue..."
                ;;
            8)
                print_header
                echo -e "${GREEN}Thank you for using the sync manager!${NC}"
                echo -e "${BLUE}All syncs logged to: $LOG_FILE${NC}\n"
                log_message "Script exited normally"
                exit 0
                ;;
            *)
                echo -e "${RED}✗ Invalid option. Please try again.${NC}"
                sleep 2
                ;;
        esac
    done
}

main
