# Setup Guide

> Full setup and installation instructions for the Longevity Practitioners Learning Platform.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Clone the Repository](#clone-the-repository)
- [Environment Variables](#environment-variables)
- [Install Dependencies](#install-dependencies)
- [Firebase Project Setup](#firebase-project-setup)
- [Running the Development Server](#running-the-development-server)
- [Building for Production](#building-for-production)
- [Deploying](#deploying)

## Prerequisites

- **Node.js** v22+ (specified in `functions/package.json` engines)
- **npm** (comes with Node.js)
- **Firebase CLI**: `npm install -g firebase-tools`
- A **Firebase project** with Authentication enabled
- A **MongoDB** instance (Atlas or local) for the API layer

## Clone the Repository

```bash
git clone <repository-url>
cd longevity-practitioners
```

## Environment Variables

Create a `.env` file in the project root with the following variables:

### Frontend (Vite)

All frontend environment variables must be prefixed with `VITE_`:

```env
# Firebase Configuration (required)
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Optional: API base URL override for production
VITE_API_BASE=

# Optional: N8N webhook proxy URLs (for quiz result processing)
VITE_N8N_LONGEVITY_WEBHOOK_URL=https://your-n8n-instance.com/webhook/xxx
VITE_N8N_CARDIAC_WEBHOOK_URL=https://your-n8n-instance.com/webhook/xxx
```

### Backend (Firebase Functions)

Set these in your Firebase Functions environment or in a `.env` file inside `functions/`:

```env
# MongoDB connection (required)
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net
MONGODB_DB=longevity-practitioners
```

To set Firebase Functions environment config:

```bash
firebase functions:config:set mongodb.uri="your-connection-string" mongodb.db="longevity-practitioners"
```

> **Note:** For local development with emulators, these are read from `process.env`. You can use a `.env` file in the `functions/` directory.

### Legacy Vercel API (if using)

The root `api/` folder contains legacy Vercel serverless functions that also require:

```env
MONGODB_URI=mongodb+srv://...
MONGODB_DB=longevity-practitioners
JWT_SECRET=your-jwt-secret
```

## Install Dependencies

```bash
# Install frontend dependencies
npm install

# Install Firebase Functions dependencies
cd functions
npm install
cd ..
```

## Firebase Project Setup

### 1. Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing: `longevity-practitioners`)
3. Enable **Authentication** → Sign-in method → **Email/Password**

### 2. Link Your Local Project

```bash
firebase login
firebase use longevity-practitioners
```

The `.firebaserc` file already maps the default project:

```json
{
  "projects": {
    "default": "longevity-practitioners"
  }
}
```

### 3. Firebase Configuration

The `firebase.json` configures:

- **Hosting**: Serves from `dist/` with SPA rewrites
- **Functions**: Source in `functions/`, runs `npm run build` as predeploy
- **Emulators**: Functions on port 5001, Hosting on port 5000, Auth on port 9099

```json
{
  "hosting": {
    "public": "dist",
    "rewrites": [
      { "source": "/api/**", "function": "api" },
      { "source": "**", "destination": "/index.html" }
    ]
  }
}
```

## Running the Development Server

The `dev` script runs both Vite and Firebase emulators in parallel:

```bash
npm run dev
```

This executes:
- `npm run dev:vite` — Starts the Vite dev server
- `npm run dev:emulators` — Starts Firebase emulators (Auth, Functions, Hosting)

### What happens in development:

- **Vite dev server** serves the frontend with hot module replacement
- **Firebase Auth emulator** runs on `http://localhost:9099` — the app auto-connects to it via `connectAuthEmulator()` in `src/firebase.ts`
- **Firebase Functions emulator** runs on `http://localhost:5001`
- **API requests** from the frontend are proxied: `/api/*` → `http://localhost:5001/longevity-practitioners/us-central1/api/*` (configured in `vite.config.ts`)

### Running components individually

```bash
# Just the frontend
npm run dev:vite

# Just the emulators
npm run dev:emulators

# Preview the production build
npm run preview
```

## Building for Production

```bash
npm run build
```

This runs:
1. `tsc` — TypeScript type checking
2. `vite build` — Produces optimized output in `dist/`

The build output in `dist/` is what gets deployed to Firebase Hosting.

## Deploying

### Automatic Deployment (CI/CD)

Pushing to the `master` branch triggers the GitHub Actions workflow (`.github/workflows/firebase-deploy.yml`) which:

1. Checks out the code
2. Installs dependencies and builds with Firebase env vars from GitHub Secrets
3. Deploys to Firebase Hosting (live channel)

Required GitHub Secrets:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`
- `FIREBASE_SERVICE_ACCOUNT_LONGEVITY_PRACTITIONERS` — Firebase service account JSON

### Manual Deployment

```bash
# Deploy everything (hosting + functions)
firebase deploy

# Deploy only hosting
firebase deploy --only hosting

# Deploy only functions
firebase deploy --only functions

# Deploy to a preview channel
firebase hosting:channel:deploy preview-name
```

### Production URL

The app is hosted at: `https://discover.longevity.direct/`

---

**Related docs:**
- [Deployment](./deployment.md) — CI/CD pipeline details
- [Firebase Integration](./firebase-integration.md) — Firebase services configuration
- [API Reference](./api-reference.md) — Backend endpoint documentation
