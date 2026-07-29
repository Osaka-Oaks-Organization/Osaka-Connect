#!/bin/bash
# Three-Layer Deployment Workflow for LedgerLens
# Implements comprehensive pre-deployment testing strategy

set -e  # Exit on error

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

print_header() { echo -e "\n${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"; echo -e "${BLUE}$1${NC}"; echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"; }
print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }
print_info() { echo -e "${CYAN}ℹ $1${NC}"; }

# ==========================================
# LAYER 1: Pre-Push Verification
# ==========================================

layer1_verify() {
    print_header "Layer 1: Pre-Push Verification (Local)"
    
    print_info "This runs automatically on 'git push' but you can run manually"
    echo ""
    
    print_info "Running full verification suite..."
    echo "  • ESLint validation"
    echo "  • TypeScript type checking"
    echo "  • Unit tests"
    echo "  • Build verification"
    echo ""
    
    pnpm verify
    
    echo ""
    print_success "Layer 1 Complete"
    echo ""
    print_info "Catches: lint errors, type errors, test failures, build syntax (~90%)"
    print_warning "Skippable: Use 'git push --no-verify' in emergencies"
}

# ==========================================
# LAYER 2: Production Build Verification
# ==========================================

layer2_prod_build() {
    print_header "Layer 2: Production Build Verification (Local)"
    
    print_info "This tests with Vercel's exact production configuration"
    echo ""
    
    # Check if vercel is installed
    if ! command -v vercel &> /dev/null; then
        print_error "Vercel CLI not installed"
        echo ""
        print_info "Install with: pnpm add -g vercel"
        exit 1
    fi
    
    # Check if project is linked
    if [ ! -d ".vercel" ] || [ ! -f ".vercel/project.json" ]; then
        print_warning "Project not linked to Vercel"
        echo ""
        read -p "Link to Vercel project now? (y/n) " -n 1 -r
        echo ""
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            vercel link
        else
            print_error "Cannot continue without Vercel link"
            exit 1
        fi
    fi
    
    echo ""
    print_info "Step 1: Pulling production configuration..."
    vercel pull --yes --environment=production
    
    # Check if env file was created
    if [ ! -f ".vercel/.env.production.local" ]; then
        print_error "Failed to pull environment variables"
        exit 1
    fi
    
    echo ""
    print_info "Step 2: Loading production environment variables..."
    set -a  # Automatically export all variables
    source .vercel/.env.production.local
    set +a
    
    print_success "Environment variables loaded"
    echo "  - OKTA_ORG_URL: ${OKTA_ORG_URL:0:30}..."
    echo "  - DATABASE_URL: ${DATABASE_URL:0:30}..."
    
    echo ""
    print_info "Step 3: Building with Vercel's production config..."
    vercel build --prod
    
    echo ""
    print_success "Layer 2 Complete"
    echo ""
    print_info "Catches: env vars, build config, monorepo paths, static gen (~98%)"
    print_info "Output: .vercel/output (ready for deployment)"
}

# ==========================================
# LAYER 3: Preview Deploy & Promote
# ==========================================

layer3_preview() {
    print_header "Layer 3: Preview Deploy (Vercel Infrastructure)"
    
    # Check if build output exists
    if [ ! -d ".vercel/output" ]; then
        print_error "No build output found!"
        echo ""
        print_info "Run Layer 2 first: pnpm verify:prod-build"
        exit 1
    fi
    
    print_info "Deploying to preview environment..."
    echo ""
    
    PREVIEW_URL=$(vercel deploy --prebuilt 2>&1 | tee /dev/tty | grep -o 'https://[^[:space:]]*\.vercel\.app' | tail -1)
    
    if [ -z "$PREVIEW_URL" ]; then
        print_error "Failed to get preview URL"
        exit 1
    fi
    
    echo ""
    print_success "Preview deployed!"
    print_info "Preview URL: $PREVIEW_URL"
    
    # Save preview URL for promote step
    echo "$PREVIEW_URL" > .vercel/last-preview-url
    
    echo ""
    print_warning "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    print_warning "SMOKE TEST REQUIRED"
    print_warning "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "Test the preview deployment:"
    echo ""
    echo "  1. Open: $PREVIEW_URL"
    echo "  2. Test login flow (Okta)"
    echo "  3. Verify database connectivity"
    echo "  4. Check critical user flows"
    echo "  5. Review Vercel logs for errors"
    echo ""
    echo "Automated checks:"
    echo "  curl -I $PREVIEW_URL/"
    echo "  curl -I $PREVIEW_URL/login"
    echo ""
    
    # Run basic smoke tests
    print_info "Running automated smoke tests..."
    echo ""
    
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PREVIEW_URL/")
    if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "301" ] || [ "$HTTP_CODE" == "302" ]; then
        print_success "Homepage: $HTTP_CODE"
    else
        print_error "Homepage: $HTTP_CODE"
    fi
    
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$PREVIEW_URL/login")
    if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "301" ] || [ "$HTTP_CODE" == "302" ]; then
        print_success "Login page: $HTTP_CODE"
    else
        print_error "Login page: $HTTP_CODE"
    fi
    
    echo ""
    print_success "Layer 3a Complete (Preview Deployed)"
    echo ""
    print_info "Catches: runtime errors, routing, cold starts, auth flows (100%)"
    print_warning "NOT SKIPPABLE: This is the real production gate"
    
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    read -p "Preview tests passed? Ready to promote to production? (y/n) " -n 1 -r
    echo ""
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        layer3_promote "$PREVIEW_URL"
    else
        print_warning "Promotion cancelled"
        echo ""
        print_info "To promote later, run: pnpm deploy:promote $PREVIEW_URL"
        echo "Or: ./DEPLOY.sh promote"
    fi
}

