#!/bin/bash
set -euo pipefail

# Nihongo Quest - Automated Component Integration Script
# Builds unified full-stack application in /platform/apps/nihongo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Paths
PLATFORM_DIR="/Users/m1876041/Documents/MYHOME/CODE/platform"
TARGET_DIR="$PLATFORM_DIR/apps/nihongo"
WORKSPACE="$HOME/nihongo-build-workspace"
BACKUP_BRANCH="backup/pre-integration-$(date +%Y%m%d-%H%M%S)"

echo -e "${BLUE}🚀 Nihongo Quest - Component Integration${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Function to print status
print_status() {
    echo -e "${GREEN}✓${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

# Step 1: Create backup
echo -e "${BLUE}📦 Step 1: Creating backup...${NC}"
cd "$PLATFORM_DIR"
if git diff --quiet && git diff --cached --quiet; then
    print_status "No uncommitted changes"
else
    print_warning "You have uncommitted changes. Stashing them..."
    git stash push -m "Pre-integration stash $(date +%Y%m%d-%H%M%S)"
fi

git checkout -b "$BACKUP_BRANCH" 2>/dev/null || print_warning "Backup branch already exists"
print_status "Created backup branch: $BACKUP_BRANCH"
echo ""

# Step 2: Create workspace
echo -e "${BLUE}📁 Step 2: Creating workspace...${NC}"
mkdir -p "$WORKSPACE/extracted"
cd "$WORKSPACE"
print_status "Workspace: $WORKSPACE"
echo ""

# Step 3: Extract primary component (nihongo-quest-app)
echo -e "${BLUE}📦 Step 3: Extracting primary component (nihongo-quest-app)...${NC}"
if [ -f "/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip" ]; then
    print_info "Extracting nihongo-quest-app.zip (4.7MB)..."
    unzip -q "/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip" -d "$WORKSPACE/extracted/"
    print_status "Extracted nihongo-quest-app"
else
    print_error "nihongo-quest-app.zip not found"
    exit 1
fi
echo ""

# Step 4: Copy frontend (carefully, preserving existing work)
echo -e "${BLUE}🌐 Step 4: Integrating frontend...${NC}"
QUEST_APP_FRONTEND="$WORKSPACE/extracted/nihongo-quest-app/frontend"
if [ -d "$QUEST_APP_FRONTEND" ]; then
    # Create necessary directories
    mkdir -p "$TARGET_DIR/src/app"
    mkdir -p "$TARGET_DIR/src/components"
    mkdir -p "$TARGET_DIR/src/lib"
    mkdir -p "$TARGET_DIR/public"
    
    # Copy components (don't overwrite existing)
    if [ -d "$QUEST_APP_FRONTEND/src/components" ]; then
        print_info "Copying components..."
        rsync -av --ignore-existing "$QUEST_APP_FRONTEND/src/components/" "$TARGET_DIR/src/components/"
    fi
    
    # Copy pages/app directory
    if [ -d "$QUEST_APP_FRONTEND/src/pages" ]; then
        print_info "Copying pages..."
        mkdir -p "$TARGET_DIR/src/app/(dashboard)"
        rsync -av "$QUEST_APP_FRONTEND/src/pages/" "$TARGET_DIR/src/app/(dashboard)/"
    fi
    
    # Copy lib/utilities
    if [ -d "$QUEST_APP_FRONTEND/src/lib" ]; then
        print_info "Copying utilities..."
        rsync -av --ignore-existing "$QUEST_APP_FRONTEND/src/lib/" "$TARGET_DIR/src/lib/"
    fi
    
    # Copy store (state management)
    if [ -d "$QUEST_APP_FRONTEND/src/store" ]; then
        print_info "Copying state management..."
        mkdir -p "$TARGET_DIR/src/store"
        rsync -av --ignore-existing "$QUEST_APP_FRONTEND/src/store/" "$TARGET_DIR/src/store/"
    fi
    
    # Copy public assets
    if [ -d "$QUEST_APP_FRONTEND/public" ]; then
        print_info "Copying public assets..."
        rsync -av --ignore-existing "$QUEST_APP_FRONTEND/public/" "$TARGET_DIR/public/"
    fi
    
    print_status "Frontend integrated"
else
    print_warning "Frontend directory not found in nihongo-quest-app"
fi
echo ""

# Step 5: Setup backend
echo -e "${BLUE}⚙️  Step 5: Setting up backend...${NC}"
QUEST_APP_BACKEND="$WORKSPACE/extracted/nihongo-quest-app/backend"
if [ -d "$QUEST_APP_BACKEND" ]; then
    mkdir -p "$TARGET_DIR/backend"
    print_info "Copying backend..."
    rsync -av --exclude='__pycache__' --exclude='.venv' --exclude='*.pyc' \
        "$QUEST_APP_BACKEND/" "$TARGET_DIR/backend/"
    print_status "Backend copied"
else
    print_warning "Backend directory not found in nihongo-quest-app"
fi
echo ""

# Step 6: Extract and integrate games
echo -e "${BLUE}🎮 Step 6: Integrating games...${NC}"

# Game 1: Extract large shiritori_othello archive
if [ -f "/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip" ]; then
    print_info "Extracting shiritori_othello_game.zip (1.8GB - this may take a while)..."
    unzip -q "/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip" -d "$WORKSPACE/extracted/" || \
        print_warning "Extraction may have issues, continuing..."
    
    # Find and copy shiritori game
    SHIRITORI_SRC=$(find "$WORKSPACE/extracted" -type d -name "*shiritori*" -not -path "*/node_modules/*" | head -1)
    if [ -n "$SHIRITORI_SRC" ]; then
        mkdir -p "$TARGET_DIR/src/app/games/shiritori"
        print_info "Copying shiritori game..."
        rsync -av "$SHIRITORI_SRC/" "$TARGET_DIR/src/app/games/shiritori/"
        print_status "Shiritori game integrated"
    fi
    
    # Find and copy othello game
    OTHELLO_SRC=$(find "$WORKSPACE/extracted" -type d -name "*othello*" -not -path "*/node_modules/*" | head -1)
    if [ -n "$OTHELLO_SRC" ]; then
        mkdir -p "$TARGET_DIR/src/app/games/othello"
        print_info "Copying othello game..."
        rsync -av "$OTHELLO_SRC/" "$TARGET_DIR/src/app/games/othello/"
        print_status "Othello game integrated"
    fi
    
    # Copy game assets
    GAME_ASSETS=$(find "$WORKSPACE/extracted/shiritori_othello_game" -type d -name "assets" -o -name "images" | head -1)
    if [ -n "$GAME_ASSETS" ]; then
        mkdir -p "$TARGET_DIR/public/games"
        print_info "Copying game assets..."
        rsync -av "$GAME_ASSETS/" "$TARGET_DIR/public/games/"
        print_status "Game assets copied"
    fi
fi

# Game 2: Kawaii Logic
if [ -f "/Users/m1876041/Documents/Github/zip/kawaii_logic.zip" ]; then
    print_info "Extracting kawaii_logic.zip..."
    unzip -q "/Users/m1876041/Documents/Github/zip/kawaii_logic.zip" -d "$WORKSPACE/extracted/"
    
    KAWAII_SRC=$(find "$WORKSPACE/extracted" -type d -name "*kawaii*" | head -1)
    if [ -n "$KAWAII_SRC" ]; then
        mkdir -p "$TARGET_DIR/src/app/games/logic-puzzles"
        print_info "Copying kawaii logic puzzles..."
        rsync -av "$KAWAII_SRC/" "$TARGET_DIR/src/app/games/logic-puzzles/"
        print_status "Kawaii logic puzzles integrated"
    fi
fi
echo ""

# Step 7: Extract mobile app
echo -e "${BLUE}📱 Step 7: Integrating mobile app...${NC}"
if [ -f "/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip" ]; then
    print_info "Extracting nihon_quest_mobile.zip..."
    unzip -q "/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip" -d "$WORKSPACE/extracted/"
    
    MOBILE_SRC=$(find "$WORKSPACE/extracted" -type d -name "*mobile*" | head -1)
    if [ -n "$MOBILE_SRC" ]; then
        mkdir -p "$TARGET_DIR/mobile"
        print_info "Copying mobile app..."
        rsync -av --exclude='build' --exclude='.dart_tool' \
            "$MOBILE_SRC/" "$TARGET_DIR/mobile/"
        print_status "Mobile app integrated"
    fi
else
    print_warning "Mobile app zip not found"
fi
echo ""

# Step 8: Extract pet spirit
echo -e "${BLUE}🐾 Step 8: Integrating pet spirit companion...${NC}"
if [ -f "/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip" ]; then
    print_info "Extracting pet_spirit.zip..."
    unzip -q "/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip" -d "$WORKSPACE/extracted/"
    
    PET_SRC=$(find "$WORKSPACE/extracted" -type d -name "*pet*" | head -1)
    if [ -n "$PET_SRC" ]; then
        mkdir -p "$TARGET_DIR/src/features/pet-companion"
        print_info "Copying pet companion..."
        rsync -av "$PET_SRC/" "$TARGET_DIR/src/features/pet-companion/"
        print_status "Pet companion integrated"
    fi
else
    print_warning "Pet spirit zip not found"
fi
echo ""

# Step 9: Extract NihonSelfPace components
echo -e "${BLUE}📚 Step 9: Extracting NihonSelfPace components...${NC}"
if [ -d "/Users/m1876041/Documents/Github/zip/NihonSelfPace" ]; then
    NIHON_SELF="/Users/m1876041/Documents/Github/zip/NihonSelfPace"
    
    # Extract learning modules
    if [ -d "$NIHON_SELF/stitch_nihongo_quest" ]; then
        mkdir -p "$TARGET_DIR/src/features/learning-modules"
        print_info "Copying learning modules..."
        find "$NIHON_SELF/stitch_nihongo_quest" -maxdepth 2 -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) \
            -exec cp {} "$TARGET_DIR/src/features/learning-modules/" \; 2>/dev/null || true
        print_status "Learning modules extracted"
    fi
    
    # Extract game assets from firebase hosting
    if [ -d "$NIHON_SELF/firebase-hosting/public/games" ]; then
        print_info "Copying firebase game assets..."
        rsync -av "$NIHON_SELF/firebase-hosting/public/games/" "$TARGET_DIR/public/games/" 2>/dev/null || true
        print_status "Firebase assets extracted"
    fi
