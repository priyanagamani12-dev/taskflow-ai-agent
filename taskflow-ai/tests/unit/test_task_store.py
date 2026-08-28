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
"""Unit tests for app.app_utils.task_store.

These use an in-memory fake Firestore client, so they run fully offline:
no network access, no real Firestore project, and no Gemini API calls.
"""

from app.app_utils import task_store


class _FakeSnapshot:
    def __init__(self, doc_id, data):
        self.id = doc_id
        self._data = data

    @property
    def exists(self):
        return self._data is not None

    def to_dict(self):
        return dict(self._data) if self._data is not None else None


class _FakeDocRef:
    def __init__(self, store, doc_id):
        self._store = store
        self._doc_id = doc_id

    def set(self, data):
        self._store[self._doc_id] = dict(data)

    def get(self):
        return _FakeSnapshot(self._doc_id, self._store.get(self._doc_id))

    def update(self, data):
        self._store[self._doc_id].update(data)


class _FakeCollection:
    def __init__(self):
        self._store = {}

    def document(self, doc_id):
        return _FakeDocRef(self._store, doc_id)

    def stream(self):
        return [_FakeSnapshot(doc_id, data) for doc_id, data in self._store.items()]


class _FakeClient:
    def __init__(self):
        self._collections = {}

    def collection(self, name):
        return self._collections.setdefault(name, _FakeCollection())


def test_create_assigns_sequential_ids(monkeypatch) -> None:
    fake_client = _FakeClient()
    monkeypatch.setattr(task_store, "_client", lambda: fake_client)

    first = task_store.create(title="Write report", priority="high", due_date="")
    second = task_store.create(title="Reply to email", priority="low", due_date="")

    assert first["id"] == "1"
    assert second["id"] == "2"
    assert first["status"] == "pending"


def test_list_all_returns_tasks_ordered_by_id(monkeypatch) -> None:
    fake_client = _FakeClient()
    monkeypatch.setattr(task_store, "_client", lambda: fake_client)

    task_store.create(title="First", priority="medium", due_date="")
    task_store.create(title="Second", priority="medium", due_date="")
    task_store.create(title="Third", priority="medium", due_date="")

    tasks = task_store.list_all()

    assert [t["id"] for t in tasks] == ["1", "2", "3"]
    assert [t["title"] for t in tasks] == ["First", "Second", "Third"]


def test_get_missing_task_returns_none(monkeypatch) -> None:
    fake_client = _FakeClient()
    monkeypatch.setattr(task_store, "_client", lambda: fake_client)

    assert task_store.get("999") is None


def test_update_status_persists(monkeypatch) -> None:
    fake_client = _FakeClient()
    monkeypatch.setattr(task_store, "_client", lambda: fake_client)

    task = task_store.create(title="Ship it", priority="high", due_date="today")
    task_store.update_status(task["id"], "in_progress")

    updated = task_store.get(task["id"])
    assert updated["status"] == "in_progress"
