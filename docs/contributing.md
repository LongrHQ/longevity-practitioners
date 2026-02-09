# Contributing

> Code style, development workflow, and guidelines for extending the platform.

## Table of Contents

- [Development Workflow](#development-workflow)
- [Code Style](#code-style)
- [Project Conventions](#project-conventions)
- [Adding Course Content](#adding-course-content)
- [Adding New Features](#adding-new-features)
- [Common Tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)

## Development Workflow

### Getting Started

```bash
# Clone and install
git clone <repository-url>
cd longevity-practitioners
npm install
cd functions && npm install && cd ..

# Start development
npm run dev
```

This runs Vite dev server + Firebase emulators. See [Setup Guide](./setup-guide.md) for full details.

### Branch Strategy

- `master` — Production branch. Pushes trigger auto-deploy to Firebase Hosting
- `longr-bot` — Bot/automation branch
- Feature branches — Create from `master` for new work

### Making Changes

1. Create a feature branch from `master`
2. Make changes and test locally with `npm run dev`
3. Ensure `npm run build` passes (TypeScript + Vite build)
4. Commit with clear messages
5. Push and merge to `master` for deployment

## Code Style

### TypeScript

- **Strict mode** enabled (`tsconfig.json`)
- Use TypeScript interfaces for all component props
- Prefer `type` imports where possible
- Use `React.FC` for functional component typing

### ESLint

ESLint is configured in `eslint.config.js` with:
- `@typescript-eslint/recommended`
- `eslint-plugin-react-hooks/recommended`
- `eslint-plugin-react-refresh`

Run the linter:
```bash
npm run lint
```

### Formatting

- **Prettier** is installed as a dev dependency
- 2-space indentation (via TypeScript config)
- Single quotes for strings (generally)

### Tailwind CSS

- Utility-first approach — avoid custom CSS
- Component-level classes in JSX
- Global styles minimal — only in `src/index.css`
- Responsive: mobile-first with `md:` breakpoints

### File Naming

| Type | Convention | Example |
|------|-----------|---------|
| Components | PascalCase | `ModuleAccordion.tsx` |
| Pages | PascalCase with `Page` suffix | `DashboardPage.tsx` |
| Utilities | camelCase | `quiz-helpers.ts` |
| JSON data | kebab-case or camelCase | `index.json`, `glossary.json` |
| Directories | kebab-case | `course-data/`, `longevity-fundamentals/` |

## Project Conventions

### Component Structure

Components follow a consistent pattern:

```typescript
import React from 'react';
import { motion } from 'framer-motion';

interface MyComponentProps {
  title: string;
  isActive?: boolean;
}

const MyComponent: React.FC<MyComponentProps> = ({ title, isActive = false }) => {
  // State
  const [isOpen, setIsOpen] = useState(false);
  
  // Effects
  useEffect(() => { ... }, []);
  
  // Handlers
  const handleClick = () => { ... };
  
  // Render
  return (
    <motion.div>
      ...
    </motion.div>
  );
};

export default MyComponent;
```

### Animation Patterns

All animations use Framer Motion with consistent patterns:

```typescript
// Staggered children (used in lists)
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.3, delayChildren: 0.5 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};
```

### State Management

- **Global state** → Zustand store (`src/store.ts`)
- **Local component state** → `useState` / `useReducer`
- **Course progression** → Managed locally by components (URL-driven)
- **Quiz state** → Zustand (persisted)

### API Calls

API calls follow this pattern in the store:

```typescript
const response = await fetch('/api/endpoint', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${get().authToken}`,
  },
  body: JSON.stringify(data),
});
```

## Adding Course Content

The most common contribution is adding new lessons to the curriculum.

### Quick Reference

| Step | Action | File(s) |
|------|--------|---------|
| 1 | Create lesson directory | `src/course-data/<module>/<lesson>/` |
| 2 | Create lesson manifest | `index.json` |
| 3 | Add audio files | `public/audio/<module>/<lesson>/` |
| 4 | Add images | `public/images/<module>/<lesson>/` |
| 5 | Create quiz | `questions.ts` |
| 6 | Update curriculum | `CuriculumBreakdown.json` |
| 7 | Update progress manifest | `src/course-manifest.ts` |

See [Curriculum → Adding a New Lesson](./curriculum.md#adding-a-new-lesson) for detailed steps.

### Content Quality Checklist

- [ ] Slide content follows existing format (title + points + images)
- [ ] All citations have valid URLs and meaningful snippets
- [ ] Audio files are MP3 format, named `slide-N.mp3`
- [ ] Images have descriptive alt text
- [ ] Quiz questions test key concepts (not trivia)
- [ ] `CuriculumBreakdown.json` entry matches file paths exactly
- [ ] `course-manifest.ts` has correct slide count

## Adding New Features

### Adding a New Page

1. Create the page component in `src/pages/`
2. Add a route in `src/App.tsx`
3. If protected, wrap with `<ProtectedRoute>`
4. Add navigation (link from dashboard, header back button logic, etc.)

### Adding a New Component

1. Create in `src/components/`
2. Define a TypeScript `interface` for props
3. Export as default
4. Document in [Components](./components.md)

### Adding a New API Endpoint

1. Create handler in `functions/src/api/<resource>/<action>.ts`
2. Follow existing pattern (MongoDB client, error handling)
3. Import and mount in `functions/src/index.ts`
4. Add `authenticate` middleware if auth required
5. Document in [API Reference](./api-reference.md)

### Adding a New Quiz Type

1. Define questions in appropriate location
2. Add quiz ID mapping in `src/quiz-helpers.ts` → `getQuestionsForQuiz()`
3. Handle submission in `submitQuiz()` if special logic needed

## Common Tasks

### Updating the Curriculum Structure

Edit `CuriculumBreakdown.json` — the `MasteringHealthspanFrameworkPage` reads it automatically.

### Changing the Brand Logo

Replace `public/brand/Longevity Direct.png`. The `Logo` component references it.

### Modifying the Progress Bar

The progress bar is in `Header` component. It reads from `useQuizStore()` and shows on onboarding/course pages.

### Adding a New Question Type

1. Add the type to `QuestionType.type` union in `src/pages/MasteringHealthspanFramework/course-content.ts`
2. Add rendering logic in `src/components/Question.tsx` → `renderInput()` switch
3. Handle initial value in `getInitialValue()`

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| Blank page on load | Firebase config missing | Check `.env` file has all `VITE_FIREBASE_*` vars |
| API 403 errors | Invalid/expired token | Clear localStorage, re-login |
| Lesson not loading | Mismatched slug | Verify `moduleSlug`/`lessonSlug` in URL match directory names |
| Emulators won't start | Port conflict | Check ports 5000, 5001, 9099 are free |
| Build fails | TypeScript errors | Run `npx tsc --noEmit` to see all errors |
| Audio won't play | Browser autoplay policy | First play requires user interaction (by design) |
| Progress not saving | Missing auth token | Check network tab for 401/403 on `/api/progress/update` |

### Useful Commands

```bash
# Type-check without building
npx tsc --noEmit

# Run linter
npm run lint

# Preview production build locally
npm run build && npm run preview

# View Firebase emulator logs
firebase emulators:start --debug

# Check Firebase project status
firebase projects:list
```

---

**Related docs:**
- [Setup Guide](./setup-guide.md) — Initial setup
- [Architecture](./architecture.md) — System overview
- [Course System](./course-system.md) — Content structure details
- [Components](./components.md) — Component catalog
