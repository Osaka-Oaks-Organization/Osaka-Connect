#!/bin/bash
set -euo pipefail

# Nihongo Component Extraction and Analysis Script
# Extracts and analyzes all Japanese learning components for unified app

WORKSPACE_DIR="$HOME/nihongo-build-workspace"
EXTRACTION_DIR="$WORKSPACE_DIR/extracted"
ANALYSIS_DIR="$WORKSPACE_DIR/analysis"

echo "🔍 Nihongo Component Extraction and Analysis"
echo "=============================================="
echo ""

# Create workspace
mkdir -p "$EXTRACTION_DIR" "$ANALYSIS_DIR"
cd "$WORKSPACE_DIR"

echo "📦 Component Sources:"
echo ""

# Component 1: NihonSelfPace (directory)
echo "1. NihonSelfPace (directory)"
if [ -d "/Users/m1876041/Documents/Github/zip/NihonSelfPace" ]; then
    echo "   ✓ Found at: /Users/m1876041/Documents/Github/zip/NihonSelfPace"
    cp -r "/Users/m1876041/Documents/Github/zip/NihonSelfPace" "$EXTRACTION_DIR/" 2>/dev/null || echo "   ⚠ Copy failed"
fi

# Component 2: Shiritori Game
echo "2. Shiritori Game"
if [ -f "/Users/m1876041/Documents/Github/zip/Shiritori Game.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Github/zip/Shiritori Game.zip" -d "$EXTRACTION_DIR/shiritori-game" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 3: shiritori_othello_game (Github)
echo "3. shiritori_othello_game (Github)"
if [ -f "/Users/m1876041/Documents/Github/zip/shiritori_othello_game.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Github/zip/shiritori_othello_game.zip" -d "$EXTRACTION_DIR/shiritori-othello-github" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 4: kawaii_logic
echo "4. kawaii_logic"
if [ -f "/Users/m1876041/Documents/Github/zip/kawaii_logic.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Github/zip/kawaii_logic.zip" -d "$EXTRACTION_DIR/kawaii-logic-github" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 5: nihon_quest_mobile
echo "5. nihon_quest_mobile"
if [ -f "/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Nihon_practice/nihon_quest_mobile.zip" -d "$EXTRACTION_DIR/nihon-quest-mobile" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 6: nihongo-quest-app
echo "6. nihongo-quest-app"
if [ -f "/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Nihon_practice/nihongo-quest-app.zip" -d "$EXTRACTION_DIR/nihongo-quest-app" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 7: pet_spirit
echo "7. pet_spirit"
if [ -f "/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip" ]; then
    echo "   ✓ Found zip"
    unzip -q "/Users/m1876041/Documents/Nihon_practice/pet_spirit.zip" -d "$EXTRACTION_DIR/pet-spirit" 2>/dev/null || echo "   ⚠ Extract failed"
fi

# Component 8: shiritori_othello_game (Nihon_practice)
echo "8. shiritori_othello_game (Nihon_practice)"
if [ -f "/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip" ]; then
    echo "   ✓ Found zip (large - 1.8GB)"
    echo "   ⏳ Extracting (this may take a while)..."
    unzip -q "/Users/m1876041/Documents/Nihon_practice/shiritori_othello_game.zip" -d "$EXTRACTION_DIR/shiritori-othello-practice" 2>/dev/null || echo "   ⚠ Extract failed"
fi

echo ""
echo "📊 Analyzing Components..."
echo ""

# Generate component analysis
cat > "$ANALYSIS_DIR/component-inventory.md" << 'EOF'
# Nihongo Component Inventory

## Extracted Components

### 1. NihonSelfPace
**Source**: `/Users/m1876041/Documents/Github/zip/NihonSelfPace`
**Type**: Directory
**Purpose**: Firebase hosting project with multiple learning games

**Contents**:
- `firebase-hosting/` - Firebase deployment
- `stitch_nihongo_quest/` - Multiple versions of learning modules
- Games: shiritori, kawaii-logic

**Key Files to Extract**:
- Game implementations
- Learning modules
- UI components

### 2. Shiritori Game
**Source**: `Shiritori Game.zip`
**Type**: Game
**Purpose**: Word chain game in Japanese

**Integration**: Add to games collection

### 3. shiritori_othello_game (Github)
**Source**: `/Users/m1876041/Documents/Github/zip/shiritori_othello_game.zip`
**Type**: Combined game
**Purpose**: Shiritori + Othello gameplay

**Integration**: Add to games collection

### 4. kawaii_logic
**Source**: `kawaii_logic.zip`
**Type**: Logic puzzle game
**Purpose**: Learning through logic puzzles

**Integration**: Add to games collection

### 5. nihon_quest_mobile
**Source**: `nihon_quest_mobile.zip`
**Type**: Flutter mobile app
**Purpose**: Mobile Japanese learning app

**Key Features**:
- Retro-style games
- Mobile-optimized UI
- Offline support

**Integration**: Mobile app codebase

### 6. nihongo-quest-app
**Source**: `nihongo-quest-app.zip`
**Type**: Full-stack web app
**Purpose**: Main learning platform

**Key Features**:
- AI tutor (ChatGPT integration)
- Practice sessions
- Handwriting practice
- Backend API (FastAPI)

**Integration**: Primary codebase

### 7. pet_spirit
**Source**: `pet_spirit.zip`
**Type**: Gamification feature
**Purpose**: Virtual pet companion

**Integration**: Add as achievement/gamification feature

### 8. shiritori_othello_game (Nihon_practice)
**Source**: `shiritori_othello_game.zip` (1.8GB)
**Type**: Full game with assets
**Purpose**: Complete game implementation

**Integration**: Games collection with assets

## Deduplication Strategy

### Duplicates Identified:
1. **shiritori_othello_game** (2 versions)
   - Github version (smaller)
   - Nihon_practice version (full with assets)
   - **Action**: Use Nihon_practice version (more complete)

2. **kawaii_logic** (multiple locations)
   - In NihonSelfPace
   - Standalone zip
   - **Action**: Use most recent version

3. **shiritori implementations** (multiple)
   - Standalone game
   - In othello combo
   - In NihonSelfPace
   - **Action**: Consolidate into single implementation

## Integration Plan

### Phase 1: Core App Structure
- Use `nihongo-quest-app` as base
- Set up in `/platform/apps/nihongo`

### Phase 2: Add Games
- Integrate shiritori (deduplicated)
- Add othello
- Add kawaii logic puzzles
- Add pet spirit companion

### Phase 3: Mobile App
- Integrate `nihon_quest_mobile` Flutter code
- Ensure API compatibility

### Phase 4: Polish & Dedupe
- Remove duplicate code
- Consolidate UI components
- Unify authentication
- Merge databases

EOF

# Analyze directory structures
echo "📁 Analyzing directory structures..."

for dir in "$EXTRACTION_DIR"/*; do
    if [ -d "$dir" ]; then
        dirname=$(basename "$dir")
        echo "Analyzing: $dirname"
        tree -L 3 -I 'node_modules|.git|build|dist' "$dir" > "$ANALYSIS_DIR/${dirname}-structure.txt" 2>/dev/null || \
        find "$dir" -maxdepth 3 -type f -name "*.json" -o -name "*.ts" -o -name "*.tsx" -o -name "*.py" | head -50 > "$ANALYSIS_DIR/${dirname}-files.txt"
    fi
done

echo ""
echo "✅ Extraction Complete!"
echo ""
echo "📂 Workspace: $WORKSPACE_DIR"
echo "   - Extracted: $EXTRACTION_DIR"
echo "   - Analysis: $ANALYSIS_DIR"
echo ""
echo "📄 Next: Review analysis/component-inventory.md"
