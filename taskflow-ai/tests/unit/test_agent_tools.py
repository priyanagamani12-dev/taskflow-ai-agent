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
"""Unit tests for the TaskFlowAI tool functions after the Firestore swap.

Calls the plain Python tool functions directly (no Runner, no Gemini model,
no network) against the same in-memory fake Firestore client used in
test_task_store.py, to confirm create/list/complete/start/start_next
still behave the way they did with the old in-memory dict.
"""

from app import agent
from tests.unit.test_task_store import _FakeClient


def _patched_store(monkeypatch):
    fake_client = _FakeClient()
    monkeypatch.setattr(agent.task_store, "_client", lambda: fake_client)
    return fake_client


def test_create_list_complete_roundtrip(monkeypatch) -> None:
    _patched_store(monkeypatch)

    created = agent.create_task("Write hackathon README", priority="high")
    assert "Task created successfully" in created
    assert "Task ID: 1" in created

    pending = agent.list_tasks("pending")
    assert "Write hackathon README" in pending

    completed = agent.complete_task("1")
    assert "completed successfully" in completed

    still_pending = agent.list_tasks("pending")
    assert "No pending tasks found." == still_pending


def test_complete_unknown_task(monkeypatch) -> None:
    _patched_store(monkeypatch)

    assert "was not found" in agent.complete_task("does-not-exist")


def test_start_next_task_picks_highest_priority(monkeypatch) -> None:
    _patched_store(monkeypatch)

    agent.create_task("Low priority chore", priority="low")
    agent.create_task("Urgent fix", priority="high", due_date="today")

    result = agent.start_next_task()

    assert "Urgent fix" in result
    assert "Priority: high" in result


def test_start_task_twice_reports_already_in_progress(monkeypatch) -> None:
    _patched_store(monkeypatch)

    agent.create_task("Only task", priority="medium")
    first = agent.start_task("1")
    second = agent.start_task("1")

    assert "is now in progress" in first
    assert "already in progress" in second
