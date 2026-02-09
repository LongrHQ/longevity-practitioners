# API Reference

> All API endpoints, authentication, request/response formats for the Longevity Practitioners platform.

## Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Endpoints](#endpoints)
  - [Users](#users)
  - [Submissions](#submissions)
  - [Progress](#progress)
  - [Results](#results)
- [Legacy Vercel API](#legacy-vercel-api)
- [Database Collections](#database-collections)
- [Error Handling](#error-handling)

## Overview

The active API runs as a **Firebase Cloud Function** (`functions/src/index.ts`) exposing an Express app. All endpoints are mounted under `/api/*` and proxied by Firebase Hosting rewrites.

**Base URL:**
- Production: `https://discover.longevity.direct/api`
- Development: `http://localhost:5001/longevity-practitioners/us-central1/api` (proxied via Vite as `/api`)

**Source location:** `functions/src/`

## Authentication

### Firebase ID Token Authentication

Most endpoints require a valid **Firebase ID token** sent as a Bearer token:

```
Authorization: Bearer <firebase-id-token>
```

The `authenticate` middleware (`functions/src/middleware/auth.ts`) verifies the token using `firebase-admin.auth().verifyIdToken()` and attaches the decoded user to `req.user`.

**Middleware behavior:**
- **403 Unauthorized** — Missing or invalid `Authorization` header
- **403 Unauthorized** — Expired or invalid Firebase ID token
- On success: `req.user` contains the decoded Firebase token (includes `uid`, `email`, etc.)

```typescript
// functions/src/middleware/auth.ts
export const authenticate = async (req, res, next) => {
  const idToken = req.headers.authorization?.split('Bearer ')[1];
  const decodedToken = await admin.auth().verifyIdToken(idToken);
  req.user = decodedToken;
  next();
};
```

## Endpoints

### Users

#### `POST /api/users/create`

Creates a new user document in MongoDB linked to a Firebase account.

**Auth:** None (called immediately after Firebase account creation)

**Request body:**
```json
{
  "uid": "firebase-uid",
  "email": "user@example.com",
  "firstName": "Jane",
  "lastName": "Doe",
  "displayName": "Jane Doe"
}
```

**Response (201 Created):**
```json
{
  "_id": "mongo-object-id",
  "firebase_uid": "firebase-uid",
  "email": "user@example.com",
  "firstName": "Jane",
  "lastName": "Doe",
  "createdAt": "2025-01-15T10:30:00.000Z"
}
```

**Response (200 OK)** — If user already exists, updates `firebase_uid` and returns existing document.

**Source:** `functions/src/api/users/create.ts`

---

#### `GET /api/users/me`

Returns the authenticated user's profile (without password field).

**Auth:** Required (Firebase ID token)

**Response (200 OK):**
```json
{
  "_id": "mongo-object-id",
  "firebase_uid": "firebase-uid",
  "email": "user@example.com",
  "firstName": "Jane",
  "lastName": "Doe",
  "createdAt": "2025-01-15T10:30:00.000Z"
}
```

**Response (404):** `"User not found in database"`

**Source:** `functions/src/api/users/me.ts`

---

### Submissions

#### `POST /api/submissions/create`

Creates a quiz or assessment submission.

**Auth:** Required (Firebase ID token)

**Request body:**
```json
{
  "quizId": "longevity-fundamentals-introduction-to-longevity-science-quiz",
  "submittedAnswers": [
    {
      "questionId": "intro-q1",
      "answer": "Extending 'healthspan' - the period of life spent in good health.",
      "questionText": "What is the primary focus of longevity science?"
    }
  ]
}
```

**Response (201 Created):**
```json
{
  "submissionId": "65a1b2c3d4e5f6a7b8c9d0e1"
}
```

**Validation:**
- `quizId` is required (string)
- `submittedAnswers` is required (array)

**Source:** `functions/src/api/submissions/create.ts`

---

#### `GET /api/submissions/me`

Returns all submissions for the authenticated user.

**Auth:** Required (Firebase ID token)

**Response (200 OK):**
```json
[
  {
    "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
    "userId": "firebase-uid",
    "quizId": "onboarding",
    "submittedAt": "2025-01-15T10:30:00.000Z",
    "submissionData": {
      "submittedAnswers": [...]
    }
  }
]
```

**Source:** `functions/src/api/submissions/me.ts`

---

### Progress

#### `GET /api/progress`

Returns the course progress data for the authenticated user.

**Auth:** Required (Firebase ID token)

**Response (200 OK):**
```json
{
  "userId": "firebase-uid",
  "lastKnownLocation": "/course/longevity-fundamentals/introduction-to-longevity-science/5",
  "moduleSlug": "longevity-fundamentals",
  "lessonSlug": "introduction-to-longevity-science",
  "slideNumber": 5,
  "globalProgressPercentage": 55,
  "lastActiveAt": "2025-01-15T10:30:00.000Z"
}
```

**Response (404):** `{ "message": "No progress found for this user." }`

**Source:** `functions/src/api/progress/index.ts`

---

#### `POST /api/progress/update`

Updates/creates the user's course progress (upsert).

**Auth:** Required (Firebase ID token)

**Request body:**
```json
{
  "lastKnownLocation": "/course/longevity-fundamentals/introduction-to-longevity-science/5",
  "moduleSlug": "longevity-fundamentals",
  "lessonSlug": "introduction-to-longevity-science",
  "slideNumber": 5,
  "globalProgressPercentage": 55
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "result": { "acknowledged": true, "modifiedCount": 1 }
}
```

**Validation:** `lastKnownLocation` must be present and body must be an object.

**Source:** `functions/src/api/progress/update.ts`

---

### Results

#### `POST /api/results/create`

Creates or updates a result document for a submission (e.g., AI-generated assessment results).

**Auth:** Required (Firebase ID token)

**Request body:**
```json
{
  "submissionId": "65a1b2c3d4e5f6a7b8c9d0e1",
  "quizId": "cardiac_health",
  "content": {
    "intro": "Based on your responses...",
    "overall_summary": { ... },
    "category_breakdown": [ ... ],
    "focus_areas": { ... },
    "outro": "..."
  }
}
```

**Response (201 Created):**
```json
{
  "message": "Result saved successfully",
  "result": { "acknowledged": true }
}
```

**Source:** `functions/src/api/results/create.ts`

---

#### `GET /api/results/get`

Retrieves a result document by submission ID.

**Auth:** None (public endpoint)

**Query parameters:**
- `submissionId` (required) — The submission ID to look up

**Example:** `GET /api/results/get?submissionId=65a1b2c3d4e5f6a7b8c9d0e1`

**Response (200 OK):** Full result document

**Response (404):** `{ "message": "result_not_found" }`

**Source:** `functions/src/api/results/get.ts`

---

## Legacy Vercel API

The `api/` folder at the project root contains legacy serverless functions designed for Vercel deployment. These use **JWT-based authentication** (bcrypt + jsonwebtoken) rather than Firebase.

| Endpoint | File | Auth |
|----------|------|------|
| `POST /api/auth/register` | `api/auth/register.ts` | None — creates user + returns JWT |
| `POST /api/auth/login` | `api/auth/login.ts` | None — validates credentials, returns JWT |
| `GET /api/users/me` | `api/users/me.ts` | JWT Bearer token |
| `POST /api/submissions/create` | `api/submissions/create.ts` | JWT Bearer token |
| `GET /api/submissions/me` | `api/submissions/me.ts` | JWT Bearer token |
| `GET /api/progress` | `api/progress/index.ts` | JWT Bearer token |
| `POST /api/progress/update` | `api/progress/update.ts` | JWT Bearer token |
| `POST /api/results/create` | `api/results/create.ts` | JWT Bearer token |
| `GET /api/results/get` | `api/results/get.ts` | None |

> **Note:** The active deployment uses Firebase Cloud Functions. The Vercel endpoints are preserved for reference but not actively deployed.

## Database Collections

All collections are in the MongoDB database specified by `MONGODB_DB` (default: `longevity-practitioners`).

| Collection | Description | Key Fields |
|-----------|-------------|------------|
| `users` | User profiles | `firebase_uid`, `email`, `firstName`, `lastName`, `createdAt` |
| `submissions` | Quiz/assessment submissions | `userId` (Firebase UID), `quizId`, `submittedAt`, `submissionData` |
| `userProgress` | Course progress tracking | `userId` (Firebase UID), `lastKnownLocation`, `globalProgressPercentage`, `lastActiveAt` |
| `results` | AI-generated assessment results | `submissionId`, `quizId`, `userId`, `content`, `updatedAt` |

## Error Handling

All endpoints follow a consistent error pattern:

| Status | Meaning |
|--------|---------|
| `200` | Success |
| `201` | Created |
| `400` | Bad request (missing/invalid parameters) |
| `401` | Unauthorized (missing credentials) |
| `403` | Forbidden (invalid token) |
| `404` | Resource not found |
| `500` | Server error |

---

**Related docs:**
- [Architecture](./architecture.md) — System architecture overview
- [Firebase Integration](./firebase-integration.md) — Auth configuration
- [State Management](./state-management.md) — How the frontend consumes the API
