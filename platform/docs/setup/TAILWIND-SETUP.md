# Tailwind CSS Setup - All Platform Apps

Complete Tailwind CSS configuration for all apps with dark mode support.

---

## ✅ What's Configured

All apps now have Tailwind CSS with:
- ✅ **Dark mode** support (class-based)
- ✅ **CSS variables** for theming
- ✅ **Responsive** utilities
- ✅ **Custom colors** (primary, secondary, accent, etc.)
- ✅ **Animations** (tailwindcss-animate)
- ✅ **PostCSS** processing

### Apps Configured
- ✅ **ledgerlens** - Financial tracking app
- ✅ **nihongo** - Japanese learning app  
- ✅ **veterans** - VA benefits app
- ✅ **vc-staff** - Workforce management app
- ✅ **www** - Marketing website

---

## 📦 Installation

### Install for All Apps at Once

```bash
# From platform root
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate --filter "./apps/*"
```

### Or Install Per App

```bash
# LedgerLens
cd apps/ledgerlens
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate

# Nihongo
cd apps/nihongo
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate

# Veterans
cd apps/veterans
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate

# VC-Staff
cd apps/vc-staff
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate

# WWW
cd apps/www
pnpm add -D tailwindcss postcss autoprefixer tailwindcss-animate
```

---

## 🎨 CSS Setup

### Create `styles/globals.css` in Each App

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 221.2 83.2% 53.3%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 217.2 91.2% 59.8%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 224.3 76.3% 48%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

### Import in `_app.tsx`

```typescript
import '@/styles/globals.css'
import type { AppProps } from 'next/app'

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}
```

---

## 🎯 Usage Examples

### Layout & Spacing

```tsx
<div className="container mx-auto px-4 py-8">
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    <div className="p-6">Content</div>
  </div>
</div>
```

### Colors

```tsx
{/* Theme-aware colors */}
<div className="bg-background text-foreground">
  <div className="bg-card text-card-foreground border border-border">
    <p className="text-muted-foreground">Muted text</p>
  </div>
</div>

{/* Standard colors */}
<div className="bg-blue-500 text-white">
  <button className="bg-green-600 hover:bg-green-700">
    Success
  </button>
</div>
```

### Typography

```tsx
<h1 className="text-4xl font-bold">Heading 1</h1>
<h2 className="text-3xl font-semibold">Heading 2</h2>
<p className="text-base text-gray-700 dark:text-gray-300">
  Paragraph text
</p>
<p className="text-sm text-muted-foreground">
  Small muted text
</p>
```

### Buttons

```tsx
<button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition">
  Primary Button
</button>

<button className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80">
  Secondary Button
</button>

<button className="px-4 py-2 border border-input bg-background hover:bg-accent hover:text-accent-foreground rounded-lg">
  Outline Button
</button>
```

### Cards

```tsx
<div className="bg-card text-card-foreground border border-border rounded-lg shadow-sm">
  <div className="p-6 border-b border-border">
    <h3 className="text-lg font-semibold">Card Title</h3>
  </div>
  <div className="p-6">
    <p>Card content goes here</p>
  </div>
</div>
```

### Forms

```tsx
<form className="space-y-4">
  <div>
    <label className="block text-sm font-medium mb-2">
      Email
    </label>
    <input
      type="email"
      className="w-full px-3 py-2 border border-input bg-background rounded-md focus:outline-none focus:ring-2 focus:ring-ring"
      placeholder="you@example.com"
    />
  </div>
  
  <button
    type="submit"
    className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
  >
    Submit
  </button>
</form>
```

### Responsive Design

```tsx
<div className="
  grid 
  grid-cols-1 
  sm:grid-cols-2 
  md:grid-cols-3 
  lg:grid-cols-4 
  gap-4
">
  {/* Responsive grid */}
</div>

<div className="
  text-base 
  sm:text-lg 
  md:text-xl 
  lg:text-2xl
">
  Responsive text
</div>

<div className="
  hidden 
  md:block
">
  Visible on medium screens and up
</div>
```

### Dark Mode

```tsx
{/* Automatic with CSS variables */}
<div className="bg-background text-foreground">
  Auto-adapts to theme
</div>

{/* Manual dark mode classes */}
<div className="bg-white dark:bg-gray-900 text-black dark:text-white">
  Manual dark mode
</div>
```

### Animations

```tsx
<div className="transition duration-300 ease-in-out hover:scale-105">
  Hover to scale
</div>

<div className="animate-pulse">
  Pulsing element
</div>

<div className="animate-spin">
  Spinning loader
</div>
```

### Flexbox & Grid

