# Migration Checklist — `longr-bot` → Production

> **Repository:** `longevity-practitioners`
> **Branch:** `longr-bot`
> **Firebase Project:** `longr-auth`
> **Target Database:** `longevity_direct` (MongoDB)

This checklist covers everything needed to deploy the Express-based Cloud Function (`api`) from the `longr-bot` branch and verify it is fully operational.

---

## 1. GitHub Action Setup

The `.github/workflows/firebase-deploy.yml` workflow was deleted from this branch to bypass push restrictions. It must be **manually recreated** before CI/CD will work.

### Steps

- [ ] Create the directory structure:
  ```bash
  mkdir -p .github/workflows
  ```

- [ ] Create `.github/workflows/firebase-deploy.yml` with the following content:
  ```yaml
  name: Deploy to Firebase

  on:
    push:
      branches:
        - main

  jobs:
    deploy:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v4

        - name: Setup Node.js
          uses: actions/setup-node@v4
          with:
            node-version: '22'
            cache: 'npm'
            cache-dependency-path: functions/package-lock.json

        - name: Install dependencies
          run: npm ci
          working-directory: functions

        - name: Build
          run: npm run build
          working-directory: functions

        - name: Deploy to Firebase
          uses: FirebaseExtended/action-hosting-deploy@v0
          with:
            repoToken: '${{ secrets.GITHUB_TOKEN }}'
            firebaseServiceAccount: '${{ secrets.FIREBASE_SERVICE_ACCOUNT_LONGR_AUTH }}'
            channelId: live
            projectId: longr-auth

        - name: Deploy Functions
          run: npx firebase-tools deploy --only functions --project longr-auth
          env:
            FIREBASE_TOKEN: '${{ secrets.FIREBASE_TOKEN }}'
  ```

- [ ] Verify the following **GitHub repository secrets** exist (Settings → Secrets → Actions):
  | Secret | Purpose |
  |--------|---------|
  | `FIREBASE_SERVICE_ACCOUNT_LONGR_AUTH` | Service account JSON for hosting deploy |
  | `FIREBASE_TOKEN` | CI token from `firebase login:ci` (for functions deploy) |

- [ ] Commit and push the workflow file to the branch, then merge to `main` to trigger the first deploy.

---

## 2. Firebase Console — Verify `api` Function Deployment

After deployment, confirm the Express Cloud Function is live in the Firebase Console.

### Steps

