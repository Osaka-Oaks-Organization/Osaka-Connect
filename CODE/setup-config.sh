#!/bin/bash

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
SSH_DIR="$HOME/.ssh"
LOG_FILE="$SCRIPT_DIR/setup.log"

log_message() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" >> "$LOG_FILE"
}

print_header() {
    clear
    echo -e "${MAGENTA}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${MAGENTA}║                                                            ║${NC}"
    echo -e "${MAGENTA}║      🚀 COMPREHENSIVE DEVELOPMENT SETUP WIZARD 🚀          ║${NC}"
    echo -e "${MAGENTA}║                                                            ║${NC}"
    echo -e "${MAGENTA}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
}

print_section() {
    echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}  $1${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"
}

prompt_user() {
    local prompt_message="$1"
    local var_name="$2"
    local is_secret="${3:-false}"
    local default_value="${4:-}"
    
    if [ -n "$default_value" ]; then
        prompt_message="$prompt_message [default: $default_value]"
    fi
    
    if [ "$is_secret" = "true" ]; then
        read -sp "  ${BLUE}→${NC} $prompt_message: " user_input
        echo ""
    else
        read -p "  ${BLUE}→${NC} $prompt_message: " user_input
    fi
    
    if [ -z "$user_input" ] && [ -n "$default_value" ]; then
        echo "$default_value"
    else
        echo "$user_input"
    fi
}

confirm_action() {
    local message="$1"
    read -p "  ${YELLOW}?${NC} $message (y/n): " -n 1 -r
    echo ""
    [[ $REPLY =~ ^[Yy]$ ]]
}

show_main_menu() {
    print_header
    echo -e "${BLUE}Please select an option:${NC}\n"
    echo -e "  ${GREEN}1.${NC} 🔧 Complete Setup (Recommended)"
    echo -e "  ${GREEN}2.${NC} 📝 Configure .env File (API Keys & Tokens)"
    echo -e "  ${GREEN}3.${NC} 🔑 Setup SSH Keys (GitLab/GitHub)"
    echo -e "  ${GREEN}4.${NC} 📥 Clone Repository"
    echo -e "  ${GREEN}5.${NC} 🔍 Troubleshoot Connection Issues"
    echo -e "  ${GREEN}6.${NC} ✅ Test All Connections"
    echo -e "  ${GREEN}7.${NC} 📊 View Current Configuration"
    echo -e "  ${GREEN}8.${NC} 🗑️  Clean Up & Reset"
    echo -e "  ${GREEN}9.${NC} ❌ Exit"
    echo ""
}

configure_env_file() {
    print_section "📝 ENVIRONMENT FILE CONFIGURATION"
    
    if [ -f "$ENV_FILE" ]; then
        echo -e "${YELLOW}⚠️  .env file already exists at: $ENV_FILE${NC}"
        if confirm_action "Do you want to backup and update it?"; then
            local backup_file="$ENV_FILE.backup.$(date +%Y%m%d_%H%M%S)"
            cp "$ENV_FILE" "$backup_file"
            echo -e "${GREEN}✓ Backup created: $backup_file${NC}"
            log_message "Backed up .env to $backup_file"
        else
            echo -e "${YELLOW}Keeping existing .env file${NC}"
            return
        fi
    fi
    
    echo -e "\n${BLUE}Enter your configuration values:${NC}"
    echo -e "${YELLOW}(Press Enter to skip optional fields)${NC}\n"
    
    echo -e "${CYAN}--- GitLab Configuration ---${NC}"
    GITLAB_TOKEN=$(prompt_user "GitLab Personal Access Token (glpat-...)" "GITLAB_TOKEN" true)
    GITLAB_USERNAME=$(prompt_user "GitLab Username (optional)" "GITLAB_USERNAME" false)
    
    echo -e "\n${CYAN}--- GitHub Configuration ---${NC}"
    GITHUB_TOKEN=$(prompt_user "GitHub Personal Access Token (ghp_...)" "GITHUB_TOKEN" true)
    GITHUB_USERNAME=$(prompt_user "GitHub Username (optional)" "GITHUB_USERNAME" false)
    
    echo -e "\n${CYAN}--- API Keys ---${NC}"
    API_KEY=$(prompt_user "General API Key (if applicable)" "API_KEY" true)
    
    echo -e "\n${CYAN}--- Database Configuration ---${NC}"
    DATABASE_URL=$(prompt_user "Database URL (if applicable)" "DATABASE_URL" false)
    
    echo -e "\n${CYAN}--- Additional Configuration ---${NC}"
    PROJECT_NAME=$(prompt_user "Project Name (optional)" "PROJECT_NAME" false)
    ENVIRONMENT=$(prompt_user "Environment" "ENVIRONMENT" false "development")
    
    echo -e "\n${BLUE}Writing configuration to .env file...${NC}"
    
    cat > "$ENV_FILE" << EOF
# ============================================
# DEVELOPMENT ENVIRONMENT CONFIGURATION
# ============================================
# Generated: $(date)
# DO NOT COMMIT THIS FILE TO VERSION CONTROL
# ============================================

# GitLab Configuration
GITLAB_TOKEN=$GITLAB_TOKEN
GITLAB_USERNAME=$GITLAB_USERNAME

# GitHub Configuration
GITHUB_TOKEN=$GITHUB_TOKEN
GITHUB_USERNAME=$GITHUB_USERNAME

# API Configuration
API_KEY=$API_KEY

# Database Configuration
DATABASE_URL=$DATABASE_URL

# Project Configuration
PROJECT_NAME=$PROJECT_NAME
ENVIRONMENT=$ENVIRONMENT

# Additional Configuration
# Add more environment variables below as needed

EOF
    
    chmod 600 "$ENV_FILE"
    echo -e "${GREEN}✓ .env file created successfully${NC}"
    echo -e "${BLUE}Location: $ENV_FILE${NC}"
    log_message ".env file configured successfully"
    
    ensure_gitignore
    
    read -p "Press Enter to continue..."
}

