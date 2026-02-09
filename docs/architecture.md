# Architecture

> System architecture, data flow, and component hierarchy for the Longevity Practitioners Learning Platform.

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [System Architecture Diagram](#system-architecture-diagram)
- [Project Structure](#project-structure)
- [Frontend Architecture](#frontend-architecture)
- [Backend Architecture](#backend-architecture)
- [Data Flow](#data-flow)
- [Component Hierarchy](#component-hierarchy)
- [Authentication Flow](#authentication-flow)

## Overview

The Longevity Practitioners Learning Platform is a modular **React + TypeScript single-page application (SPA)** built with Vite. Originally a multi-quiz engine, it has been refactored into a full learning management system (LMS) delivering science-backed courses with slide-based lessons, audio narration, quizzes, and progress tracking.

The flagship course is **"Mastering Longevity: The 5-Hour Foundational Framework"** — a 10-module, 300-minute curriculum targeting health practitioners (physicians, coaches, nutritionists).

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 18 + TypeScript | UI framework |
| **Build** | Vite 5 + `@vitejs/plugin-react` | Dev server & bundler |
| **Styling** | Tailwind CSS 3 | Utility-first CSS |
| **State** | Zustand 4 (with `persist` middleware) | Client-side state management |
| **Routing** | react-router-dom 6 | SPA routing |
| **Animation** | Framer Motion 12 | Page transitions & micro-interactions |
| **Content** | react-markdown, JSON, structured HTML | Course content rendering |
| **Auth** | Firebase Authentication | User identity & session management |
| **API** | Firebase Cloud Functions (Express) | Serverless REST API |
| **Database** | MongoDB | User data, submissions, progress |
| **Hosting** | Firebase Hosting | Static SPA deployment |
| **CI/CD** | GitHub Actions | Automated deployment on merge to `master` |
| **Legacy API** | Vercel serverless functions (`api/` folder) | Original JWT-based auth (deprecated in favor of Firebase) |

## System Architecture Diagram

```mermaid
graph TB
    subgraph Client["Browser (SPA)"]
        React["React App<br/>(Vite)"]
        Zustand["Zustand Store<br/>(persisted to localStorage)"]
        FirebaseSDK["Firebase Auth SDK"]
    end

    subgraph Firebase["Firebase Platform"]
        FirebaseAuth["Firebase Authentication"]
        FirebaseHosting["Firebase Hosting<br/>(serves dist/)"]
        CloudFunctions["Cloud Functions<br/>(Express API)"]
    end

    subgraph Data["Data Layer"]
        MongoDB["MongoDB<br/>(users, submissions,<br/>progress, results)"]
    end

    subgraph Static["Static Assets"]
        CourseJSON["Course Data<br/>(JSON manifests)"]
        AudioFiles["Audio Files<br/>(MP3 narration)"]
        Images["Slide Images<br/>(JPG)"]
    end

    React --> Zustand
    React --> FirebaseSDK
    FirebaseSDK --> FirebaseAuth
    React --> CloudFunctions
    CloudFunctions --> MongoDB
    FirebaseHosting --> React
    React --> CourseJSON
    React --> AudioFiles
    React --> Images
    CloudFunctions --> FirebaseAuth
```

## Project Structure

```
longevity-practitioners/
├── .github/workflows/          # CI/CD
│   └── firebase-deploy.yml     # Auto-deploy on merge to master
├── api/                        # Legacy Vercel serverless functions (JWT-based)
│   ├── auth/                   # register.ts, login.ts
│   ├── progress/               # index.ts, update.ts
│   ├── results/                # create.ts, get.ts
│   ├── submissions/            # create.ts, me.ts
│   └── users/                  # me.ts
├── functions/                  # Firebase Cloud Functions (active)
│   ├── src/
│   │   ├── index.ts            # Express app entry, route mounting
│   │   ├── middleware/
│   │   │   └── auth.ts         # Firebase ID token verification
│   │   └── api/                # Route handlers
│   │       ├── users/          # create.ts, me.ts
│   │       ├── submissions/    # create.ts, me.ts
│   │       ├── progress/       # index.ts, update.ts
│   │       └── results/        # create.ts, get.ts
│   ├── package.json
│   └── tsconfig.json
├── public/                     # Static assets served by Vite/Firebase
│   ├── audio/                  # Lesson audio narration (MP3)
│   ├── images/                 # Slide images (JPG)
│   ├── brand/                  # Logo files
│   ├── results/                # Results page hero images
│   └── og/                     # Open Graph images
├── src/                        # Frontend React application
│   ├── main.tsx                # React DOM entry point
│   ├── App.tsx                 # Router & route definitions
│   ├── store.ts                # Zustand store (auth, quiz, progress)
│   ├── firebase.ts             # Firebase SDK initialization
│   ├── course-manifest.ts      # Slide count manifest for progress calculation
│   ├── quiz-helpers.ts         # Quiz question resolution & conditional logic
│   ├── components/             # Reusable UI components
│   ├── pages/                  # Page-level components
│   ├── layouts/                # Layout wrappers
│   └── course-data/            # Course content (JSON manifests)
├── CuriculumBreakdown.json     # Master curriculum structure
├── Architecture.md             # Original architecture briefing
├── firebase.json               # Firebase hosting & functions config
├── .firebaserc                 # Firebase project binding
├── vite.config.ts              # Vite + dev proxy configuration
├── tailwind.config.js          # Tailwind CSS config
├── package.json                # Frontend dependencies & scripts
└── tsconfig.json               # TypeScript config
```

## Frontend Architecture

### Routing (`src/App.tsx`)

Routes are organized into three groups:

1. **Main layout routes** — Wrapped in `<MainLayout>` (max-width container + `Header`):
   - `/` → `HomePage`
   - `/dashboard` → `DashboardPage` (protected)
   - `/onboarding` → `OnboardingPage`
   - `/results/:submissionId` → `ResultsPage`
   - `/mastering-longevity` → `MasteringHealthspanFrameworkPage` (protected)
   - `/course/:moduleSlug/:lessonSlug/quiz` → `LessonQuizPage` (protected)

2. **Full-screen routes** — No shared layout:
   - `/course/:moduleSlug/:lessonSlug` → `LessonSlidePage` (protected)
   - `/course/:moduleSlug/:lessonSlug/:slideNumber` → `LessonSlidePage` (protected)

3. **Auth routes** — Standalone pages:
   - `/login` → `LoginPage`
   - `/register` → `RegisterPage`
   - `/forgot-password` → `ForgotPasswordPage`

### Global Components

Two non-rendering components are mounted at the app root:
- **`ActivityTracker`** — Tracks user location within course slides, debounces save to API
- **`ProgressPrompt`** — Shows a toast prompting users to resume where they left off

## Backend Architecture

The active API layer uses **Firebase Cloud Functions** running an Express app (`functions/src/index.ts`). All authenticated routes use the `authenticate` middleware which verifies Firebase ID tokens via `firebase-admin`.

The legacy `api/` folder at root contains the original **Vercel serverless functions** with JWT-based auth (bcrypt + jsonwebtoken). These are preserved but the active system uses Firebase auth.

See [API Reference](./api-reference.md) for full endpoint documentation.

## Data Flow

### Course Content Delivery

```mermaid
sequenceDiagram
    participant User
    participant LessonSlidePage
    participant ViteGlob as Vite import.meta.glob
    participant StaticAssets as Static Files

    User->>LessonSlidePage: Navigate to /course/:module/:lesson/:slide
    LessonSlidePage->>ViteGlob: Dynamic import index.json
    ViteGlob->>StaticAssets: Load manifest from course-data/
    StaticAssets-->>LessonSlidePage: Manifest (slides, citations, audio paths)
    LessonSlidePage->>StaticAssets: Load audio MP3
    LessonSlidePage->>User: Render slide content + audio player + citations
```

### Progress Tracking

```mermaid
sequenceDiagram
    participant User
    participant ActivityTracker
    participant ZustandStore as Zustand Store
    participant API as Firebase Functions API
    participant MongoDB

    User->>ActivityTracker: Navigate between slides
    ActivityTracker->>ZustandStore: updateUserProgress()
    Note over ActivityTracker: Debounced (3s)
    ActivityTracker->>ZustandStore: saveUserProgress()
    ZustandStore->>API: POST /api/progress/update
    API->>MongoDB: Upsert userProgress doc
```

## Component Hierarchy

```mermaid
graph TD
    App --> ActivityTracker
    App --> ProgressPrompt
    App --> Toaster["Toaster (react-hot-toast)"]
    App --> MainLayout
    App --> LessonSlidePage
    App --> AuthPages["Auth Pages<br/>(Login, Register, ForgotPassword)"]
    
    MainLayout --> Header
    MainLayout --> Outlet["Route Outlet"]
    
    Header --> Logo
    
    Outlet --> HomePage
    Outlet --> DashboardPage
    Outlet --> OnboardingPage
    Outlet --> MasteringHealthspanFrameworkPage
    Outlet --> LessonQuizPage
    Outlet --> ResultsPage
    
    MasteringHealthspanFrameworkPage --> ModuleAccordion
    ModuleAccordion --> LessonAccordion
    
    LessonSlidePage --> LessonHeader
    LessonSlidePage --> SlideContent
    LessonSlidePage --> AudioPlayer
    SlideContent --> ImageModal
    
    OnboardingPage --> TitlePage
    OnboardingPage --> PrivacyPage
    OnboardingPage --> SectionTitlePage
    OnboardingPage --> Question
    
    LessonQuizPage --> Question
    LessonQuizPage --> SectionTitlePage
    
    DashboardPage --> ResultsDisplay
    ResultsDisplay --> Accordion
    ResultsDisplay --> RecommendationItem
```

## Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant OnboardingPage
    participant FirebaseAuth as Firebase Auth
    participant ZustandStore as Zustand Store
    participant API as Cloud Functions
    participant MongoDB

    Note over User: New user registers via onboarding
    User->>OnboardingPage: Complete onboarding questions + credentials
    OnboardingPage->>FirebaseAuth: createUserWithEmailAndPassword()
    FirebaseAuth-->>ZustandStore: onAuthStateChanged(user)
    ZustandStore->>FirebaseAuth: getIdToken()
    ZustandStore->>API: POST /api/users/create (with ID token)
    API->>MongoDB: Insert user document
    ZustandStore->>ZustandStore: Set authToken, user, firebaseUser

    Note over User: Returning user logs in
    User->>FirebaseAuth: signInWithEmailAndPassword()
    FirebaseAuth-->>ZustandStore: onAuthStateChanged(user)
    ZustandStore->>API: GET /api/users/me
    ZustandStore->>API: GET /api/progress
    ZustandStore->>ZustandStore: Restore session state
```

---

**Related docs:**
- [State Management](./state-management.md) — Zustand store details
- [API Reference](./api-reference.md) — Full endpoint documentation
- [Course System](./course-system.md) — Content delivery architecture
- [Firebase Integration](./firebase-integration.md) — Auth & hosting setup
