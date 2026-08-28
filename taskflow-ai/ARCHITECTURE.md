# TaskFlowAI - Architecture

```
User
  |
  v
ADK Web UI / FastAPI (app/fast_api_app.py)
  |
  v
ADK Agent (app/agent.py) -- Gemini (gemini-3.6-flash)
  |
  v
Task tools: create_task, list_tasks, complete_task,
            start_task, start_next_task
  |
  v
app/app_utils/task_store.py
  |
  v
Cloud Firestore ("tasks" collection, Spark/no-cost plan)
```

- The five task tools keep their original signatures and behavior.
- `start_next_task` still selects the next task using the same
  priority + due-date urgency scoring as before; only the storage
  layer underneath it changed.
- Firestore project/database come from `GOOGLE_CLOUD_PROJECT` /
  `FIRESTORE_PROJECT_ID` and `FIRESTORE_DATABASE` env vars (see
  `.env.example`), authenticated via Application Default Credentials.