ensure_gitignore() {
    local GITIGNORE_FILE="$SCRIPT_DIR/.gitignore"
    
    if [ ! -f "$GITIGNORE_FILE" ]; then
        cat > "$GITIGNORE_FILE" << EOF
# Environment files
.env
.env.*
!.env.example

# Logs
*.log
setup.log

# OS files
.DS_Store
Thumbs.db

# IDE files
.vscode/
.idea/
*.swp
*.swo
EOF
        echo -e "${GREEN}✓ .gitignore created${NC}"
    else
        if ! grep -q ".env" "$GITIGNORE_FILE" 2>/dev/null; then
            cat >> "$GITIGNORE_FILE" << EOF

# Environment files
.env
.env.*
!.env.example
EOF
            echo -e "${GREEN}✓ .gitignore updated${NC}"
        fi
    fi
    log_message ".gitignore configured"
}

setup_ssh_keys() {
    print_section "🔑 SSH KEY SETUP"
    
    mkdir -p "$SSH_DIR"
    chmod 700 "$SSH_DIR"
    
    echo -e "${BLUE}Select which service(s) to configure:${NC}\n"
    echo -e "  ${GREEN}1.${NC} GitLab only"
    echo -e "  ${GREEN}2.${NC} GitHub only"
    echo -e "  ${GREEN}3.${NC} Both GitLab and GitHub"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-3]: " ssh_choice
    
    case $ssh_choice in
        1)
            setup_gitlab_ssh
            ;;
        2)
            setup_github_ssh
            ;;
        3)
            setup_gitlab_ssh
            setup_github_ssh
            ;;
        *)
            echo -e "${RED}✗ Invalid choice${NC}"
            return
            ;;
    esac
    
    echo -e "\n${GREEN}✓ SSH key setup complete${NC}"
    log_message "SSH keys configured for choice: $ssh_choice"
    read -p "Press Enter to continue..."
}

setup_gitlab_ssh() {
    echo -e "\n${CYAN}--- GitLab SSH Configuration ---${NC}"
    
    local GITLAB_KEY="$SSH_DIR/gitlab_osaka_oaks"
    local USER_EMAIL=$(prompt_user "Your email address" "EMAIL" false "jorel.spiller@gmail.com")
    
    if [ -f "$GITLAB_KEY" ]; then
        echo -e "${YELLOW}⚠️  GitLab SSH key already exists${NC}"
        if ! confirm_action "Do you want to regenerate it?"; then
            echo -e "${BLUE}Using existing key${NC}"
        else
            rm -f "$GITLAB_KEY" "$GITLAB_KEY.pub"
            ssh-keygen -t ed25519 -C "$USER_EMAIL" -f "$GITLAB_KEY" -N ""
            echo -e "${GREEN}✓ New GitLab SSH key generated${NC}"
        fi
    else
        ssh-keygen -t ed25519 -C "$USER_EMAIL" -f "$GITLAB_KEY" -N ""
        echo -e "${GREEN}✓ GitLab SSH key generated${NC}"
    fi
    
    if ! grep -q "Host gitlab.com" "$SSH_DIR/config" 2>/dev/null; then
        cat >> "$SSH_DIR/config" << EOF

# GitLab Configuration
Host gitlab.com
  HostName gitlab.com
  User git
  IdentityFile $GITLAB_KEY
  IdentitiesOnly yes
  AddKeysToAgent yes

EOF
        chmod 600 "$SSH_DIR/config"
        echo -e "${GREEN}✓ GitLab SSH config added${NC}"
    else
        echo -e "${BLUE}ℹ  GitLab SSH config already exists${NC}"
    fi
    
    echo -e "\n${YELLOW}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║  ADD THIS PUBLIC KEY TO GITLAB                             ║${NC}"
    echo -e "${YELLOW}║  URL: https://gitlab.com/-/user_settings/ssh_keys          ║${NC}"
    echo -e "${YELLOW}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    cat "$GITLAB_KEY.pub"
    echo ""
    echo -e "${YELLOW}════════════════════════════════════════════════════════════${NC}\n"
    
    log_message "GitLab SSH key generated: $GITLAB_KEY"
    
    if confirm_action "Have you added the key to GitLab?"; then
        echo -e "${GREEN}✓ Great! Testing connection...${NC}"
        test_gitlab_connection
    else
        echo -e "${YELLOW}⚠️  Remember to add the key before cloning repositories${NC}"
    fi
}

