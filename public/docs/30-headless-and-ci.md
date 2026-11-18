# 30. Headless & CI

Print mode runs Rayu once, prints the answer, and exits — the interface for
scripts, cron jobs, and CI. Every flag is in [CLI reference](./06-cli-reference.md).

## Print mode basics

Pass `-p` (or `--print`) and a prompt. With no prompt argument, stdin is read:

```bash
rayu -p "summarize the changes in src/auth and list the risks"
cat error.log | rayu -p "explain this failure and propose a fix"
```

No terminal UI starts, so anything needing an interactive answer — permissions
included — must be configured up front. A bare `-p` with no input is an error.

> **Note:** print mode **skips the workspace-trust dialog**. Run it only in
> directories you trust; a repository you just cloned is not one yet.

## Output formats

| Format | Output |
|--------|--------|
| `text` (default) | The final answer as plain text |
| `json` | One result object |
| `stream-json` | Newline-delimited events, in real time (needs `--verbose`) |

```bash
rayu -p --output-format json "list the modules" | jq -r '.result'
```

| Field | Meaning |
|-------|---------|
| `result` | Final text (success runs) |
| `is_error` / `subtype` | Whether it failed, and why |
| `num_turns` / `session_id` | Turns taken, session identifier |
| `total_cost_usd` | Estimated API cost in USD |
| `rayu_credits` | Rayu credits charged (absent if not Rayu-billed) |

`subtype` is `success`, `error_during_execution`, `error_max_turns`,
`error_max_budget_usd`, or `error_max_structured_output_retries`.

## Structured output

`--json-schema` validates the final answer against an inline JSON Schema and
returns it in `.structured_output`; repeated failures end the run with
`error_max_structured_output_retries`.

```bash
rayu -p --output-format json \
  --json-schema '{"type":"object","properties":{"name":{"type":"string"}},"required":["name"]}' \
  "extract the package name" | jq '.structured_output'
```

## Budgets & limits

| Flag | Effect |
|------|--------|
| `--max-turns <n>` | Stop after N agentic turns |
| `--max-budget-usd <amount>` | Cap spend on the run |
| `--fallback-model <model>` | Use this model when the primary is overloaded |

Hitting a cap is an error result (`error_max_turns` or `error_max_budget_usd`)
and exit 1; text mode prints `Error: Reached max turns (N)` or
`Error: Exceeded USD budget (X)`. Budget by credits, not `total_cost_usd`.

## Permissions in CI

There is nobody to approve a prompt, so decide permissions before the run:

| Setting | Use |
|---------|-----|
| `--permission-mode plan` | Read-only review: investigate and report, no project changes |
| `--permission-mode acceptEdits` | Auto-accept edits; still gate shell commands |
| `--allowedTools "Bash(git:*) Edit"` | Pre-approve specific tools and patterns |

```bash
rayu -p --permission-mode acceptEdits --allowedTools "Bash(npm test:*)" \
  "fix the failing tests and stop when npm test passes"
```

> **Note:** `--dangerously-skip-permissions` bypasses every check. Use it only
> in a disposable container with no internet and no secrets.

## Session control in scripts

`--session-id <uuid>` fixes the id (a valid UUID); `--resume <id>` continues it;
`-c` continues the most recent session here; `--fork-session` copies it to a new
id. `--no-session-persistence` (with `--print`) writes nothing to disk.

```bash
rayu -p --session-id 7d444840-9dc0-11d1-b245-5ffdce74fad2 "audit the API routes"
rayu -p --resume 7d444840-9dc0-11d1-b245-5ffdce74fad2 "now write the tests"
```

## Streaming protocol

`--input-format stream-json` accepts one user-message object per stdin line. It
requires `--output-format stream-json`, and `stream-json` requires `--verbose`:

```bash
printf '%s\n' '{"type":"user","message":{"role":"user","content":"hello"}}' \
  | rayu -p --input-format stream-json --output-format stream-json --verbose
```

## GitHub Actions

`/install-github-app` needs `gh` installed and authenticated, then walks through
the repository, workflows, and credential — your signed-in Rayu account
(recommended) or a pasted key. It stores the `RAYU_API_KEY` secret and opens a
pull request adding `.github/workflows/rayu.yml` (assistant) and
`.github/workflows/rayu-code-review.yml` (review); merge it to activate.

The assistant workflow answers trusted `@rayu` mentions; the review workflow
reviews non-draft, same-repository PRs. Both allow owners/members/collaborators.

For a manual setup, this is the minimum assistant job:

```yaml
name: Rayu
on: { issue_comment: { types: [created] } }
jobs:
  rayu:
    if: contains(github.event.comment.body, '@rayu')
    runs-on: ubuntu-latest
    permissions: { contents: write, pull-requests: write, issues: write }
    steps:
      - uses: actions/checkout@v4
      - uses: Choeng-Rayu/rayu-cli/rayu-action@main
        with: { rayu_api_key: '${{ secrets.RAYU_API_KEY }}', github_token: '${{ secrets.GITHUB_TOKEN }}' }
```

Add the generated workflow's trusted-author check before public use. Inputs:

| Input | Required | Meaning |
|-------|----------|---------|
| `rayu_api_key` | Yes | Rayu credential, normally the `RAYU_API_KEY` secret |
| `github_token` | Yes | Job token used to comment and publish changes |
| `mode` | No | `assistant` (default) or `review` |
| `pull_request_number` | Review | PR to review |
| `rayu_version` | No | npm tag or version: `latest` (default), `next`, `beta`, or exact |
| `model` | No | Optional model override |
| `max_turns` | No | Turn cap, default `25`, maximum `100` |

Outputs are `result` (the final response) and `pull_request_url` (when an issue
request opened one). Review mode uses plan permissions, assistant mode full tool
management. The action installs the CLI, scrubs Rayu and GitHub credentials from
the agent process, refuses changes to workflow, Action, `.gitmodules`, and
`rayu-action` files, and never gives fork PRs the secret. Pin a tag or SHA.

## Exit codes

Rayu exits `0` on success and `1` on any error: invalid arguments, missing
input, API failure, or an error result (turns, budget, schema).

## See also

- [CLI reference](./06-cli-reference.md) — every flag and subcommand
- [Permissions & plan mode](./23-permissions-and-plan-mode.md) — modes and rules
