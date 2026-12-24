# Git Workflow

## Commit Standards

Use conventional commits format:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation only
- `style`: Code style (formatting, missing semi-colons, etc)
- `refactor`: Code refactoring
- `test`: Adding tests
- `chore`: Maintenance tasks

### Examples

```
feat(similarity): add teammate relationship scoring
fix(autocomplete): resolve MJ -> Michael Jordan correctly
docs(spec): update semantic engine principles
test(ranking): add golden set for dynasty era players
```

## Before Committing

1. Run tests: `npm test`
2. Run linter: `npm run lint`
3. Build check: `npm run build`
4. Remove console.log statements
5. Remove commented-out code

## Branch Strategy

- `main` - production-ready code
- Feature branches: `feat/feature-name`
- Bug fixes: `fix/bug-name`
- Never force push to main

## PR Checklist

- [ ] Tests pass
- [ ] Lint passes
- [ ] Build succeeds
- [ ] Documentation updated
- [ ] No console.log statements
- [ ] Changelog updated (if applicable)
