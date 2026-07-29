# LIFF CLI Testing & Verification

## ✅ CLI Status: INSTALLED & WORKING

The LINE LIFF CLI is installed and functional on your system.

```bash
Version: @line/liff-cli@0.4.2
Location: /opt/homebrew/lib
Status: ✅ Working
```

---

## Available Commands

### Core Commands
```bash
# Get help
npx @line/liff-cli --help

# Initialize LIFF configuration
npx @line/liff-cli init

# Manage channels
npx @line/liff-cli channel add [channelId]
npx @line/liff-cli channel use [channelId]

# Manage apps
npx @line/liff-cli app create
npx @line/liff-cli app list
npx @line/liff-cli app update
npx @line/liff-cli app delete

# Dev server
npx @line/liff-cli serve
```

---

## Quick Setup Flow

### 1. Add Your LINE Channel

```bash
cd apps/nihongo

# Register your LINE channel
npx @line/liff-cli channel add YOUR_CHANNEL_ID_HERE

# Set as default
npx @line/liff-cli channel use YOUR_CHANNEL_ID_HERE
```

### 2. Create LIFF App

```bash
# Create new LIFF app for Nihongo
npx @line/liff-cli app create \
  --channel-id YOUR_CHANNEL_ID \
  --name "Nihongo App" \
  --view-type full \
  --endpoint-url "https://nihongo-osaka-oaks.web.app"

# Output will show your LIFF ID:
# LIFF app created: 1234567890-abcdefgh
```

### 3. Update .liffrc Configuration

After creation, update the `.liffrc` file:

```json
{
  "channelId": "YOUR_ACTUAL_CHANNEL_ID",
  "liffId": "1234567890-abcdefgh"
}
```

### 4. List Your LIFF Apps

```bash
# See all LIFF apps for your channel
npx @line/liff-cli app list --channel-id YOUR_CHANNEL_ID
```

### 5. Update LIFF App (if needed)

```bash
# Update endpoint URL after deployment
npx @line/liff-cli app update \
  --channel-id YOUR_CHANNEL_ID \
  --liff-id 1234567890-abcdefgh \
  --endpoint-url "https://nihongo-osaka-oaks.web.app"
```

---

## Testing the Setup

### Test 1: Verify CLI Installation

```bash
# Should show help menu
npx @line/liff-cli --help
# ✅ PASSED - Shows command list

# Should show app management commands
npx @line/liff-cli app --help
# ✅ PASSED - Shows app subcommands
```

### Test 2: Check Configuration File

```bash
# View current .liffrc
cat apps/nihongo/.liffrc

# Expected format:
# {
#   "channelId": "YOUR_LINE_CHANNEL_ID",
#   "liffId": "YOUR_LIFF_ID"
# }
```

### Test 3: Verify LIFF SDK Integration

```bash
# Check if @line/liff package is installed
cd apps/nihongo
pnpm list @line/liff

# Expected output:
# @platform/nihongo@1.0.0
# └── @line/liff@2.24.0
```

---

## Current Configuration Files

### 1. `.liffrc` (Nihongo app root)
```json
{
  "channelId": "YOUR_LINE_CHANNEL_ID",
  "liffId": "YOUR_LIFF_ID"
}
```
**Status**: ✅ Created - needs your actual credentials

### 2. LIFF SDK Wrapper (`apps/nihongo/src/lib/liff.ts`)
**Status**: ✅ Created - ready to use

Functions available:
- `initializeLiff()` - Initialize LIFF SDK
- `getLiffProfile()` - Get LINE user profile
- `isLiffLoggedIn()` - Check login status
- `liffLogout()` - Logout user
- `sendLiffMessage()` - Send message to chat
- `syncWithProfileService()` - Sync to Profile Service

### 3. LINE Login Button (`apps/nihongo/src/components/LineLoginButton.tsx`)
**Status**: ✅ Created - ready to use

### 4. Auth Callback Handler (`apps/nihongo/src/pages/auth/callback.tsx`)
**Status**: ✅ Created - handles LINE OAuth redirect

---

## Step-by-Step: Get LINE Credentials

### 1. Go to LINE Developers Console
https://developers.line.biz/console/

### 2. Create or Select Provider
- Click "Create Provider" or select existing
- Provider name: `OsakaOaks Platform`

### 3. Create LINE Login Channel
- Click "Create a LINE Login channel"
- Channel name: `Nihongo App`
- Channel type: LINE Login
- Fill required fields

### 4. Get Channel Credentials
Navigate to "Basic settings" tab:
- **Channel ID**: Copy this (numbers like `1234567890`)
- **Channel Secret**: Copy this (alphanumeric string)

### 5. Configure Callback URL
Navigate to "LINE Login" tab:
- Add callback URL:
  - Local: `http://localhost:3000/auth/callback`
  - Prod: `https://nihongo-osaka-oaks.web.app/auth/callback`

