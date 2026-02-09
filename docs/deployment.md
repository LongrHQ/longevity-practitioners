# Deployment

> CI/CD pipeline, Firebase Hosting deployment, and environment configuration.

## Table of Contents

- [Overview](#overview)
- [CI/CD Pipeline](#cicd-pipeline)
- [GitHub Actions Workflow](#github-actions-workflow)
- [Manual Deployment](#manual-deployment)
- [Preview Deployments](#preview-deployments)
- [Environment Configuration](#environment-configuration)
- [Deployment Checklist](#deployment-checklist)

## Overview

The platform uses **GitHub Actions** for automated deployment to **Firebase Hosting** on every push to the `master` branch. Cloud Functions are deployed separately.

| Environment | URL | Trigger |
|-------------|-----|---------|
| **Production** | `https://discover.longevity.direct/` | Push to `master` |
| **Preview** | `https://longevity-practitioners--<channel>.web.app` | Manual via Firebase CLI |
| **Local** | `http://localhost:5173` (Vite) / `http://localhost:5000` (Emulator) | `npm run dev` |

## CI/CD Pipeline

```mermaid
graph LR
    A[Push to master] --> B[GitHub Actions]
    B --> C[Checkout code]
    C --> D[npm ci]
    D --> E[npm run build<br/>tsc + vite build]
    E --> F[Firebase Deploy<br/>Hosting only]
    F --> G[Live at<br/>discover.longevity.direct]
    
    style A fill:#4CAF50,color:white
    style G fill:#2196F3,color:white
```

## GitHub Actions Workflow

**File:** `.github/workflows/firebase-deploy.yml`

```yaml
name: Deploy to Firebase Hosting on merge
'on':
  push:
    branches:
      - master
jobs:
  build_and_deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: npm ci && npm run build
        env:
          VITE_FIREBASE_API_KEY: ${{ secrets.VITE_FIREBASE_API_KEY }}
          VITE_FIREBASE_AUTH_DOMAIN: ${{ secrets.VITE_FIREBASE_AUTH_DOMAIN }}
          VITE_FIREBASE_PROJECT_ID: ${{ secrets.VITE_FIREBASE_PROJECT_ID }}
          VITE_FIREBASE_STORAGE_BUCKET: ${{ secrets.VITE_FIREBASE_STORAGE_BUCKET }}
          VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ secrets.VITE_FIREBASE_MESSAGING_SENDER_ID }}
          VITE_FIREBASE_APP_ID: ${{ secrets.VITE_FIREBASE_APP_ID }}
          VITE_FIREBASE_MEASUREMENT_ID: ${{ secrets.VITE_FIREBASE_MEASUREMENT_ID }}
      - uses: FirebaseExtended/action-hosting-deploy@v0
        with:
          repoToken: '${{ secrets.GITHUB_TOKEN }}'
          firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT_LONGEVITY_PRACTITIONERS }}'
          channelId: live
          projectId: longevity-practitioners
```

### What happens:

1. **Trigger:** Any push to `master`
2. **Install:** `npm ci` installs exact dependencies from lockfile
3. **Build:** `npm run build` runs TypeScript checking then Vite production build
4. **Deploy:** `FirebaseExtended/action-hosting-deploy@v0` deploys `dist/` to Firebase Hosting live channel

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Google Analytics measurement ID |
| `FIREBASE_SERVICE_ACCOUNT_LONGEVITY_PRACTITIONERS` | Firebase service account JSON for deployment |
| `GITHUB_TOKEN` | Auto-provided by GitHub Actions |

### Important Notes

- **Hosting only:** The workflow deploys the frontend only. Cloud Functions must be deployed separately
- **No tests in pipeline:** The workflow does not run tests (no test suite configured)
- **No Functions deployment:** To deploy functions changes, use `firebase deploy --only functions` manually

## Manual Deployment

### Deploy Everything

```bash
firebase deploy
```

### Deploy Hosting Only

```bash
npm run build
firebase deploy --only hosting
```

### Deploy Functions Only

```bash
cd functions
npm run build
cd ..
firebase deploy --only functions
```

### Deploy Specific Function

```bash
firebase deploy --only functions:api
```

## Preview Deployments

Firebase supports preview channels for testing before going live:

```bash
# Build first
npm run build

# Deploy to a named preview channel
firebase hosting:channel:deploy my-feature

# Output: https://longevity-practitioners--my-feature.web.app
```

Preview channels:
- Auto-expire after 7 days (default)
- Useful for PR reviews
- Don't affect production

## Environment Configuration

### Build-time Variables

The Vite build injects `VITE_*` environment variables at build time. In CI, they're provided via GitHub Secrets. Locally, they come from a `.env` file.

```bash
# .env (local development)
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=longevity-practitioners.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=longevity-practitioners
# ... etc
```

### Runtime Variables (Functions)

Cloud Functions environment variables are set via:

```bash
# Set config
firebase functions:config:set mongodb.uri="mongodb+srv://..."

# View config
firebase functions:config:get
```

Or using `.env` files in the `functions/` directory for local emulator use.

### Production API Base

The frontend resolves API URLs based on environment:

```typescript
// In store.ts
const apiBase = import.meta.env.PROD ? (import.meta.env.VITE_API_BASE || '') : '';
const response = await fetch(`${apiBase}/api/progress`);
```

In production, `VITE_API_BASE` defaults to empty string, meaning API calls go to the same domain (handled by Firebase Hosting rewrites).

## Deployment Checklist

### Before Deploying

- [ ] All changes committed and pushed
- [ ] `npm run build` succeeds locally with no TypeScript errors
- [ ] Test key user flows locally (login, course navigation, quiz)
- [ ] If adding new lessons: verify `course-manifest.ts` is updated
- [ ] If changing API: deploy functions before or alongside hosting

### After Deploying

- [ ] Verify the production URL loads: `https://discover.longevity.direct/`
- [ ] Test authentication (login/register)
- [ ] Test course content loads (navigate to a lesson)
- [ ] Check browser console for errors
- [ ] Verify API endpoints respond (check network tab)

### Rolling Back

Firebase Hosting keeps a history of deployments. To roll back:

```bash
# List recent deployments
firebase hosting:releases:list

# Roll back to a specific version
firebase hosting:rollback
```

---

**Related docs:**
- [Setup Guide](./setup-guide.md) — Local development setup
- [Firebase Integration](./firebase-integration.md) — Firebase services configuration
- [Architecture](./architecture.md) — System overview
