# Firebase Integration

> Firebase Authentication, Cloud Functions, Hosting, and emulator configuration.

## Table of Contents

- [Overview](#overview)
- [Firebase Services Used](#firebase-services-used)
- [Firebase Project Configuration](#firebase-project-configuration)
- [Authentication](#authentication)
- [Cloud Functions](#cloud-functions)
- [Firebase Hosting](#firebase-hosting)
- [Emulators](#emulators)
- [Environment Variables](#environment-variables)

## Overview

The platform uses Firebase as its primary infrastructure layer for authentication, API hosting (Cloud Functions), and static site hosting. The Firebase project is `longevity-practitioners`.

**Production URL:** `https://discover.longevity.direct/`

## Firebase Services Used

| Service | Purpose | Configuration |
|---------|---------|---------------|
| **Authentication** | User identity management (email/password) | `src/firebase.ts` |
| **Cloud Functions** | Express API for users, submissions, progress, results | `functions/src/index.ts` |
| **Hosting** | Static SPA hosting with API rewrites | `firebase.json` |
| **Emulators** | Local development (Auth, Functions, Hosting) | `firebase.json` |

## Firebase Project Configuration

### `.firebaserc`

```json
{
  "projects": {
    "default": "longevity-practitioners"
  }
}
```

### `firebase.json`

```json
{
  "functions": [{
    "source": "functions",
    "codebase": "default",
    "predeploy": ["npm --prefix \"$RESOURCE_DIR\" run build"]
  }],
  "hosting": {
    "public": "dist",
    "rewrites": [
      { "source": "/api/**", "function": "api" },
      { "source": "**", "destination": "/index.html" }
    ]
  },
  "emulators": {
    "functions": { "port": 5001 },
    "hosting": { "port": 5000 },
    "auth": { "port": 9099 },
    "ui": { "enabled": true }
  }
}
```

Key configuration:
- **API rewrite:** All `/api/**` requests are forwarded to the `api` Cloud Function
- **SPA fallback:** All other routes serve `index.html` (client-side routing)
- **Predeploy:** Functions are automatically built before deployment

## Authentication

### Client-Side Setup (`src/firebase.ts`)

```typescript
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Auto-connect to emulator in development
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://localhost:9099");
}
```

### Auth Methods Used

| Method | Where Used | Purpose |
|--------|-----------|---------|
| `createUserWithEmailAndPassword()` | `store.ts` (`submitQuiz`), `RegisterPage` | New user registration |
| `signInWithEmailAndPassword()` | `store.ts` (`login`) | User login |
| `signOut()` | `store.ts` (`logout`) | User logout |
| `sendPasswordResetEmail()` | `ForgotPasswordPage` | Password reset |
| `updateProfile()` | `store.ts` (`submitQuiz`), `RegisterPage` | Set display name |
| `onAuthStateChanged()` | `store.ts` (module scope) | Auth state listener |
| `getIdToken()` | `store.ts` (auth listener) | Get Firebase ID token for API calls |

### Auth State Flow

```mermaid
stateDiagram-v2
    [*] --> Loading: App loads
    Loading --> CheckingAuth: Zustand rehydrates from localStorage
    CheckingAuth --> Authenticated: onAuthStateChanged(user)
    CheckingAuth --> Unauthenticated: onAuthStateChanged(null)
    
    Authenticated --> FetchingUser: fetchUser() + fetchUserProgress()
    FetchingUser --> Ready: User data loaded
    
    Unauthenticated --> Ready: clearAuth()
    
    Ready --> Authenticated: login() / register()
    Ready --> Unauthenticated: logout()
```

### Token Handling

1. Firebase ID token obtained via `firebaseUser.getIdToken()`
2. Stored in Zustand state as `authToken`
3. Persisted as cookie `ld_auth_token` (7-day expiry) via `js-cookie`
4. Sent with all API requests as `Authorization: Bearer <token>`
5. Cleared on sign-out from both store and cookie

## Cloud Functions

### Architecture

The Cloud Functions layer (`functions/`) is a single Express app exported as an HTTPS Cloud Function:

```typescript
// functions/src/index.ts
const app = express();
app.use(cors({ origin: true }));

// Route mounting
app.get("/progress", authenticate, progressHandler);
app.post("/progress/update", authenticate, progressUpdateHandler);
app.post("/results/create", authenticate, resultsCreateHandler);
app.get("/results/get", resultsGetHandler);
app.post("/submissions/create", authenticate, submissionsCreateHandler);
app.get("/submissions/me", authenticate, submissionsMeHandler);
app.post("/users/create", usersCreateHandler);
app.get("/users/me", authenticate, usersMeHandler);

export const api = functions.https.onRequest(app);
```

### Authentication Middleware

`functions/src/middleware/auth.ts` uses `firebase-admin` to verify ID tokens:

```typescript
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp(); // Uses default credentials in Cloud Functions
}

export const authenticate = async (req, res, next) => {
  const idToken = req.headers.authorization?.split('Bearer ')[1];
  const decodedToken = await admin.auth().verifyIdToken(idToken);
  req.user = decodedToken;
  next();
};
```

### Functions Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `firebase-admin` | ^12.1.0 | Admin SDK for token verification |
| `firebase-functions` | ^5.0.1 | Cloud Functions runtime |
| `express` | ^4.19.2 | HTTP framework |
| `cors` | ^2.8.5 | CORS handling |
| `mongodb` | (via handler imports) | Database access |

### Functions Build

```bash
cd functions
npm run build    # Compiles TypeScript to lib/
npm run deploy   # firebase deploy --only functions
```

Output: `functions/lib/` (compiled JS)

## Firebase Hosting

### Hosting Configuration

- **Public directory:** `dist/` (Vite build output)
- **SPA rewrites:** All non-API routes serve `index.html`
- **API proxy:** `/api/**` → Cloud Functions `api` endpoint

### Custom Domain

The hosting is configured with a custom domain: `discover.longevity.direct`

### Deploy Targets

```bash
# Deploy hosting only
firebase deploy --only hosting

# Deploy to preview channel
firebase hosting:channel:deploy my-preview

# Deploy everything
firebase deploy
```

## Emulators

### Available Emulators

| Emulator | Port | Purpose |
|----------|------|---------|
| **Functions** | 5001 | Local API testing |
| **Hosting** | 5000 | Local static file serving |
| **Auth** | 9099 | Local authentication (no real Firebase calls) |
| **Emulator UI** | Auto-assigned | Dashboard for all emulators |

### Starting Emulators

```bash
# Via npm script (includes Vite)
npm run dev

# Emulators only
npm run dev:emulators
# or
firebase emulators:start
```

### Dev Proxy Configuration

In development, `vite.config.ts` proxies API requests to the Functions emulator:

```typescript
server.proxy['/api'] = {
  target: 'http://localhost:5001',
  changeOrigin: true,
  rewrite: (path) => path.replace(
    /^\/api/,
    '/longevity-practitioners/us-central1/api'
  ),
};
```

This transforms `/api/users/me` → `http://localhost:5001/longevity-practitioners/us-central1/api/users/me`

## Environment Variables

### Frontend (Vite) — Required

| Variable | Description |
|----------|-------------|
| `VITE_FIREBASE_API_KEY` | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Auth domain (e.g., `project.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Storage bucket URL |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | FCM sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase App ID |
| `VITE_FIREBASE_MEASUREMENT_ID` | Google Analytics measurement ID |

### Cloud Functions — Required

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB` | Database name (default: `longevity-practitioners`) |

### CI/CD — GitHub Secrets

All frontend `VITE_*` variables plus `FIREBASE_SERVICE_ACCOUNT_LONGEVITY_PRACTITIONERS` (service account JSON) must be configured as GitHub repository secrets.

---

**Related docs:**
- [Setup Guide](./setup-guide.md) — Full installation instructions
- [Deployment](./deployment.md) — CI/CD pipeline
- [API Reference](./api-reference.md) — Endpoint documentation
- [Architecture](./architecture.md) — System overview
