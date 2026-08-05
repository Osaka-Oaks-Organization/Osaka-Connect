# 🎯 Complete Site Structure & Routing Guide

## ✅ What's Implemented

Your complete Osaka Oaks website with:
- ✅ Hash routing for single-page sections
- ✅ Page routing for separate pages
- ✅ Bilingual support (EN / 日本語)
- ✅ Professional design matching your screenshots
- ✅ All sections from your images

---

## 📂 Site Structure

### **Main Pages** (Next.js App Router)

```
/                     → Landing page with all sections
/about               → About Osaka Oaks & Leadership
/services            → Services overview & details
/insights            → Blog/insights articles
/login               → Sign in to VeteransConnect
/dashboard           → Dashboard (authenticated)
/claims              → Claims tracking
/benefits            → Benefits overview
/service-history     → Service history
/profile             → User profile
```

### **Hash Routes** (Single-page sections on `/`)

```
/#home               → Hero section
/#services           → Services grid (4 cards)
/#about              → Leadership section
/#capabilities       → Capabilities statement
/#industries         → Industries served
/#contact            → Contact form
```

---

## 🎨 Sections Implemented

### **1. Hero Section** (`#home`)
- Veteran-Led. Security-Cleared. Globally Connected.
- Bilingual tagline (English + Japanese)
- CTA buttons
- Credentials bar at bottom

### **2. Services Section** (`#services`)
- 4 service cards with numbers (01-04):
  - Cybersecurity & Risk Management
  - Defense & Government Consulting
  - U.S.–Japan Cross-Border Advisory
  - Security Clearance & Compliance

### **3. Leadership Section** (`#about`)
- CEO profile: Jarrel Spiller
- Marine's discipline, diplomat's reach
- Credentials grid
- NAICS codes

### **4. Capabilities Statement** (`#capabilities`)
- Government-contract ready document
- Company details (UEI, CAGE, etc.)
- Core competencies
- Differentiators
- PDF download button

### **5. Video Capability Section**
- Interactive capability video placeholder
- "Three disciplines. One partner."
- 65-second presentation teaser
- Download 15-slide deck button

### **6. Industries Section** (`#industries`)
- Target markets:
  - Federal agencies & primes
  - Defense & cybersecurity programs
  - State & local government
  - U.S.–Japan enterprise & education

### **7. Japanese Services Section**
- 日本語でのサービス / SERVICES IN JAPANESE
- 大阪オークス合同会社へようこそ
- 3 service cards in Japanese (壱、弐、参)

### **8. VeteransConnect Section**
- Portal feature showcase
- 6 feature cards
- Quick action buttons
- Links to dashboard, claims, benefits, etc.

### **9. Secure Access Section**
- "Simple by Design"
- 3-step process:
  1. Sign in securely
  2. Complete your profile
  3. Take the next step
- CTA box: "Your service continues to matter"

### **10. Contact Section** (`#contact`)
- Request a consultation
- Contact information
- Jarrel Spiller, CEO
- Email, phone, address
- CTA button

### **11. Footer**
- Company info
- Service links
- Resources
- Credentials bar
- Legal footer with UEI, CAGE, SAM.gov status

---

## 🔗 Routing System

### **Dual Routing**

Your site uses **two routing systems together**:

#### 1. **Hash Routing** (Client-side, same page)
```tsx
<a href="#services" onClick={handleHashClick}>
  Services
</a>
```
- Smooth scrolls to section
- URL updates: `/#services`
- No page reload
- Perfect for landing page sections

#### 2. **Page Routing** (Next.js App Router)
```tsx
<Link href="/about">
  About
</Link>
```
- Navigates to separate page
- URL updates: `/about`
- Full page load
- Perfect for detailed content pages

---

## 🎯 Navigation Logic

### **LandingNav Component**

```tsx
const NAV_LINKS = [
  { href: '/', label: 'Home', type: 'page' },
  { href: '/about', label: 'About', type: 'page' },
  { href: '/services', label: 'Services', type: 'page' },
  { href: '/#capabilities', label: 'Capabilities', type: 'hash' },
  { href: '/#industries', label: 'Industries', type: 'hash' },
  { href: '/insights', label: 'Insights', type: 'page' },
  { href: '/#contact', label: 'Contact', type: 'hash' },
];
```

**Key Features:**
- ✅ Active link highlighting
- ✅ Hash change detection
- ✅ Pathname tracking
- ✅ Smooth scrolling
- ✅ Bilingual toggle (EN / 日本語)

---

## 🎨 Colored Hash Tags

### **CSS Classes for Section Types**

```css
.section-dark {
  background: linear-gradient(135deg, var(--ink) 0%, var(--navy) 100%);
  color: #f4f7fb;
}

.section-light {
  background: #fff;
}

.section {
  background: var(--paper);
}
```

### **Visual Indicators**

Each section type has distinct styling:
- 🌙 **Dark sections**: Navy gradient background
- ☀️ **Light sections**: White background
- 📄 **Default sections**: Paper (off-white) background

---

## 🔄 System Linking

### **Cross-Linking Between Systems**

#### From Pages → Hash Sections:
```tsx
<Link href="/#capabilities">
  View Capabilities
</Link>
```

