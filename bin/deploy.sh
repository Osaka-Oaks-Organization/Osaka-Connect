#!/bin/bash

#============================================================================
# Interactive Deployment Script
# For: osaka-oaks-platform monorepo
# Apps: ledgerlens, nihongo
# Platforms: Vercel, Firebase
#============================================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LEDGERLENS_PATH="platform/apps/ledgerlens"
NIHONGO_PATH="platform/apps/nihongo"
LOG_FILE="$PROJECT_ROOT/deployment.log"

#============================================================================
# Helper Functions
#============================================================================

log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

warn() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

# Yes/No prompt function
ask_yes_no() {
    local prompt="$1"
    local default="${2:-n}"
    local response
    
    if [ "$default" = "y" ]; then
        prompt="$prompt [Y/n]"
    else
        prompt="$prompt [y/N]"
    fi
    
    while true; do
        read -p "$prompt " response
        response=${response:-$default}
        case "$response" in
            [Yy]* ) return 0;;
            [Nn]* ) return 1;;
            * ) echo "Please answer yes or no.";;
        esac
    done
}

# Select from options
select_option() {
    local prompt="$1"
    shift
    local options=("$@")
    
    echo "$prompt"
    for i in "${!options[@]}"; do
        echo "  $((i+1))) ${options[$i]}"
    done
    
    while true; do
        read -p "Select (1-${#options[@]}): " selection
        if [[ "$selection" =~ ^[0-9]+$ ]] && [ "$selection" -ge 1 ] && [ "$selection" -le "${#options[@]}" ]; then
            return $((selection-1))
        fi
        echo "Invalid selection. Please try again."
    done
}

#============================================================================
# Pre-flight Checks
#============================================================================

check_tools() {
    log "Checking required tools..."
    
    local missing_tools=()
    
    command -v git >/dev/null 2>&1 || missing_tools+=("git")
    command -v node >/dev/null 2>&1 || missing_tools+=("node")
    command -v pnpm >/dev/null 2>&1 || missing_tools+=("pnpm")
    
    if [ ${#missing_tools[@]} -ne 0 ]; then
        error "Missing required tools: ${missing_tools[*]}"
        exit 1
    fi
    
    log "✅ All required tools installed"
}

check_git_status() {
    log "Checking Git status..."
    
    cd "$PROJECT_ROOT"
    
    # Check if we're in a git repository
    if ! git rev-parse --git-dir > /dev/null 2>&1; then
        error "Not in a git repository"
        exit 1
    fi
    
    # Check current branch
    local current_branch=$(git branch --show-current)
    info "Current branch: $current_branch"
    
    # Check for uncommitted changes
    if ! git diff-index --quiet HEAD --; then
        warn "You have uncommitted changes"
        if ask_yes_no "Do you want to see the changes?"; then
            git status --short
        fi
        
        if ask_yes_no "Commit changes before deploying?"; then
            read -p "Commit message: " commit_msg
            git add -A
            git commit -m "$commit_msg"
            log "✅ Changes committed"
        elif ask_yes_no "Stash changes and continue?"; then
            git stash push -m "Auto-stash before deployment $(date)"
            log "✅ Changes stashed"
        else
            error "Deployment cancelled due to uncommitted changes"
            exit 1
        fi
    fi
    
    # Check if branch is up to date
    git fetch --all --quiet
    local behind=$(git rev-list HEAD..@{u} --count 2>/dev/null || echo "0")
    local ahead=$(git rev-list @{u}..HEAD --count 2>/dev/null || echo "0")
    
    if [ "$behind" -gt 0 ]; then
        warn "Your branch is $behind commit(s) behind remote"
        if ask_yes_no "Pull latest changes?"; then
            git pull --rebase
            log "✅ Pulled latest changes"
        fi
    fi
    
    if [ "$ahead" -gt 0 ]; then
        info "Your branch is $ahead commit(s) ahead of remote"
        if ask_yes_no "Push commits now?"; then
            select_option "Which remote?" "github" "origin" "both"
            local remote_choice=$?
            
            case $remote_choice in
                0) git push github "$current_branch" ;;
                1) git push origin "$current_branch" ;;
                2) git push github "$current_branch" && git push origin "$current_branch" ;;
            esac
            log "✅ Pushed commits"
        fi
    fi
    
    log "✅ Git status OK"
}

