# 🚀 Quick Start - Modern Portal

## ⚠️ Docker Desktop Issue Detected

Docker Desktop needs to be restarted before building the portal.

---

## 🔄 **Step 1: Restart Docker Desktop**

### macOS

1. Open **Docker Desktop** app
2. Click **Restart** or quit and reopen
3. Wait for Docker to show "Running" status

### Verify Docker is Running

```bash
docker ps
# Should show running containers or empty list (no error)
```

---

## 🏗️ **Step 2: Build the Portal**

```bash
# Navigate to project
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans

# Clean up (optional)
docker system prune -f

# Build and start container
docker compose up --build -d

# Wait for healthy status (30-60 seconds)
docker ps | grep veterans-prod

# Check health
curl http://localhost:3003/api/health
```

**Expected output:**

```json
{
  "ok": true,
  "app": "veterans",
  "version": "1.0.0"
}
```

---

## 🎯 **Step 3: Access the Portal**

### Homepage

```bash
open http://localhost:3003/
```

### Modern Portal Dashboard

```bash
open http://localhost:3003/portal
```

### Workforce Portal

```bash
open http://localhost:3003/workforce
```

---

## 🔐 **Step 4: Login**

### For Staff/Admin (Okta)

1. Go to http://localhost:3003/
2. Click **"Staff — Sign in with Okta"**
3. Login as: `jarrel.spiller@osakaoaks.org`
4. After login → Redirects to `/workforce`

### For Veterans (Login.gov)

1. Go to http://localhost:3003/
2. Click **"Veterans — Sign in with Login.gov"**
3. Complete Login.gov authentication
4. After login → Redirects to `/dashboard`

---

## ✅ **Step 5: Test the Portal**

### Check Session

```bash
curl -s http://localhost:3003/api/auth/me | jq
```

**Expected output (if logged in):**

```json
{
  "ok": true,
  "person_id": "usr_...",
  "roles": ["admin", "staff", "user"],
  "display_name": "Your Name",
  "verified_email": "you@example.com"
}
```

### Test Navigation

Visit these pages:

- `/portal` - Modern dashboard with grid layout
- `/workforce` - Workforce portal (staff/admin)
- `/dashboard` - Veteran dashboard
- `/claims` - Claims page
- `/benefits` - Benefits page

---

## 📊 **What You'll See**

### Portal Page Features

#### Hero Banner

- Gradient background with decorative elements
- Personalized welcome message
- Role-based subtitle

#### Stats Grid (4 columns)

- **Active Claims:** Count with trend indicator
- **Benefits:** Monthly total amount
- **Documents:** Upload count
- **Messages:** Unread count with badge

#### Quick Actions (3x2 grid)

- File a Claim
- Check Benefits
- Find Facilities
- VA Forms
- Service History
- Update Profile

#### Workforce Tools (Admin/Staff only)

- Staff Console
- Admin Console
- Okta Dashboard (external link)

#### Recent Activity

- Timeline of recent actions
- Status indicators
- Hover effects

### Responsive Design

- **Mobile:** Single column, stacked layout
- **Tablet:** 2-column grid
- **Desktop:** Full 3-4 column layout

---

## 🎨 **Layout Components Available**

### 1. Hero Banner

```tsx
<Hero title="Welcome" subtitle="Portal" description="Your dashboard" gradient={true} />
```

### 2. Sidebar Navigation

```tsx
<Sidebar items={navItems} userRoles={['admin']} collapsed={false} />
```

### 3. Dashboard Grid

```tsx
<DashboardGrid columns={4}>
  <StatCard title="Claims" value="3" />
  <StatCard title="Benefits" value="$2,450" />
</DashboardGrid>
```

### 4. Action Cards

```tsx
<ActionCard
  title="File a Claim"
  description="Start new application"
  href="/claims/new"
  icon={Icons.Claims}
/>
```

### 5. Footer

```tsx
<Footer sections={footerSections} showSocial={true} />
```

---

## 🛠️ **Troubleshooting**

### Docker Build Fails

