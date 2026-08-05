# Profile and Video Setup

## ✅ What Was Added

### 1. About Page (`/about`)
- **CEO Profile Section**: Professional profile card with credentials
- **Company Overview**: Video player placeholder section
- **Mission Statement**: SDVOSB certification and company values
- **Contact Information**: Email, phone, and location

### 2. Navigation Updates
- Added "About" link to main navigation
- Updated Sign In button to use Okta (`/api/auth/okta`)
- Added "Learn more about our team" link on landing page

### 3. Profile Assets
Created `public/images/` directory for profile image storage.

---

## 🖼️ Add Your Profile Image

### Option 1: Using the Provided Photo
1. Save the professional headshot photo as:
   ```
   /Users/jarrel/Documents/Jarrel-knowleedge-HUB/CODE/osaka-oaks-platform/platform/apps/veterans/public/images/jarrel-spiller.jpg
   ```

2. Update the About page to use the image:

In `@/app/about/page.tsx:68`, replace the placeholder div with:

```tsx
<div style={{
  width: 240,
  height: 240,
  borderRadius: '50%',
  border: '4px solid var(--gold)',
  flexShrink: 0,
  position: 'relative',
  overflow: 'hidden',
}}>
  <Image
    src="/images/jarrel-spiller.jpg"
    alt="Jarrel Spiller"
    width={240}
    height={240}
    style={{ objectFit: 'cover' }}
  />
</div>
```

### Option 2: Keep the "JS" Monogram
The current placeholder shows a professional "JS" monogram in brand colors, which works as a temporary solution.

---

## 🎥 Add Company Overview Video

### Option 1: Embed Existing Video (Recommended)
If you have the video hosted (YouTube, Vimeo, etc.):

1. Update `@/app/about/page.tsx:29-42`:

```tsx
<div style={{
  width: '100%',
  aspectRatio: '16/9',
  borderRadius: 8,
  overflow: 'hidden',
}}>
  <iframe
    width="100%"
    height="100%"
    src="https://www.youtube.com/embed/YOUR_VIDEO_ID"
    title="Osaka Oaks Company Overview"
    frameBorder="0"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
    allowFullScreen
  />
</div>
```

### Option 2: Self-Hosted Video
1. Place video file in `public/videos/osaka-oaks-overview.mp4`
2. Update the About page:

```tsx
<video
  controls
  style={{
    width: '100%',
    borderRadius: 8,
  }}
>
  <source src="/videos/osaka-oaks-overview.mp4" type="video/mp4" />
  Your browser does not support the video tag.
</video>
```

### Option 3: React Animation System (Advanced)
The Descript animation files you provided are complex. To integrate:

1. Create `@/components/OsakaOaksVideo.tsx`
2. Copy the animation code from `video.jsx`
3. Adapt to Next.js (requires React 18+ and client-side rendering)
4. Add required fonts to `layout.tsx`

---

## 🎨 Styling

The About page uses CSS custom properties defined in your global styles:
- `var(--navy)` - Navy blue (#0a1830)
- `var(--gold)` - Federal gold (#c8a24a)
- `var(--paper)` - Warm white (#f4f1e9)

These match the Osaka Oaks brand colors from your video files.

---

## 🧪 Test the About Page

1. Ensure Next.js dev server is running:
   ```bash
   npm run dev
   ```

2. Navigate to: `http://localhost:8090/about`

3. Or click "About" in the main navigation

---

## 📋 Next Steps

1. **Add your profile photo** to `public/images/jarrel-spiller.jpg`
2. **Embed or upload your video** using one of the methods above
3. **Customize bio text** if needed in the About page
4. **Test Okta login** flow with the updated Sign In button

---

## 📞 Contact Info on About Page

Currently displays:
- Email: jarrel.spiller@osakaoaks.org
- Phone: (832) 847-5186
- Location: Austin, Texas
- UEI: MUGPMK51DFB4
- CAGE: 11WZ2
- SAM.gov: Active Registration

Update these in `@/app/about/page.tsx` if any details change.

---

## ✅ Completed

- ✅ About page created at `/about`
- ✅ Navigation updated with About link
- ✅ Profile card with credentials
- ✅ Video placeholder section
- ✅ Company mission section
- ✅ Sign in button updated to Okta
