# 🚀 TaskFlow AI

### An Autonomous AI Agent that turns messy tasks into completed workflows.

TaskFlow AI is an AI-powered task management assistant that does more than simply store a list of tasks.

Instead of asking:

> **"What do I have to do?"**

TaskFlow AI asks:

> **"What should I do next, and how can an AI agent help move it forward?"**

The agent understands the user's tasks, evaluates priorities, selects the highest-impact task, plans the next action, executes available tools, and keeps the task state updated in persistent cloud storage.

---

## ✨ What TaskFlow AI Does

TaskFlow AI helps users move from **task lists → intelligent action**.

### Core capabilities

- 🧠 **Understands tasks** using Gemini
- 🎯 **Prioritizes the highest-impact task**
- 📝 **Plans the next action**
- ⚙️ **Executes actions through available tools**
- 🔄 **Updates task progress automatically**
- ☁️ **Persists task state in Google Cloud Firestore**
- 🤖 **Uses an agentic workflow instead of simple CRUD operations**
- 📊 **Provides a clear dashboard for tasks and progress**

---

## 🧠 How the Agent Works

TaskFlow AI follows an agentic workflow:

```text
┌─────────────────────┐
│    User Request     │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Understand the Task │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Evaluate Tasks      │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Prioritize Highest  │
│ Impact Task         │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Plan Next Action    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Execute Using Tools │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Update Task State   │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Persist in Firestore│
└─────────────────────┘
