# Component Catalog

> Complete catalog of all React components with props, usage, and relationships.

## Table of Contents

- [Component Overview](#component-overview)
- [Layout Components](#layout-components)
- [Navigation & Chrome](#navigation--chrome)
- [Course Components](#course-components)
- [Lesson Viewer Components](#lesson-viewer-components)
- [Quiz & Onboarding Components](#quiz--onboarding-components)
- [Results Components](#results-components)
- [Utility Components](#utility-components)
- [Non-Rendering Components](#non-rendering-components)

## Component Overview

All components live in `src/components/`. Page-level components are in `src/pages/`.

| Component | File | Type | Description |
|-----------|------|------|-------------|
| `Header` | `components/Header.tsx` | Navigation | App header with logo, progress bar, back button |
| `Logo` | `components/Logo.tsx` | UI | Longevity Direct brand logo |
| `ProtectedRoute` | `components/ProtectedRoute.tsx` | Auth | Route guard for authenticated users |
| `ModuleAccordion` | `components/ModuleAccordion.tsx` | Course | Expandable module card in curriculum |
| `LessonAccordion` | `components/LessonAccordion.tsx` | Course | Expandable lesson card within module |
| `LessonHeader` | `components/LessonHeader.tsx` | Lesson | Header bar for full-screen lesson viewer |
| `SlideContent` | `components/SlideContent.tsx` | Lesson | Renders structured slide content with images |
| `AudioPlayer` | `components/AudioPlayer.tsx` | Lesson | Audio playback controls with timeline |
| `ImageModal` | `components/ImageModal.tsx` | Lesson | Full-screen image lightbox |
| `Question` | `components/Question.tsx` | Quiz | Multi-type question renderer |
| `TitlePage` | `components/TitlePage.tsx` | Quiz | Quiz/onboarding title page |
| `SectionTitlePage` | `components/SectionTitlePage.tsx` | Quiz | Section divider page with citation |
| `PrivacyPage` | `components/PrivacyPage.tsx` | Quiz | Privacy consent page |
| `ThankYouPage` | `components/ThankYouPage.tsx` | Quiz | Post-quiz confirmation page |
| `AnimatedText` | `components/AnimatedText.tsx` | UI | Word/letter-by-word text animation |
| `Accordion` | `components/accordion.tsx` | UI | Generic accordion for results display |
| `ResultsDisplay` | `components/ResultsDisplay.tsx` | Results | Full assessment results renderer |
| `RecommendationItem` | `components/RecommendationItem.tsx` | Results | Expandable recommendation card |
| `LoadingDots` | `components/LoadingDots.tsx` | UI | Animated loading indicator |
| `InlineSpinner` | `components/InlineSpinner.tsx` | UI | Compact inline loading spinner |
| `ActivityTracker` | `components/ActivityTracker.tsx` | Tracking | Non-rendering progress tracker |
| `ProgressPrompt` | `components/ProgressPrompt.tsx` | Tracking | Non-rendering resume prompt |

## Layout Components

### `MainLayout` (inline in `App.tsx`)

The main layout wrapper providing consistent page structure.

```tsx
// Defined inline in src/App.tsx
const MainLayout: React.FC = () => (
  <div className="max-w-[650px] w-full mx-auto h-[100dvh] flex flex-col text-gray-800">
    <Header />
    <main className="flex-grow flex flex-col">
      <Outlet />
    </main>
  </div>
);
```

- Max width: 650px, centered
- Full viewport height (`100dvh`)
- Contains `Header` + `<Outlet>` for child routes

### `LessonLayout` (`src/layouts/LessonLayout.tsx`)

A minimal wrapper component. Currently just renders `<Outlet />` without additional styling.

## Navigation & Chrome

### `Header`

**File:** `src/components/Header.tsx`

Renders the app header with contextual behavior:
- **Progress bar** — Shown on `/onboarding` and `/mastering-longevity` routes
- **Back button** — Shown on results, dashboard, and course pages
- **Logo** — Always visible (uses `Logo` component)

**Dependencies:** `useQuizStore`, `Logo`

### `Logo`

**File:** `src/components/Logo.tsx`

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `className` | `string?` | `undefined` | Additional CSS classes |

Renders the brand logo from `/brand/Longevity Direct.png` at `h-20`.

### `ProtectedRoute`

**File:** `src/components/ProtectedRoute.tsx`

Route guard that checks Firebase authentication state.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `children` | `React.ReactNode?` | Protected content |

**Behavior:**
- Loading state (null `firebaseUser`) → Shows `LoadingDots`
- No user → Redirects to `/login`
- Authenticated → Renders children or `<Outlet>`

## Course Components

### `ModuleAccordion`

**File:** `src/components/ModuleAccordion.tsx`

Renders an expandable module card showing module title, lesson count, and total duration.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `module` | `Module` | Module data from `CuriculumBreakdown.json` |

**Module interface:**
```typescript
interface Module {
  moduleNumber: number;
  title: string;
  moduleSlug: string;
  totalDurationMinutes: number;
  lessons: Lesson[];
}
```

**Behavior:** Click to expand/collapse. When open, renders `LessonAccordion` for each lesson.

### `LessonAccordion`

**File:** `src/components/LessonAccordion.tsx`

Renders an expandable lesson card within a module, showing title, duration, topics, and action buttons.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `lesson` | `Lesson` | Lesson data with slug and topics |
| `moduleSlug` | `string` | Parent module's URL slug |

**Lesson interface:**
```typescript
interface Lesson {
  lessonTitle: string;
  lessonSlug: string;
  durationMinutes: number;
  topicsCovered: string[];
}
```

**Behavior:**
- Shows topics as a bulleted list when expanded
- Two action buttons: **"Take Quiz"** and **"Start Now"** / **"Continue"**
- Checks `progressData` from store to determine if user can resume

## Lesson Viewer Components

### `SlideContent`

**File:** `src/components/SlideContent.tsx`

Renders structured slide content with a 2/3 text + 1/3 image layout.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `content` | `SlideContentData` | Structured slide data |
| `...props` | `MotionDivProps` | Framer Motion animation props |

**SlideContentData interface:**
```typescript
interface SlideContentData {
  title: string;
  points: Array<{
    text: string;           // HTML string
    subPoints?: string[];   // HTML strings
  }>;
  images?: Array<{
    src: string;
    alt: string;
  }>;
}
```

**Behavior:** Renders title, bullet points (with optional sub-points), and clickable images that open in `ImageModal`.

### `AudioPlayer`

**File:** `src/components/AudioPlayer.tsx`

Audio playback controls for lesson narration.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `src` | `string` | Audio file URL |
| `onNext` | `() => void` | Callback for next slide |
| `onPrevious` | `() => void` | Callback for previous slide |
| `isFirst` | `boolean` | Disable previous button |
| `isLast` | `boolean` | Disable next button |
| `currentSlide` | `number` | Current slide number (1-indexed) |
| `totalSlides` | `number` | Total slides in lesson |

**Features:**
- Play/pause toggle
- Progress bar with scrubbing
- Time display (current / duration)
- Previous / Next slide navigation
- Auto-advances to next slide on audio end
- Auto-plays when navigating between slides (after first manual play)

### `LessonHeader`

**File:** `src/components/LessonHeader.tsx`

Full-screen lesson page header with logo, back button, and lesson title.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `lessonTitle` | `string` | Title of the current lesson |
| `onBack` | `() => void` | Callback for back navigation |

### `ImageModal`

**File:** `src/components/ImageModal.tsx`

Full-screen image lightbox with backdrop click to close.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `isOpen` | `boolean` | Controls visibility |
| `onClose` | `() => void` | Close callback |
| `src` | `string \| null` | Image URL |
| `alt` | `string?` | Alt text |

## Quiz & Onboarding Components

### `Question`

**File:** `src/components/Question.tsx`

A versatile question renderer supporting multiple input types.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `quizId` | `string` | Quiz identifier |
| `questionId` | `string` | Question identifier |
| `questionText` | `string` | The question text |
| `questionType` | `QuestionInputType` | Input type (see below) |
| `options` | `string[]?` | Options for multi-choice |
| `min` | `number?` | Slider min value |
| `max` | `number?` | Slider max value |
| `subtext` | `string?` | Helper text |
| `sliderLabels` | `string[]?` | Labels for slider positions |
| `isLastQuestion` | `boolean` | Show submit vs continue |
| `isLessonQuiz` | `boolean?` | Lesson quiz mode |

**Supported `questionType` values:**
- `text` — Textarea input
- `number` — Numeric input
- `multi-choice` — Button selection (auto-advances)
- `slider` — Range slider with labels
- `date` — Date picker
- `height` — Feet/inches dual input
- `name` — First/last name dual input
- `email` — Email input with validation
- `password` — Password input (min 8 chars)

**Behavior:**
- Multi-choice answers auto-submit and advance
- Email/password fields validate before enabling Continue
- For lesson quizzes (`isLessonQuiz`), the last question triggers `submitQuiz()` and navigates to `/mastering-longevity`

### `TitlePage`

**File:** `src/components/TitlePage.tsx`

Landing/title page for quizzes and onboarding.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `quizId` | `string` | Quiz identifier |
| `title` | `string?` | Page title |
| `subtext` | `string?` | Subtitle |
| `onStart` | `() => void?` | Custom start handler |

### `SectionTitlePage`

**File:** `src/components/SectionTitlePage.tsx`

Section divider page between quiz sections with educational content.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `quizId` | `string` | Quiz identifier |
| `text` | `string` | Section title |
| `subtext` | `string?` | Educational content |
| `citation` | `string?` | Citation text |
| `submitOnContinue` | `boolean?` | If true, triggers quiz submission on continue |

### `PrivacyPage`

**File:** `src/components/PrivacyPage.tsx`

Privacy consent page with checkbox and link to privacy policy.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `quizId` | `string` | Quiz identifier |

**Behavior:** Continue button disabled until privacy checkbox is checked. Links to `https://longevity.direct/privacy-policy/`.

## Results Components

### `ResultsDisplay`

**File:** `src/components/ResultsDisplay.tsx`

Full results display component used on the dashboard. Renders introduction, summary (biological age or cardiac risk score), category breakdown accordion, action plan, and safety notes.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `submission` | `any` | Submission object with `.result` |

### `RecommendationItem`

**File:** `src/components/RecommendationItem.tsx`

Expandable recommendation card within results.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `area` | `string` | Recommendation area title |
| `userAnswer` | `string` | User's relevant answer |
| `recommendation` | `string` | Full recommendation text |

**Behavior:** Truncates to 250 characters with "Read More" toggle.

## Utility Components

### `AnimatedText`

**File:** `src/components/AnimatedText.tsx`

Word-by-word or letter-by-letter text animation using Framer Motion.

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `text` | `string` | — | Text to animate |
| `el` | `React.ElementType` | `'p'` | Wrapper element |
| `className` | `string?` | — | CSS classes |
| `style` | `CSSProperties?` | — | Inline styles |
| `animationType` | `'letter' \| 'word'` | `'letter'` | Animation granularity |
| `delay` | `number` | `0` | Start delay (seconds) |
| `stagger` | `number` | `0.125` | Stagger between items |
| `duration` | `number` | `0.75` | Animation duration |

**Features:** Supports `<br />` for multi-line animation with automatic delay calculation between lines.

### `Accordion`

**File:** `src/components/accordion.tsx`

Generic accordion component with single-open behavior.

**Props:**
| Prop | Type | Description |
|------|------|-------------|
| `items` | `Array<{ title, icon?, content }>` | Accordion items |

**Behavior:** First item opens by default. Only one item can be open at a time.

### `LoadingDots`

**File:** `src/components/LoadingDots.tsx`

Three bouncing dots loading indicator, centered in container.

### `InlineSpinner`

**File:** `src/components/InlineSpinner.tsx`

Compact inline bouncing dots for use inside buttons.

## Non-Rendering Components

### `ActivityTracker`

**File:** `src/components/ActivityTracker.tsx`

Tracks the user's location within course slides and saves progress.

**Behavior:**
- Listens to URL changes via `useLocation()`
- Only tracks paths matching `/course/:module/:lesson/:slide`
- Calls `updateUserProgress()` on every slide change
- Debounces `saveUserProgress()` API call by 3 seconds

### `ProgressPrompt`

**File:** `src/components/ProgressPrompt.tsx`

Shows a toast notification prompting users to resume their last position.

**Behavior:**
- Triggers once per session when `progressData.lastKnownLocation` exists
- Shows lesson title (derived from slug) and Continue/Dismiss buttons
- Toast auto-dismisses after 10 seconds

---

**Related docs:**
- [Architecture](./architecture.md) — Component hierarchy diagram
- [Course System](./course-system.md) — How components render course content
- [State Management](./state-management.md) — Zustand store that components consume
