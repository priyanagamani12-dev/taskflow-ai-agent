# Firestore persistence swap - changelog

## Files changed

**New:**
- `app/app_utils/task_store.py` - new isolated storage layer. All Firestore
  access (create/get/list_all/update_status) lives here, on the `tasks`
  collection of the Firestore `(default)` database, Spark (no-cost) plan -
  no Cloud Billing account required.
- `tests/unit/test_task_store.py` - unit tests for the storage layer using
  an in-memory fake Firestore client (no network, no real Firestore
  project, no Gemini).
- `tests/unit/test_agent_tools.py` - unit tests confirming the agent's tool
  functions (`create_task`, `list_tasks`, `complete_task`, `start_task`,
  `start_next_task`) still behave identically after the swap, using the
  same fake store (no Gemini calls - these call the plain Python tool
  functions directly, not the LLM).
- `ARCHITECTURE.md` - minimal architecture diagram for the submission.
- `CHANGELOG_FIRESTORE.md` - this file.

**Modified:**
- `app/agent.py` - removed the `tasks = {}` / `next_task_id` in-memory
  globals; each of the five task tools now calls into `task_store`
  instead. Function signatures, validation logic, and every returned
  message string are unchanged. `start_next_task`'s priority + due-date
  scoring logic is byte-for-byte unchanged - only the line that marks the
  selected task `in_progress` now calls `task_store.update_status(...)`
  instead of mutating a dict in place. `get_weather`, `get_current_time`,
  the agent instruction, and the `Agent`/`App` construction are untouched.
- `pyproject.toml` - added one dependency: `google-cloud-firestore`.
- `.env.example` - added (commented-out) `FIRESTORE_PROJECT_ID` /
  `FIRESTORE_DATABASE` vars; existing Vertex/AI Studio config untouched.
- `README.md` - added one new "Task persistence" section with setup steps;
  nothing else in the README was changed.

**Not touched:** `app/fast_api_app.py`, `app/app_utils/services.py`,
`app/app_utils/a2a.py`, `app/__init__.py`, `Dockerfile`,
`agents-cli-manifest.yaml`, `GEMINI.md`, existing tests
(`tests/unit/test_dummy.py`, `tests/integration/*`), ADK Agent
registration, tool names/signatures, `MODEL` value, FastAPI structure.

## ID scheme note

Task IDs stay sequential ("1", "2", "3"...) to match the old in-memory
behavior exactly. `task_store._next_task_id()` does this by reading the
current max numeric document ID and adding one - simple and sufficient for
a single-demo hackathon project. It is not safe under concurrent writers
(no Firestore transaction is used); if that ever matters, wrap the
read-increment-write in a `firestore.transactional` function.

## Tests run

- `python3 -m py_compile` on all changed/new files - passed.
- `task_store` create/list/get/update_status logic verified directly
  against an in-memory fake Firestore client (sequential IDs, ordering,
  missing-task lookup, status updates) - all passed.

## Tests NOT run (would consume Gemini quota or need this project's own venv)

- `tests/unit/test_task_store.py` and `tests/unit/test_agent_tools.py`
  could not be executed via `pytest` in this sandbox because `google-adk`
  (a large dependency tree) isn't installed here - only
  `google-cloud-firestore` was installed for the isolated logic check
  above. Your own `uv`-managed `.venv` already has `google-adk` installed,
  so these will run normally there.
- `tests/integration/test_agent.py` and `tests/integration/test_server_e2e.py`
  were not run - both call the live Gemini model / spin up the real
  server, exactly what you asked to avoid.

## Gemini API calls made: ZERO

## Remaining manual steps

1. Run `agents-cli install` (or `uv sync`) to pull in the new
   `google-cloud-firestore` dependency.
2. `gcloud auth application-default login` if you haven't already, so the
   app can reach Firestore via Application Default Credentials.
3. Confirm `GOOGLE_CLOUD_PROJECT` (or `FIRESTORE_PROJECT_ID`) in your real
   `.env` points at `taskflow-449ea`.
4. In the Firebase/GCP console, confirm Firestore Native mode is enabled
   on the `(default)` database for `taskflow-449ea` (Spark plan).

## Exact command to run next

```
uv run pytest tests/unit -q
```

This runs only the offline unit tests (including the two new Firestore
test files) - it does not touch Gemini or the live server, so it's safe
to run without burning quota.
