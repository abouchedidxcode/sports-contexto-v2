# Coding Standards

## TypeScript

- Use strict TypeScript - no `any` types
- Prefer interfaces over types for object shapes
- Use proper typing for all function parameters and returns
- Enable all strict mode flags in tsconfig.json

## React/Next.js

- Use functional components with hooks
- Prefer server components when possible (Next.js App Router)
- Client components must have 'use client' directive
- Keep components small and focused (< 200 lines)

## File Organization

- Components in `/components` directory
- Business logic in `/lib` directory
- Tests co-located with `__tests__` directory
- One component per file
- Max file size: 300 lines (excluding tests)

## Code Quality

- No console.log in production code (use proper logging)
- No commented-out code blocks
- Remove unused imports
- Use meaningful variable names (no single letters except loop counters)

## Testing

- All new features must have tests
- Aim for 80%+ coverage
- Test file naming: `*.test.ts` or `*.test.tsx`
- Use descriptive test names

## Documentation

- Update README.md when adding major features
- Keep docs/ folder organized
- Comment complex algorithms
- No unnecessary documentation files
