# 🔧 Nihongo Quest - Component Integration Plan

> **Systematic plan for integrating 8 component sources into unified application**

**Target**: `/Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo`  
**Date**: 2026-07-17  
**Status**: Ready for Execution

---

## 📦 Source Components

| # | Component | Location | Size | Type | Priority |
|---|-----------|----------|------|------|----------|
| 1 | **NihonSelfPace** | `/Users/m1876041/Documents/Github/zip/NihonSelfPace` | Directory | Firebase hosting + games | High |
| 2 | **Shiritori Game** | `/Users/m1876041/Documents/Github/zip/Shiritori Game.zip` | Small | Game | Medium |
| 3 | **shiritori_othello** | `/Users/m1876041/Documents/Github/zip/shiritori_othello_game.zip` | Medium | Game | Medium |
| 4 | **kawaii_logic** | `/Users/m1876041/Documents/Github/zip/kawaii_logic.zip` | Small | Game | Medium |
| 5 | **nihon_quest_mobile** | `/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip` | 305KB | Mobile app | High |
| 6 | **nihongo-quest-app** | `/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip` | 4.7MB | Full-stack | **PRIMARY** |
| 7 | **pet_spirit** | `/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip` | 25KB | Feature | Low |
| 8 | **shiritori_othello_game** | `/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip` | 1.8GB | Game + assets | High |

---

## 🎯 Integration Strategy

### Base Application: nihongo-quest-app ✅
**Why**: Most complete full-stack implementation with AI tutor, backend, and frontend

**Features to Keep**:
- ✅ AI Tutor (ChatGPT integration)
- ✅ Practice sessions
- ✅ Handwriting practice
- ✅ FastAPI backend
- ✅ Next.js frontend
- ✅ User progress tracking

### Component Integration Order

#### Phase 1: Core App Setup (Primary Base)
**Source**: `nihongo-quest-app.zip`

**Actions**:
1. Extract frontend to `/platform/apps/nihongo/`
2. Extract backend to `/platform/apps/nihongo/backend/`
3. Update package.json dependencies
4. Configure for monorepo structure
5. Add authentication system (from architecture)
6. Add user profiles and RBAC

**Files to Extract**:
```
nihongo-quest-app/
├── frontend/
│   ├── src/
│   │   ├── pages/          → AI tutor, practice, handwriting
│   │   ├── components/     → UI components
│   │   ├── store/          → State management
│   │   └── styles/         → Styling
│   └── public/             → Static assets
└── backend/
    └── app/
        ├── api/            → API routes
        ├── services/       → OpenAI, database services
        └── models/         → Data models
```

#### Phase 2: Add Games Collection
**Sources**: Multiple (deduplicated)

**Game 1: Shiritori (Word Chain)**
**Best Source**: `shiritori_othello_game.zip` (Nihon_practice - most complete)
**Fallback**: NihonSelfPace version

**Integration**:
- Extract to `/platform/apps/nihongo/src/app/games/shiritori/`
- Add API endpoint: `/api/games/shiritori`
- Link from games dashboard

**Game 2: Othello**
**Source**: `shiritori_othello_game.zip`

**Integration**:
- Extract to `/platform/apps/nihongo/src/app/games/othello/`
- Add API endpoint: `/api/games/othello`
- Link from games dashboard

**Game 3: Kawaii Logic Puzzles**
**Best Source**: Standalone `kawaii_logic.zip` or NihonSelfPace (newest)

**Integration**:
- Extract to `/platform/apps/nihongo/src/app/games/logic-puzzles/`
- Convert to React components
- Add progress tracking

#### Phase 3: Mobile App Integration
**Source**: `nihon_quest_mobile.zip`

**Actions**:
1. Extract Flutter code to `/platform/apps/nihongo/mobile/`
2. Update API endpoints to match backend
3. Implement offline sync
4. Add push notifications

**Key Files**:
```
mobile/
├── lib/
│   ├── main.dart
│   ├── screens/          → Mobile UI
│   ├── widgets/          → Reusable components
│   ├── services/         → API client, offline storage
│   └── models/           → Data models
└── pubspec.yaml
```

#### Phase 4: Pet Spirit Companion
**Source**: `pet_spirit.zip`

