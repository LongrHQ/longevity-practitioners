# State Management

> Zustand store structure, progress tracking, quiz state, and activity tracking.

## Table of Contents

- [Overview](#overview)
- [Store Structure](#store-structure)
- [Authentication State](#authentication-state)
- [Quiz State](#quiz-state)
- [Progress Tracking](#progress-tracking)
- [Persistence](#persistence)
- [Firebase Auth Listener](#firebase-auth-listener)
- [Helper Functions](#helper-functions)

## Overview

The application uses **Zustand** (`src/store.ts`) as its single global state store with the `persist` middleware for localStorage persistence. The store name in localStorage is `ld-quiz-storage`.

The store manages three main concerns:
1. **Authentication** — Firebase user, auth token, user profile
2. **Quiz/Onboarding** — Multi-quiz state machine with conditional logic
3. **Course Progress** — Slide-level tracking with global percentage

## Store Structure

```typescript
interface QuizState {
  // === Authentication ===
  user: {
    id: string | null;
    email: string | null;
    firstName: string;
    lastName: string;
  };
  firebaseUser: FirebaseUser | null;
  authToken: string | null;
  isFetchingUser: boolean;

  // === Quiz Engine ===
  quizzes: Record<string, {
    currentQuestion: number;       // -2 = title, -1 = privacy, 0+ = questions
    answers: Record<string, any>;
    questions?: QuestionType[];     // Dynamic questions (for lesson quizzes)
  }>;
  activeQuiz: string | null;
  completedQuizzes: Record<string, { completedAt: string; score?: number }>;
  progress: number;                // Current quiz progress percentage (0-100)

  // === Submissions ===
  submissions: Submission[];
  isFetchingSubmissions: boolean;

  // === Course Progress ===
  progressData: {
    lastKnownLocation: {
      moduleSlug: string;
      lessonSlug: string;
      slideNumber: number;
    } | null;
    globalProgressPercentage: number;
  };
  promptShown: boolean;

  // === Actions ===
  startQuiz: (quizId: string, questions?: any[], startIndex?: number) => void;
  nextQuestion: (quizId: string) => void;
  prevQuestion: (quizId: string) => void;
  submitAnswer: (quizId: string, questionId: string, answer: any) => void;
  submitQuiz: (quizId: string) => Promise<void>;
  resetQuiz: (quizId: string) => void;
  login: (email: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  clearAuth: () => void;
  setUser: (user: User) => void;
  createUserInDb: (user: FirebaseUser, firstName?: string, lastName?: string) => Promise<User | null>;
  setQuizCompleted: (quizId: string, meta: { completedAt: string; score?: number }) => void;
  fetchSubmissions: () => Promise<void>;
  fetchUser: () => Promise<void>;
  fetchUserProgress: () => Promise<void>;
  saveUserProgress: () => Promise<void>;
  updateUserProgress: (data: Partial<progressData>) => void;
  setPromptShown: (shown: boolean) => void;
  updateProgress: (progress: number) => void;
  updateProgressBasedOnAnswers: (quizId: string, answers: Record<string, any>) => void;
}
```

## Authentication State

### How Auth Works

Authentication flows through Firebase Auth SDK. The store listens to `onAuthStateChanged` (set up at module load in `src/store.ts`) and reacts:

**New user sign-up (via onboarding):**
1. `createUserWithEmailAndPassword()` fires in `submitQuiz('onboarding')`
2. `onAuthStateChanged` triggers → sets `firebaseUser`, gets ID token
3. Detects new user (creation time ≈ last sign-in time within 2s)
4. Skips `fetchUser()` since user DB record is created by `submitQuiz`

**Returning user login:**
1. `signInWithEmailAndPassword()` fires in `login()`
2. `onAuthStateChanged` triggers → sets `firebaseUser`, gets ID token
3. Calls `fetchUser()` → GET `/api/users/me`
4. Calls `fetchUserProgress()` → GET `/api/progress`

**Logout:**
1. Calls `saveUserProgress()` to persist current state
2. `signOut(auth)` fires
3. `onAuthStateChanged` triggers with null → `clearAuth()` wipes all state

### Token Management

- Firebase ID token stored in `authToken` state
- Also persisted as a cookie: `ld_auth_token` (7-day expiry) via `js-cookie`
- All API calls use `Authorization: Bearer ${authToken}`

## Quiz State

### Quiz State Machine

Each quiz has its own state in `quizzes[quizId]`:

```
currentQuestion: -2  →  Title Page (TitlePage component)
currentQuestion: -1  →  Privacy Page (PrivacyPage component)
currentQuestion:  0  →  First question
currentQuestion:  N  →  Question at index N
currentQuestion: ≥ questions.length  →  Quiz complete (submit/redirect)
```

### Quiz IDs

| Quiz ID | Purpose | Source |
|---------|---------|--------|
| `onboarding` | New user registration flow | `src/pages/Onboarding/onboarding-questions.ts` |
| `cardiac_health` | Cardiac health assessment | `src/pages/MasteringHealthspanFramework/course-content.ts` |
| `{moduleSlug}-{lessonSlug}-quiz` | Lesson-specific quiz | `src/course-data/.../questions.ts` |

### Question Navigation

**`nextQuestion(quizId)`:**
1. If `currentQuestion < 0` → increment (move through title/privacy pages)
2. Otherwise → scan forward through questions, skipping any whose `condition` doesn't pass
3. Update progress percentage

**`prevQuestion(quizId)`:**
1. Special handling for `cardiac_health` — going back from index 0 returns to title (-2)
2. If `currentQuestion <= 0` → decrement
3. Otherwise → scan backward, skipping conditional questions

**`submitAnswer(quizId, questionId, answer)`:**
1. Store the answer in `quizzes[quizId].answers[questionId]`
2. Automatically call `nextQuestion()` (auto-advance)

### Quiz Submission

**`submitQuiz(quizId)` handles three paths:**

1. **Onboarding (`quizId === 'onboarding'`):**
   - Extracts name, email, password from answers
   - Creates Firebase account via `createUserWithEmailAndPassword()`
   - Updates Firebase profile with display name
   - Creates user in MongoDB via `createUserInDb()`
   - On `auth/email-already-in-use` error, offers to redirect to login

2. **Lesson quizzes (`quizId.endsWith('-quiz')`):**
   - Requires authenticated user
   - Formats answers into submission data
   - POSTs to `/api/submissions/create`
   - Marks quiz as completed via `setQuizCompleted()`

3. **Other quizzes:** Currently no additional handling

### Quiz Progress Calculation

`updateProgressBasedOnAnswers()` calculates a percentage based on the user's position among visible (non-skipped) questions:

```typescript
// Build list of visible, answerable question indices
const visibleIndices = quizQuestions
  .filter(q => doesConditionPass(answers, q) && q.type !== 'title' && q.type !== 'privacy')
  .map(idx);

const position = visibleIndices.filter(idx => idx <= current).length;
const percentage = (position / total) * 100;
```

## Progress Tracking

### Course Progress Data

```typescript
progressData: {
  lastKnownLocation: {
    moduleSlug: string;    // "longevity-fundamentals"
    lessonSlug: string;    // "introduction-to-longevity-science"
    slideNumber: number;   // 5
  } | null;
  globalProgressPercentage: number;  // 0-100
}
```

### ActivityTracker Component

`src/components/ActivityTracker.tsx` is a non-rendering component mounted at the app root:

1. Watches `useLocation()` for URL changes
2. Only tracks paths matching `/course/:module/:lesson/:slideNumber`
3. Parses module, lesson, slide from URL path segments
4. Calls `updateUserProgress()` with location data
5. Calls `saveUserProgress()` debounced by 3 seconds

### Global Progress Calculation

In `updateUserProgress()`, global progress is calculated using `courseManifest`:

```typescript
// Sum slides in all lessons before current lesson
let slidesCompletedInPreviousLessons = 0;
for (const lesson of courseManifest) {
  if (lesson.moduleSlug === moduleSlug && lesson.lessonSlug === lessonSlug) break;
  slidesCompletedInPreviousLessons += lesson.slideCount;
}

const totalSlidesCompleted = slidesCompletedInPreviousLessons + slideNumber;
globalProgressPercentage = Math.round((totalSlidesCompleted / totalSlidesInCourse) * 100);
```

### ProgressPrompt Component

`src/components/ProgressPrompt.tsx` shows a resume toast when:
- `progressData.lastKnownLocation` exists
- The prompt hasn't been shown yet this session (`promptShown === false`)
- Formats the lesson slug into a human-readable title
- Toast persists for 10 seconds with Continue/Dismiss options

### Saving Progress

Progress is saved to the API:
- **On slide change** (debounced 3s) via `ActivityTracker`
- **On logout** via `logout()` action

## Persistence

The store uses Zustand's `persist` middleware:

```typescript
persist(
  (set, get) => ({ ... }),
  {
    name: 'ld-quiz-storage',  // localStorage key
    onRehydrateStorage: () => (state) => {
      if (state) {
        state.isFetchingUser = true; // Prevent flash of login page
      }
    },
  }
)
```

**What's persisted:** All store state (user, quiz progress, auth token, etc.)

**Rehydration:** On page load, `isFetchingUser` is set to `true` to prevent flashing the login page while Firebase auth state is being checked.

## Firebase Auth Listener

Set up at module scope in `src/store.ts` (outside the store definition):

```typescript
onAuthStateChanged(auth, async (firebaseUser) => {
  if (firebaseUser) {
    // Set firebaseUser, get token, fetch user/progress
    const token = await firebaseUser.getIdToken();
    useQuizStore.setState({ authToken: token });
    Cookies.set('ld_auth_token', token, { expires: 7 });
    
    // Detect new vs returning user
    const isNewUser = (lastSignIn - creationTime) < 2000;
    if (!isNewUser) {
      await fetchUser();
      await fetchUserProgress();
    }
  } else {
    clearAuth();
    Cookies.remove('ld_auth_token');
  }
});
```

## Helper Functions

### `getQuestionsForQuiz(quizId)` — `src/quiz-helpers.ts`

Resolves quiz ID to questions array:
- Checks for dynamic questions in `quizzes[quizId].questions` first
- Falls back to static imports: `'onboarding'` → `longevityQuestions`, `'cardiac_health'` → `masteringLongevityCourseContent`

### `doesConditionPass(answers, question)` — `src/quiz-helpers.ts`

Evaluates whether a question should be shown based on its `condition`:
- No condition → always show
- Condition with single value → exact match
- Condition with array of values → `includes()` check

---

**Related docs:**
- [Architecture](./architecture.md) — System data flow
- [Course System](./course-system.md) — How progress relates to course structure
- [API Reference](./api-reference.md) — Progress and submission endpoints