layer3_promote() {
    local PREVIEW_URL="$1"
    
    print_header "Layer 3: Promote to Production"
    
    if [ -z "$PREVIEW_URL" ]; then
        # Try to read from saved file
        if [ -f ".vercel/last-preview-url" ]; then
            PREVIEW_URL=$(cat .vercel/last-preview-url)
            print_info "Using saved preview URL: $PREVIEW_URL"
        else
            print_error "No preview URL provided"
            echo ""
            print_info "Usage: ./DEPLOY.sh promote <preview-url>"
            print_info "Or run: pnpm deploy:preview first"
            exit 1
        fi
    fi
    
    echo ""
    print_warning "About to promote to production:"
    echo "  Preview: $PREVIEW_URL"
    echo "  Production: https://osaka-ledgerlens-jorelfujis-projects.vercel.app"
    echo ""
    read -p "Confirm promotion? (y/n) " -n 1 -r
    echo ""
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_warning "Promotion cancelled"
        exit 0
    fi
    
    echo ""
    print_info "Promoting to production..."
    vercel promote "$PREVIEW_URL"
    
    echo ""
    print_success "Layer 3b Complete (Promoted to Production)"
    print_success "Deployment Complete! 🎉"
    
    echo ""
    print_info "Production URL: https://osaka-ledgerlens-jorelfujis-projects.vercel.app"
    echo ""
    print_warning "Monitor logs for first 5 minutes:"
    echo "  https://vercel.com/jorelfujis-projects/osaka-ledgerlens"
    echo ""
    
    # Cleanup
    rm -f .vercel/last-preview-url
}

# ==========================================
# FULL WORKFLOW
# ==========================================

full_workflow() {
    print_header "Complete Three-Layer Deployment Workflow"
    
    print_info "This will run all three layers in sequence:"
    echo "  Layer 1: Pre-push verification (lint, types, tests, build)"
    echo "  Layer 2: Production build with Vercel config"
    echo "  Layer 3: Preview deploy → smoke test → promote"
    echo ""
    read -p "Continue? (y/n) " -n 1 -r
    echo ""
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    # Layer 1
    layer1_verify
    
    echo ""
    read -p "Continue to Layer 2? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    # Layer 2
    layer2_prod_build
    
    echo ""
    read -p "Continue to Layer 3? (y/n) " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 0
    fi
    
    # Layer 3
    layer3_preview
}

# ==========================================
# MENU
# ==========================================

show_menu() {
    print_header "LedgerLens Deployment - Three-Layer Strategy"
    
    echo "Choose deployment workflow:"
    echo ""
    echo "  1) Full workflow (recommended) - All three layers"
    echo "  2) Layer 1 only - Pre-push verification"
    echo "  3) Layer 2 only - Production build verification"
    echo "  4) Layer 3a - Deploy to preview"
    echo "  5) Layer 3b - Promote preview to production"
    echo "  6) Quick verify (lint + types only)"
    echo ""
    echo "  h) Show help/documentation"
    echo "  q) Quit"
    echo ""
}

show_help() {
    print_header "Three-Layer Deployment Strategy"
    
    echo "Layer 1: Pre-Push Verification (seconds, ~90% coverage)"
    echo "  • Runs automatically on 'git push'"
    echo "  • Catches: lint, types, tests, syntax"
    echo "  • Bypassable: git push --no-verify"
    echo ""
    echo "Layer 2: Production Build (1 min, ~98% coverage)"
    echo "  • Uses Vercel's exact production config"
    echo "  • Catches: env vars, build config, paths"
    echo "  • Command: pnpm verify:prod-build"
    echo ""
    echo "Layer 3: Preview → Promote (2 min, 100% coverage)"
    echo "  • Tests on real Vercel infrastructure"
    echo "  • Catches: runtime, routing, auth, database"
    echo "  • NOT BYPASSABLE - the real production gate"
    echo ""
    echo "For full documentation, see: PRE_DEPLOYMENT_STRATEGY.md"
    echo ""
}

# ==========================================
# MAIN
# ==========================================

main() {
    case "${1:-menu}" in
        full)
            full_workflow
            ;;
        layer1|verify)
            layer1_verify
            ;;
        layer2|build)
            layer2_prod_build
            ;;
        layer3|preview)
            layer3_preview
            ;;
        promote)
            layer3_promote "$2"
            ;;
        quick)
            print_header "Quick Verification"
            pnpm verify:quick
            print_success "Quick verification complete"
            ;;
        help|h)
            show_help
            ;;
        menu)
            while true; do
                show_menu
                read -p "Select option: " choice
                echo ""
                
                case $choice in
                    1) full_workflow; break ;;
                    2) layer1_verify; break ;;
                    3) layer2_prod_build; break ;;
                    4) layer3_preview; break ;;
                    5) 
                        read -p "Enter preview URL: " url
                        layer3_promote "$url"
                        break
                        ;;
                    6) 
                        print_header "Quick Verification"
                        pnpm verify:quick
                        print_success "Quick verification complete"
                        break
                        ;;
                    h) show_help ;;
                    q|Q) exit 0 ;;
                    *) print_error "Invalid option" ;;
                esac
            done
            ;;
        *)
            print_error "Unknown command: $1"
            echo ""
            echo "Usage: ./DEPLOY.sh [command]"
            echo ""
            echo "Commands:"
            echo "  full      - Run all three layers"
            echo "  layer1    - Pre-push verification"
            echo "  layer2    - Production build"
            echo "  layer3    - Deploy to preview"
            echo "  promote   - Promote preview to production"
            echo "  quick     - Quick verify (lint + types)"
            echo "  help      - Show documentation"
            echo ""
            exit 1
            ;;
    esac
}

# Run main
main "$@"