setup_github_ssh() {
    echo -e "\n${CYAN}--- GitHub SSH Configuration ---${NC}"
    
    local GITHUB_KEY="$SSH_DIR/github_key"
    local USER_EMAIL=$(prompt_user "Your email address" "EMAIL" false "jorel.spiller@gmail.com")
    
    if [ -f "$GITHUB_KEY" ]; then
        echo -e "${YELLOW}⚠️  GitHub SSH key already exists${NC}"
        if ! confirm_action "Do you want to regenerate it?"; then
            echo -e "${BLUE}Using existing key${NC}"
        else
            rm -f "$GITHUB_KEY" "$GITHUB_KEY.pub"
            ssh-keygen -t ed25519 -C "$USER_EMAIL" -f "$GITHUB_KEY" -N ""
            echo -e "${GREEN}✓ New GitHub SSH key generated${NC}"
        fi
    else
        ssh-keygen -t ed25519 -C "$USER_EMAIL" -f "$GITHUB_KEY" -N ""
        echo -e "${GREEN}✓ GitHub SSH key generated${NC}"
    fi
    
    if ! grep -q "Host github.com" "$SSH_DIR/config" 2>/dev/null; then
        cat >> "$SSH_DIR/config" << EOF

# GitHub Configuration
Host github.com
  HostName github.com
  User git
  IdentityFile $GITHUB_KEY
  IdentitiesOnly yes
  AddKeysToAgent yes

EOF
        chmod 600 "$SSH_DIR/config"
        echo -e "${GREEN}✓ GitHub SSH config added${NC}"
    else
        echo -e "${BLUE}ℹ  GitHub SSH config already exists${NC}"
    fi
    
    echo -e "\n${YELLOW}╔════════════════════════════════════════════════════════════╗${NC}"
    echo -e "${YELLOW}║  ADD THIS PUBLIC KEY TO GITHUB                             ║${NC}"
    echo -e "${YELLOW}║  URL: https://github.com/settings/ssh/new                  ║${NC}"
    echo -e "${YELLOW}╚════════════════════════════════════════════════════════════╝${NC}"
    echo ""
    cat "$GITHUB_KEY.pub"
    echo ""
    echo -e "${YELLOW}════════════════════════════════════════════════════════════${NC}\n"
    
    log_message "GitHub SSH key generated: $GITHUB_KEY"
    
    if confirm_action "Have you added the key to GitHub?"; then
        echo -e "${GREEN}✓ Great! Testing connection...${NC}"
        test_github_connection
    else
        echo -e "${YELLOW}⚠️  Remember to add the key before cloning repositories${NC}"
    fi
}

clone_repository() {
    print_section "📥 REPOSITORY CLONE"
    
    echo -e "${BLUE}Select repository source:${NC}\n"
    echo -e "  ${GREEN}1.${NC} GitLab"
    echo -e "  ${GREEN}2.${NC} GitHub"
    echo -e "  ${GREEN}3.${NC} Custom URL"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-3]: " repo_choice
    
    case $repo_choice in
        1)
            clone_gitlab_repo
            ;;
        2)
            clone_github_repo
            ;;
        3)
            clone_custom_repo
            ;;
        *)
            echo -e "${RED}✗ Invalid choice${NC}"
            return
            ;;
    esac
    
    read -p "Press Enter to continue..."
}