**Integration**:
- Add to `/platform/apps/nihongo/src/features/pet-companion/`
- Integrate with XP/achievement system
- Add pet evolution based on progress

#### Phase 5: NihonSelfPace Features
**Source**: `/Users/m1876041/Documents/Github/zip/NihonSelfPace`

**Extract**:
- Learning modules from `stitch_nihongo_quest/`
- UI components from `kawaii_nihongo_guide/`
- Game assets from `firebase-hosting/public/games/`

**Integration**:
- Merge learning modules with existing lessons
- Extract reusable UI components
- Add game assets to public directory

---

## 🔍 Deduplication Matrix

### Duplicate: Shiritori Implementations

| Source | Completeness | Assets | Code Quality | Decision |
|--------|--------------|--------|--------------|----------|
| NihonSelfPace | Medium | Basic | Good | Skip |
| Shiritori Game.zip | Low | Minimal | Basic | Skip |
| shiritori_othello (Github) | Medium | Some | Good | Skip |
| **shiritori_othello (Nihon_practice)** | **High** | **Complete** | **Best** | **✅ USE THIS** |

**Action**: Use Nihon_practice version, discard others

### Duplicate: Kawaii Logic

| Source | Version | Decision |
|--------|---------|----------|
| NihonSelfPace | Older | Skip |
| **kawaii_logic.zip** | **Newer** | **✅ USE** |

### Duplicate: UI Components

**Strategy**: Extract unique components from each source, merge into shared library

---

## 📁 Target Directory Structure

```
/platform/apps/nihongo/
├── frontend/                          ← Next.js web app
│   ├── src/
│   │   ├── app/                      ← App Router
│   │   │   ├── (auth)/
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── (dashboard)/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── lessons/
│   │   │   │   ├── practice/
│   │   │   │   ├── handwriting/
│   │   │   │   ├── ai-tutor/
│   │   │   │   └── games/
│   │   │   │       ├── shiritori/
│   │   │   │       ├── othello/
│   │   │   │       ├── logic-puzzles/
│   │   │   │       └── index/        ← Games hub
│   │   │   ├── (admin)/
│   │   │   │   ├── admin/
│   │   │   │   ├── users/
│   │   │   │   ├── analytics/
│   │   │   │   └── content/
│   │   │   └── profile/
│   │   ├── components/               ← Shared components
│   │   │   ├── ui/                   ← shadcn/ui components
│   │   │   ├── games/                ← Game components
│   │   │   ├── learning/             ← Learning modules
│   │   │   └── layout/               ← Layout components
│   │   ├── features/                 ← Feature modules
│   │   │   ├── pet-companion/
│   │   │   ├── achievements/
│   │   │   ├── progress/
│   │   │   └── leaderboard/
│   │   ├── lib/                      ← Utilities
│   │   │   ├── api/                  ← API client
│   │   │   ├── auth/                 ← Auth helpers
│   │   │   └── utils/
│   │   └── store/                    ← State management
│   │       ├── userStore.ts
│   │       ├── gameStore.ts
│   │       └── progressStore.ts
│   ├── public/
│   │   ├── games/                    ← Game assets
│   │   │   ├── shiritori/
│   │   │   ├── othello/
│   │   │   └── logic-puzzles/
│   │   └── images/
│   └── package.json
│
├── backend/                           ← FastAPI backend
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── auth.py
│   │   │   ├── users.py
│   │   │   ├── lessons.py
│   │   │   ├── progress.py
│   │   │   ├── ai_tutor.py
│   │   │   ├── games.py              ← NEW: Game endpoints
│   │   │   └── admin.py
│   │   ├── models/
│   │   ├── services/
│   │   │   ├── openai_service.py
│   │   │   ├── game_service.py       ← NEW: Game logic
│   │   │   └── progress_service.py
│   │   └── core/
│   │       ├── security.py
│   │       └── config.py
│   ├── alembic/
│   │   └── versions/
│   ├── tests/
│   └── requirements.txt
│
├── mobile/                            ← Flutter mobile app
│   ├── lib/
│   │   ├── main.dart
│   │   ├── screens/
│   │   ├── widgets/
│   │   └── services/
│   ├── android/
│   ├── ios/
│   └── pubspec.yaml
│
├── shared/                            ← Shared code
│   ├── types/
│   ├── constants/
│   └── utils/
│
├── docs/                              ← Component docs
│   └── integration/
│
└── docker-compose.yml                 ← Local dev environment
```

