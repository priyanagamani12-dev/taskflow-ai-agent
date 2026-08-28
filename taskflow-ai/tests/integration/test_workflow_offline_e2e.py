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
"""Offline end-to-end workflow test for TaskFlowAI.

Drives the *real* ADK orchestration stack - Runner, session service,
root_agent, and the actual Firestore-backed task tools - through a full
create -> autonomously select -> complete workflow, exactly as a live
Gemini-driven conversation would.

The only thing replaced is the model itself: a small scripted FakeLlm
stands in for Gemini, emitting a fixed sequence of function calls instead
of live-generating them. This means the test makes ZERO network calls and
ZERO Gemini API calls, while still exercising:

  - the real `root_agent` / `App` wiring in app/agent.py
  - the real ADK Runner + InMemorySessionService event loop
  - the real create_task / start_next_task / complete_task tool functions
  - the real app/app_utils/task_store.py Firestore code path (pointed at
    an in-memory fake Firestore client, so no live project is touched)

This is what "understand the task -> decide -> use a tool -> execute ->
persist state -> complete -> return a result" looks like end to end for
TaskFlowAI, without spending any Gemini quota.

The one thing this test does NOT prove is that live Gemini reliably picks
the right tool from natural language - that is what
tests/integration/test_agent.py (live) verifies, and is the one test you
still need to run yourself locally.
"""

from __future__ import annotations

from typing import AsyncGenerator

import pytest
from google.adk.models.base_llm import BaseLlm
from google.adk.models.llm_response import LlmResponse
from google.adk.runners import Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types

from app import agent as agent_module
from tests.unit.test_task_store import _FakeClient


class _ScriptedFakeLlm(BaseLlm):
    """A BaseLlm that replays a fixed script of function calls / text.

    Each entry in `script` is either:
      - (function_name, args_dict) -> yields a function_call response
      - a plain string -> yields a final text response

    No network access, no API key, no Gemini quota consumed.
    """

    script: list

    def __init__(self, script: list, **kwargs):
        super().__init__(model="fake-scripted-model", script=list(script), **kwargs)

    async def generate_content_async(
        self, llm_request, stream: bool = False
    ) -> AsyncGenerator[LlmResponse, None]:
        if not self.script:
            yield LlmResponse(
                content=types.Content(
                    role="model",
                    parts=[types.Part.from_text(text="Done.")],
                )
            )
            return

        step = self.script.pop(0)

        if isinstance(step, str):
            part = types.Part.from_text(text=step)
        else:
            name, args = step
            part = types.Part.from_function_call(name=name, args=args)

        yield LlmResponse(content=types.Content(role="model", parts=[part]))


def _patched_store(monkeypatch):
    fake_firestore = _FakeClient()
    monkeypatch.setattr(agent_module.task_store, "_client", lambda: fake_firestore)
    return fake_firestore


def _run(agent, session_service, session_id, user_text):
    runner = Runner(agent=agent, session_service=session_service, app_name="test")
    message = types.Content(role="user", parts=[types.Part.from_text(text=user_text)])
    return list(
        runner.run(new_message=message, user_id="test_user", session_id=session_id)
    )


def _final_text(events) -> str:
    for event in reversed(events):
        if event.content and event.content.parts:
            for part in event.content.parts:
                if part.text:
                    return part.text
    return ""


def test_full_taskflow_workflow_end_to_end(monkeypatch) -> None:
    """create_task -> start_next_task -> complete_task, via the real Runner.

    This is the actual Taskmaster loop: a task enters the system, the agent
    autonomously decides what to work on, acts on it, and reports a result
    - all driven through app.agent.root_agent's real tool-calling machinery.
    """
    fake_firestore = _patched_store(monkeypatch)

    session_service = InMemorySessionService()
    session = session_service.create_session_sync(user_id="test_user", app_name="test")

    # --- Turn 1: user asks to create a task; scripted model calls create_task,
    # then reports success in its own words.
    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[
            ("create_task", {"title": "Draft hackathon README", "priority": "high"}),
            "I've created the task 'Draft hackathon README' with high priority.",
        ]
    )
    events = _run(
        agent_module.root_agent,
        session_service,
        session.id,
        "Create a high priority task to draft the hackathon README",
    )
    assert "created" in _final_text(events).lower()
    assert fake_firestore._collections["tasks"]._store["1"]["status"] == "pending"

    # --- Turn 2: user asks the agent to autonomously pick and start the next
    # task; scripted model calls start_next_task (the real autonomous
    # selection logic runs here, unmodified) and reports the result.
    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[
            ("start_next_task", {}),
            "I started the highest-priority task: Draft hackathon README.",
        ]
    )
    events = _run(
        agent_module.root_agent,
        session_service,
        session.id,
        "Start my next task",
    )
    assert "started" in _final_text(events).lower()
    assert fake_firestore._collections["tasks"]._store["1"]["status"] == "in_progress"

    # --- Turn 3: user asks to complete it; scripted model calls
    # complete_task and reports the final result.
    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[
            ("complete_task", {"task_id": "1"}),
            "Task 1 (Draft hackathon README) is now complete.",
        ]
    )
    events = _run(
        agent_module.root_agent,
        session_service,
        session.id,
        "Mark that task complete",
    )
    assert "complete" in _final_text(events).lower()
    assert fake_firestore._collections["tasks"]._store["1"]["status"] == "completed"

    # Full lifecycle persisted correctly end to end: pending -> in_progress
    # -> completed, entirely through the real agent/tool/Firestore stack.


def test_start_next_task_selection_survives_full_agent_loop(monkeypatch) -> None:
    """Two competing tasks exist; the agent's autonomous pick must match
    the unmodified priority/urgency logic in app.agent.start_next_task.
    """
    fake_firestore = _patched_store(monkeypatch)

    session_service = InMemorySessionService()
    session = session_service.create_session_sync(user_id="test_user", app_name="test")

    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[
            ("create_task", {"title": "Low priority chore", "priority": "low"}),
            "Created.",
        ]
    )
    _run(agent_module.root_agent, session_service, session.id, "add a low priority chore")

    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[
            (
                "create_task",
                {"title": "Urgent fix", "priority": "high", "due_date": "today"},
            ),
            "Created.",
        ]
    )
    _run(
        agent_module.root_agent,
        session_service,
        session.id,
        "add an urgent fix due today, high priority",
    )

    agent_module.root_agent.model = _ScriptedFakeLlm(
        script=[("start_next_task", {}), "Started the urgent one."]
    )
    _run(agent_module.root_agent, session_service, session.id, "start my next task")

    started = [
        t for t in fake_firestore._collections["tasks"]._store.values() if t["status"] == "in_progress"
    ]
    assert len(started) == 1
    assert started[0]["title"] == "Urgent fix"
