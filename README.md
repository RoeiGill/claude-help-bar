# prompt-bar

A Claude Code mod that draws one bar above the prompt box, in the terminal and the desktop app.

## Install

At the prompt of a terminal session:

```
/plugin install prompt-bar --marketplace RoeiGill/claude-prompt-bar
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install prompt-bar --marketplace RoeiGill/claude-prompt-bar
```

In the desktop app, where `/plugin` does not run: click + next to the prompt box, then Plugins, Add marketplace
with `RoeiGill/claude-prompt-bar`, then Add plugin.

## What it shows

- **Pills** (rings in the terminal): context window fill, and 5-hour and 7-day usage limit used. `n/a` means Claude Code has no reading yet.
- **Cache**: `Cache warm 47m` for one hour after the last request of the conversation, then `Cache cold`.
- **Claude**: the spark in the right corner dances to what runs right now, in the main thread or a subagent:
  reading, editing, running, browsing, delegating, working, or thinking between tools. With nothing running it
  waits, and falls asleep after three minutes with no messages. The terminal shows a spark glyph with a sign per activity. Now and then it wanders along the top of the
  bar in the desktop app; `/wander off` keeps it in its corner, `/wander on` lets it walk again.
- **Master prompt**: rewrites the draft in the prompt box into a stronger prompt. It never sends it. **Restore draft** brings your text back.

The bar reads Claude Code's own figures and calls no model. A press of Master prompt makes one call to Sonnet
(change `REWRITE_MODEL` in `hooks/register.tsx`). That call sees only the draft, not the conversation, and counts
toward your usage.

In the terminal, press ctrl+x then Tab to focus the bar, then `m`.

Test: `claude plugin test .`
