# Theme Toggle & AI Agent — Quick Reference

**Status:** ✅ Both features already implemented and working

---

## Components Location

| Feature               | File                               | Used In                    |
| --------------------- | ---------------------------------- | -------------------------- |
| **Theme Toggle**      | `src/components/ThemeToggle.tsx`   | `AppShell` (line 101)      |
| **Floating AI Agent** | `src/components/FloatingAgent.tsx` | `AppShell` (line 240)      |
| **Theme Provider**    | `src/components/ThemeProvider.tsx` | `app/layout.tsx` (line 23) |

---

## How They Work

### Theme Toggle

**Location:** Top navigation bar (right side)  
**Icons:**

- 🌙 Moon icon = currently in light mode (click to switch to dark)
- ☀️ Sun icon = currently in dark mode (click to switch to light)

**Keyboard:** Click the icon or tab to it and press Enter

**Persistence:** Your choice is saved to `localStorage` as `oo-theme`

**CSS Variables:** See `app/globals.css` lines 3-78 for all theme tokens

---

### Floating AI Agent

**Location:** Fixed at bottom-right corner  
**Button:** Circle button with "AI" text  
**Opens:** Chat panel with quick links + AI assistant

**Quick Links (no AI call needed):**

- Capabilities
- Contracting data
- Capability statement
- Teaming
- Contact capture

**AI Features:**

- Ask questions about Osaka Oaks capabilities
- Get directed to the right page
- 120-word limit on responses
- Refuses CUI/classified/sensitive questions
- Powered by `/api/llm` endpoint (OpenRouter/Groq)

**Keyboard:**

- Press `Escape` to close
- Submit with `Enter` (or click Send)

**Styling:** See `app/globals.css` lines 643-720

---

## Your Current Styling

### Desktop Navigation (≥1024px)

```css
.site-header {
  position: sticky;
  top: 0;
  background: #0b1624; /* Navy blue — matches both themes */
  border-bottom: 1px solid #243447;
}
```

**Horizontal nav** appears at ≥1024px width  
**Vertical mobile menu** appears at <1024px width

### Theme Colors

| Element    | Light Mode       | Dark Mode                |
| ---------- | ---------------- | ------------------------ |
| Background | `#eef2f6` (fog)  | `#0c1219` (deep navy)    |
| Text       | `#0f1c2e` (ink)  | `#e8eef5` (light)        |
| Header     | `#0b1624` (navy) | `#0b1624` (same)         |
| Accent     | `#c4a35a` (gold) | `#d4b56a` (lighter gold) |

---

## Troubleshooting

### "Navigation looks vertical/stacked"

**Cause:** Mobile menu is open OR browser width < 1024px  
**Fix:**

1. Close mobile menu (click `✕` or hamburger icon)
2. Widen browser window past 1024px
3. The desktop horizontal nav will appear

### "Theme toggle doesn't show"

**Check:**

1. `ThemeToggle` is imported in `AppShell.tsx` (line 11)
2. It's rendered in nav actions (line 101)
3. CSS `.icon-btn` class exists (line 345-361 in globals.css)

If missing, verify `src/components/ThemeToggle.tsx` exists

### "Floating AI agent doesn't work"

**Check:**

1. `/api/llm` endpoint exists and has API keys
2. `FloatingAgent` is imported (line 9) and rendered (line 240) in `AppShell`
3. CSS `.float-agent` and `.float-btn` exist (line 644-720)

**API Keys Required:**

```bash
# .env.local
OPENROUTER_API_KEY=sk-or-v1-...
# OR
GROQ_API_KEY=gsk_...
```

---

## How to Test

### 1. Theme Toggle

```bash
# Visit any page
open http://localhost:3003

# Click the sun/moon icon in the header (top-right)
# Page should switch between light and dark mode
# Reload — your choice should persist
```

### 2. AI Agent

```bash
# Click the circular "AI" button at bottom-right
# Panel should slide up
# Try quick links (no API call)
# Type "What are your capabilities?" and send
# Should get AI response
```

---

## Styling Customization

### Change Theme Colors