```bash
# Check Docker is running
docker ps

# Clean everything
docker system prune -a

# Rebuild
docker compose up --build -d
```

### Port 3003 Already in Use

```bash
# Find process
lsof -ti:3003

# Kill process
kill -9 $(lsof -ti:3003)

# Restart container
docker compose up -d
```

### Container Won't Start

```bash
# Check logs
docker logs veterans-prod

# Check environment
docker exec veterans-prod printenv | grep -E "OKTA|SESSION"

# Restart
docker restart veterans-prod
```

### Page Shows 404

```bash
# Verify container is running
docker ps | grep veterans

# Check health
curl http://localhost:3003/api/health

# Check Next.js is serving
curl -I http://localhost:3003/portal
```

---

## 📁 **Files Created**

### Layout Components

```
src/components/layout/
├── Hero.tsx              # Hero banner with gradient
├── Footer.tsx            # Site footer with links
├── Sidebar.tsx           # Collapsible sidebar
├── AppShell.tsx          # Main layout wrapper
├── DashboardGrid.tsx     # Grid system components
└── index.ts              # Component exports
```

### Pages

```
app/
├── portal/page.tsx       # Modern dashboard (NEW!)
├── workforce/page.tsx    # Workforce portal
└── dashboard/page.tsx    # Veteran dashboard (existing)
```

### Documentation

```
docs/
├── MODERN_PORTAL_SETUP.md          # Full component docs
└── OKTA_USER_LANDING_PAGES.md      # Landing page guide
```

---

## 🎯 **Testing Checklist**

- [ ] Docker Desktop restarted
- [ ] Container built successfully
- [ ] Container shows "healthy" status
- [ ] Health endpoint returns `{"ok": true}`
- [ ] Homepage loads at http://localhost:3003/
- [ ] Portal loads at http://localhost:3003/portal
- [ ] Login with Okta works
- [ ] Session API returns user info
- [ ] Sidebar navigation works
- [ ] All cards are clickable
- [ ] Responsive design works (resize browser)
- [ ] Footer displays correctly

---

## 📊 **Component Summary**

| Component         | Purpose        | Features                       |
| ----------------- | -------------- | ------------------------------ |
| **Hero**          | Banner section | Gradient, decorations, actions |
| **Footer**        | Site footer    | Links, social, responsive      |
| **Sidebar**       | Navigation     | Collapsible, role-based, icons |
| **AppShell**      | Layout wrapper | Sidebar + content + footer     |
| **DashboardGrid** | Grid system    | 1-4 columns, responsive        |
| **StatCard**      | Metrics        | Value, trend, icon             |
| **ActionCard**    | CTA cards      | Title, description, link       |
| **Container**     | Max-width      | sm to full sizes               |

---

## 🚀 **Commands to Run Now**

```bash
# 1. Restart Docker Desktop (via app)

# 2. Build container
cd /Users/m1876041/Documents/MYHOME/CODE/platform/apps/veterans
docker compose up --build -d

# 3. Wait for healthy
sleep 30
docker ps | grep veterans-prod

# 4. Test health
curl http://localhost:3003/api/health | jq

# 5. Open portal
open http://localhost:3003/portal

# 6. Login and test
open http://localhost:3003/api/auth/okta
```

---

## ✅ **Success Criteria**

You'll know it's working when:

1. ✅ Docker container shows `(healthy)` status
2. ✅ Health endpoint returns `{"ok": true}`
3. ✅ Portal page loads with hero banner
4. ✅ Sidebar appears on left side
5. ✅ Stats cards show in 4-column grid
6. ✅ Action cards show in 3-column grid
7. ✅ Footer appears at bottom
8. ✅ Login redirects to appropriate page
9. ✅ Role-based sections appear correctly
10. ✅ Responsive design works on mobile

---

## 📖 **Full Documentation**

See `docs/MODERN_PORTAL_SETUP.md` for:

- Complete component API reference
- Design system guidelines
- Customization examples
- Advanced usage patterns

---

**🎉 Your modern portal is ready! Just restart Docker and build!**
