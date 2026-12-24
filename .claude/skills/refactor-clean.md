# Refactor Clean Skill

Clean up dead code and loose files after coding sessions.

## Actions

1. Search for unused imports in TypeScript files
2. Identify dead code (unused functions, variables)
3. Remove unnecessary .md files (except README, docs/, CLAUDE.md)
4. Clean up console.log statements
5. Remove commented-out code blocks
6. Verify no temporary test files remain

## Exclusions

- Keep all files in /docs/
- Keep README.md, CLAUDE.md
- Keep configuration files (.json, .config.js, etc.)
- Keep test fixtures

## Safety

- Always show file list before deletion
- Request confirmation for removing code
