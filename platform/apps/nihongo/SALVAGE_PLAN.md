# Archived Code Salvage Plan

## Overview
Analysis of salvageable code from `archived/` folder that can be integrated into the current nihongo app without adding new folders.

## ✅ High-Value Salvageable Items

### 1. **Kana Domain Logic** ⭐⭐⭐
**Location:** `archived/src-main/domain/kana/`
**Files:**
- `mora.ts` - First/last mora extraction for Shiritori game
- `tables.ts` - Hiragana to Mora mapping tables
- `normalize.ts` - Unicode normalization utilities
- `index.ts` - Module exports

**Integration Path:** `apps/flutter-mobile/lib/kana.dart` (already has kana.dart file)
**Value:** Essential for Japanese word games, especially Shiritori
**Status:** ✅ Ready to integrate

### 2. **Shared Logger System** ⭐⭐⭐
**Location:** `archived/packages-backup/shared/src/logger/index.ts`
**Features:**
- Module-specific error tracking
- Console and remote logging
- LocalStorage persistence
- Session tracking
- Error statistics dashboard

**Integration Path:** `apps/react-web/src/services/logger.ts`
**Value:** Production-ready logging infrastructure
**Status:** ✅ Ready to integrate

### 3. **Error Dashboard Component** ⭐⭐
**Location:** `archived/packages-backup/shared/src/components/ErrorDashboard.tsx`
**Features:**
- Visual error monitoring
- Error statistics
- Module-based filtering

**Integration Path:** `apps/react-web/src/components/ErrorDashboard.tsx`
**Value:** Dev/admin tool for monitoring app health
**Status:** ✅ Ready to integrate

### 4. **React Pages** ⭐⭐
**Location:** `archived/nihongo-quest-app.ARCHIVED.20260713/frontend/src/pages/`
**Files:**
- `HomePage.tsx` - Landing page
- `PracticePage.tsx` - Practice interface
- `ProfilePage.tsx` - User profile
- `LessonPage.tsx` - Lesson viewer
- `HandwritingPage.tsx` - Kanji handwriting practice
- `CurriculumPage.tsx` - Course curriculum
- `RoadmapPage.tsx` - Learning path
- `AITutorPage.tsx` - AI tutor interface

**Integration Path:** `apps/react-web/src/pages/`
**Value:** Pre-built UI pages (may need React 19 updates)
**Status:** ⚠️ Needs review/modernization

### 5. **Navigation Components** ⭐⭐
**Location:** `archived/nihongo-quest-app.ARCHIVED.20260713/frontend/src/components/`
**Files:**
- `BottomNav.tsx` - Mobile bottom navigation
- `TopAppBar.tsx` - Top app bar
- `Layout.tsx` - Page layout wrapper

**Integration Path:** `apps/react-web/src/components/`
**Value:** Consistent navigation UI
**Status:** ⚠️ Needs styling updates

### 6. **AI Tutor Service** ⭐
**Location:** `archived/nihongo-quest-app.ARCHIVED.20260713/frontend/src/lib/aiTutorService.ts`
**Features:**
- AI-powered tutoring interface
- Chat/question handling

**Integration Path:** `apps/react-web/src/services/aiTutorService.ts`
**Value:** AI integration (needs API key setup)
**Status:** ⚠️ Requires configuration

### 7. **User Store** ⭐
**Location:** `archived/nihongo-quest-app.ARCHIVED.20260713/frontend/src/store/userStore.ts`
**Features:**
- User state management
- Progress tracking

**Integration Path:** `apps/react-web/src/store/userStore.ts`
**Value:** State management pattern
**Status:** ⚠️ May conflict with existing patterns

## 🚫 Not Salvageable

- `three.js` - Generic library (use npm instead)
- `old-coverage/` - Test coverage reports
- Duplicate markdown docs with numbered suffixes
- Old Firebase config files (.plist)
- Legacy build artifacts

## Integration Strategy

### Phase 1: Core Utilities (Immediate Value)
1. Extract Kana domain logic → Integrate with Flutter `kana.dart`
2. Extract Logger system → Add to React web services
3. Test locally with existing pages

### Phase 2: UI Components (Quick Wins)
1. Extract Error Dashboard → Dev tools
2. Extract Navigation components → Update styling
3. Test in React web app

### Phase 3: Pages & Features (As Needed)
1. Review and modernize React pages
2. Update to React 19 patterns
3. Integrate page-by-page based on priority

## Testing Plan

```bash
# After each integration:
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo

# Test Flutter (if kana added)
cd apps/flutter-mobile
flutter test

# Test React web
cd apps/react-web
npm test
npm run build

# Test Firebase deployment
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/nihongo
pnpm run export
firebase deploy --only hosting --token "$FIREBASE_TOKEN"
```

## File Count Summary

- **Kana utilities:** 5 files (~200 lines)
- **Logger system:** 1 file (~297 lines)
- **Error Dashboard:** 1 file (estimate ~200 lines)
- **React pages:** 8 files (estimate ~2000 lines)
- **Components:** 3 files (estimate ~500 lines)
- **Services:** 2 files (estimate ~400 lines)

**Total salvageable:** ~20 files, ~3600 lines of code

## Next Steps

1. ✅ Create this salvage plan
2. ⏳ Extract Kana domain logic
3. ⏳ Extract Logger system
4. ⏳ Test locally
5. ⏳ Commit to branch
6. ⏳ Push to main

## Notes

- All salvaged code will integrate into existing folder structure
- No new top-level folders will be created
- Focus on utilities and infrastructure first
- UI components secondary (may need redesign)
- Archived folder will remain for reference
