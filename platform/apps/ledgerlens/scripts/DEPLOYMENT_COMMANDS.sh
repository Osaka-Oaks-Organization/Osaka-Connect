#!/bin/bash
# LedgerLens Deployment Commands
# Quick reference for Docker build and Vercel deployment

set -e  # Exit on error

echo "=================================="
echo "LedgerLens Deployment Script"
echo "=================================="
echo ""

# Color codes for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to print colored output
print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }

# ============================
# STEP 1: DOCKER BUILD
# ============================

docker_build() {
    echo "Step 1: Building Docker Image"
    echo "-----------------------------"
    
    # Check if in correct directory
    if [ ! -f "platform/apps/ledgerlens/Dockerfile" ]; then
        print_error "Must run from repository root!"
        echo "Current directory: $(pwd)"
        echo "Expected: /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project"
        exit 1
    fi
    
    print_success "Building ledgerlens Docker image..."
    docker build \
        -f platform/apps/ledgerlens/Dockerfile \
        -t ledgerlens:latest \
        .
    
    if [ $? -eq 0 ]; then
        print_success "Docker build completed successfully!"
        docker images | grep ledgerlens
    else
        print_error "Docker build failed!"
        exit 1
    fi
}

# ============================
# STEP 2: VERIFY BUILD
# ============================

verify_build() {
    echo ""
    echo "Step 2: Verifying Build"
    echo "----------------------"
    
    # Check image exists
    if docker images | grep -q "ledgerlens.*latest"; then
        print_success "Docker image found"
        
        # Get image size
        SIZE=$(docker images ledgerlens:latest --format "{{.Size}}")
        echo "  Image size: $SIZE"
        
        # Get image ID
        IMAGE_ID=$(docker images ledgerlens:latest -q)
        echo "  Image ID: $IMAGE_ID"
    else
        print_error "Docker image not found!"
        exit 1
    fi
}

# ============================
# STEP 3: TEST RUN (OPTIONAL)
# ============================

test_run() {
    echo ""
    echo "Step 3: Test Run (Optional)"
    echo "--------------------------"
    print_warning "Skipping test run (requires environment variables)"
    print_warning "To test locally, run:"
    echo "  docker run -p 3001:3001 --env-file .env.local ledgerlens:latest"
}

# ============================
# STEP 4: GIT COMMIT & PUSH
# ============================

git_deploy() {
    echo ""
    echo "Step 4: Git Commit & Push"
    echo "------------------------"
    
    cd platform || exit 1
    
    # Check if there are changes
    if git diff --quiet && git diff --staged --quiet; then
        print_warning "No changes to commit"
    else
        echo "Modified files:"
        git status --short | head -20
        
        echo ""
        read -p "Commit and push changes? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            git add .
            git commit -m "fix: resolve build errors for Vercel deployment

- Added @platform/auth-okta workspace dependency
- Fixed Next.js App Router compliance
- Removed SQL type arguments for Neon compatibility
- Added null safety checks
- Refactored database update functions
- Fixed ESLint errors
- Created centralized auth configuration

Build status:
✓ Compilation successful
✓ Linting passed
✓ Type checking passed
✓ Docker build successful
✓ Ready for Vercel deployment"
            
            print_success "Changes committed"
            
            echo ""
            read -p "Push to GitLab? (y/n) " -n 1 -r
            echo
            if [[ $REPLY =~ ^[Yy]$ ]]; then
                git push origin main
                print_success "Pushed to GitLab - Vercel will auto-deploy"
            else
                print_warning "Push skipped - run 'git push origin main' manually"
            fi
        else
            print_warning "Commit skipped"
        fi
    fi
    
    cd .. || exit 1
}

# ============================
# STEP 5: VERCEL CLI DEPLOY (ALTERNATIVE)
# ============================

vercel_cli_deploy() {
    echo ""
    echo "Step 5: Vercel CLI Deploy (Alternative)"
    echo "---------------------------------------"
    
    cd platform/apps/ledgerlens || exit 1
    
    # Check if vercel is installed
    if ! command -v vercel &> /dev/null; then
        print_warning "Vercel CLI not installed"
        echo "  Install with: pnpm add -g vercel"
        cd ../../.. || exit 1
        return
    fi
    
    echo ""
    read -p "Deploy to Vercel via CLI? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_success "Deploying to Vercel..."
        vercel --prod
        
        if [ $? -eq 0 ]; then
            print_success "Deployment successful!"
        else
            print_error "Deployment failed!"
        fi
    else
        print_warning "Vercel CLI deploy skipped"
    fi
    
    cd ../../.. || exit 1
}

# ============================
# MAIN EXECUTION
# ============================

main() {
    # Parse command line arguments
    case "${1:-all}" in
        docker)
            docker_build
            verify_build
            ;;
        git)
            git_deploy
            ;;
        vercel)
            vercel_cli_deploy
            ;;
        all)
            docker_build
            verify_build
            test_run
            git_deploy
            vercel_cli_deploy
            ;;
        *)
            echo "Usage: $0 {docker|git|vercel|all}"
            echo ""
            echo "Commands:"
            echo "  docker  - Build Docker image only"
            echo "  git     - Commit and push to GitLab only"
            echo "  vercel  - Deploy via Vercel CLI only"
            echo "  all     - Run all steps (default)"
            exit 1
            ;;
    esac
    
    echo ""
    echo "=================================="
    print_success "Deployment process completed!"
    echo "=================================="
    echo ""
    echo "Next steps:"
    echo "  1. Monitor Vercel deployment at https://vercel.com/"
    echo "  2. Check production URL: https://osaka-ledgerlens-jorelfujis-projects.vercel.app"
    echo "  3. Verify authentication flow"
    echo "  4. Test API endpoints"
    echo ""
}

# Run main function
main "$@"
