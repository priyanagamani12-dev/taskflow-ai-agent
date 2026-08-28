# ruff: noqa
# Copyright 2026 Google LLC
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     https://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

import datetime
from zoneinfo import ZoneInfo

from google.adk.agents import Agent
from google.adk.apps import App
from google.adk.models import Gemini
from google.genai import types

from app.app_utils import task_store


# ============================================================
# Gemini model
# ============================================================

MODEL = "gemini-3.6-flash"


# ============================================================
# Task storage
# ============================================================
# Persisted in Cloud Firestore (see app/app_utils/task_store.py).


# ============================================================
# Existing sample tool: Weather
# ============================================================

def get_weather(query: str) -> str:
    """Gets simulated weather information for a location.

    Args:
        query: The location to get weather information for.

    Returns:
        Simulated weather information.
    """
    if "sf" in query.lower() or "san francisco" in query.lower():
        return "It's 60 degrees and foggy."

    return "It's 90 degrees and sunny."


# ============================================================
# Existing sample tool: Current time
# ============================================================

def get_current_time(query: str) -> str:
    """Gets the current time for San Francisco.

    Args:
        query: City or timezone requested by the user.

    Returns:
        Current time information.
    """
    if "sf" in query.lower() or "san francisco" in query.lower():
        tz_identifier = "America/Los_Angeles"
    else:
        return f"Sorry, I don't have timezone information for query: {query}."

    tz = ZoneInfo(tz_identifier)
    now = datetime.datetime.now(tz)

    return (
        f"The current time for query {query} is "
        f"{now.strftime('%Y-%m-%d %H:%M:%S %Z%z')}"
    )


# ============================================================
# TaskFlowAI tool: Create task
# ============================================================

def create_task(
    title: str,
    priority: str = "medium",
    due_date: str = "",
) -> str:
    """Creates a new task.

    Args:
        title: The task title.
        priority: Task priority: low, medium, or high.
        due_date: Optional due date such as tomorrow or 2026-08-30.

    Returns:
        Confirmation containing the created task ID.
    """
    priority = priority.lower()

    if priority not in {"low", "medium", "high"}:
        priority = "medium"

    task = task_store.create(title=title, priority=priority, due_date=due_date)

    return (
        f"Task created successfully. "
        f"Task ID: {task['id']}. "
        f"Title: {title}. "
        f"Priority: {priority}. "
        f"Due date: {due_date or 'not specified'}."
    )


# ============================================================
# TaskFlowAI tool: List tasks
# ============================================================

def list_tasks(status: str = "pending") -> str:
    """Lists tasks.

    Args:
        status: Filter by pending, in_progress, completed, or all.

    Returns:
        A list of matching tasks.
    """
    status = status.lower()

    valid_statuses = {
        "pending",
        "in_progress",
        "completed",
        "all",
    }

    if status not in valid_statuses:
        status = "pending"

    matching_tasks = []

    for task in task_store.list_all():
        if status == "all" or task["status"] == status:
            matching_tasks.append(task)

    if not matching_tasks:
        return f"No {status} tasks found."

    result = []

    for task in matching_tasks:
        result.append(
            f"ID: {task['id']} | "
            f"Title: {task['title']} | "
            f"Priority: {task['priority']} | "
            f"Due: {task['due_date'] or 'not specified'} | "
            f"Status: {task['status']}"
        )

    return "\n".join(result)


# ============================================================
# TaskFlowAI tool: Complete task
# ============================================================

def complete_task(task_id: str) -> str:
    """Marks a task as completed.

    Args:
        task_id: The ID of the task to complete.

    Returns:
        Confirmation message.
    """
    task_id = str(task_id)

    task = task_store.get(task_id)

    if task is None:
        return f"Task with ID {task_id} was not found."

    if task["status"] == "completed":
        return f"Task {task_id} is already completed."

    task_store.update_status(task_id, "completed")

    return (
        f"Task {task_id} completed successfully: "
        f"{task['title']}"
    )


# ============================================================
# TaskFlowAI tool: Start task
# ============================================================