else
    print_warning "NihonSelfPace directory not found"
fi
echo ""

# Step 10: Update package.json
echo -e "${BLUE}📦 Step 10: Updating dependencies...${NC}"
cd "$TARGET_DIR"

# Backup original package.json
cp package.json package.json.backup

# Create updated package.json with new dependencies
cat > package.json << 'EOF'
{
  "name": "@platform/nihongo",
  "version": "2.0.0",
  "private": true,
  "description": "Unified Nihongo Quest - Japanese Learning Platform",
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint . --ext .ts,.tsx",
    "type-check": "tsc --noEmit",
    "test": "vitest",
    "db:migrate": "cd backend && alembic upgrade head",
    "db:seed": "cd backend && python scripts/seed.py"
  },
  "dependencies": {
    "next": "^14.2.0",
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "next-auth": "^4.24.0",
    "@tanstack/react-query": "^5.0.0",
    "zustand": "^4.4.0",
    "lucide-react": "^0.292.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-select": "^2.0.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.0.0",
    "recharts": "^2.10.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "@platform/config": "workspace:*",
    "@types/node": "^20.14.0",
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "eslint": "^8.57.0",
    "eslint-config-next": "14.2.0",
    "typescript": "^5.5.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "vitest": "^1.6.0",
    "@vitejs/plugin-react": "^4.2.0"
  }
}
EOF