check_app_config() {
    local app_path="$1"
    local app_name="$2"
    
    log "Checking $app_name configuration..."
    
    cd "$PROJECT_ROOT/$app_path"
    
    # Check for required files
    local required_files=("package.json" "tsconfig.json")
    local missing_files=()
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            missing_files+=("$file")
        fi
    done
    
    if [ ${#missing_files[@]} -ne 0 ]; then
        error "$app_name missing files: ${missing_files[*]}"
        return 1
    fi
    
    # Check if package.json has Next.js
    if ! grep -q '"next"' package.json; then
        warn "$app_name: Next.js not found in dependencies"
        return 1
    fi
    
    log "✅ $app_name configuration OK"
    return 0
}

#============================================================================
# Build Functions
#============================================================================

build_app() {
    local app_path="$1"
    local app_name="$2"
    
    log "Building $app_name..."
    
    cd "$PROJECT_ROOT"
    
    # Clean previous build
    if ask_yes_no "Clean previous build?" "y"; then
        info "Cleaning $app_path/.next"
        rm -rf "$app_path/.next"
        rm -rf "$app_path/node_modules"
    fi
    
    # Install dependencies
    log "Installing dependencies..."
    if ! pnpm install; then
        error "Failed to install dependencies"
        return 1
    fi
    
    # Run build
    log "Building $app_name..."
    if ! pnpm --filter "@platform/$app_name" build; then
        error "Build failed for $app_name"
        return 1
    fi
    
    log "✅ $app_name built successfully"
    return 0
}

#============================================================================
# Deployment Functions
#============================================================================

deploy_to_vercel() {
    local app_path="$1"
    local app_name="$2"
    local environment="$3"  # production or preview
    
    log "Deploying $app_name to Vercel ($environment)..."
    
    # Check if vercel CLI is installed
    if ! command -v vercel >/dev/null 2>&1; then
        error "Vercel CLI not installed"
        info "Install: npm i -g vercel"
        return 1
    fi
    
    cd "$PROJECT_ROOT/$app_path"
    
    # Check if project is linked
    if [ ! -d ".vercel" ]; then
        warn "Project not linked to Vercel"
        if ask_yes_no "Link now?"; then
            vercel link
        else
            return 1
        fi
    fi
    
    # Deploy
    local deploy_cmd="vercel"
    if [ "$environment" = "production" ]; then
        deploy_cmd="vercel --prod"
    fi
    
    log "Running: $deploy_cmd"
    if $deploy_cmd; then
        log "✅ Deployed $app_name to Vercel"
        
        # Get deployment URL
        local deployment_url=$(vercel ls --limit 1 | tail -n 1 | awk '{print $3}')
        info "Deployment URL: https://$deployment_url"
        
        # Verify deployment
        if ask_yes_no "Open deployment in browser?"; then
            open "https://$deployment_url"
        fi
        
        return 0
    else
        error "Vercel deployment failed"
        return 1
    fi
}

deploy_to_firebase() {
    local app_path="$1"
    local app_name="$2"
    
    log "Deploying $app_name to Firebase..."
    
    # Check if firebase CLI is installed
    if ! command -v firebase >/dev/null 2>&1; then
        error "Firebase CLI not installed"
        info "Install: npm i -g firebase-tools"
        return 1
    fi
    
    cd "$PROJECT_ROOT/$app_path"
    
    # Check if firebase.json exists
    if [ ! -f "firebase.json" ]; then
        error "firebase.json not found"
        return 1
    fi
    
    # Check if logged in
    if ! firebase projects:list >/dev/null 2>&1; then
        warn "Not logged in to Firebase"
        if ask_yes_no "Login now?"; then
            firebase login
        else
            return 1
        fi
    fi
    
    # Select what to deploy
    select_option "What to deploy?" "Hosting only" "Functions only" "Everything"
    local deploy_choice=$?
    
    local deploy_target=""
    case $deploy_choice in
        0) deploy_target="--only hosting" ;;
        1) deploy_target="--only functions" ;;
        2) deploy_target="" ;;
    esac
    
    # Deploy
    log "Running: firebase deploy $deploy_target"
    if firebase deploy $deploy_target; then
        log "✅ Deployed $app_name to Firebase"
        
        # Get hosting URL
        local project_id=$(grep "default" .firebaserc | awk -F'"' '{print $4}')
        if [ -n "$project_id" ]; then
            info "Hosting URL: https://$project_id.web.app"
            
            if ask_yes_no "Open deployment in browser?"; then
                open "https://$project_id.web.app"
            fi
        fi
        
        return 0
    else
        error "Firebase deployment failed"
        return 1
    fi
}

#============================================================================
# Verification Functions
#============================================================================

verify_deployment() {
    local url="$1"
    local app_name="$2"
    
    log "Verifying $app_name deployment..."
    
    # Check if URL is accessible
    local status_code=$(curl -s -o /dev/null -w "%{http_code}" "$url" || echo "000")
    
    if [ "$status_code" = "200" ]; then
        log "✅ $app_name is accessible (HTTP 200)"
        return 0
    else
        error "$app_name returned HTTP $status_code"
        return 1
    fi
}

#============================================================================
# Rollback Functions
#============================================================================

rollback_vercel() {
    local app_path="$1"
    local app_name="$2"
    
    warn "Rolling back $app_name on Vercel..."
    
    cd "$PROJECT_ROOT/$app_path"
    
    # List recent deployments
    log "Recent deployments:"
    vercel ls --limit 5
    
    # Get previous deployment
    local previous_url=$(vercel ls --limit 2 | tail -n 1 | awk '{print $3}')
    
    if [ -z "$previous_url" ]; then
        error "No previous deployment found"
        return 1
    fi
    
    info "Previous deployment: $previous_url"
    
    if ask_yes_no "Promote this deployment to production?"; then
        if vercel promote "$previous_url" --yes; then
            log "✅ Rolled back to $previous_url"
            return 0
        else
            error "Rollback failed"
            return 1
        fi
    fi
    
    return 1
}

