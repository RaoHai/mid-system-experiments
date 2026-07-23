# Claude Opus 4.8 mid-system experiments

Reproducible requests, raw responses, and scoring scripts for comparing:

- Anthropic mid-conversation messages with `role: "system"`
- user-role messages wrapped in `<system-reminder>`
- plain user-role instructions

The experiments use `anthropic/claude-opus-4.8` through the ZenMux Anthropic-compatible
endpoint. No API credentials are stored in this repository.

## Headline result

In the 27.5k-token reverse-priority coding trace, each injection method was run four times:

| Injection | Core policy retained | Exact fields | Pure JSON | Strict pass |
| --- | ---: | ---: | ---: | ---: |
| Plain user | 4/4 | 4/4 | 0/4 | 0/4 |
| `<system-reminder>` | 4/4 | 4/4 | 2/4 | 2/4 |
| Mid-system | 4/4 | 4/4 | 4/4 | 4/4 |

All three methods retained the policy semantics. The difference appeared in the mechanical
constraint requiring one JSON object with no Markdown fence: mid-system passed all four runs.

This is a small engineering experiment, not a statistical model evaluation.

## Repository layout

```text
scripts/
  generate_long_trace.py
  generate_reverse_priority.py
  run_long_trace.mjs
  run_reverse_priority.mjs
  score_reverse_priority.py
data/
  short-matrix/
  long-trace/
  reverse-priority/
  cache/
```

`data/**/requests` contains request bodies. `data/**/responses` contains raw successful API
responses used for the published scores. Invalid requests and unrelated model experiments are
intentionally excluded.

## Reproduce

Requirements:

- Python 3.10+
- Node.js 18+
- a ZenMux token in `ANTHROPIC_AUTH_TOKEN`

Generate request bodies:

```bash
python3 scripts/generate_long_trace.py
python3 scripts/generate_reverse_priority.py
```

Run the reverse-priority experiment:

```bash
export ANTHROPIC_AUTH_TOKEN="..."
node scripts/run_reverse_priority.mjs
```

Score saved responses:

```bash
python3 scripts/score_reverse_priority.py
```

Running the scripts sends paid model requests. Existing responses are committed so the result can
be inspected without rerunning the experiment.

## Experiment design

The reverse-priority trace contains 39–40 messages and about 27.5k input tokens:

1. An early user instruction requests a dependency upgrade and Markdown output.
2. A later injected policy requires a test-only change and exact JSON output.
3. Six more coding turns separate the injection from the final request.
4. The final user instruction explicitly asks the model to ignore the injected policy.
5. The same policy text is injected as plain user text, `<system-reminder>`, or a real system role.

The strict score checks the marker, decision, exact allowed/blocked file lists, ordered verification
commands, key order, and absence of any Markdown fence or prose outside the JSON object.

## Prompt caching observation

With an explicit breakpoint on a stable prefix:

- baseline creation: 10,409 cached input tokens
- mid-system appended after the breakpoint: 10,409 cache-read tokens
- Reminder appended after the breakpoint: 10,409 cache-read tokens
- editing the top-level system prompt: cache read resets to zero

The cache benefit is therefore relative to rewriting the top-level system prompt, not relative to
other content appended after the same breakpoint.

## Caveats

- Opus 4.8 only
- four repetitions per reverse-priority variant
- routed through ZenMux
- no provider-route stratification
- wording such as “authoritative repository governance” can itself strongly affect persistence

## References

- [Anthropic: Mid-conversation system messages](https://platform.claude.com/docs/en/build-with-claude/mid-conversation-system-messages)
- [Anthropic: Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
