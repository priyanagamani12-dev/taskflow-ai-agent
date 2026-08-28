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

"""Firestore-backed persistence for TaskFlowAI tasks.

Isolates all Firestore access behind a small repository so app/agent.py's
tools stay unchanged apart from swapping the in-memory dict for calls into
this module. Runs on the Firestore "(default)" database on the Spark
(no-cost) plan: no Cloud Billing account required.

Auth: uses standard Google Application Default Credentials (ADC) -
run `gcloud auth application-default login` locally, or rely on the
runtime's default credentials when deployed.
"""

from __future__ import annotations

import functools
import os

from google.cloud import firestore

TASKS_COLLECTION = "tasks"


@functools.cache
def _client() -> firestore.Client:
    """Process-wide Firestore client for the tasks collection."""
    project = os.environ.get("FIRESTORE_PROJECT_ID") or os.environ.get(
        "GOOGLE_CLOUD_PROJECT"
    )
    database = os.environ.get("FIRESTORE_DATABASE", "(default)")
    return firestore.Client(project=project, database=database)


def _next_task_id() -> str:
    """Allocates the next sequential task ID.

    Reads the current max numeric document ID and adds one. This keeps the
    same simple, human-readable "1", "2", "3"... IDs the in-memory version
    used. Good enough for a single-demo hackathon project; a Firestore
    transaction would be needed to make this safe under concurrent writers.
    """
    existing_ids = [
        int(doc.id)
        for doc in _client().collection(TASKS_COLLECTION).stream()
        if doc.id.isdigit()
    ]
    return str(max(existing_ids, default=0) + 1)


def create(title: str, priority: str, due_date: str) -> dict:
    """Creates and persists a new task document."""
    task_id = _next_task_id()
    task = {
        "id": task_id,
        "title": title,
        "priority": priority,
        "due_date": due_date,
        "status": "pending",
    }
    _client().collection(TASKS_COLLECTION).document(task_id).set(task)
    return task


def get(task_id: str) -> dict | None:
    """Fetches a single task by ID, or None if it doesn't exist."""
    snapshot = _client().collection(TASKS_COLLECTION).document(task_id).get()
    return snapshot.to_dict() if snapshot.exists else None


def list_all() -> list[dict]:
    """Returns every task, ordered by ID (i.e. creation order)."""
    tasks = [doc.to_dict() for doc in _client().collection(TASKS_COLLECTION).stream()]
    return sorted(tasks, key=lambda t: int(t["id"]))


def update_status(task_id: str, status: str) -> None:
    """Updates a task's status field in place."""
    _client().collection(TASKS_COLLECTION).document(task_id).update({"status": status})
