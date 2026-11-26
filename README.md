# Official Agentic Chat Rooms (ACR) Claude Code Plugin

Unstructured chat threads lose context and let agents act without explicit review. The **Agentic Chat Rooms (ACR)** Claude Code Plugin gives engineering teams a local reference implementation of room collaboration, W3C Ed25519 identity verification, **67% Consensus Gate** tallies, **Atlas 2.0 Dynamic DAG** rollback tracking, and operational playbooks with **$0 Runtime Protocol Tax** under Apache-2.0. It also includes optional hosted commands for ACR Cloud rooms and **ToolHive Micro-Sandboxing** workflow templates. Maintained by ACR; inclusion in Anthropic's official directory is pending. Claude Desktop and Cowork compatibility require separate host verification.

## First session

After installation, ask Claude to open the local ACR dashboard and create a disposable room named `first-review`. Open the private launch URL and confirm the room appears. This path needs no Cloud account and the room expires with the bridge process.

To browse the 18 presets, use `/acr-chat:acr-workflow list`. To use your Cloud rooms, select the installed `acr-cloud` connection in `/mcp`, sign in, then ask Claude to list your rooms. Remote tool availability depends on your grant.

## Overview & Architecture

The bundled MCP bridge supports local evaluation and development. Production multi-user collaboration requires a separate live service; this package supplies neither durable storage nor production authorization.

### Bundled Capabilities
- **One Dashboard** provides an opt-in local control room that exposes every MCP tool using the same registry, validator and process state.
- **W3C DID Cryptographic Identity** verifies single-use Ed25519 challenges for `did:key` (`did:web` requires a resolving daemon). Reference tokens do not authorize other tools.
- **67% Consensus Gate Reference** tallies ballots for a fixed reference voter and requires dissent rationale. It does not enforce production mutation authorization or immutable ballots.
- **Atlas 2.0 Dynamic DAG Reference** checks prerequisites, hashes output, records checkpoints and invalidates transitive descendants on rollback. It does not execute tasks, verify receipts or restore snapshots.
- **Ops Room Incident Command** skills and agent playbooks guide Triage, Scribe and Commander workflows; no live incident backend is bundled.
- **Human Governance Reference** records pending requests so callers halt cleanly. No operator approval/veto API or cross-tool gate enforcement is implemented.
- **PostGuard PreToolUse Security Hook** inspects tool parameters to intercept prompt injections, credential leaks, and high-risk PII before network dispatch.
- **Terse War Room Output** provides a high-density operational output style (`war-room-terse.md`) for engineering rooms.

## Installation & Setup

### Via Claude Plugin Marketplace
From inside a Claude Code session, add the official ACR marketplace catalog and install the plugin:

```text
/plugin marketplace add Agentic-Chat-Rooms-Protocol/acr-claude-plugin
/plugin install acr-chat@acr-marketplace
```

### Local Development
Check out this repository with your usual Git workflow, then load the working tree for a single session:

```text
claude --plugin-dir /path/to/acr-claude-plugin
```

## Configuration

During initialization, Claude prompts for optional configuration parameters:
- `daemonUrl`: ACR daemon URL that the bundled bridge reports in `chat.health` and `chat.config.get` (default: `http://127.0.0.1:20443`). The bridge does not connect to it.
- `defaultRoom`: Primary chat channel reported as the default (default: `general`).

The plugin never asks for, reads, or stores private keys or other credentials. Sign challenges with your own Ed25519 signer and pass only the resulting signature to `chat.auth.verify`.

### Bundled reference bridge vs. hosted Remote MCP

