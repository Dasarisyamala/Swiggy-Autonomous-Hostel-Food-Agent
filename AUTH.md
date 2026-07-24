# OAuth 2.1 Authentication & Redirect URIs

Complete guide for configuring OAuth 2.1 authentication flows with proper redirect URIs.

---

## Redirect URI Overview

A **Redirect URI** is the endpoint where users are sent after successful authentication on Swiggy's authorization server. Proper configuration is critical for security.

### Security Standards

✅ **HTTPS Required** - All redirect URIs must use HTTPS in production
✅ **Exact Match** - Must match exactly with registered URIs (including trailing slashes)
✅ **PKCE Flow** - Uses SHA-256 code challenge for security
✅ **State Parameter** - Prevents CSRF attacks

---

## Redirect URI Formats

### Development Environment

```
http://localhost:5000/auth/callback
http://localhost:3000/auth/callback
ws://localhost:5001/auth/callback
```

### Staging Environment

```
https://staging.your-domain.com/auth/callback
https://staging-api.your-domain.com/auth/callback
```

### Production Environment

```
https://your-domain.com/auth/callback
https://api.your-domain.com/auth/callback
https://www.your-domain.com/auth/callback
```

---

## Configuration Steps

### Step 1: Set Environment Variables

Edit `.env`:

```env
# Development
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000
API_URL=http://localhost:5000
SWIGGY_OAUTH_REDIRECT_URI=http://localhost:5000/auth/callback

# Production
# NODE_ENV=production
# NEXT_PUBLIC_APP_URL=https://your-domain.com
# API_URL=https://api.your-domain.com
# SWIGGY_OAUTH_REDIRECT_URI=https://api.your-domain.com/auth/callback
```

### Step 2: Register Redirect URIs in Swiggy Dashboard

1. Go to **Swiggy Builders Dashboard**
2. Select your MCP application
3. Navigate to **OAuth Settings** → **Redirect URIs**
4. Add each redirect URI exactly as configured:

```
Development:
- http://localhost:5000/auth/callback

Staging:
- https://staging-api.your-domain.com/auth/callback

Production:
- https://api.your-domain.com/auth/callback
```

5. Click **Save**

---

## OAuth Callback Endpoint

### Implementation

Create `src/api/auth-callback.ts`:

```typescript
import express, { Request, Response } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

export const authRouter = express.Router();

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

// OAuth Callback Handler
authRouter.get('/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;

    // Validate state parameter (CSRF protection)
    if (!state || typeof state !== 'string') {
      logger.error('Invalid state parameter');
      return res.status(400).json({ error: 'Invalid state parameter' });
    }

    // Verify state against stored session state
    const sessionState = req.session?.oauthState;
    if (state !== sessionState) {
      logger.error('State mismatch - possible CSRF attack');
      return res.status(403).json({ error: 'State mismatch' });
    }

    if (!code || typeof code !== 'string') {
      logger.error('Missing authorization code');
      return res.status(400).json({ error: 'Missing authorization code' });
    }

    // Exchange authorization code for tokens
    const tokens = await exchangeCodeForTokens(code);

    // Store tokens securely (encrypted vault)
    await storeTokensSecurely(req.session?.userId, tokens);

    // Update session state
    req.session!.authState = 'LINKED';
    req.session!.oauthToken = tokens.access_token;

    logger.info(`User ${req.session?.userId} successfully authenticated`);

    // Redirect to success page
    const redirectUrl = `${config.appUrl}/auth/success?session=${req.sessionID}`;
    res.redirect(redirectUrl);

  } catch (error) {
    logger.error('OAuth callback error:', error);
    res.status(500).json({
      error: 'Authentication failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Error Callback Handler
authRouter.get('/callback/error', (req: Request, res: Response) => {
  const { error, error_description } = req.query;

  logger.error('OAuth error callback:', {
    error,
    description: error_description
  });

  res.status(400).json({
    error: error || 'Unknown error',
    description: error_description || 'No description provided'
  });
});

// Token Exchange Function
async function exchangeCodeForTokens(code: string): Promise<TokenResponse> {
  const response = await fetch('https://auth.swiggy.com/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: config.swiggyOauthClientId || '',
      client_secret: config.swiggyOauthClientSecret || '',
      redirect_uri: config.swiggyOauthRedirectUri || '',
      code_verifier: req.session?.codeVerifier || ''
    }).toString()
  });

  if (!response.ok) {
    throw new Error(`Token exchange failed: ${response.statusText}`);
  }

  return response.json();
}

// Token Storage (encrypted)
async function storeTokensSecurely(userId: string, tokens: TokenResponse) {
  // In production, use HashiCorp Vault or AWS Secrets Manager
  logger.debug(`Storing tokens securely for user ${userId}`);
  
  // Placeholder implementation
  return {
    stored: true,
    userId
  };
}

export default authRouter;
```

### Mount Callback Route in Express App

Add to `src/app.ts`:

```typescript
import authRouter from './api/auth-callback';

// ... other middleware ...

// OAuth callback route
app.use('/auth', authRouter);

// ... other routes ...
```

---

## OAuth Flow Sequence

