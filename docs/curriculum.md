# Curriculum

> Current curriculum structure and how to add new courses, modules, and lessons.

## Table of Contents

- [Current Curriculum Overview](#current-curriculum-overview)
- [Module Summary](#module-summary)
- [Content Status](#content-status)
- [Adding a New Lesson](#adding-a-new-lesson)
- [Adding a New Module](#adding-a-new-module)
- [Adding a New Course](#adding-a-new-course)
- [Content Authoring Guidelines](#content-authoring-guidelines)

## Current Curriculum Overview

**Course:** Longevity & Healthspan Curriculum Framework  
**Total Modules:** 10  
**Total Duration:** 300 minutes (5 hours)  
**Total Word Count:** ~39,000 words  
**Target Audience:** Health practitioners (physicians, coaches, nutritionists, fitness professionals)

## Module Summary

| # | Module | Duration | Lessons | Topics |
|---|--------|----------|---------|--------|
| 1 | **Longevity and Healthspan Fundamentals** | 45 min | 6 | Aging biology, exercise, sleep, nutrition, social connections, cellular health |
| 2 | **Cognitive Function and Neuroprotection** | 30 min | 5 | Brain aging, exercise for brain, neuroprotective nutrition, cognitive training, monitoring |
| 3 | **Cardiovascular Health and Atherosclerosis Prevention** | 36 min | 5 | CV aging, exercise, blood pressure, lipids, risk assessment |
| 4 | **Diabetes Prevention and Glucose Control** | 30 min | 5 | Metabolic aging, dietary strategies, exercise, IF, monitoring |
| 5 | **Weight Management and Body Composition** | 30 min | 5 | Body composition, caloric restriction, resistance training, IF, medical options |
| 6 | **Hormonal Health and Optimization** | 24 min | 4 | Hormonal changes, men's health/TRT, women's health/HRT, bone health |
| 7 | **Pharmacological and Emerging Longevity Adjuncts** | 21 min | 4 | Pharmacotherapy overview, rapamycin, metformin, GLP-1 agonists |
| 8 | **Supplement Evidence Review** | 24 min | 6 | Omega-3, vitamin D/K2, magnesium, creatine, protein, bioactive compounds |
| 9 | **Biomarkers and Laboratory Testing** | 30 min | 4 | Core lab panel, hormonal biomarkers, functional fitness markers, result interpretation |
| 10 | **Technology Integration and Personalized Planning** | 30 min | 6 | Wearables, AI integration, tier-1 habits, tier-2 strategies, implementation plan, safety |

Full curriculum details are in `CuriculumBreakdown.json` at the project root.

## Content Status

Currently, only **Module 1, Lesson 1** ("Introduction to Longevity Science") has full content implemented:

| Content Type | Status | Location |
|-------------|--------|----------|
| Slide content (11 slides) | ✅ Complete | `src/course-data/longevity-fundamentals/introduction-to-longevity-science/index.json` |
| Audio narration (11 slides) | ✅ Complete (slides 1-4) / Partial | `public/audio/longevity-fundamentals/introduction-to-longevity-science/` |
| Slide images (11 slides) | ✅ Complete | `public/images/longevity-fundamentals/introduction-to-longevity-science/` |
| Citations (35 citations) | ✅ Complete | Embedded in `index.json` |
| Glossary (42 terms) | ✅ Complete | `src/course-data/.../glossary.json` |
| Suggested Resources (9 topics) | ✅ Complete | `src/course-data/.../suggested_resources.json` |
| Lesson Quiz (2 questions) | ✅ Complete | `src/course-data/.../questions.ts` |
| Curriculum structure | ✅ Complete | `CuriculumBreakdown.json` |

All remaining modules/lessons have their structure defined in `CuriculumBreakdown.json` but need slide content, audio, images, and quizzes created.

## Adding a New Lesson

### Step-by-step checklist

#### 1. Create the content directory

```
src/course-data/<moduleSlug>/<lessonSlug>/
```

Example:
```
src/course-data/longevity-fundamentals/physical-activity-cornerstone/
```

#### 2. Create `index.json` (lesson manifest)

Follow the schema documented in [Course System → Lesson Manifest](./course-system.md#lesson-manifest-indexjson):

```json
{
  "lessonTitle": "Physical Activity -- The Cornerstone of Longevity",
  "slides": [
    {
      "slideNumber": 1,
      "audio": "/audio/longevity-fundamentals/physical-activity-cornerstone/slide-1.mp3",
      "content": {
        "title": "Slide Title Here",
        "points": [
          { "text": "<strong>Key point:</strong> Details here" }
        ],
        "images": [
          {
            "src": "/images/longevity-fundamentals/physical-activity-cornerstone/image.jpg",
            "alt": "Description"
          }
        ]
      },
      "citationIds": ["1.1"]
    }
  ],
  "citations": {
    "1.1": {
      "title": "Citation Title",
      "url": "https://example.com",
      "snippet": "Brief description of the source."
    }
  }
}
```

#### 3. Add audio files

Place MP3 files in:
```
public/audio/<moduleSlug>/<lessonSlug>/slide-1.mp3
public/audio/<moduleSlug>/<lessonSlug>/slide-2.mp3
...
```

#### 4. Add slide images

Place images in:
```
public/images/<moduleSlug>/<lessonSlug>/image-name.jpg
```

#### 5. Create `questions.ts` (quiz)

```typescript
import type { QuestionType as Question } from '../../../pages/MasteringHealthspanFramework/course-content';

export const questions: Question[] = [
  {
    "id": "pa-q1",
    "text": "How much moderate-intensity exercise per week is recommended?",
    "type": "multi-choice",
    "options": ["30 minutes", "75 minutes", "150 minutes", "300 minutes"]
  },
  {
    "id": "quiz-complete",
    "type": "section-title",
    "text": "Quiz complete!",
    "subtext": "Click below to return to the curriculum."
  }
];
```

#### 6. Update `CuriculumBreakdown.json`

Ensure the lesson exists in the appropriate module with matching `lessonSlug`:

```json
{
  "lessonTitle": "Physical Activity -- The Cornerstone of Longevity",
  "lessonSlug": "physical-activity-cornerstone",
  "durationMinutes": 10,
  "wordCount": 1300,
  "topicsCovered": ["Exercise lowers all-cause mortality...", ...]
}
```

#### 7. Update `src/course-manifest.ts`

Add the lesson with its slide count for progress tracking:

```typescript
export const courseManifest: CourseManifestItem[] = [
  // Module 1
  { moduleSlug: 'longevity-fundamentals', lessonSlug: 'introduction-to-longevity-science', slideCount: 9 },
  { moduleSlug: 'longevity-fundamentals', lessonSlug: 'physical-activity-cornerstone', slideCount: 12 },
  // ... more lessons
];
```

#### 8. (Optional) Add supplementary content

- `glossary.json` — Term definitions for the lesson
- `suggested_resources.json` — Recommended books, podcasts, articles

### No routing changes needed

The existing route `/course/:moduleSlug/:lessonSlug/:slideNumber` in `App.tsx` handles all lessons dynamically. As long as the `moduleSlug` and `lessonSlug` match the directory structure, the lesson will work automatically.

## Adding a New Module

1. **Create the module directory** under `src/course-data/<newModuleSlug>/`
2. **Add lessons** following the steps above
3. **Add module entry** to `CuriculumBreakdown.json` in the `modules` array
4. **Update `course-manifest.ts`** with all lessons in the module

The `MasteringHealthspanFrameworkPage` reads `CuriculumBreakdown.json` and renders all modules automatically via `ModuleAccordion`.

## Adding a New Course

Adding a completely separate course (not a new module within the existing course) requires:

1. **Create a new course content directory** under `src/course-data/<new-course-slug>/`
2. **Create a curriculum JSON** for the new course (similar to `CuriculumBreakdown.json`)
3. **Create a course page** similar to `MasteringHealthspanFrameworkPage` that reads the new curriculum JSON
4. **Add a route** in `App.tsx`:
   ```tsx
   <Route path="new-course-slug" element={<ProtectedRoute><NewCoursePage /></ProtectedRoute>} />
   ```
5. **Add a link** from `DashboardPage` to the new course
6. **Update `course-manifest.ts`** if the new course should share the progress system

## Content Authoring Guidelines

### Slide Content

- **Title:** Clear, descriptive slide title. May use HTML (`<em>`, `<strong>`)
- **Points:** 3-6 bullet points per slide. Lead with a bold key term
- **Sub-points:** Use sparingly for supporting details
- **Images:** One image per slide recommended. Use descriptive alt text for accessibility
- **Keep slides focused:** One concept per slide

### Citations

- Use academic sources (PubMed, journals, authoritative organizations)
- Citation IDs should follow a `<slideNumber>.<citationIndex>` pattern (e.g., `1.1`, `1.2`)
- Include meaningful snippets that preview the source content

### Quiz Questions

- 2-5 questions per lesson
- Focus on key takeaways, not obscure details
- Use `section-title` type for the final "quiz complete" message
- Multi-choice questions auto-advance — no "Continue" button needed

### Audio

- MP3 format, one file per slide
- Name files `slide-1.mp3`, `slide-2.mp3`, etc.
- Professional narration recommended for production content

---

**Related docs:**
- [Course System](./course-system.md) — Technical details of content delivery
- [Components](./components.md) — Components that render course content
- [Contributing](./contributing.md) — General development guidelines