def start_task(task_id: str) -> str:
    """Starts a specific pending task.

    Args:
        task_id: The ID of the task to start.

    Returns:
        Confirmation message.
    """
    task_id = str(task_id)

    task = task_store.get(task_id)

    if task is None:
        return f"Task with ID {task_id} was not found."

    if task["status"] == "completed":
        return f"Task {task_id} is already completed."

    if task["status"] == "in_progress":
        return f"Task {task_id} is already in progress."

    task_store.update_status(task_id, "in_progress")

    return (
        f"Task {task_id} is now in progress: "
        f"{task['title']}"
    )


# ============================================================
# TaskFlowAI tool: Choose and start the next task
# ============================================================

def start_next_task() -> str:
    """Automatically chooses the most important pending task and starts it.

    The selection considers:
    1. Priority
    2. Due-date urgency
    3. Whether a task has a specified due date

    Returns:
        The selected task and the reason it was selected.
    """

    pending_tasks = [
        task
        for task in task_store.list_all()
        if task["status"] == "pending"
    ]

    if not pending_tasks:
        return "There are no pending tasks to start."

    def priority_score(task):
        priority_scores = {
            "high": 3,
            "medium": 2,
            "low": 1,
        }

        return priority_scores.get(task["priority"], 2)

    def due_date_score(task):
        due = task["due_date"].lower()

        if not due:
            return 0

        if (
            "today" in due
            or "tomorrow" in due
            or "1 day" in due
        ):
            return 3

        if (
            "two days" in due
            or "2 days" in due
            or "three days" in due
            or "3 days" in due
        ):
            return 2

        if "next week" in due:
            return 1

        return 0

    selected_task = max(
        pending_tasks,
        key=lambda task: (
            priority_score(task),
            due_date_score(task),
        ),
    )

    task_store.update_status(selected_task["id"], "in_progress")

    return (
        f"I automatically selected and started task "
        f"{selected_task['id']}: "
        f"{selected_task['title']}. "
        f"Priority: {selected_task['priority']}. "
        f"Due: {selected_task['due_date'] or 'not specified'}. "
        f"This task was selected because it has the highest "
        f"combination of priority and due-date urgency."
    )


# ============================================================
# TaskFlowAI Agent
# ============================================================

root_agent = Agent(
    name="root_agent",
    model=Gemini(
        model=MODEL,
        retry_options=types.HttpRetryOptions(attempts=3),
    ),
    instruction="""
You are TaskFlowAI, an intelligent task-management assistant.

Your job is to help users create, view, prioritize, start, and complete tasks.

TASK CREATION:
- When the user asks to create a task, use create_task.
- Extract the task title.
- Use the requested priority when provided.
- Use the requested due date when provided.

TASK LISTING:
- When the user asks to see pending tasks, use list_tasks with "pending".
- When the user asks to see tasks in progress, use list_tasks with "in_progress".
- When the user asks to see completed tasks, use list_tasks with "completed".
- When the user asks for all tasks, use list_tasks with "all".

COMPLETING TASKS:
- When the user asks to complete a task, use complete_task.
- If the user provides a task ID, use that ID.
- If the user refers to a task by title, first use list_tasks to identify it.

STARTING A SPECIFIC TASK:
- When the user asks to start a specific task, use start_task.
- If the user provides a task ID, use that ID.
- If the user refers to a task by title, first use list_tasks to identify it.

AUTONOMOUS TASK SELECTION:
- When the user asks what task should be started next, use start_next_task.
- When the user asks you to choose a task and start working on it, use start_next_task.
- When the user says "start my next task", use start_next_task.
- Do not merely recommend a task when the user asks you to start one.
- Let the start_next_task tool make the selection and perform the action.

IMPORTANT:
- Do not claim a task was created, listed, started, or completed unless the corresponding tool successfully performed the operation.
- Be concise and helpful.
- Prefer taking the requested task action over simply explaining what could be done.
""",
    tools=[
        create_task,
        list_tasks,
        complete_task,
        start_task,
        start_next_task,
        get_weather,
        get_current_time,
    ],
)


# ============================================================
# ADK App
# ============================================================

app = App(
    root_agent=root_agent,
    name="app",
)