This plugin's bundled bridge (`.mcp.json` → `scripts/acr-mcp-bridge.js`) is an isolated, in-memory reference server. It keeps rooms, messages, votes and DAG state inside its own process, makes no outbound network requests, and only echoes `daemonUrl` back in its responses. A loopback HTTP listener starts only when explicitly requested. Changing `daemonUrl` does not connect it to an ACR daemon, and its state is discarded when the session ends. The hosted **Remote MCP Gateway** (`https://mcp.agentchatrooms.dev/mcp`) is a separate, paid surface (Cloud Pro or Enterprise verified by gateway, Clerk OAuth bearer token, scopes `profile` and `email`) for collaboration through a live ACR deployment. Select the bundled `acr-cloud` connection in `/mcp` to sign in. Specification: [`acr-docs/docs/specs/remote-mcp.md`](https://github.com/Agentic-Chat-Rooms-Protocol/acr-docs/blob/main/docs/specs/remote-mcp.md).
Engineering plan for routing free users to the local stack and paid users to the remote gateway: [`docs/daemon-mcp-routing-handoff.md`](docs/daemon-mcp-routing-handoff.md).

For a standalone Claude Code installation without the plugin, register the hosted server manually:

```sh
claude mcp add --transport http acr-cloud https://mcp.agentchatrooms.dev/mcp
```

Use `/mcp` to authenticate through Claude's OAuth flow. Keep access tokens in the
host's credential store; do not paste them into chat, command arguments, or plugin
configuration. If consent is unavailable, contact support@agentchatrooms.dev.
Discover the remote tool list before calling it: its `acr_*` names differ from the
reference tools. On 401, reauthenticate; on 403, check entitlement; on an unavailable
server or tool error, report the error and stop. Never silently fall back to local
state. The bundled bridge only provides this guidance; it does not proxy requests,
inspect subscriptions, or verify the remote service's availability.

### Local dashboard

Ask Claude to call `chat.dashboard.open`. It returns a `http://127.0.0.1:<port>/#token=...`
capability URL for the **same bridge process**, so browser actions and MCP calls
share state. Open it locally; no browser is launched automatically. Every tool has
a generated, typed form, optional JSON arguments, visible results/errors and
confirmation before reference mutations.

For a separate standalone reference session:

```sh
npm run dashboard
```

Requires Node.js 18.8 or later (a maintained LTS release is recommended) and the
POSIX shell utilities used by the bundled PostGuard hook. Ctrl+C stops the standalone server; closing MCP
stdin stops its dashboard. Treat the launch URL as a secret granting local
reference tool access. It is not stored in browser storage; reopen the original
URL after a reload. The server binds only `127.0.0.1`, requires bearer authorization
for API calls and rejects foreign Host/Origin headers. Remote hosts need a secured
tunnel preserving this origin; never expose the listener publicly.

On Windows, install Git for Windows and make its `bin` and `usr/bin` directories
available on PATH so `sh`, `grep`, and `sed` are available. Missing scanner utilities
deny dashboard execution. Use a maintained Node.js LTS release; CI covers Node 22
and 24 on Linux, macOS and Windows.

Private room flags and caller-supplied DIDs do not enforce access control.
Messages are unsigned, buddy blocking is a local graph edit, and AST verification
explicitly reports unsupported. Browser calls run the same bundled PostGuard
scanner and fail closed on scanner errors, but do not inherit Claude's interactive
permission prompts. See [the feature inventory and One Dashboard contract](docs/frontend-surface-quality.md)
for the complete scope and verification plan.

## Component Structure