```
┌──────────────┐
│   User       │
└──────┬───────┘
       │
       │ 1. Click "Login with Swiggy"
       ▼
┌──────────────────────────┐
│   Frontend               │
│   Generates:             │
│   - code_verifier        │
│   - code_challenge       │
│   - state                │
└──────┬───────────────────┘
       │
       │ 2. Redirects to Swiggy Auth
       ▼
https://auth.swiggy.com/oauth/authorize?
  client_id=YOUR_CLIENT_ID
  &redirect_uri=YOUR_REDIRECT_URI
  &response_type=code
  &scope=profile+orders+cart
  &code_challenge=CHALLENGE
  &code_challenge_method=S256
  &state=STATE_VALUE

       │
       │ 3. User logs in & grants permission
       ▼
┌──────────────────────────┐
│   Swiggy Auth Server     │
│   Verifies & redirects   │
└──────┬───────────────────┘
       │
       │ 4. Redirects to callback URI with code
       ▼
https://your-domain.com/auth/callback?
  code=AUTH_CODE
  &state=STATE_VALUE

       │
       │ 5. Backend exchanges code for token
       ▼
┌──────────────────────────┐
│   Your Backend           │
│   /auth/callback endpoint│
│   Verifies state         │
│   Exchanges code         │
│   Stores token securely  │
└──────┬───────────────────┘
       │
       │ 6. Redirects to frontend success page
       ▼
┌──────────────────────────┐
│   User Authenticated ✅  │
│   Session established    │
└──────────────────────────┘
```

---

## Redirect URI Best Practices

### ✅ DO

- Use HTTPS in production
- Register all variants (with/without www, with/without trailing slash)
- Use localhost:port for development
- Validate state parameter on callback
- Verify code_challenge before token exchange
- Store refresh tokens securely
- Implement token rotation

### ❌ DON'T

- Use HTTP in production
- Hardcode redirect URIs
- Trust authorization code without validation
- Store tokens in localStorage
- Log sensitive tokens
- Use same redirect URI across environments
- Accept wildcards in redirect URIs
- Forget to validate state parameter

---

## Environment-Specific Configuration

### Development

```env
NODE_ENV=development
SWIGGY_OAUTH_REDIRECT_URI=http://localhost:5000/auth/callback
SWIGGY_OAUTH_CLIENT_ID=dev_client_id
SWIGGY_OAUTH_CLIENT_SECRET=dev_client_secret
```

Run locally:
```bash
npm run dev
# Server runs on http://localhost:5000
```

### Staging

```env
NODE_ENV=staging
SWIGGY_OAUTH_REDIRECT_URI=https://staging-api.your-domain.com/auth/callback
SWIGGY_OAUTH_CLIENT_ID=staging_client_id
SWIGGY_OAUTH_CLIENT_SECRET=staging_client_secret
```

### Production

```env
NODE_ENV=production
SWIGGY_OAUTH_REDIRECT_URI=https://api.your-domain.com/auth/callback
SWIGGY_OAUTH_CLIENT_ID=prod_client_id
SWIGGY_OAUTH_CLIENT_SECRET=prod_client_secret
VAULT_ENABLED=true
```

---

## Troubleshooting

### "Redirect URI Mismatch"

**Problem:** OAuth server rejects the redirect URI

**Solution:**
1. Ensure exact match (case-sensitive, including protocol/port)
2. Check .env file for correct value
3. Verify URI is registered in Swiggy Dashboard
4. Look for trailing slash differences

```bash
# Correct
https://api.your-domain.com/auth/callback

# Incorrect (different)
https://api.your-domain.com/auth/callback/
https://your-domain.com/auth/callback
http://api.your-domain.com/auth/callback
```

### "State Parameter Mismatch"

**Problem:** CSRF protection rejects callback

**Solution:**
1. Ensure session state is stored before redirecting to auth server
2. Validate state parameter is not expired
3. Check session storage (Redis) is accessible

### "Token Exchange Failed"

**Problem:** Authorization code cannot be exchanged

**Solution:**
1. Verify code_verifier matches code_challenge
2. Check client_id and client_secret
3. Ensure code hasn't expired (usually 10 minutes)
4. Check redirect_uri matches exactly

---

## Testing Redirect URIs

### Manual Testing

```bash
# Start local server
npm run dev

# Test authorization URL generation
curl http://localhost:5000/api/oauth/authorize

# Simulate callback
curl "http://localhost:5000/auth/callback?code=TEST_CODE&state=TEST_STATE"
```

### Automated Testing

```typescript
// tests/auth.test.ts
import request from 'supertest';
import { app } from '../src/app';

describe('OAuth Callback', () => {
  it('should reject invalid state parameter', async () => {
    const res = await request(app)
      .get('/auth/callback')
      .query({ code: 'test_code', state: 'invalid_state' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Invalid state parameter');
  });

  it('should exchange valid code for token', async () => {
    // Mock Swiggy OAuth server response
    // Test token exchange
    // Verify token stored securely
  });
});
```

---

## Security Checklist

- [ ] All redirect URIs use HTTPS (production)
- [ ] Redirect URIs registered in Swiggy Dashboard
- [ ] State parameter validated on callback
- [ ] Code challenge verified
- [ ] Tokens stored encrypted (vault)
- [ ] PKCE flow implemented
- [ ] Refresh token rotation enabled
- [ ] Token expiration checked
- [ ] CSRF protection active
- [ ] Error callbacks handled
- [ ] Logging configured (no sensitive data)
- [ ] Rate limiting applied to callback

---

## Related Files

- [config.ts](./src/config.ts) - OAuth configuration
- [app.ts](./src/app.ts) - Express setup
- [.env.example](./.env.example) - Environment template

---

For more details, see:
- [README.md](./README.md) - Full project documentation
- [QUICKSTART.md](./QUICKSTART.md) - Setup guide