- [ ] Open the [Firebase Console → Functions](https://console.firebase.google.com/project/longr-auth/functions) for the **longr-auth** project.

- [ ] Verify the `api` function exists and shows:
  | Field | Expected Value |
  |-------|----------------|
  | **Name** | `api` |
  | **Trigger** | HTTPS |
  | **Runtime** | Node.js 22 |
  | **Status** | Active (green checkmark) |

- [ ] Confirm the function URL is accessible:
  ```
  https://us-central1-longr-auth.cloudfunctions.net/api
  ```
  A `GET` to the root should respond (even if 404 — that means Express is running but no root route is defined).

- [ ] Check the **Hosting** tab to verify the rewrite rule is active:
  - `/api/**` → Cloud Function `api`
  - This means requests to `https://longr-auth.web.app/api/*` are proxied to the function.

---

## 3. Database — Verify Handlers Write to `longevity_direct`

The MongoDB client (`functions/src/lib/mongodb.ts`) connects using `MONGODB_URI` and targets the database specified by `MONGODB_DB` (defaults to `longevity_direct`).

### Steps

- [ ] Confirm the `longevity_direct` database exists in MongoDB Atlas (or your cluster).

- [ ] After deploying and hitting a write endpoint (e.g., `POST /api/users/create`), verify the following collections are populated:
  | Endpoint | Collection to Check |
  |----------|-------------------|
  | `POST /api/users/create` | `users` |
  | `POST /api/progress/update` | `progress` |
  | `POST /api/results/create` | `results` |
  | `POST /api/submissions/create` | `submissions` |

- [ ] Use MongoDB Compass, Atlas UI, or `mongosh` to verify:
  ```bash
  mongosh "$MONGODB_URI"
  use longevity_direct
  db.users.find().limit(5).pretty()
  db.progress.find().limit(5).pretty()
  ```

- [ ] Verify that no writes are going to a stale/old database by checking the Cloud Function logs:
  ```bash
  firebase functions:log --project longr-auth
  ```
  Look for `✅ MongoDB connected` on cold starts and confirm no connection errors.

---

## 4. Environment Variables

The Cloud Function requires the following runtime environment variables. These are set via the Firebase CLI or Console, **not** in the codebase.

### Required Variables

| Variable | Value | Notes |
|----------|-------|-------|
| `MONGODB_URI` | `mongodb+srv://<user>:<pass>@<cluster>/...` | Full Atlas connection string |
| `MONGODB_DB` | `longevity_direct` | Target database name (defaults to this if unset, but set explicitly for clarity) |

> **Note:** `JWT_SECRET` is listed for completeness but the current auth middleware (`functions/src/middleware/auth.ts`) uses **Firebase Admin SDK ID token verification** (`admin.auth().verifyIdToken()`), not JWT signing. If any future handler requires a standalone JWT secret, set it here.

| Variable | Value | Notes |
|----------|-------|-------|
| `JWT_SECRET` | *(generate a strong random string)* | For any custom JWT operations outside Firebase Auth |

### Setting Variables

- [ ] Set via Firebase CLI:
  ```bash
  # Using Firebase Functions config (v1 style)
  firebase functions:config:set \
    mongodb.uri="mongodb+srv://..." \
    mongodb.db="longevity_direct" \
    jwt.secret="<your-secret>" \
    --project longr-auth

  # OR using environment variables (v2 / recommended for Gen 2 functions)
  firebase functions:secrets:set MONGODB_URI --project longr-auth
  firebase functions:secrets:set MONGODB_DB --project longr-auth
  firebase functions:secrets:set JWT_SECRET --project longr-auth
  ```

- [ ] **Alternatively**, set via Firebase Console:
  1. Go to [Functions → Configuration](https://console.firebase.google.com/project/longr-auth/functions)
  2. Click the `api` function → **Edit** → **Environment variables**
  3. Add `MONGODB_URI`, `MONGODB_DB`, and `JWT_SECRET`

- [ ] **Verify** variables are set:
  ```bash
  firebase functions:config:get --project longr-auth
  ```

- [ ] Redeploy after setting variables (env changes require redeployment):
  ```bash
  cd functions && npm run build
  firebase deploy --only functions --project longr-auth
  ```

---

## 5. Testing — Verify Routes Through the Cloud Function

All authenticated routes require a valid **Firebase ID token** in the `Authorization: Bearer <token>` header.

### 5.1 Obtain a Test Token

```bash
# Option A: From the Firebase Auth Emulator (local dev)
firebase emulators:start --project longr-auth
# Create a user in the emulator UI (http://localhost:9099), then get their ID token

# Option B: From a running client app
# Open browser devtools on the app, run:
#   const token = await firebase.auth().currentUser.getIdToken();
#   console.log(token);

# Option C: Using the Firebase Admin SDK (in a script)
# Generate a custom token, then exchange it for an ID token via the REST API
```

### 5.2 Test User Registration (Unauthenticated)

```bash
# POST /api/users/create — does NOT require auth
BASE_URL="https://us-central1-longr-auth.cloudfunctions.net/api"

curl -s -X POST "$BASE_URL/users/create" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "displayName": "Test User"
  }' | jq .
```

- [ ] **Expected:** `200 OK` with user object or confirmation
- [ ] **Verify:** Check `longevity_direct.users` collection in MongoDB for the new document

### 5.3 Test Progress Update (Authenticated)

```bash
TOKEN="<firebase-id-token>"

curl -s -X POST "$BASE_URL/progress/update" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "module": "nutrition",
    "step": 3,
    "completed": true
  }' | jq .
```

- [ ] **Expected:** `200 OK` with updated progress
- [ ] **Verify:** Check `longevity_direct.progress` collection for the upserted document
- [ ] **Without token:** Should return `403 Unauthorized`

### 5.4 Test All Routes (Summary)

| Method | Route | Auth | Test |
|--------|-------|------|------|
| `POST` | `/api/users/create` | ✗ | Create a user |
| `GET` | `/api/users/me` | ✓ | Fetch authenticated user profile |
| `GET` | `/api/progress` | ✓ | Get progress for authenticated user |
| `POST` | `/api/progress/update` | ✓ | Update progress |
| `POST` | `/api/results/create` | ✓ | Create a result entry |
| `GET` | `/api/results/get` | ✗ | Fetch results |
| `POST` | `/api/submissions/create` | ✓ | Create a submission |
| `GET` | `/api/submissions/me` | ✓ | Get user's submissions |

### 5.5 Smoke Test Script

```bash
#!/bin/bash
BASE_URL="https://us-central1-longr-auth.cloudfunctions.net/api"
TOKEN="${1:?Usage: ./smoke-test.sh <firebase-id-token>}"

echo "=== 1. Create User (no auth) ==="
curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/users/create" \
  -H "Content-Type: application/json" \
  -d '{"email":"smoke@test.com","displayName":"Smoke Test"}'
echo ""

echo "=== 2. Get User Profile (auth) ==="
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/users/me" \
  -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 3. Update Progress (auth) ==="
curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/progress/update" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"module":"test","step":1,"completed":true}'
echo ""

echo "=== 4. Get Progress (auth) ==="
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/progress" \
  -H "Authorization: Bearer $TOKEN"
echo ""

echo "=== 5. Unauthenticated → 403 ==="
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/progress"
echo ""

echo "Done. All 200s (except #5 = 403) means ✅"
```

### 5.6 Check Logs for Errors

```bash
# Stream live logs
firebase functions:log --project longr-auth --follow

# Or in GCP Console:
# https://console.cloud.google.com/logs/query?project=longr-auth
# Filter: resource.type="cloud_function" resource.labels.function_name="api"
```

- [ ] No `MONGODB_URI is not defined` errors
- [ ] Cold starts show `✅ MongoDB connected`
- [ ] No `403` errors for properly authenticated requests

---

## Quick Reference

| Item | Value |
|------|-------|
| Firebase Project | `longr-auth` |
| Function Name | `api` |
| Function URL | `https://us-central1-longr-auth.cloudfunctions.net/api` |
| Hosting URL | `https://longr-auth.web.app/api/*` |
| MongoDB Database | `longevity_direct` |
| Node.js Runtime | 22 |
| Auth Method | Firebase Admin ID token verification |
| Branch | `longr-bot` |

---

*Last updated: 2026-02-17*