---

## 🔄 Integration Steps

### Step 1: Backup Current State
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo
git checkout -b backup/pre-integration
git add -A && git commit -m "chore: Backup before component integration"
```

### Step 2: Extract Primary Component (nihongo-quest-app)
```bash
cd ~/nihongo-build-workspace
unzip -q "/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip"

# Copy frontend
rsync -av --exclude='node_modules' --exclude='.next' \
  nihongo-quest-app/frontend/ \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/

# Copy backend
rsync -av --exclude='__pycache__' --exclude='.venv' \
  nihongo-quest-app/backend/ \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/backend/
```

### Step 3: Extract Games (shiritori_othello_game)
```bash
# Extract large game archive
unzip "/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip"

# Copy shiritori game
mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/shiritori
cp -r shiritori_othello_game/shiritori/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/shiritori/

# Copy othello game
mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/othello
cp -r shiritori_othello_game/othello/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/othello/

# Copy game assets
mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/public/games
cp -r shiritori_othello_game/assets/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/public/games/
```

### Step 4: Extract Kawaii Logic
```bash
unzip "/Users/m1876041/Documents/Github/zip/kawaii_logic.zip"

mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/logic-puzzles
cp -r kawaii_logic/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/app/games/logic-puzzles/
```

### Step 5: Extract Mobile App
```bash
unzip "/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip"

mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/mobile
cp -r nihon_quest_mobile/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/mobile/
```

### Step 6: Extract Pet Spirit
```bash
unzip "/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip"

mkdir -p /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/features/pet-companion
cp -r pet_spirit/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/features/pet-companion/
```

### Step 7: Extract NihonSelfPace Components
```bash
# Already extracted (it's a directory)
cd /Users/m1876041/Documents/Github/zip/NihonSelfPace

# Extract learning modules
cp -r stitch_nihongo_quest/kawaii_nihongo_guide/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/src/features/learning-modules/

# Extract additional game assets
cp -r firebase-hosting/public/games/* \
  /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo/public/games/
```

### Step 8: Update Dependencies
```bash
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo

# Update package.json with new dependencies
pnpm install

# Install backend dependencies
cd backend && pip install -r requirements.txt
```

### Step 9: Configure for Monorepo
Update package.json, add shared types, configure paths

### Step 10: Add Authentication & Profiles
Implement ADR-003 and ADR-005 (auth + RBAC)

### Step 11: Add Admin Dashboard
Implement ADR-009 (admin features)

### Step 12: Test & Deduplicate
- Run all tests
- Remove duplicate code
- Consolidate components
- Update imports

---

## ⚠️ Deduplication Checklist

### Code Review
- [ ] Search for duplicate component names
- [ ] Consolidate similar utilities
- [ ] Merge overlapping styles
- [ ] Unify state management

### File Comparison
```bash
# Find duplicate files by name
find . -type f -name "*.tsx" -o -name "*.ts" | sort | uniq -d

# Find duplicate code patterns
fdupes -r src/
```

### Import Analysis
```bash
# Check for unused imports
pnpm run lint

# Analyze circular dependencies
madge --circular src/
```

---

## 📊 Success Criteria

### Functional Requirements
- [ ] All games playable and integrated
- [ ] AI tutor functional
- [ ] User profiles working
- [ ] Admin dashboard accessible
- [ ] Mobile app builds successfully
- [ ] No duplicate components
- [ ] All tests passing

### Technical Requirements
- [ ] Single source of truth for each feature
- [ ] Unified authentication
- [ ] Consolidated API endpoints
- [ ] Shared component library
- [ ] Consistent styling
- [ ] Optimized bundle size

### Performance Targets
- [ ] Page load < 3 seconds
- [ ] Games run at 60fps
- [ ] API response < 200ms
- [ ] Mobile app < 50MB

---

## 🚀 Execution Command

```bash
# Run automated integration (when ready)
bash /Users/m1876041/Documents/MYHOME/CODE/platform/scripts/integrate-nihongo-components.sh
```

---

**Status**: Plan Complete - Ready for Execution  
**Estimated Time**: 2-3 days for complete integration  
**Next**: Create automated integration script