clone_gitlab_repo() {
    echo -e "\n${CYAN}--- GitLab Repository Clone ---${NC}\n"
    
    local default_repo="osaka-oaks-team/osaka-oaks-platform"
    local REPO_PATH=$(prompt_user "Repository path (e.g., group/project)" "REPO_PATH" false "$default_repo")
    
    local CLONE_DIR=$(prompt_user "Local directory name" "CLONE_DIR" false "$(basename $REPO_PATH)")
    
    echo -e "\n${BLUE}Select clone method:${NC}"
    echo -e "  ${GREEN}1.${NC} SSH (Recommended - uses your SSH key)"
    echo -e "  ${GREEN}2.${NC} HTTPS with token"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-2]: " clone_method
    
    local FULL_CLONE_PATH="$SCRIPT_DIR/$CLONE_DIR"
    
    if [ -d "$FULL_CLONE_PATH" ]; then
        echo -e "${YELLOW}⚠️  Directory '$CLONE_DIR' already exists${NC}"
        if confirm_action "Do you want to remove it and clone fresh?"; then
            rm -rf "$FULL_CLONE_PATH"
            echo -e "${GREEN}✓ Removed existing directory${NC}"
        else
            echo -e "${YELLOW}Clone cancelled${NC}"
            return
        fi
    fi
    
    case $clone_method in
        1)
            echo -e "\n${BLUE}Testing GitLab SSH connection first...${NC}"
            if test_gitlab_connection; then
                echo -e "\n${BLUE}Cloning repository via SSH...${NC}"
                if git clone "git@gitlab.com:$REPO_PATH.git" "$FULL_CLONE_PATH"; then
                    echo -e "${GREEN}✓ Repository cloned successfully to: $FULL_CLONE_PATH${NC}"
                    log_message "Cloned GitLab repo (SSH): $REPO_PATH"
                else
                    echo -e "${RED}✗ Clone failed${NC}"
                    troubleshoot_gitlab
                fi
            else
                echo -e "${RED}✗ SSH connection failed. Please setup SSH keys first.${NC}"
            fi
            ;;
        2)
            source "$ENV_FILE" 2>/dev/null
            
            if [ -z "$GITLAB_TOKEN" ]; then
                GITLAB_TOKEN=$(prompt_user "GitLab Personal Access Token" "GITLAB_TOKEN" true)
            fi
            
            echo -e "\n${BLUE}Cloning repository via HTTPS...${NC}"
            if git clone "https://oauth2:$GITLAB_TOKEN@gitlab.com/$REPO_PATH.git" "$FULL_CLONE_PATH"; then
                echo -e "${GREEN}✓ Repository cloned successfully to: $FULL_CLONE_PATH${NC}"
                log_message "Cloned GitLab repo (HTTPS): $REPO_PATH"
            else
                echo -e "${RED}✗ Clone failed${NC}"
                troubleshoot_gitlab
            fi
            ;;
        *)
            echo -e "${RED}✗ Invalid choice${NC}"
            ;;
    esac
}

clone_github_repo() {
    echo -e "\n${CYAN}--- GitHub Repository Clone ---${NC}\n"
    
    local REPO_PATH=$(prompt_user "Repository path (e.g., owner/repo)" "REPO_PATH" false)
    
    local CLONE_DIR=$(prompt_user "Local directory name" "CLONE_DIR" false "$(basename $REPO_PATH)")
    
    echo -e "\n${BLUE}Select clone method:${NC}"
    echo -e "  ${GREEN}1.${NC} SSH (Recommended - uses your SSH key)"
    echo -e "  ${GREEN}2.${NC} HTTPS with token"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-2]: " clone_method
    
    local FULL_CLONE_PATH="$SCRIPT_DIR/$CLONE_DIR"
    
    if [ -d "$FULL_CLONE_PATH" ]; then
        echo -e "${YELLOW}⚠️  Directory '$CLONE_DIR' already exists${NC}"
        if confirm_action "Do you want to remove it and clone fresh?"; then
            rm -rf "$FULL_CLONE_PATH"
            echo -e "${GREEN}✓ Removed existing directory${NC}"
        else
            echo -e "${YELLOW}Clone cancelled${NC}"
            return
        fi
    fi
    
    case $clone_method in
        1)
            echo -e "\n${BLUE}Testing GitHub SSH connection first...${NC}"
            if test_github_connection; then
                echo -e "\n${BLUE}Cloning repository via SSH...${NC}"
                if git clone "git@github.com:$REPO_PATH.git" "$FULL_CLONE_PATH"; then
                    echo -e "${GREEN}✓ Repository cloned successfully to: $FULL_CLONE_PATH${NC}"
                    log_message "Cloned GitHub repo (SSH): $REPO_PATH"
                else
                    echo -e "${RED}✗ Clone failed${NC}"
                    troubleshoot_github
                fi
            else
                echo -e "${RED}✗ SSH connection failed. Please setup SSH keys first.${NC}"
            fi
            ;;
        2)
            source "$ENV_FILE" 2>/dev/null
            
            if [ -z "$GITHUB_TOKEN" ]; then
                GITHUB_TOKEN=$(prompt_user "GitHub Personal Access Token" "GITHUB_TOKEN" true)
            fi
            
            echo -e "\n${BLUE}Cloning repository via HTTPS...${NC}"
            if git clone "https://$GITHUB_TOKEN@github.com/$REPO_PATH.git" "$FULL_CLONE_PATH"; then
                echo -e "${GREEN}✓ Repository cloned successfully to: $FULL_CLONE_PATH${NC}"
                log_message "Cloned GitHub repo (HTTPS): $REPO_PATH"
            else
                echo -e "${RED}✗ Clone failed${NC}"
                troubleshoot_github
            fi
            ;;
        *)
            echo -e "${RED}✗ Invalid choice${NC}"
            ;;
    esac
}

