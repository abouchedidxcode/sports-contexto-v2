# Prompts to paste

## One agent, step by step
> Read AGENTS.md and everything it lists under "Read first". Then do step N of handover/PLAN.md. Look at the approved pictures before you change anything visible, and look at your own result in the running game at 390x844 and 1440x900 before you say it is done. Keep going until "done when" is true. Then update handover/STATUS.md and tell me what you saw, what you did not check, and what is next.

## A lead with helpers
> You are the lead of this project. Read AGENTS.md, handover/STATUS.md, PLAN.md, PROCESS.md and TEAM.md. Get the game running and play a whole chain on `next` yourself first. Then work through PLAN.md. Give each open step to the agent in .claude/agents that owns it, at most four at a time, each on its own branch or worktree. Give every helper the exact step, its "done when", and what you saw yourself. Look at every result in the real game before you merge it. Show me a playable link and pictures early. Ask me only about the things under "For people to decide".

## One helper by name (Claude Code)
> Use the mag-sound agent for step 3 of handover/PLAN.md.

In other agents, for example Codex or Cursor:
> Read .claude/agents/mag-sound.md and take that role. Do step 3 of handover/PLAN.md.

## A round of critics
> Start these agents on the running production build, separately: mag-critic-stranger, mag-critic-art, mag-critic-motion, mag-critic-engineer, mag-critic-rules. Give them the address and nothing else, no explanation from us. Then merge their findings into one list, worst first, and show it to me before you fix anything.

## Preparing a public launch
> Read docs/LAUNCH-GUARD.md and "For people to decide" in handover/PLAN.md. List everything that stops this edition from going public, with what each point costs us. Change and deploy nothing.