```tsx
{/* Flexbox */}
<div className="flex items-center justify-between gap-4">
  <div>Left</div>
  <div>Right</div>
</div>

<div className="flex flex-col space-y-4">
  <div>Item 1</div>
  <div>Item 2</div>
</div>

{/* Grid */}
<div className="grid grid-cols-3 gap-4">
  <div>1</div>
  <div>2</div>
  <div>3</div>
</div>
```

---

## 🎨 Custom Utilities

Add custom utilities to your Tailwind config:

```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      spacing: {
        '128': '32rem',
      },
      fontSize: {
        'xxs': '0.625rem',
      },
      colors: {
        'brand': {
          50: '#f0f9ff',
          500: '#3b82f6',
          900: '#1e3a8a',
        },
      },
    },
  },
}
```

---

## 🔧 Configuration Files

Each app has these files:

### `tailwind.config.js`
- Content paths for scanning
- Theme extensions
- Custom colors
- Animations
- Plugins

### `postcss.config.js`
- Tailwind CSS processing
- Autoprefixer for browser compatibility

### `styles/globals.css`
- Tailwind directives
- CSS variables for theming
- Base styles

---

## 📚 Common Patterns

### Container Pattern

```tsx
<div className="container mx-auto px-4 sm:px-6 lg:px-8">
  <div className="max-w-7xl mx-auto">
    {/* Content */}
  </div>
</div>
```

### Section Pattern

```tsx
<section className="py-12 md:py-20 bg-background">
  <div className="container mx-auto px-4">
    <h2 className="text-3xl font-bold mb-8">Section Title</h2>
    {/* Content */}
  </div>
</section>
```

### Hero Pattern

```tsx
<div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
  <div className="container mx-auto px-4 py-20 text-center">
    <h1 className="text-5xl md:text-6xl font-bold mb-4">
      Hero Title
    </h1>
    <p className="text-xl text-muted-foreground mb-8">
      Subtitle text
    </p>
    <button className="px-8 py-4 bg-primary text-primary-foreground rounded-lg text-lg font-semibold hover:bg-primary/90">
      Call to Action
    </button>
  </div>
</div>
```

---

## 🎨 Color Palette

### Theme Colors (Adapt to Dark Mode)
- `bg-background` / `text-foreground` - Base colors
- `bg-card` / `text-card-foreground` - Card backgrounds
- `bg-primary` / `text-primary-foreground` - Primary actions
- `bg-secondary` / `text-secondary-foreground` - Secondary actions
- `bg-accent` / `text-accent-foreground` - Accents
- `bg-muted` / `text-muted-foreground` - Muted/disabled
- `bg-destructive` / `text-destructive-foreground` - Errors/delete

### Standard Colors
- `bg-blue-500`, `text-blue-500` - Blues
- `bg-green-500`, `text-green-500` - Greens
- `bg-red-500`, `text-red-500` - Reds
- `bg-yellow-500`, `text-yellow-500` - Yellows
- `bg-purple-500`, `text-purple-500` - Purples
- `bg-gray-500`, `text-gray-500` - Grays

---

## ✅ Verification

Test your setup:

```tsx
// pages/test.tsx
export default function TailwindTest() {
  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="container mx-auto">
        <h1 className="text-4xl font-bold mb-8">Tailwind CSS Test</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-card border border-border rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Card 1</h3>
            <p className="text-muted-foreground">This card uses theme colors</p>
          </div>
          
          <div className="p-6 bg-blue-500 text-white rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Card 2</h3>
            <p>This card uses standard colors</p>
          </div>
          
          <div className="p-6 bg-gradient-to-br from-purple-500 to-pink-500 text-white rounded-lg">
            <h3 className="text-xl font-semibold mb-2">Card 3</h3>
            <p>This card uses gradients</p>
          </div>
        </div>

        <div className="mt-8 space-x-4">
          <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90">
            Primary
          </button>
          <button className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80">
            Secondary
          </button>
          <button className="px-4 py-2 border border-input bg-background hover:bg-accent rounded-lg">
            Outline
          </button>
        </div>
      </div>
    </div>
  )
}
```

Visit http://localhost:3000/test to verify!

---

## 📖 Resources

- **Tailwind CSS Docs**: https://tailwindcss.com/docs
- **Playground**: https://play.tailwindcss.com
- **Component Examples**: https://tailwindui.com
- **Cheat Sheet**: https://nerdcave.com/tailwind-cheat-sheet

---

## 🚀 Next Steps

1. **Install dependencies** in each app
2. **Import globals.css** in `_app.tsx`
3. **Start using** Tailwind classes
4. **Add shadcn/ui** components (optional)
5. **Customize** theme in `tailwind.config.js`

---

**Tailwind CSS is ready across all your apps!** 🎨

Use utility classes to build beautiful, responsive, dark-mode-ready UIs.