clone_custom_repo() {
    echo -e "\n${CYAN}--- Custom Repository Clone ---${NC}\n"
    
    local REPO_URL=$(prompt_user "Full repository URL" "REPO_URL" false)
    local CLONE_DIR=$(prompt_user "Local directory name" "CLONE_DIR" false)
    
    local FULL_CLONE_PATH="$SCRIPT_DIR/$CLONE_DIR"
    
    if [ -d "$FULL_CLONE_PATH" ]; then
        echo -e "${YELLOW}⚠️  Directory '$CLONE_DIR' already exists${NC}"
        if confirm_action "Do you want to remove it and clone fresh?"; then
            rm -rf "$FULL_CLONE_PATH"
            echo -e "${GREEN}✓ Removed existing directory${NC}"
        else
            echo -e "${YELLOW}Clone cancelled${NC}"
            return
        fi
    fi
    
    echo -e "\n${BLUE}Cloning repository...${NC}"
    if git clone "$REPO_URL" "$FULL_CLONE_PATH"; then
        echo -e "${GREEN}✓ Repository cloned successfully to: $FULL_CLONE_PATH${NC}"
        log_message "Cloned custom repo: $REPO_URL"
    else
        echo -e "${RED}✗ Clone failed${NC}"
        echo -e "${YELLOW}Check the URL and your credentials${NC}"
    fi
}

test_gitlab_connection() {
    local output=$(ssh -T git@gitlab.com 2>&1)
    if echo "$output" | grep -q "Welcome to GitLab"; then
        echo -e "${GREEN}✓ GitLab SSH connection successful${NC}"
        return 0
    else
        echo -e "${RED}✗ GitLab SSH connection failed${NC}"
        echo -e "${YELLOW}Output: $output${NC}"
        return 1
    fi
}

test_github_connection() {
    local output=$(ssh -T git@github.com 2>&1)
    if echo "$output" | grep -q "successfully authenticated"; then
        echo -e "${GREEN}✓ GitHub SSH connection successful${NC}"
        return 0
    else
        echo -e "${RED}✗ GitHub SSH connection failed${NC}"
        echo -e "${YELLOW}Output: $output${NC}"
        return 1
    fi
}

test_all_connections() {
    print_section "✅ CONNECTION TESTING"
    
    echo -e "${BLUE}Testing all configured connections...${NC}\n"
    
    if [ -f "$SSH_DIR/config" ]; then
        if grep -q "Host gitlab.com" "$SSH_DIR/config"; then
            echo -e "${CYAN}Testing GitLab SSH...${NC}"
            test_gitlab_connection
            echo ""
        fi
        
        if grep -q "Host github.com" "$SSH_DIR/config"; then
            echo -e "${CYAN}Testing GitHub SSH...${NC}"
            test_github_connection
            echo ""
        fi
    else
        echo -e "${YELLOW}⚠️  No SSH configuration found${NC}"
        echo -e "${BLUE}Please setup SSH keys first (Option 3)${NC}"
    fi
    
    if [ -f "$ENV_FILE" ]; then
        echo -e "${GREEN}✓ .env file exists${NC}"
    else
        echo -e "${YELLOW}⚠️  .env file not found${NC}"
    fi
    
    echo -e "\n${BLUE}Testing Git configuration...${NC}"
    if git config user.name > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Git user.name: $(git config user.name)${NC}"
    else
        echo -e "${YELLOW}⚠️  Git user.name not set${NC}"
    fi
    
    if git config user.email > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Git user.email: $(git config user.email)${NC}"
    else
        echo -e "${YELLOW}⚠️  Git user.email not set${NC}"
    fi
    
    read -p "Press Enter to continue..."
}

troubleshoot_issues() {
    print_section "🔍 TROUBLESHOOTING"
    
    echo -e "${BLUE}Select issue to troubleshoot:${NC}\n"
    echo -e "  ${GREEN}1.${NC} GitLab SSH connection issues"
    echo -e "  ${GREEN}2.${NC} GitHub SSH connection issues"
    echo -e "  ${GREEN}3.${NC} GitLab HTTPS/Token issues"
    echo -e "  ${GREEN}4.${NC} Git configuration issues"
    echo -e "  ${GREEN}5.${NC} View diagnostic report"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-5]: " trouble_choice
    
    case $trouble_choice in
        1) troubleshoot_gitlab ;;
        2) troubleshoot_github ;;
        3) troubleshoot_gitlab_token ;;
        4) troubleshoot_git_config ;;
        5) show_diagnostic_report ;;
        *) echo -e "${RED}✗ Invalid choice${NC}" ;;
    esac
    
    read -p "Press Enter to continue..."
}