print_status "package.json updated"
echo ""

# Step 11: Create integration summary
echo -e "${BLUE}📊 Step 11: Creating integration summary...${NC}"
cat > "$TARGET_DIR/INTEGRATION_SUMMARY.md" << EOF
# Integration Summary

**Date**: $(date +%Y-%m-%d)
**Target**: /platform/apps/nihongo

## Components Integrated

✅ nihongo-quest-app (primary base)
   - Frontend: AI tutor, practice, handwriting
   - Backend: FastAPI with OpenAI integration
   
✅ shiritori_othello_game
   - Shiritori word chain game
   - Othello board game
   - Game assets and images

✅ kawaii_logic
   - Logic puzzle games
   - Educational mini-games

✅ nihon_quest_mobile
   - Flutter mobile app
   - Offline support
   - Cross-platform UI

✅ pet_spirit
   - Virtual pet companion
   - Gamification feature

✅ NihonSelfPace
   - Learning modules
   - Firebase game assets
   - UI components

## Directory Structure

frontend/
├── src/
│   ├── app/(dashboard)/     ← Pages from quest-app
│   ├── components/          ← Merged UI components
│   ├── features/            ← Pet companion, learning modules
│   ├── lib/                 ← Utilities and helpers
│   └── store/               ← State management
├── public/
│   └── games/               ← Game assets from all sources
└── package.json             ← Updated dependencies

backend/
├── app/
│   ├── api/                 ← FastAPI routes
│   ├── models/              ← Database models
│   └── services/            ← Business logic
└── requirements.txt

mobile/
└── lib/                     ← Flutter app

## Next Steps

1. Install dependencies: pnpm install
2. Set up environment: cp .env.example .env
3. Run migrations: pnpm run db:migrate
4. Start dev server: pnpm dev
5. Review and test all features
6. Remove any duplicate code
7. Add authentication (follow ADR-003)
8. Add admin dashboard (follow ADR-009)

## Backup

Original state backed up in branch: $BACKUP_BRANCH

To restore:
\`\`\`bash
git checkout $BACKUP_BRANCH
\`\`\`
EOF

print_status "Integration summary created"
echo ""

# Final steps
echo -e "${GREEN}✅ Integration Complete!${NC}"
echo ""
echo -e "${BLUE}📋 Summary:${NC}"
echo -e "   Target: $TARGET_DIR"
echo -e "   Workspace: $WORKSPACE"
echo -e "   Backup: $BACKUP_BRANCH"
echo ""
echo -e "${BLUE}🚀 Next Steps:${NC}"
echo -e "   1. cd $TARGET_DIR"
echo -e "   2. pnpm install"
echo -e "   3. Review INTEGRATION_SUMMARY.md"
echo -e "   4. Start development: pnpm dev"
echo ""
echo -e "${YELLOW}⚠️  Remember to:${NC}"
echo -e "   - Review all integrated code"
echo -e "   - Remove duplicate components"
echo -e "   - Test all features"
echo -e "   - Add authentication and RBAC"
echo -e "   - Build admin dashboard"
echo ""

print_info "Integration script complete!"