### 6. Enable OpenID Connect
- Check "OpenID Connect"
- Add scopes: `profile`, `openid`, `email`

---

## Create LIFF App via CLI

### Method 1: Using CLI (Recommended)

```bash
cd apps/nihongo

# Add channel first
npx @line/liff-cli channel add YOUR_CHANNEL_ID

# Create LIFF app
npx @line/liff-cli app create \
  --channel-id YOUR_CHANNEL_ID \
  --name "Nihongo App" \
  --view-type full \
  --endpoint-url "http://localhost:3000"

# Copy the LIFF ID from output
# Update .liffrc with channelId and liffId
```

### Method 2: Via LINE Developers Console

1. Go to your LINE Login channel
2. Click "LIFF" tab
3. Click "Add"
4. Fill in:
   - LIFF app name: `Nihongo App`
   - Size: `Full`
   - Endpoint URL: `http://localhost:3000` (dev) or `https://nihongo-osaka-oaks.web.app` (prod)
   - Scopes: `profile`, `openid`, `email`
5. Click "Add"
6. Copy LIFF ID and update `.liffrc`

---

## Testing Locally

### 1. Update Environment Variables

```bash
cd apps/nihongo
echo "NEXT_PUBLIC_LIFF_ID=1234567890-abcdefgh" >> .env.local
echo "NEXT_PUBLIC_PROFILE_SERVICE_URL=http://localhost:3100" >> .env.local
```

### 2. Install Dependencies

```bash
pnpm install
# This installs @line/liff@2.24.0
```

### 3. Start Dev Server

```bash
pnpm dev
# → http://localhost:3000
```

### 4. Test LIFF in LINE App

**Important**: LIFF only works inside LINE app!

1. Open LINE app on mobile
2. Send yourself a message with the URL: `http://localhost:3000`
3. Click the link in LINE chat
4. Should open in LINE's in-app browser
5. LIFF SDK should auto-detect and login

### 5. Use LIFF Inspector (Alternative)

For desktop testing:
1. Go to https://developers.line.biz/console/
2. Select your channel → LIFF tab
3. Click your LIFF app
4. Click "LIFF Inspector" button
5. Opens desktop simulator

---

## Common Issues & Solutions

### Issue: `liff not found`

**Solution**: Use `npx @line/liff-cli` instead of `liff`

```bash
# Instead of:
liff app list

# Use:
npx @line/liff-cli app list
```

### Issue: "Channel not registered"

**Solution**: Add your channel first

```bash
npx @line/liff-cli channel add YOUR_CHANNEL_ID
npx @line/liff-cli channel use YOUR_CHANNEL_ID
```

### Issue: LIFF app not loading

**Checklist**:
- [ ] LIFF ID is correct in `.env.local`
- [ ] Endpoint URL matches your deployment
- [ ] Testing inside LINE app (not regular browser)
- [ ] `@line/liff` package installed
- [ ] LIFF app status is "Published" in console

### Issue: "LIFF_ID not configured"

**Solution**: Set environment variable

```bash
echo "NEXT_PUBLIC_LIFF_ID=your-liff-id" >> .env.local
pnpm dev  # Restart dev server
```

---

## Verification Checklist

- [x] LIFF CLI installed (`@line/liff-cli@0.4.2`)
- [x] CLI commands working (tested `--help`)
- [x] `.liffrc` config file created
- [x] LIFF SDK wrapper created (`liff.ts`)
- [x] LINE login component created
- [x] Auth callback handler created
- [x] `@line/liff` dependency added to `package.json`
- [ ] LINE channel credentials obtained (YOUR ACTION)
- [ ] LIFF app created via CLI (YOUR ACTION)
- [ ] `.liffrc` updated with real credentials (YOUR ACTION)
- [ ] Environment variables set (YOUR ACTION)
- [ ] Tested in LINE app (YOUR ACTION)

---

## Next Steps

1. **Get LINE Credentials**
   - Go to https://developers.line.biz/console/
   - Create/select channel
   - Copy Channel ID and Secret

2. **Create LIFF App**
   ```bash
   cd apps/nihongo
   npx @line/liff-cli channel add YOUR_CHANNEL_ID
   npx @line/liff-cli app create --name "Nihongo" --view-type full --endpoint-url "http://localhost:3000"
   ```

3. **Update Configuration**
   - Update `.liffrc` with real Channel ID and LIFF ID
   - Set `NEXT_PUBLIC_LIFF_ID` in `.env.local`

4. **Test**
   ```bash
   pnpm install
   pnpm dev
   # Open in LINE app on mobile
   ```

5. **Deploy**
   ```bash
   pnpm build
   firebase deploy --only hosting:nihongo
   ```

---

## Summary

✅ **LIFF CLI is installed and working**

The CLI is ready to use. You just need to:
1. Get your LINE channel credentials
2. Run the CLI commands to create LIFF app
3. Update `.liffrc` with real credentials
4. Test in LINE app

All the code infrastructure is in place and ready!