troubleshoot_gitlab() {
    echo -e "\n${CYAN}--- GitLab Troubleshooting ---${NC}\n"
    
    echo -e "${BLUE}Checking SSH key...${NC}"
    if [ -f "$SSH_DIR/gitlab_osaka_oaks" ]; then
        echo -e "${GREEN}✓ SSH private key exists${NC}"
    else
        echo -e "${RED}✗ SSH private key not found${NC}"
        echo -e "${YELLOW}→ Run option 3 to generate SSH keys${NC}"
        return
    fi
    
    echo -e "\n${BLUE}Checking SSH config...${NC}"
    if grep -q "Host gitlab.com" "$SSH_DIR/config" 2>/dev/null; then
        echo -e "${GREEN}✓ GitLab SSH config exists${NC}"
        echo -e "${BLUE}Config:${NC}"
        grep -A 5 "Host gitlab.com" "$SSH_DIR/config"
    else
        echo -e "${RED}✗ GitLab SSH config not found${NC}"
        echo -e "${YELLOW}→ Run option 3 to setup SSH configuration${NC}"
        return
    fi
    
    echo -e "\n${BLUE}Testing SSH connection with verbose output...${NC}"
    ssh -vT git@gitlab.com 2>&1 | tail -20
    
    echo -e "\n${YELLOW}Common fixes:${NC}"
    echo -e "  1. Ensure you've added the public key to GitLab"
    echo -e "  2. Check if SSH key has correct permissions: chmod 600 ~/.ssh/gitlab_osaka_oaks"
    echo -e "  3. Ensure SSH agent is running: eval \$(ssh-agent -s)"
    echo -e "  4. Add key to agent: ssh-add ~/.ssh/gitlab_osaka_oaks"
    echo -e "  5. Check GitLab key permissions match your needs"
}

troubleshoot_github() {
    echo -e "\n${CYAN}--- GitHub Troubleshooting ---${NC}\n"
    
    echo -e "${BLUE}Checking SSH key...${NC}"
    if [ -f "$SSH_DIR/github_key" ]; then
        echo -e "${GREEN}✓ SSH private key exists${NC}"
    else
        echo -e "${RED}✗ SSH private key not found${NC}"
        echo -e "${YELLOW}→ Run option 3 to generate SSH keys${NC}"
        return
    fi
    
    echo -e "\n${BLUE}Checking SSH config...${NC}"
    if grep -q "Host github.com" "$SSH_DIR/config" 2>/dev/null; then
        echo -e "${GREEN}✓ GitHub SSH config exists${NC}"
        echo -e "${BLUE}Config:${NC}"
        grep -A 5 "Host github.com" "$SSH_DIR/config"
    else
        echo -e "${RED}✗ GitHub SSH config not found${NC}"
        echo -e "${YELLOW}→ Run option 3 to setup SSH configuration${NC}"
        return
    fi
    
    echo -e "\n${BLUE}Testing SSH connection with verbose output...${NC}"
    ssh -vT git@github.com 2>&1 | tail -20
    
    echo -e "\n${YELLOW}Common fixes:${NC}"
    echo -e "  1. Ensure you've added the public key to GitHub"
    echo -e "  2. Check if SSH key has correct permissions: chmod 600 ~/.ssh/github_key"
    echo -e "  3. Ensure SSH agent is running: eval \$(ssh-agent -s)"
    echo -e "  4. Add key to agent: ssh-add ~/.ssh/github_key"
}

troubleshoot_gitlab_token() {
    echo -e "\n${CYAN}--- GitLab Token Troubleshooting ---${NC}\n"
    
    source "$ENV_FILE" 2>/dev/null
    
    if [ -z "$GITLAB_TOKEN" ]; then
        echo -e "${RED}✗ GITLAB_TOKEN not found in .env${NC}"
        echo -e "${YELLOW}→ Run option 2 to configure .env file${NC}"
        return
    fi
    
    echo -e "${GREEN}✓ GITLAB_TOKEN found in .env${NC}"
    echo -e "${BLUE}Token prefix: ${GITLAB_TOKEN:0:10}...${NC}"
    
    echo -e "\n${YELLOW}Common GitLab token issues:${NC}"
    echo -e "  1. Token expired - generate new one at:"
    echo -e "     https://gitlab.com/-/user_settings/personal_access_tokens"
    echo -e "  2. Token requires 'Fine-grained' type with:"
    echo -e "     - Code: Download permission (read_repository)"
    echo -e "  3. Token format should be: glpat-..."
    echo -e "  4. Token permissions might not match project requirements"
    
    echo -e "\n${BLUE}To create proper token:${NC}"
    echo -e "  1. Go to GitLab → Settings → Access Tokens"
    echo -e "  2. Create 'Fine-grained personal access token'"
    echo -e "  3. Select project: osaka-oaks-team/osaka-oaks-platform"
    echo -e "  4. Add permission: Code: Download"
    echo -e "  5. Copy token and update .env file"
}