Edit `app/globals.css` lines 3-78:

```css
:root,
[data-theme='light'] {
  --ink: #0f1c2e; /* Main text color */
  --gold: #c4a35a; /* Accent color */
  --paper: #eef2f6; /* Background */
  /* ... */
}

[data-theme='dark'] {
  --ink: #e8eef5; /* Light text */
  --gold: #d4b56a; /* Lighter accent */
  --paper: #0c1219; /* Dark background */
  /* ... */
}
```

### Change AI Agent Position

Edit `app/globals.css` lines 644-653:

```css
.float-agent {
  position: fixed;
  right: 1.1rem; /* Change this */
  bottom: 1.1rem; /* Or this */
  z-index: 60;
}
```

### Change AI Agent Button Style

Edit `app/globals.css` lines 654-671:

```css
.float-btn {
  width: 3.25rem; /* Size */
  height: 3.25rem;
  border-radius: 999px; /* Circular */
  background: linear-gradient(...); /* Gradient */
  color: #f1f5f9;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
}
```

---

## Architecture Notes

### Theme System

1. **Initialization Script** (`app/layout.tsx` line 14)
   - Runs before React hydrates
   - Prevents flash of wrong theme
   - Reads `localStorage.getItem('oo-theme')`
   - Falls back to system preference

2. **Theme Provider** (`src/components/ThemeProvider.tsx`)
   - React context for theme state
   - `useTheme()` hook
   - `toggleTheme()` function
   - Saves to localStorage

3. **CSS Custom Properties**
   - All colors defined as CSS variables
   - `[data-theme='light']` selector
   - `[data-theme='dark']` selector
   - No JavaScript color switching

### AI Agent System

1. **Component** (`FloatingAgent.tsx`)
   - Client-side only (`'use client'`)
   - State: `open`, `msgs`, `busy`
   - Quick links array (static routes)
   - System prompt (line 15-18)

2. **API Route** (`/api/llm`)
   - Server-side LLM call
   - OpenRouter or Groq
   - Streaming not implemented (returns full text)
   - Rate limiting recommended

3. **Security**
   - System prompt constrains responses
   - Refuses CUI/classified questions
   - 120-word limit
   - API keys never exposed to browser

---

## Desktop vs Mobile Behavior

| Screen Width          | Navigation         | Theme Toggle | AI Agent |
| --------------------- | ------------------ | ------------ | -------- |
| **≥1024px** (desktop) | Horizontal nav bar | Visible      | Visible  |
| **<1024px** (mobile)  | Hamburger menu     | Visible      | Visible  |

**Mobile Menu:**

- Hamburger icon (☰) triggers dropdown
- Vertical list of all links
- Closes on route change
- Closes on Escape key

---

## Related Documentation

- `docs/AI_INFERENCE_PROVIDERS.md` — Hosted LLM setup (OpenRouter, Groq)
- `docs/UI_UX_DESIGN_REFERENCE.md` — Full UI/UX terminology
- `app/globals.css` — All theme and component styles
- `src/routes/registry.ts` — Site navigation structure

---

## Quick Fixes for Common Issues

### Issue: "Everything looks gray and unstyled"

**Solution:** CSS not loading. Check:

```bash
# Verify globals.css is imported
cat app/layout.tsx | grep globals.css

# Should see: import './globals.css';
```

### Issue: "Header shows all links stacked vertically"

**Solution:** Mobile menu is open on desktop

1. Resize browser to >1024px width
2. Or click hamburger icon to close menu
3. Desktop horizontal nav should appear

### Issue: "Theme toggle button shows but doesn't work"

**Solution:** ThemeProvider not wrapping app  
Check `app/layout.tsx` line 23:

```tsx
<ThemeProvider>{children}</ThemeProvider>
```

### Issue: "AI agent button shows but clicking does nothing"

**Check console for errors:**

```bash
# In browser DevTools
Console → filter for "FloatingAgent" or fetch errors
```

**Common cause:** `/api/llm` endpoint missing or API keys not set

---

**Last Updated:** 2026-08-03  
**Status:** ✅ Production-ready
