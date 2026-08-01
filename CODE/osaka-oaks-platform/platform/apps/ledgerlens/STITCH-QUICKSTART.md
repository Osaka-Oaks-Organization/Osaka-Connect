# 🚀 Stitch Quick Start (5 Minutes)

Get your Stitch designs running in LedgerLens in 5 minutes!

---

## ⚡ Quick Setup

### 1. Update Tailwind Config (2 min)

Edit `tailwind.config.ts` and add Stitch colors to the `extend.colors` section:

```typescript
colors: {
  // ... existing colors ...
  
  // Add Stitch colors:
  'surface-tint': '#57d6f6',
  'surface-dim': '#10131c',
  'surface-variant': '#31353e',
  'surface-bright': '#363943',
  'surface-container-high': '#262a33',
  'outline-variant': '#404659',
  'on-surface-variant': '#c0c6dc',
  'outline': '#8a90a5',
  'surface-container': '#1c1f28',
  'on-background': '#e0e2ee',
  'surface-container-low': '#181b24',
  'surface-lowest': '#0b0e16',
  'surface-container-highest': '#31353e',
  
  // Keep your existing primary/secondary if you want, or use Stitch's:
  primary: '#57d6f6',
  secondary: '#85d1e8',
  tertiary: '#b0c6ff',
}
```

### 2. Add Material Icons (1 min)

Edit `src/app/layout.tsx` and add to `<head>`:

```typescript
<head>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
  />
</head>
```

### 3. Create Test Page (2 min)

Create `src/app/stitch-test/page.tsx`:

```typescript
export default function StitchTest() {
  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <h1 className="text-4xl font-bold text-primary mb-4">
        Stitch Design Test
      </h1>
      
      <div className="flex items-center gap-4 mb-8">
        <span className="material-symbols-outlined text-primary text-4xl">
          account_balance
        </span>
        <span className="material-symbols-outlined text-secondary text-4xl">
          trending_up
        </span>
        <span className="material-symbols-outlined text-tertiary text-4xl">
          savings
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Test Card 1 */}
        <div className="bg-surface-container border border-outline-variant rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-on-surface-variant uppercase tracking-wide">
              Total Income
            </span>
            <span className="material-symbols-outlined text-primary">
              trending_up
            </span>
          </div>
          <div className="text-3xl font-bold text-primary mb-2">
            $12,485
          </div>
          <p className="text-sm text-on-surface-variant">
            This month
          </p>
        </div>

        {/* Test Card 2 */}
        <div className="bg-surface-container border border-outline-variant rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-on-surface-variant uppercase tracking-wide">
              Expenses
            </span>
            <span className="material-symbols-outlined text-secondary">
              payments
            </span>
          </div>
          <div className="text-3xl font-bold text-secondary mb-2">
            $8,120
          </div>
          <p className="text-sm text-on-surface-variant">
            65% of income
          </p>
        </div>

        {/* Test Card 3 */}
        <div className="bg-surface-container border border-outline-variant rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-on-surface-variant uppercase tracking-wide">
              Savings Rate
            </span>
            <span className="material-symbols-outlined text-tertiary">
              savings
            </span>
          </div>
          <div className="text-3xl font-bold text-tertiary mb-2">
            35%
          </div>
          <p className="text-sm text-on-surface-variant">
            Above target
          </p>
        </div>
      </div>

      <div className="mt-8 p-4 bg-surface-container-high rounded-lg">
        <h2 className="text-xl font-bold mb-2 text-primary">
          ✅ If you can see:
        </h2>
        <ul className="list-disc list-inside text-on-surface-variant space-y-1">
          <li>Material Icons (the icons above)</li>
          <li>Stitch colors (blue primary, teal secondary)</li>
          <li>Dark background</li>
          <li>3 cards in a grid</li>
        </ul>
        <p className="mt-4 text-on-background">
          <strong>Then Stitch is working!</strong> You can now integrate the full components.
        </p>
      </div>
    </div>
  );
}
```

### 4. Test It

```bash
# Start dev server
pnpm dev

# Visit in browser
open http://localhost:3001/stitch-test
```

**Expected result:**
- Dark background
- Blue/teal colors
- Material icons visible
- 3 stat cards in a grid

---

## ✅ If It Works

Great! Now you can:

1. **Read the full guide:** `STITCH-INTEGRATION-GUIDE.md`
2. **Start converting components** from the HTML files
3. **Create new pages** with Stitch designs

---

## ❌ If It Doesn't Work

### Icons Not Showing?
- Check browser DevTools → Network tab
- Make sure Google Fonts loaded
- Clear cache and refresh

### Colors Wrong?
- Make sure you ran `pnpm dev` after updating `tailwind.config.ts`
- Tailwind needs restart to pick up new colors
- Check browser inspector - are the classes applied?

### Page Not Found?
- Make sure you created `src/app/stitch-test/page.tsx`
- Check file path is correct
- Restart dev server

---

## 📚 What's Next?

### Option A: Copy Full Designs
1. Open any HTML file in `stitch_raw/`
2. Copy the `<body>` content
3. Convert `class=` to `className=`
4. Fix self-closing tags (`<img>` → `<img />`)
5. Paste into a new page

### Option B: Use Component Library
1. Read `STITCH-INTEGRATION-GUIDE.md`
2. Create reusable components
3. Build pages from components

### Option C: Hybrid Approach (Recommended)
1. Start with the test page above
2. Copy pieces from HTML as needed
3. Gradually build component library

---

## 🎯 Quick Wins

Here are the easiest pieces to copy:

1. **Color scheme** - Already done! ✅
2. **Icons** - Already done! ✅
3. **Stat cards** - Copy from test page above
4. **Navigation** - See `STITCH-INTEGRATION-GUIDE.md`
5. **Full layouts** - See the HTML files

---

## 🚀 Ready for More?

Once the test page works, dive into:
- `STITCH-INTEGRATION-GUIDE.md` - Complete integration guide
- `stitch_raw/*.html` - Full design files to convert
- `stitch_raw/*.png` - Visual reference

Good luck! 🎨
