# Claude Code Configuration for Proximo Hoops

This directory contains Claude Code configuration for the Proximo Hoops project.

## Structure

```
.claude/
├── skills/              # Workflow definitions
│   ├── test-workflow.md
│   ├── refactor-clean.md
│   ├── embedding-check.md
│   └── data-pipeline.md
├── commands/            # Quick executable prompts
│   ├── quick-test.md
│   ├── build-check.md
│   └── dev-server.md
├── rules/               # Best practices Claude should follow
│   ├── coding-standards.md
│   ├── project-context.md
│   ├── semantic-engine.md
│   └── git-workflow.md
├── agents/              # Subagents for specialized tasks
│   ├── test-runner.md
│   ├── data-validator.md
│   ├── ui-reviewer.md
│   └── refactor-specialist.md
├── hooks.json           # Trigger-based automations
└── README.md            # This file
```

## Usage

### Skills (Workflow Shortcuts)

Skills are broader workflow definitions. Use them with slash commands:

- `/test-workflow` - Run comprehensive testing
- `/refactor-clean` - Clean up dead code
- `/embedding-check` - Verify the similarity engine and data pack
- `/data-pipeline` - Rebuild and validate the data pack

### Commands (Quick Actions)

Commands are quick executable prompts:

- `/quick-test` - Run fast unit tests
- `/build-check` - Verify Next.js build
- `/dev-server` - Start dev server (with tmux suggestion)

### Rules (Always Follow)

Rules are best practices Claude should ALWAYS follow:

- **coding-standards.md** - TypeScript, React, file organization rules
- **project-context.md** - Proximo Hoops product principles
- **semantic-engine.md** - Similarity engine and data-quality rules
- **git-workflow.md** - Commit standards and PR checklist

### Agents (Specialized Assistants)

Subagents can be delegated specific tasks:

- **test-runner** - Execute and monitor tests
- **data-validator** - Validate the data pack and similarity inputs
- **ui-reviewer** - Review React components and UX
- **refactor-specialist** - Safe code refactoring

### Hooks (Automations)

Hooks automatically fire on events:

- **PreToolUse**: tmux reminder, test-before-build, data-freshness check
- **PostToolUse**: TypeScript check, console.log warning
- **Stop**: session cleanup checklist
- **UserPromptSubmit**: spec reminder for gameplay questions

## Best Practices

1. **Context Window Management**
   - Keep unused MCPs disabled
   - Monitor context usage with `/statusline`
   - Use `/compact` when needed

2. **Parallel Workflows**
   - Use `/fork` for non-overlapping tasks
   - Consider git worktrees for parallel development

3. **Testing**
   - Always run tests before committing
   - Use `/test-workflow` for comprehensive checks
   - Aim for 80%+ coverage

4. **Data Quality**
   - Use `/data-pipeline` workflow for data updates
   - Always validate with `/embedding-check`
   - Check `proximo/docs/DATA_FRESHNESS.md`

## Key Project Files

- `docs/recall_spec.md` - Product specification
- `proximo/docs/OWNER_HANDOFF.md` - Where the app, data and runbooks live
- `proximo/engine/` - Similarity engine
- `proximo/data/` - Committed data pack and raw inputs

## Keyboard Shortcuts

- `Ctrl+U` - Delete entire line
- `!` - Quick bash command
- `@` - Search for files
- `/` - Slash commands
- `Shift+Enter` - Multi-line input
- `Tab` - Toggle thinking display
- `Esc Esc` - Interrupt Claude

## Getting Started

1. Review project context: `docs/recall_spec.md`
2. Check current state: `/quick-test`
3. Start development: `/dev-server` (in tmux)
4. Before committing: `/test-workflow`
5. Clean up session: `/refactor-clean`

## References

- [Plugins Reference](https://code.claude.com/docs/en/plugins-reference)
- [Hooks Documentation](https://code.claude.com/docs/en/hooks)
- [Subagents](https://code.claude.com/docs/en/sub-agents)
