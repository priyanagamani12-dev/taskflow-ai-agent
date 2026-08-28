# 🚀 TaskFlow AI

### An Autonomous AI Agent That Turns Messy Tasks Into Completed Workflows

TaskFlow AI is an AI-powered task management assistant that goes beyond storing a list of tasks.

Instead of simply asking:

> **"What do I have to do?"**

TaskFlow AI asks:

> **"What should I do next, and how can an AI agent move it forward?"**

The agent understands tasks, evaluates priorities, selects the highest-impact task, plans the next action, executes available tools, updates task progress, and persists state in Google Cloud Firestore.

---

## ✨ What TaskFlow AI Does

TaskFlow AI helps users move from:

**Task List → AI Reasoning → Action → Progress**

### Core capabilities

- 🧠 **Understands tasks using Google Gemini**
- 🎯 **Evaluates and prioritizes tasks**
- 📋 **Selects the highest-impact task**
- 🧭 **Plans the next action**
- ⚙️ **Executes actions through available tools**
- 🔄 **Updates task progress**
- ☁️ **Persists task state in Google Cloud Firestore**
- 🤖 **Uses an agentic workflow instead of simple CRUD operations**
- 📊 **Provides a clear dashboard for tasks and progress**

---

## 💡 The Problem

Traditional task managers mainly tell users:

> "Here are your tasks."

But having a task list does not always answer the most important question:

> **"What should I work on next?"**

TaskFlow AI addresses this by using an AI agent to reason about the available tasks and determine the next useful action.

---

## 🎯 The Solution

TaskFlow AI combines:

**AI Reasoning + Agentic Execution + Persistent Cloud State**

The result is a task management experience where the AI does more than display information — it helps move work forward.

---

## 🤖 How the Agent Works

TaskFlow AI follows an agentic workflow:

```text
┌─────────────────────┐
│     User Request    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│  Understand Task    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   Evaluate Tasks    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Prioritize Highest  │
│    Impact Task      │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   Plan Next Action  │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Execute Using Tools │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│  Update Task State  │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ Persist in Firestore│
└─────────────────────┘

This allows the application to maintain progress instead of treating every interaction as completely new.

🏗️ Architecture

                         👤 USER
                           │
                           ▼
                ┌────────────────────┐
                │ React + TypeScript  │
                │     Dashboard       │
                └──────────┬─────────┘
                           │
                           ▼
                ┌────────────────────┐
                │      FastAPI       │
                │    Backend API     │
                └──────────┬─────────┘
                           │
                           ▼
                ┌────────────────────┐
                │    Google ADK      │
                │     AI Agent       │
                └───────┬─────┬──────┘
                        │     │
              ┌─────────┘     └─────────┐
              ▼                         ▼
      ┌───────────────┐         ┌───────────────┐
      │ Google Gemini │         │ Agent Tools   │
      │ AI Reasoning  │         │   & Actions   │
      └───────────────┘         └───────────────┘
                        │
                        ▼
                ┌────────────────────┐
                │ Google Cloud        │
                │    Firestore        │
                │ Persistent State    │
                └──────────┬─────────┘
                           │
                           ▼
                ┌────────────────────┐
                │   Google Cloud     │
                │      Run           │
                └────────────────────┘



## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| 🧠 Google Gemini | AI reasoning and task understanding |
| 🤖 Google ADK | Agent framework and orchestration |
| 🐍 Python | AI agent and backend implementation |
| ⚡ FastAPI | Backend API |
| ☁️ Google Cloud Firestore | Persistent task state |
| 🚀 Google Cloud Run | Cloud deployment |

---

## ☁️ Google Cloud Integration

TaskFlow AI uses Google Cloud to make the agent application persistent and deployable.

- **Firestore** stores task state and progress so information survives beyond a single interaction.
- **Cloud Run** provides the cloud runtime for the backend.
- **Google Gemini** provides the AI reasoning used by the agent.
- **Google ADK** manages the agentic workflow and tool execution.

---

## 🔄 End-to-End Flow


👤 User
   ↓
📝 Task Request
   ↓
🤖 Google ADK Agent
   ↓
🧠 Gemini Reasoning
   ↓
🎯 Prioritize Task
   ↓
📋 Plan Next Action
   ↓
⚙️ Execute Action
   ↓
🔄 Update Task Status
   ↓
☁️ Firestore


The agent therefore moves from understanding a task → deciding what matters most → taking action → saving the updated state.

🔐 Security

API keys and sensitive configuration are provided through environment variables.
Secrets are not stored in the repository.
Firestore security rules are included in the project.
.env.example provides a configuration template without exposing secrets.

🚀 Getting Started
Prerequisites
Node.js
Python
Google Cloud project
Gemini credentials
Firebase/Firestore configuration
1. Clone the repository
git clone https://github.com/priyanagamani12-dev/taskflow-ai-agent.git
cd taskflow-ai-agent
2. Configure environment variables

Use the provided .env.example file as the configuration template.

Add your required credentials locally.

Never commit API keys or secrets to GitHub.

3. Install dependencies

Install the project dependencies according to the included configuration files.

4. Run the application

Start the frontend and backend using the configured project commands.

💡 Why TaskFlow AI?

Traditional task managers mainly answer:

"What tasks do I have?"

TaskFlow AI focuses on a more proactive question:

"What should I do next?"

By combining AI reasoning, agentic execution, and persistent cloud state, TaskFlow AI turns a simple task list into an intelligent workflow assistant.

🏆 Built For

All Things Agentic Hackathon

Built with Google AI and Google Cloud technologies to demonstrate an autonomous agent that can understand tasks, prioritize work, execute actions, and remember progress.

👩‍💻 Author

Priyanka Maddela

Built for the All Things Agentic Hackathon.


