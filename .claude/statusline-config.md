# Custom Status Line Configuration

Recommended statusline for Proximo Hoops development.

## What to Display

- **User** - Current user
- **Directory** - Current working directory (shortened)
- **Git Branch** - With dirty indicator (*)
- **Context %** - Remaining context window percentage
- **Model** - Current model (Opus/Sonnet/Haiku)
- **Time** - Current time
- **TODOs** - Active todo count

## Example Format

```
cory@sports-contexto (main*) ctx:73% opus 17:42 ✓4
```

## Setting Up

```bash
# In Claude Code
/statusline

# Configure with your preferences
# Enable: git branch, context %, model, time, todos
# Format: compact
```

## What Each Indicator Means

- `main*` - On main branch with uncommitted changes
- `ctx:73%` - 73% of context window remaining
- `opus` - Using Opus 4.5 model
- `✓4` - 4 active todo items

## When to Pay Attention

### Context Window Alerts

- `ctx:90%+` - ✅ Excellent, plenty of room
- `ctx:50-70%` - ✅ Normal working range
- `ctx:30-50%` - ⚠️ Consider compacting soon
- `ctx:<30%` - 🚨 Time to compact or review active MCPs

### Git Branch Alerts

- `main` - Working on main branch
- `main*` - Uncommitted changes on main
- `feat/new-feature` - Working on feature branch
- `feat/new-feature*` - Uncommitted changes on feature

## Keyboard Shortcut

Press `Tab` to toggle statusline visibility if it gets in the way.

## Related Commands

```bash
/compact              # Manually trigger context compaction
/rewind              # Go back to previous state
/checkpoints         # View file-level undo points
```