#### From Hash Sections → Pages:
```tsx
<Link href="/services">
  Learn More
</Link>
```

#### Hash to Hash (Same Page):
```tsx
<a href="#contact" onClick={handleHashClick}>
  Contact Us
</a>
```

---

## 📝 File Structure

```
app/
├── page.tsx                    # Landing page with all sections
├── about/
│   └── page.tsx               # About page
├── services/
│   └── page.tsx               # Services page
├── insights/
│   └── page.tsx               # Insights/blog page
├── login/
│   └── page.tsx               # Login page
├── dashboard/
│   └── page.tsx               # Dashboard (existing)
├── claims/
│   └── page.tsx               # Claims (existing)
├── benefits/
│   └── page.tsx               # Benefits (existing)
├── service-history/
│   └── page.tsx               # Service history (existing)
└── profile/
    └── page.tsx               # Profile (existing)

src/components/
├── LandingNav.tsx             # Main navigation
├── AppShell.tsx               # App shell for authenticated pages
├── Footer.tsx                 # Site footer
└── sections/
    ├── HeroSection.tsx
    ├── ServicesSection.tsx
    ├── LeadershipSection.tsx
    ├── CapabilitiesSection.tsx
    ├── IndustriesSection.tsx
    ├── JapaneseServicesSection.tsx
    ├── VideoCapabilitySection.tsx
    ├── VeteransConnectSection.tsx
    ├── SecureAccessSection.tsx
    └── ContactSection.tsx
```

---

## 🧪 Testing URLs

### **Page Routes:**
```
http://localhost:8090/              ← Landing page
http://localhost:8090/about         ← About page
http://localhost:8090/services      ← Services page
http://localhost:8090/insights      ← Insights page
http://localhost:8090/login         ← Login page
```

### **Hash Routes:**
```
http://localhost:8090/#home         ← Hero
http://localhost:8090/#services     ← Services grid
http://localhost:8090/#about        ← Leadership
http://localhost:8090/#capabilities ← Capabilities
http://localhost:8090/#industries   ← Industries
http://localhost:8090/#contact      ← Contact
```

---

## 🎯 Bilingual Support

### **Language Toggle**

```tsx
<div style={{ display: 'flex', gap: '0.5rem' }}>
  <span style={{ fontWeight: 600 }}>EN</span>
  <span>/</span>
  <span style={{ opacity: 0.7 }}>日本語</span>
</div>
```

### **Japanese Sections**

- ✅ Japanese services section (日本語でのサービス)
- ✅ Japanese tagline in hero
- ✅ Japanese service cards (壱、弐、参)
- ✅ Language selector in nav

---

## 🚀 How to Use

### **Start Dev Server:**
```bash
npm run dev
# Open: http://localhost:8090/
```

### **Navigate:**

1. **Home page**: Click "Home" in nav or visit `/`
2. **Hash sections**: Click "Capabilities", "Industries", "Contact" 
3. **Separate pages**: Click "About", "Services", "Insights"
4. **Login**: Click "Request a Consultation" or visit `/login`
5. **Portal**: Sign in to access dashboard, claims, etc.

---

## ✅ Complete Feature List

### **✅ Routing:**
- Hash routing for landing sections
- Page routing for separate pages
- Mixed routing (hash + page)
- Active link highlighting
- Smooth scrolling
- Browser back/forward support

### **✅ Sections:**
- Hero with credentials
- Services grid (01-04)
- Leadership profile
- Capabilities statement
- Video capability showcase
- Industries list
- Japanese services
- VeteransConnect portal
- Secure access flow
- Contact form
- Footer with links

### **✅ Design:**
- Sticky header with offset
- Dark/light section alternation
- Responsive grid layouts
- Hover effects on cards
- Professional typography
- Gold accent color (#c4a35a)
- Navy/ink color scheme

### **✅ UX:**
- Smooth scroll behavior
- `scroll-margin-top` for sticky header
- Active nav highlighting
- Bilingual support
- Mobile responsive
- Accessible navigation

---

## 📊 Section IDs Reference

Quick reference for all hash-navigable sections:

```
#home         → Hero section
#services     → Services grid
#about        → Leadership
#capabilities → Capabilities statement
#industries   → Industries list
#contact      → Contact form
```

---

## 🎨 Color Hashtags System

### **Section Type Indicators:**

```tsx
// Dark sections (navy gradient)
<section id="services" className="section-dark">

// Light sections (white)
<section id="about" className="section-light">

// Default sections (paper)
<section id="capabilities" className="section">
```

### **Visual Pattern:**

```
🌙 Hero (dark)
🌙 Services (dark)
☀️ Leadership (light)
📄 Capabilities (paper)
🌙 Video (dark)
🌙 Industries (dark)
🌙 Japanese (dark)
☀️ VeteransConnect (light)
☀️ Secure Access (light)
🌙 Contact (dark)
📋 Footer (ink/black)
```

---

## 🔥 **Ready to Test!**

Your complete Osaka Oaks website is now live with:

✅ 11 sections on landing page
✅ 4 separate content pages
✅ Hash + page routing
✅ Bilingual support
✅ Professional design
✅ All screenshots implemented

**Test at: http://localhost:8090/**

🚀
