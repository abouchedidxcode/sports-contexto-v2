# MCP Configuration Recommendations for Proximo Hoops

Based on best practices from the Anthropic Hackathon winner setup.

## Critical Rule

⚠️ **Context Window Management is Essential**

- Keep **under 10 MCPs enabled** per project
- Monitor that you have **under 80 tools active**
- Your 200k context window can drop to 70k with too many MCPs enabled

## Recommended MCPs for Proximo Hoops

### Core MCPs (Keep Enabled)

```json
{
  "github": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-github"]
  },
  "memory": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-memory"]
  },
  "sequential-thinking": {
    "command": "npx",
    "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"]
  }
}
```

**Why these?**
- **github**: PR reviews, issue tracking, repo management
- **memory**: Session memory across conversations
- **sequential-thinking**: Complex problem solving for semantic engine work

### Optional MCPs (Configure but Disable by Default)

```json
{
  "vercel": {
    "type": "http",
    "url": "https://mcp.vercel.com"
  },
  "firecrawl": {
    "command": "npx",
    "args": ["-y", "firecrawl-mcp"]
  }
}
```

**Usage:**
- **vercel**: Enable when deploying or debugging deployment
- **firecrawl**: Enable when scraping NBA data from web

### Project-Specific Disabled List

Add to your project's `.claude.json`:

```json
{
  "disabledMcpServers": [
    "playwright",
    "cloudflare-workers-builds",
    "cloudflare-workers-bindings",
    "cloudflare-observability",
    "cloudflare-docs",
    "clickhouse",
    "AbletonMCP",
    "magic"
  ]
}
```

## Plugin Recommendations

### Essential Plugins (4-5 active at a time)

```markdown
# Development
typescript-lsp@claude-plugins-official    # TypeScript intelligence
hookify@claude-plugins-official           # Create hooks conversationally
mgrep@Mixedbread-Grep                     # Better search than ripgrep

# Code Quality
code-review@claude-code-plugins           # Automated code review
security-guidance@claude-code-plugins     # Security checks

# Optional (enable as needed)
frontend-design@claude-code-plugins       # UI/UX patterns
commit-commands@claude-code-plugins       # Git workflow helpers
```

### Installation

```bash
# Add mgrep marketplace
claude plugin marketplace add https://github.com/mixedbread-ai/mgrep

# Open Claude, run:
/plugins

# Navigate to marketplace and install
```

## Using mgrep for Proximo Hoops

```bash
# Search codebase
/mgrep "similarity calculation"

# Search for semantic engine patterns
/mgrep "cosine similarity"

# Web search for NBA data
/mgrep --web "NBA player statistics API 2026"
```

## Monitoring Context Window

Use these commands to monitor:

```
/statusline           # Shows context % remaining
/compact              # Manually trigger compaction
/plugins              # Check active plugins/MCPs
```

## When to Enable/Disable MCPs

### Enable When:
- Deploying (vercel)
- Scraping data (firecrawl)
- Browser testing (playwright)
- Working with specific cloud services

### Disable When:
- Not actively using the service
- Context window < 30%
- Performance feels sluggish
- Multiple MCPs for same purpose

## Best Practice Workflow

1. **Start with minimal MCPs** (3-5 core ones)
2. **Enable as needed** for specific tasks
3. **Disable when done** with that task
4. **Monitor context** with `/statusline`
5. **Keep total tools < 80**

## Example: Data Pipeline Session

```bash
# Enable for data work
Enable: firecrawl, sequential-thinking, memory

# Disable unnecessary
Disable: vercel, playwright, frontend-design

# Run pipeline
/data-pipeline

# When done, re-balance for development
Enable: typescript-lsp, code-review
Disable: firecrawl
```

## Checking Your Current Setup

```bash
# In Claude Code terminal
/mcp                  # List all MCPs and status
/plugins              # List all plugins and status

# Count active tools (should be < 80)
# This info shown in /plugins output
```

## Performance Indicators

### Good Setup
- Context window stays > 70% before compaction
- Tool calls execute quickly
- Autocomplete is responsive
- No lag in responses

### Too Many MCPs
- Context window drops to < 50% quickly
- Slow tool execution
- Frequent auto-compaction
- Sluggish responses

## References

- [MCP Overview](https://code.claude.com/docs/en/mcp-overview)
- [Plugin Reference](https://code.claude.com/docs/en/plugins-reference)