troubleshoot_git_config() {
    echo -e "\n${CYAN}--- Git Configuration Troubleshooting ---${NC}\n"
    
    echo -e "${BLUE}Current Git configuration:${NC}\n"
    git config --list --show-origin | grep -E "(user\.|credential\.)" || echo "No user config found"
    
    echo -e "\n${YELLOW}Recommended configuration:${NC}"
    
    if ! git config user.name > /dev/null 2>&1; then
        echo -e "${RED}✗ user.name not set${NC}"
        if confirm_action "Set user.name now?"; then
            local name=$(prompt_user "Enter your name" "name" false)
            git config --global user.name "$name"
            echo -e "${GREEN}✓ user.name set${NC}"
        fi
    else
        echo -e "${GREEN}✓ user.name: $(git config user.name)${NC}"
    fi
    
    if ! git config user.email > /dev/null 2>&1; then
        echo -e "${RED}✗ user.email not set${NC}"
        if confirm_action "Set user.email now?"; then
            local email=$(prompt_user "Enter your email" "email" false)
            git config --global user.email "$email"
            echo -e "${GREEN}✓ user.email set${NC}"
        fi
    else
        echo -e "${GREEN}✓ user.email: $(git config user.email)${NC}"
    fi
}

show_diagnostic_report() {
    print_section "📊 DIAGNOSTIC REPORT"
    
    echo -e "${CYAN}=== System Information ===${NC}"
    echo -e "  OS: $(uname -s)"
    echo -e "  Shell: $SHELL"
    echo -e "  Git version: $(git --version)"
    
    echo -e "\n${CYAN}=== File Status ===${NC}"
    echo -e "  .env exists: $([ -f "$ENV_FILE" ] && echo '✓ Yes' || echo '✗ No')"
    echo -e "  .gitignore exists: $([ -f "$SCRIPT_DIR/.gitignore" ] && echo '✓ Yes' || echo '✗ No')"
    echo -e "  SSH config exists: $([ -f "$SSH_DIR/config" ] && echo '✓ Yes' || echo '✗ No')"
    
    echo -e "\n${CYAN}=== SSH Keys ===${NC}"
    if [ -f "$SSH_DIR/gitlab_osaka_oaks" ]; then
        echo -e "  GitLab key: ✓ $(ls -lh $SSH_DIR/gitlab_osaka_oaks | awk '{print $1, $9}')"
    else
        echo -e "  GitLab key: ✗ Not found"
    fi
    
    if [ -f "$SSH_DIR/github_key" ]; then
        echo -e "  GitHub key: ✓ $(ls -lh $SSH_DIR/github_key | awk '{print $1, $9}')"
    else
        echo -e "  GitHub key: ✗ Not found"
    fi
    
    echo -e "\n${CYAN}=== Git Configuration ===${NC}"
    git config --list --show-origin | grep -E "(user\.|credential\.)" || echo "  No user config"
    
    echo -e "\n${CYAN}=== Recent Log Entries ===${NC}"
    if [ -f "$LOG_FILE" ]; then
        tail -10 "$LOG_FILE"
    else
        echo "  No log file"
    fi
    
    echo -e "\n${CYAN}=== Cloned Repositories ===${NC}"
    find "$SCRIPT_DIR" -maxdepth 1 -type d -name ".git" -exec dirname {} \; 2>/dev/null || echo "  None"
}

view_configuration() {
    print_section "📊 CURRENT CONFIGURATION"
    
    echo -e "${CYAN}=== Environment File ===${NC}"
    if [ -f "$ENV_FILE" ]; then
        echo -e "${GREEN}✓ Location: $ENV_FILE${NC}"
        echo -e "${BLUE}Variables (values hidden for security):${NC}"
        grep -v '^#' "$ENV_FILE" | grep -v '^$' | cut -d'=' -f1 | sed 's/^/  /'
    else
        echo -e "${RED}✗ .env file not found${NC}"
    fi
    
    echo -e "\n${CYAN}=== SSH Configuration ===${NC}"
    if [ -f "$SSH_DIR/config" ]; then
        echo -e "${GREEN}✓ SSH config exists${NC}"
        if grep -q "Host gitlab.com" "$SSH_DIR/config"; then
            echo -e "  ✓ GitLab configured"
        fi
        if grep -q "Host github.com" "$SSH_DIR/config"; then
            echo -e "  ✓ GitHub configured"
        fi
    else
        echo -e "${RED}✗ SSH config not found${NC}"
    fi
    
    echo -e "\n${CYAN}=== SSH Keys ===${NC}"
    for key in "$SSH_DIR/gitlab_osaka_oaks" "$SSH_DIR/github_key"; do
        if [ -f "$key" ]; then
            echo -e "${GREEN}✓ $(basename $key)${NC}"
            echo -e "  Fingerprint: $(ssh-keygen -lf $key | awk '{print $2}')"
        fi
    done
    
    echo -e "\n${CYAN}=== Git Global Config ===${NC}"
    if git config user.name > /dev/null 2>&1; then
        echo -e "  Name: $(git config user.name)"
    fi
    if git config user.email > /dev/null 2>&1; then
        echo -e "  Email: $(git config user.email)"
    fi
    
    read -p "Press Enter to continue..."
}