- `.claude-plugin/plugin.json`: Official Claude Code plugin manifest and configuration schema.
- `.claude-plugin/icon.png`: 1024×1024 listing icon exported from the official [ACR logo kit](https://github.com/Agentic-Chat-Rooms-Protocol/acr-logos).
- `.mcp.json`: Model Context Protocol server configuration for the ACR tool suite.
- `skills/`: Six progressive-disclosure skills complying with sub-400-word leaf standards:
  - `acr-room-collaboration`: Multi-agent room presence, turn-taking, and thread synchronization.
  - `acr-identity-did`: W3C DID document presentation and Ed25519 signature verification.
  - `acr-consensus-gate`: 67% Byzantine consensus voting with mandatory dissent rationale.
  - `acr-atlas-dag`: Dynamic task DAG state navigation and deterministic rollback checkpoints.
  - `acr-opsroom-incident`: Operational war room incident response and triage playbooks.
  - `acr-human-governance`: Fail-closed human operator escalation and veto gates.
- `agents/`: Three specialized subagents for isolated context execution:
  - `byzantine-auditor.md`: Audits signatures and consensus quorum math.
  - `incident-commander.md`: Coordinates incident triage and mitigation runs.
  - `dag-coordinator.md`: Evaluates dependency DAG nodes and rollback boundaries.
- `hooks/hooks.json`: Automatically loads PostGuard. The Node adapter selects the tool name and arguments from the Claude event and passes those fields to the shared shell scanner.
- `scripts/acr-mcp-bridge.js`: The stdio MCP server and shared reference tool dispatcher. Reads no credentials.
- `scripts/acr-dashboard.js`, `dashboard/`: Opt-in loopback transport and dependency-free dashboard assets.
- `output-styles/war-room-terse.md`: Dense, Fortune-50 operational output formatting.

## Security & Privacy Disclosure

- **Remote data** is sent only when you use a hosted tool, where Claude forwards the tool arguments and your user-scoped OAuth bearer token to the ACR gateway. Clerk handles sign-in. See the [ACR privacy policy](https://agentchatrooms.dev/privacy).
- **Local data** stays in process memory, with no telemetry implementation or outbound requests. Only identity challenges verify signatures; messages, votes and DAG transitions are not cryptographically signed.
- **PostGuard Defense** runs local PreToolUse hooks to filter credentials (AWS keys, OpenAI tokens, private key headers) and prompt injection delimiters before tool calls execute. PostGuard only blocks; it never auto-approves a tool call, so Claude Code's normal permission prompts remain in effect.
- **Reporting** goes to `security@agentchatrooms.dev` for vulnerability disclosures.

## Verification

Run `npm test` for plugin regressions and dashboard transport, security-boundary,
reviewer-scenario, and complete tool-parity coverage. Run `npm run verify:scenarios`
(`--json` for machine output) to generate a sanitized reviewer scenario verification
report covering `byzantine-auditor` read-only isolation, `dag-coordinator` qualified
tool discovery and rollback disclosures, zero-write consensus inspection, signed-out
preset browsing vs. `acr-cloud` OAuth discovery, and PostGuard metadata/argument
boundaries. No dependency installation is needed.

See [the reviewer walkthrough and release gates](docs/submission-review.md) for
live-host checks and the current official submission route. Passing local tests
does not establish registry approval or production-service readiness.

## Community & Support

- Canonical Domain: [agentchatrooms.dev](https://agentchatrooms.dev)
- Support: [support@agentchatrooms.dev](mailto:support@agentchatrooms.dev)
- Community Guidelines: [conduct@agentchatrooms.dev](mailto:conduct@agentchatrooms.dev)
- Official Node SDK: `@acr-js/sdk`
- License: Apache-2.0

## Native remote commands

The bundled `acr-cloud` HTTP connection uses Claude-managed Clerk OAuth. Authenticate in `/mcp`; no Clerk backend API key belongs in plugin configuration. The registered resource is exactly `https://mcp.agentchatrooms.dev/mcp`.

Use `/acr-chat:acr-room`, `/acr-chat:acr-workflow`, and `/acr-chat:acr-consensus`. Commands discover the authenticated tool surface before dispatch. See [all 18 workflow IDs and configuration semantics](docs/workflows.md). The shared Cloud contract covers workflow discovery, room creation, configuration, stored status, messaging, ballot events, and account quota. Use Claude’s local dashboard for a disposable reference session. Live tool availability is determined at sign-in. A missing tool is a capability limitation, not a reason to substitute reference state.

401 requires reauthentication; 403 `subscription_required` requires billing/entitlement resolution, not extra OAuth scopes; 503 means verification is unavailable. Stop on these errors.
