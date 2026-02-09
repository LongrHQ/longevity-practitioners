# Longevity Practitioners Learning Platform

A comprehensive learning management system delivering evidence-based longevity science courses to health practitioners. Built with React, TypeScript, Vite, Firebase, and Zustand.

**Production URL:** [discover.longevity.direct](https://discover.longevity.direct/)

## Overview

The platform delivers the **"Longevity & Healthspan Curriculum Framework"** — a 10-module, 5-hour course targeting physicians, health coaches, nutritionists, and fitness professionals. Features include:

- 📚 **Slide-based lessons** with structured content, images, and citations
- 🎧 **Audio narration** with synchronized playback and auto-advance
- 📝 **Quizzes** per lesson with conditional question logic
- 📊 **Progress tracking** with resume-from-where-you-left-off
- 🔐 **User authentication** via Firebase (email/password)
- 📱 **Responsive design** with Framer Motion animations

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite 5 |
| Styling | Tailwind CSS |
| State | Zustand (persisted) |
| Auth | Firebase Authentication |
| API | Firebase Cloud Functions (Express) |
| Database | MongoDB |
| Hosting | Firebase Hosting |
| CI/CD | GitHub Actions |

## Quick Start

```bash
# Install dependencies
npm install
cd functions && npm install && cd ..

# Start development (Vite + Firebase emulators)
npm run dev

# Build for production
npm run build
```

See the [Setup Guide](docs/setup-guide.md) for full installation instructions including Firebase project configuration and environment variables.

## Project Structure

```
├── src/                    # React frontend
│   ├── components/         # Reusable UI components
│   ├── pages/              # Page-level components
│   ├── course-data/        # Course content (JSON manifests)
│   ├── store.ts            # Zustand state management
│   └── firebase.ts         # Firebase SDK setup
├── functions/              # Firebase Cloud Functions (Express API)
├── public/                 # Static assets (audio, images, brand)
├── CuriculumBreakdown.json # Master curriculum structure
└── docs/                   # Documentation
```

## Documentation

| Document | Description |
|----------|-------------|
| **[Architecture](docs/architecture.md)** | System architecture, data flow, component hierarchy, and auth flow diagrams |
| **[Setup Guide](docs/setup-guide.md)** | Prerequisites, installation, environment variables, Firebase project setup |
| **[API Reference](docs/api-reference.md)** | All REST endpoints, authentication, request/response formats, database collections |
| **[Components](docs/components.md)** | Complete component catalog with props, usage, and relationships |
| **[Course System](docs/course-system.md)** | How courses, modules, lessons, slides, audio, citations, and quizzes work |
| **[Curriculum](docs/curriculum.md)** | Current curriculum structure and step-by-step guide for adding new content |
| **[State Management](docs/state-management.md)** | Zustand store structure, quiz engine, progress tracking, persistence |
| **[Firebase Integration](docs/firebase-integration.md)** | Authentication, Cloud Functions, Hosting, and emulator configuration |
| **[Deployment](docs/deployment.md)** | CI/CD pipeline (GitHub Actions), Firebase Hosting, preview deployments |
| **[Contributing](docs/contributing.md)** | Code style, development workflow, adding features, troubleshooting |

## Adding Course Content

The platform is designed for easy content expansion. To add a new lesson:

1. Create a content directory under `src/course-data/<moduleSlug>/<lessonSlug>/`
2. Add `index.json` (slide content + citations), `questions.ts` (quiz)
3. Add audio files to `public/audio/...` and images to `public/images/...`
4. Update `CuriculumBreakdown.json` and `src/course-manifest.ts`

No code changes needed — the existing routes handle all lessons dynamically. See the [Curriculum guide](docs/curriculum.md#adding-a-new-lesson) for the full checklist.

## Deployment

Pushing to `master` triggers automatic deployment to Firebase Hosting via GitHub Actions. See [Deployment](docs/deployment.md) for details.

```bash
# Manual deploy
firebase deploy

# Preview deploy
firebase hosting:channel:deploy my-preview
```

## License

Private — All rights reserved.