clean_reset() {
    print_section "🗑️  CLEAN UP & RESET"
    
    echo -e "${RED}WARNING: This will remove configuration files!${NC}\n"
    echo -e "${YELLOW}Select what to clean:${NC}\n"
    echo -e "  ${GREEN}1.${NC} Remove .env file only"
    echo -e "  ${GREEN}2.${NC} Remove SSH keys only"
    echo -e "  ${GREEN}3.${NC} Remove all configuration"
    echo -e "  ${GREEN}4.${NC} Cancel"
    echo ""
    
    read -p "  ${BLUE}→${NC} Enter choice [1-4]: " clean_choice
    
    case $clean_choice in
        1)
            if confirm_action "Remove .env file?"; then
                rm -f "$ENV_FILE" "$ENV_FILE.backup"*
                echo -e "${GREEN}✓ .env files removed${NC}"
            fi
            ;;
        2)
            if confirm_action "Remove SSH keys?"; then
                rm -f "$SSH_DIR/gitlab_osaka_oaks"* "$SSH_DIR/github_key"*
                sed -i.bak '/# GitLab Configuration/,/^$/d; /# GitHub Configuration/,/^$/d' "$SSH_DIR/config" 2>/dev/null
                echo -e "${GREEN}✓ SSH keys removed${NC}"
            fi
            ;;
        3)
            if confirm_action "Remove ALL configuration? This cannot be undone!"; then
                rm -f "$ENV_FILE" "$ENV_FILE.backup"*
                rm -f "$SSH_DIR/gitlab_osaka_oaks"* "$SSH_DIR/github_key"*
                sed -i.bak '/# GitLab Configuration/,/^$/d; /# GitHub Configuration/,/^$/d' "$SSH_DIR/config" 2>/dev/null
                rm -f "$LOG_FILE"
                echo -e "${GREEN}✓ All configuration removed${NC}"
            fi
            ;;
        4)
            echo -e "${BLUE}Cancelled${NC}"
            ;;
        *)
            echo -e "${RED}✗ Invalid choice${NC}"
            ;;
    esac
    
    read -p "Press Enter to continue..."
}

complete_setup() {
    print_section "🔧 COMPLETE SETUP WIZARD"
    
    echo -e "${BLUE}This will guide you through the entire setup process.${NC}\n"
    
    if ! confirm_action "Start complete setup?"; then
        return
    fi
    
    configure_env_file
    
    echo -e "\n${BLUE}═══════════════════════════════════════${NC}"
    setup_ssh_keys
    
    echo -e "\n${BLUE}═══════════════════════════════════════${NC}"
    test_all_connections
    
    echo -e "\n${BLUE}═══════════════════════════════════════${NC}"
    if confirm_action "Do you want to clone a repository now?"; then
        clone_repository
    fi
    
    print_section "🎉 SETUP COMPLETE!"
    echo -e "${GREEN}Your development environment is ready!${NC}\n"
    echo -e "${BLUE}Next steps:${NC}"
    echo -e "  1. Verify connections with option 6"
    echo -e "  2. Clone repositories with option 4"
    echo -e "  3. Start developing!"
    
    log_message "Complete setup finished successfully"
    read -p "Press Enter to return to main menu..."
}

main() {
    touch "$LOG_FILE"
    log_message "Script started"
    
    while true; do
        show_main_menu
        read -p "  ${BLUE}→${NC} Enter your choice [1-9]: " choice
        
        case $choice in
            1) complete_setup ;;
            2) configure_env_file ;;
            3) setup_ssh_keys ;;
            4) clone_repository ;;
            5) troubleshoot_issues ;;
            6) test_all_connections ;;
            7) view_configuration ;;
            8) clean_reset ;;
            9)
                print_header
                echo -e "${GREEN}Thank you for using the setup wizard!${NC}"
                echo -e "${BLUE}Happy coding! 🚀${NC}\n"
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