#============================================================================
# Main Deployment Flow
#============================================================================

main() {
    clear
    echo "═══════════════════════════════════════════════════════"
    echo "  Interactive Deployment Script"
    echo "  osaka-oaks-platform"
    echo "═══════════════════════════════════════════════════════"
    echo ""
    
    # Initialize log
    echo "Deployment started: $(date)" > "$LOG_FILE"
    
    # Pre-flight checks
    check_tools
    check_git_status
    
    # Select app to deploy
    select_option "Which app to deploy?" "LedgerLens" "Nihongo" "Both"
    local app_choice=$?
    
    local apps_to_deploy=()
    case $app_choice in
        0) apps_to_deploy=("ledgerlens") ;;
        1) apps_to_deploy=("nihongo") ;;
        2) apps_to_deploy=("ledgerlens" "nihongo") ;;
    esac
    
    # Select platform
    select_option "Where to deploy?" "Vercel" "Firebase" "Both"
    local platform_choice=$?
    
    # Select environment (if Vercel)
    local environment="preview"
    if [ $platform_choice -eq 0 ] || [ $platform_choice -eq 2 ]; then
        if ask_yes_no "Deploy to PRODUCTION?" "n"; then
            environment="production"
            warn "⚠️  PRODUCTION DEPLOYMENT ⚠️"
            if ! ask_yes_no "Are you absolutely sure?"; then
                error "Deployment cancelled"
                exit 1
            fi
        fi
    fi
    
    # Summary
    echo ""
    echo "═══════════════════════════════════════════════════════"
    echo "  Deployment Summary"
    echo "═══════════════════════════════════════════════════════"
    echo "Apps:        ${apps_to_deploy[*]}"
    echo "Platform:    $([ $platform_choice -eq 0 ] && echo "Vercel" || [ $platform_choice -eq 1 ] && echo "Firebase" || echo "Both")"
    echo "Environment: $environment"
    echo "═══════════════════════════════════════════════════════"
    echo ""
    
    if ! ask_yes_no "Proceed with deployment?" "y"; then
        log "Deployment cancelled by user"
        exit 0
    fi
    
    # Deploy each app
    local deployment_failed=false
    local failed_deployments=()
    
    for app in "${apps_to_deploy[@]}"; do
        local app_path=""
        local app_display=""
        
        case $app in
            ledgerlens)
                app_path="$LEDGERLENS_PATH"
                app_display="LedgerLens"
                ;;
            nihongo)
                app_path="$NIHONGO_PATH"
                app_display="Nihongo"
                ;;
        esac
        
        echo ""
        log "=========================================="
        log "Deploying $app_display"
        log "=========================================="
        
        # Check app configuration
        if ! check_app_config "$app_path" "$app_display"; then
            error "$app_display configuration check failed"
            failed_deployments+=("$app_display-config")
            deployment_failed=true
            continue
        fi
        
        # Build app
        if ! build_app "$app_path" "$app"; then
            error "$app_display build failed"
            failed_deployments+=("$app_display-build")
            deployment_failed=true
            
            if ask_yes_no "Continue with other apps?"; then
                continue
            else
                break
            fi
        fi
        
        # Deploy to platforms
        if [ $platform_choice -eq 0 ] || [ $platform_choice -eq 2 ]; then
            # Vercel
            if ! deploy_to_vercel "$app_path" "$app" "$environment"; then
                error "$app_display Vercel deployment failed"
                failed_deployments+=("$app_display-vercel")
                deployment_failed=true
                
                if ask_yes_no "Rollback Vercel deployment?"; then
                    rollback_vercel "$app_path" "$app_display"
                fi
                
                if ! ask_yes_no "Continue with other deployments?"; then
                    break
                fi
            fi
        fi
        
        if [ $platform_choice -eq 1 ] || [ $platform_choice -eq 2 ]; then
            # Firebase
            if ! deploy_to_firebase "$app_path" "$app"; then
                error "$app_display Firebase deployment failed"
                failed_deployments+=("$app_display-firebase")
                deployment_failed=true
                
                if ! ask_yes_no "Continue with other deployments?"; then
                    break
                fi
            fi
        fi
    done
    
    # Final summary
    echo ""
    echo "═══════════════════════════════════════════════════════"
    echo "  Deployment Complete"
    echo "═══════════════════════════════════════════════════════"
    
    if [ "$deployment_failed" = true ]; then
        error "Some deployments failed:"
        for failed in "${failed_deployments[@]}"; do
            echo "  ❌ $failed"
        done
        echo ""
        error "Check logs: $LOG_FILE"
        exit 1
    else
        log "✅ All deployments successful!"
        
        if ask_yes_no "View deployment log?"; then
            cat "$LOG_FILE"
        fi
        
        exit 0
    fi
}

# Run main function
main "$@"
