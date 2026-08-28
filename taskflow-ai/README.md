# taskflow-ai

Simple ReAct agent
Agent generated with `agents-cli` version `1.4.1`

## Project Structure

```
taskflow-ai/
├── app/         # Core agent code
│   ├── agent.py               # Main agent logic
│   ├── fast_api_app.py        # FastAPI Backend server
│   └── app_utils/             # App utilities and helpers
├── tests/                     # Unit, integration, and load tests
├── GEMINI.md                  # AI-assisted development guide
└── pyproject.toml             # Project dependencies
```

> 💡 **Tip:** Use [Antigravity CLI](https://antigravity.google/) for AI-assisted development - project context is pre-configured in `GEMINI.md`.

## Requirements

Before you begin, ensure you have:
- **uv**: Python package manager (used for all dependency management in this project) - [Install](https://docs.astral.sh/uv/getting-started/installation/) ([add packages](https://docs.astral.sh/uv/concepts/dependencies/) with `uv add <package>`)
- **agents-cli**: Agents CLI - Install with `uv tool install google-agents-cli`
- **Google Cloud SDK**: For GCP services - [Install](https://cloud.google.com/sdk/docs/install)


## Quick Start

Install `agents-cli` and its skills if not already installed:

```bash
uvx google-agents-cli setup
```

Install required packages:

```bash
agents-cli install
```

Test the agent with a local web server:

```bash
agents-cli playground
```

You can also use features from the [ADK](https://adk.dev/) CLI with `uv run adk`.

## Commands

| Command              | Description                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `agents-cli install` | Install dependencies using uv                                                         |
| `agents-cli playground` | Launch local development environment                                                  |
| `agents-cli lint`    | Run code quality checks                                                               |
| `agents-cli eval`    | Evaluate agent behavior (generate, grade, analyze, and more — see `agents-cli eval --help`) |
| `uv run pytest tests/unit tests/integration` | Run unit and integration tests                                                        || [A2A Inspector](https://github.com/a2aproject/a2a-inspector) | Launch A2A Protocol Inspector                                                        |

## 🛠️ Project Management

| Command | What It Does |
|---------|--------------|
| `agents-cli scaffold enhance` | Add CI/CD pipelines and Terraform infrastructure |
| `agents-cli infra cicd` | One-command setup of entire CI/CD pipeline + infrastructure |
| `agents-cli scaffold upgrade` | Auto-upgrade to latest version while preserving customizations |

---

## Task persistence (Cloud Firestore)

Tasks are stored in Cloud Firestore's `tasks` collection (see
`app/app_utils/task_store.py`) on the Spark (no-cost) plan - no Cloud
Billing account required.

1. Install dependencies: `agents-cli install` (already includes
   `google-cloud-firestore`).
2. Authenticate locally: `gcloud auth application-default login`.
3. Configure the project: set `GOOGLE_CLOUD_PROJECT` (or
   `FIRESTORE_PROJECT_ID` if different) in `.env` - see `.env.example`.
4. Run the app as usual: `agents-cli playground`.
5. Tasks created, started, and completed through the agent now persist
   across restarts in Firestore instead of an in-memory dict.

## Testing

- `uv run pytest tests/unit tests/integration/test_workflow_offline_e2e.py -q` -
  fully offline. Covers the individual tools, the Firestore storage layer,
  and a full create -> autonomously-select -> complete workflow run through
  the real ADK `Runner`/`root_agent`/tool-calling stack with a scripted
  fake model standing in for Gemini. Zero network calls, zero Gemini quota.
- `uv run pytest tests/integration/test_agent.py tests/integration/test_server_e2e.py -q` -
  the one test that needs live Gemini + (optionally) live Firestore. Run
  this once, locally, before your demo - it doubles as a good dry run of
  the actual demo flow.

## Development

Edit your agent logic in `app/agent.py` and test with `agents-cli playground` - it auto-reloads on save.

## Deployment

```bash
gcloud config set project <your-project-id>
agents-cli deploy
```

To add CI/CD and Terraform, run `agents-cli scaffold enhance`.
To set up your production infrastructure, run `agents-cli infra cicd`.

## Observability

Built-in telemetry exports to Cloud Trace, BigQuery, and Cloud Logging.

## A2A Inspector

This agent supports the [A2A Protocol](https://a2a-protocol.org/). Use the [A2A Inspector](https://github.com/a2aproject/a2a-inspector) to test interoperability.
See the [A2A Inspector docs](https://github.com/a2aproject/a2a-inspector) for details.
