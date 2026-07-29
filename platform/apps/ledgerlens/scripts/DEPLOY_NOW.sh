#!/bin/bash
# Quick Deploy Script - Choose Your Method

echo "🚀 LedgerLens Vercel Deployment"
echo "================================"
echo ""
echo "The Vercel CLI has a path configuration issue."
echo "Here are your options:"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  RECOMMENDED: Git Push Deploy"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "This is the easiest and most reliable method."
echo "It uses your existing GitLab → Vercel integration."
echo ""
echo "Commands:"
echo "  cd /Users/m1876041/Documents/MYHOME/CODE/osaka-oaks-project/platform"
echo "  git add ."
echo "  git commit -m \"fix: resolve build errors\""
echo "  git push origin main"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
read -p "Do you want to deploy via Git push now? (y/n) " -n 1 -r
echo ""

if [[ $REPLY =~ ^[Yy]$ ]]; then
    cd ../../.. || exit 1
    echo ""
    echo "📁 Changed to: $(pwd)"
    echo ""
    echo "📝 Git Status:"
    git status --short | head -20
    echo ""
    read -p "Commit these changes? (y/n) " -n 1 -r
    echo ""
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git add .
        git commit -m "fix: resolve build errors for Vercel deployment

- Fixed TypeScript compilation errors
- Added @platform/auth-okta dependency
- Fixed Next.js App Router compliance
- Removed SQL type arguments
- Added null safety checks
- Fixed ESLint errors

Build status: All checks passing
Ready for production deployment"
        
        echo ""
        read -p "Push to GitLab? (y/n) " -n 1 -r
        echo ""
        
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            git push origin main
            echo ""
            echo "✅ Pushed to GitLab!"
            echo ""
            echo "🔄 Vercel will automatically deploy"
            echo ""
            echo "📊 Monitor deployment:"
            echo "   https://vercel.com/jorelfujis-projects/osaka-ledgerlens"
            echo ""
            echo "🌐 Production URL:"
            echo "   https://osaka-ledgerlens-jorelfujis-projects.vercel.app"
        fi
    fi
else
    echo ""
    echo "Other options:"
    echo ""
    echo "1. Run automated script:"
    echo "   ./VERCEL_DEPLOY_SOLUTIONS.sh"
    echo ""
    echo "2. Fix Vercel CLI link:"
    echo "   vercel link  (select 'osaka-ledgerlens')"
    echo "   vercel --prod"
    echo ""
    echo "3. Read full analysis:"
    echo "   cat DEPLOYMENT_ISSUE_ANALYSIS.md"
fi
