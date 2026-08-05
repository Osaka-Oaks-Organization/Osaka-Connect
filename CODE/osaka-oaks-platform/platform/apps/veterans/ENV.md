# Environment Variables for VeteransConnect

## Okta OIDC Configuration

```bash
# Okta OAuth2/OIDC Settings
OKTA_ISSUER=https://integrator-6797994.okta.com/oauth2/default
OKTA_CLIENT_ID=0oa14pikj76Hfj5gS698
OKTA_CLIENT_SECRET=your_client_secret_here

# Redirect URI - update port for your dev server
OKTA_REDIRECT_URI=http://localhost:8090/login/callback
# OR for Next.js default:
# OKTA_REDIRECT_URI=http://localhost:3000/api/auth/callback

# Profile Service (for user resolution)
PROFILE_SERVICE_URL=https://your-profile-service.com
PROFILE_SERVICE_TOKEN=your_service_token_here
```

## Setup Instructions

1. **Create `.envrc` or `.env.local`** in this directory
2. **Copy the variables above** and fill in your values
3. **Get your Okta Client Secret** from:
   ```
   https://integrator-6797994.okta.com/admin/app/oidc_client/instance/0oa14pikj76Hfj5gS698
   ```
4. **Verify redirect URI** matches your dev server port

## Development

```bash
# Load environment variables
direnv allow  # if using .envrc
# OR Next.js will auto-load .env.local

# Start dev server
npm run dev
```

## Testing Authentication

1. Navigate to: `http://localhost:8090/` (or your dev port)
2. Click **"Request a Consultation"** or go to `/api/auth/okta`
3. Should redirect to Okta login
4. After login, redirects to `/dashboard`

## Troubleshooting

### 400 Error: Policy evaluation failed
- **User not assigned** to app in Okta
- Go to Okta Admin → Applications → VeteranConnect → Assignments
- Add your user: `jarrel.spiller@osakaoaks.org`

### 400 Error: redirect_uri mismatch
- Update redirect URI in Okta app settings
- Must exactly match `OKTA_REDIRECT_URI` value

### 503 Error: Configuration incomplete
- Missing required environment variables
- Check all `OKTA_*` variables are set

See `OKTA_SETUP_STEPS.md` for detailed Okta configuration.
