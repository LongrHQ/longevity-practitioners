# Course System

> How courses, modules, lessons, slides, audio, and quizzes work together.

## Table of Contents

- [Overview](#overview)
- [Content Hierarchy](#content-hierarchy)
- [Curriculum Manifest](#curriculum-manifest)
- [Lesson Content Structure](#lesson-content-structure)
- [Slide System](#slide-system)
- [Audio Integration](#audio-integration)
- [Citation System](#citation-system)
- [Quiz System](#quiz-system)
- [Supplementary Content](#supplementary-content)
- [Content Delivery Pipeline](#content-delivery-pipeline)
- [Course Progress Tracking](#course-progress-tracking)

## Overview

The platform delivers courses through a hierarchical content structure:

```
Course → Modules → Lessons → Slides (with audio + citations)
                           → Quiz (optional per lesson)
                           → Glossary (optional per lesson)
                           → Suggested Resources (optional per lesson)
```

All content is **static** — stored as JSON files in `src/course-data/` and loaded dynamically via Vite's `import.meta.glob`. Audio files and images are served from `public/`.

## Content Hierarchy

```mermaid
graph TD
    Course["Course<br/>'Longevity & Healthspan<br/>Curriculum Framework'"]
    Course --> M1["Module 1<br/>Longevity Fundamentals<br/>(45 min, 6 lessons)"]
    Course --> M2["Module 2<br/>Cognitive Neuroprotection<br/>(30 min, 5 lessons)"]
    Course --> M3["Module 3..10<br/>(8 more modules)"]
    
    M1 --> L1["Lesson 1<br/>Introduction to Longevity Science<br/>(6 min, 11 slides)"]
    M1 --> L2["Lesson 2<br/>Physical Activity<br/>(10 min)"]
    M1 --> L3["Lessons 3-6..."]
    
    L1 --> S1["Slides (11)"]
    L1 --> A1["Audio (MP3 per slide)"]
    L1 --> C1["Citations"]
    L1 --> Q1["Quiz (2 questions)"]
    L1 --> G1["Glossary"]
    L1 --> R1["Suggested Resources"]
```

## Curriculum Manifest

**File:** `CuriculumBreakdown.json` (project root)

The single source of truth for the course structure. Used by `MasteringHealthspanFrameworkPage` to render the curriculum browser.

**Schema:**
```typescript
{
  curriculumTitle: string;        // "Longevity & Healthspan Curriculum Framework"
  totalModules: number;           // 10
  totalDurationMinutes: number;   // 300
  totalWordCount: number;         // 39000
  modules: Array<{
    moduleNumber: number;         // 1
    title: string;                // "Longevity and Healthspan Fundamentals"
    moduleSlug: string;           // "longevity-fundamentals"
    totalDurationMinutes: number; // 45
    totalWordCount: number;       // 5850
    lessons: Array<{
      lessonTitle: string;        // "Introduction to Longevity Science"
      lessonSlug: string;         // "introduction-to-longevity-science"
      durationMinutes: number;    // 6
      wordCount: number;          // 780
      topicsCovered: string[];    // ["Defining longevity vs. healthspan...", ...]
    }>;
  }>;
}
```

**Current curriculum:** 10 modules, ~50 lessons, 300 total minutes.

## Lesson Content Structure

Each lesson lives in its own directory under `src/course-data/<moduleSlug>/<lessonSlug>/`:

```
src/course-data/
└── longevity-fundamentals/
    └── introduction-to-longevity-science/
        ├── index.json              # Lesson manifest (slides, citations, audio paths)
        ├── questions.ts            # Quiz questions for this lesson
        ├── glossary.json           # Term definitions
        └── suggested_resources.json # Books, podcasts, articles
```

### Lesson Manifest (`index.json`)

The primary file loaded by `LessonSlidePage`. Contains all slide content, audio paths, and citations inline.

**Schema:**
```typescript
{
  lessonTitle: string;
  slides: Array<{
    slideNumber: number;    // 1-indexed
    audio: string;          // Path: "/audio/longevity-fundamentals/introduction-to-longevity-science/slide-1.mp3"
    content: {
      title: string;        // Slide title (may contain HTML)
      points: Array<{
        text: string;       // Point text (HTML with <strong>, etc.)
        subPoints?: string[];  // Optional sub-bullets (HTML)
      }>;
      images?: Array<{
        src: string;        // Path: "/images/longevity-fundamentals/introduction-to-longevity-science/image.jpg"
        alt: string;        // Descriptive alt text
      }>;
    };
    citationIds: string[];  // References into the citations map: ["1.1", "1.2"]
  }>;
  citations: {
    [id: string]: {
      title: string;
      url: string;
      snippet: string;
    };
  };
}
```

## Slide System

### How Slides Are Loaded

`LessonSlidePage` (`src/pages/LessonSlidePage.tsx`) uses Vite's `import.meta.glob` to dynamically import lesson manifests:

```typescript
const manifestImports = import.meta.glob<{ default: any }>('/src/course-data/**/*.json');

// Loading in useEffect:
const manifestPath = `/src/course-data/${moduleSlug}/${lessonSlug}/index.json`;
const manifestModule = await manifestImports[manifestPath]();
setManifest(manifestModule.default);
```

### Slide Navigation

- URL pattern: `/course/:moduleSlug/:lessonSlug/:slideNumber`
- `slideNumber` is 1-indexed in the URL, converted to 0-indexed internally
- Navigation uses `useNavigate()` to update the URL, which triggers re-renders
- `AnimatePresence` provides slide transition animations (spring, 300 stiffness, 30 damping)
- Invalid slide numbers redirect to slide 1

### Slide Layout

The `SlideContent` component renders a two-column layout:
- **Left (2/3 width):** Title + bullet points with optional sub-points
- **Right (1/3 width):** Images (clickable for lightbox via `ImageModal`)

The full lesson page layout:
- **Top:** `LessonHeader` (logo, back button, lesson title)
- **Center:** Main content area (slide) + Citation sidebar (400px)
- **Bottom:** `AudioPlayer` (timeline, controls, slide counter)

## Audio Integration

### File Organization

Audio files are stored in `public/audio/` mirroring the course-data structure:

```
public/audio/
└── longevity-fundamentals/
    └── introduction-to-longevity-science/
        ├── slide-1.mp3
        ├── slide-2.mp3
        ├── slide-3.mp3
        └── slide-4.mp3
```

### Playback Behavior

The `AudioPlayer` component (`src/components/AudioPlayer.tsx`):

1. **First interaction required** — Audio doesn't auto-play on page load (browser policy)
2. **Auto-play on slide change** — After the first manual play, subsequent slides auto-play their audio via the `onCanPlay` handler
3. **Auto-advance** — When audio ends, `onEnded` fires `onNext()` to advance to the next slide
4. **Controls:** Play/pause, progress scrubbing, previous/next slide, time display
5. **State reset** — When `src` changes, playback state resets

## Citation System

### How Citations Work

Citations are embedded in the lesson manifest's `citations` map. Each slide references citation IDs:

```json
{
  "slides": [
    {
      "slideNumber": 1,
      "citationIds": ["1.1", "1.2", "1.3"]
    }
  ],
  "citations": {
    "1.1": {
      "title": "American Federation for Aging Research",
      "url": "https://www.afar.org/",
      "snippet": "Explore the different initiatives..."
    }
  }
}
```

### Citation Display

The citation sidebar in `LessonSlidePage`:
- Shows only citations for the **current slide**
- Citations animate in with staggered delays
- Displayed in reverse order (newest first)
- Each citation is a clickable link opening in a new tab
- HTML tags are stripped from snippets

## Quiz System

### Quiz Types

1. **Lesson quizzes** — Short assessments at the end of each lesson
2. **Onboarding quiz** — Multi-section registration flow
3. **Health assessment quizzes** — Comprehensive health questionnaires (e.g., cardiac health)

### Lesson Quiz Files

Each lesson can have a `questions.ts` file:

```typescript
// src/course-data/longevity-fundamentals/introduction-to-longevity-science/questions.ts
export const questions: Question[] = [
  {
    id: "intro-q1",
    text: "What is the primary focus of longevity science?",
    type: "multi-choice",
    options: ["Extending human lifespan indefinitely.", ...]
  },
  {
    id: "quiz-complete",
    type: "section-title",
    text: "Thank you for completing the quiz."
  }
];
```

### Quiz Loading

`LessonQuizPage` (`src/pages/LessonQuizPage.tsx`) dynamically imports quiz questions using `import.meta.glob`:

```typescript
const questionImports = import.meta.glob<string>('/src/course-data/**/*.ts');
const questionsPath = `/src/course-data/${moduleSlug}/${lessonSlug}/questions.ts`;
```

Quiz ID format: `${moduleSlug}-${lessonSlug}-quiz`

### Question Types

See the `QuestionType` definition in `src/pages/MasteringHealthspanFramework/course-content.ts`:

| Type | Description | Used In |
|------|-------------|---------|
| `multi-choice` | Single-select button options | All quizzes |
| `multiple-choice` | Alias for multi-choice | Legacy questions |
| `text` | Free-text textarea | Onboarding |
| `name` | First/last name inputs | Onboarding |
| `email` | Email with validation | Onboarding |
| `password` | Password (min 8 chars) | Onboarding |
| `slider` | Range slider with labels | Onboarding |
| `date` | Date picker | Available |
| `height` | Feet/inches inputs | Available |
| `section-title` | Non-answerable section divider | All quizzes |
| `title` | Quiz title page | Onboarding |
| `privacy` | Privacy consent page | Onboarding |

### Conditional Questions

Questions can be conditionally shown based on previous answers:

```typescript
{
  id: "labs-ldl-band",
  type: "multi-choice",
  text: "What is your most recent LDL-C range?",
  condition: {
    questionId: "labs-availability",
    value: "Yes, and I have results"  // or an array of values
  }
}
```

The `doesConditionPass()` function in `src/quiz-helpers.ts` evaluates conditions.

## Supplementary Content

### Glossary (`glossary.json`)

Per-lesson glossary with terms, definitions, and the slide where they're introduced:

```json
{
  "glossary": [
    {
      "term": "Healthspan",
      "definition": "The period of life spent in good health...",
      "introduced_in": "Introduction to Longevity Science: Adding Life to Years"
    }
  ]
}
```

### Suggested Resources (`suggested_resources.json`)

Curated learning resources organized by topic, each with a book, podcast, and article:

```json
{
  "suggested_resources": [
    {
      "topic": "Introduction to Longevity Science",
      "book": { "title": "...", "author": "...", "reason": "..." },
      "podcast": { "title": "...", "url": "...", "reason": "..." },
      "article": { "title": "...", "url": "...", "reason": "..." }
    }
  ]
}
```

## Content Delivery Pipeline

```mermaid
sequenceDiagram
    participant Browser
    participant ViteGlob as import.meta.glob
    participant CourseData as src/course-data/
    participant PublicDir as public/
    
    Note over Browser: User navigates to lesson
    Browser->>ViteGlob: Request index.json for lesson
    ViteGlob->>CourseData: Dynamic import
    CourseData-->>Browser: Manifest (slides, citations, audio paths)
    
    Note over Browser: Render slide content
    Browser->>PublicDir: Load audio MP3
    Browser->>PublicDir: Load slide images
    
    Note over Browser: User takes quiz
    Browser->>ViteGlob: Request questions.ts for lesson
    ViteGlob->>CourseData: Dynamic import
    CourseData-->>Browser: Quiz questions array
```

## Course Progress Tracking

### Course Manifest (`src/course-manifest.ts`)

A manually-maintained manifest tracking slide counts per lesson for global progress calculation:

```typescript
export const courseManifest: CourseManifestItem[] = [
  {
    moduleSlug: 'longevity-fundamentals',
    lessonSlug: 'introduction-to-longevity-science',
    slideCount: 9,
  },
  // Add new lessons here...
];
```

### Progress Calculation

Global progress is calculated in `updateUserProgress()` (in `src/store.ts`):

1. Count total slides in all lessons from `courseManifest`
2. Sum slides in all lessons before the current lesson
3. Add current slide number
4. `globalProgressPercentage = (completedSlides / totalSlides) * 100`

> **Important:** The `courseManifest` must be manually updated when new lessons are added. See [Curriculum](./curriculum.md) for the update checklist.

---

**Related docs:**
- [Curriculum](./curriculum.md) — Current curriculum structure & how to add content
- [Components](./components.md) — Component props and behavior
- [State Management](./state-management.md) — Quiz state and progress tracking
