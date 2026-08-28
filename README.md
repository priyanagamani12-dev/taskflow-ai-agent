# 🚀 TaskFlow AI

### An Autonomous AI Agent That Turns Messy Tasks Into Actionable Workflows

TaskFlow AI is an AI-powered task management assistant that goes beyond simply storing a list of tasks.

Instead of only asking:

> **"What do I have to do?"**

TaskFlow AI asks:

> **"What should I work on next, and how can an AI agent move it forward?"**

The agent understands tasks, evaluates priorities, selects the highest-impact task, plans the next action, executes available tools, updates task progress, and persists task state in **Google Cloud Firestore**.

---

## ✨ What TaskFlow AI Does

TaskFlow AI helps users move from:

**📝 Task List → 🧠 AI Reasoning → 🎯 Decision → ⚙️ Action → 🔄 Progress**

### Core Capabilities

- 🧠 **Understands tasks using Google Gemini**
- 🎯 **Evaluates and prioritizes tasks**
- 📌 **Selects the highest-impact task**
- 🧭 **Plans the next action**
- ⚙️ **Executes actions through available tools**
- 🔄 **Updates task progress and state**
- ☁️ **Persists task state in Google Cloud Firestore**
- 🤖 **Uses an agentic workflow instead of simple CRUD operations**
- 📊 **Provides a dashboard for tasks and progress**

---

## 💡 The Problem

Traditional task managers mainly answer:

> **"What tasks do I have?"**

But having a task list does not always answer the more important question:

> **"What should I work on next?"**

Users still need to decide:

- What matters most?
- Which task should be started first?
- What action should be taken next?
- How should progress be tracked?
- How can the current state be remembered?

This creates friction between **having tasks** and **actually moving work forward**.

---

## 🎯 The Solution

TaskFlow AI uses an autonomous AI agent to help make these decisions.

It combines:

**🧠 AI Reasoning + 🤖 Agentic Workflow + ⚙️ Tool Execution + ☁️ Persistent Cloud State**

The agent evaluates available tasks, identifies the highest-impact work, plans the next action, executes available actions, updates progress, and saves the updated state.

This turns a traditional task list into an **intelligent workflow assistant**.

---

## 🤖 Why TaskFlow Is Agentic

TaskFlow AI is not simply a chatbot layered on top of a task database.

The agent can:

1. Understand the user's request
2. Inspect the current task state
3. Evaluate task priority and urgency
4. Select the highest-impact task
5. Decide which available tool to use
6. Execute the selected action
7. Update the task state
8. Persist the updated state in Firestore

This creates an agentic action loop:

**User Request → Reason → Decide → Act → Update → Remember**

The goal is to move beyond simply telling the user what to do and instead allow the agent to **take actions through its available tools and maintain task state over time**.

---

## 🔄 How the Agent Works

TaskFlow AI follows an agentic workflow:

```text
┌─────────────────────┐
│   👤 User Request   │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   🧠 Understand     │
│      the Request    │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   📋 Inspect        │
│      Task State     │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   🎯 Evaluate &     │
│      Prioritize     │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   🧭 Plan Next      │
│      Action         │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   ⚙️ Execute Using  │
│       Agent Tools   │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│   🔄 Update Task    │
│       State         │
└──────────┬──────────┘
           ↓
┌─────────────────────┐
│ ☁️ Persist in       │
│     Firestore       │
└─────────────────────┘

The agent therefore moves from:

Understand → Prioritize → Plan → Execute → Update → Remember

🏗️ Architecture

                         👤 USER
                           │
                           ▼
                ┌────────────────────┐
                │  React + TypeScript │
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
                │     Google ADK     │
                │      AI Agent      │
                └───────┬─────┬──────┘
                        │     │
              ┌─────────┘     └─────────┐
              ▼                         ▼
      ┌───────────────┐         ┌────────────────┐
      │ Google Gemini │         │  Agent Tools   │
      │ AI Reasoning  │         │  & Actions     │
      └───────────────┘         └───────┬────────┘
                                        │
                                        ▼
                                ┌────────────────┐
                                │ Google Cloud   │
                                │   Firestore    │
                                │ Persistent State│
                                └────────────────┘

Architecture Flow
User
 ↓
React + TypeScript
 ↓
FastAPI Backend
 ↓
Google ADK Agent
 ├── Gemini reasoning
 └── Agent Tools
       ├── create_task
       ├── list_tasks
       ├── start_task
       ├── start_next_task
       ├── complete_task
       └── get_weather
              ↓
       Google Cloud Firestore


🛠️ Technology Stack

| Technology                    | Purpose                             |
| ----------------------------- | ----------------------------------- |
| 🧠 **Google Gemini**          | AI reasoning and task understanding |
| 🤖 **Google ADK**             | Agent development and orchestration |
| ⚛️ **React**                  | Web dashboard                       |
| 📘 **TypeScript**             | Frontend and application code       |
| ⚡ **Vite**                    | Frontend development and build      |
| 🐍 **Python**                 | AI agent and backend implementation |
| ⚡ **FastAPI**                 | Backend API                         |
| 🔥 **Google Cloud Firestore** | Persistent task state and progress  |
| ☁️ **Google Cloud Run**       | Cloud deployment                    |
| 🐳 **Docker**                 | Containerization                    |


☁️ Google Cloud Integration

TaskFlow AI uses Google Cloud to make the agent application persistent and deployable.

🔥 Google Cloud Firestore

Firestore stores task state and progress so information can survive beyond a single interaction.

☁️ Google Cloud Run

Cloud Run provides the cloud runtime used to deploy the backend application.

🧠 Google Gemini

Gemini provides the AI reasoning used to understand tasks, evaluate priorities, and support planning.

🤖 Google ADK

Google ADK is used for the agentic workflow and orchestration of the AI agent and its available tools.

🔄 End-to-End Flow
👤 User
   ↓
📝 Task Request
   ↓
🤖 Google ADK Agent
   ↓
🧠 Gemini Reasoning
   ↓
📋 Inspect Current Tasks
   ↓
🎯 Prioritize Task
   ↓
🧭 Plan Next Action
   ↓
⚙️ Execute Available Tool
   ↓
🔄 Update Task Status
   ↓
☁️ Persist State in Firestore
   ↓
📊 Updated TaskFlow Dashboard

The agent therefore moves from:

Understand → Prioritize → Plan → Execute → Update → Remember

🧰 Agent Tools

TaskFlow AI provides tools that allow the agent to interact with the task system.

list_tasks()

Retrieves the available tasks and their current state.

create_task()

Creates a new task based on the user's request.

start_task(task_id)

Starts a specific task and updates its state.

start_next_task()

Automatically selects and starts the next highest-priority task.

complete_task(task_id)

Marks a task as completed and updates its state.

get_weather(location)

Retrieves current weather information through the external weather API.

These tools allow the agent to move from:

Reasoning → Decision → Tool Execution → State Update

📁 Project Structure
taskflow-ai-agent/
│
├── 📂 src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── types.ts
│
├── 📂 taskflow-ai/
│   ├── 📂 app/
│   │   ├── agent.py
│   │   ├── fast_api_app.py
│   │   └── app_utils/
│   │
│   ├── 📂 tests/
│   └── pyproject.toml
│
├── 🐳 Dockerfile
├── 🔥 firestore.rules
├── ⚙️ firebase-blueprint.json
├── 🔧 .env.example
├── 📦 package.json
├── 🟦 server.ts
├── ⚡ vite.config.ts
├── 📘 tsconfig.json
└── 📖 README.md
🔐 Security

TaskFlow AI follows basic security practices for application configuration and credentials.

🔑 API keys and sensitive configuration are provided through environment variables.
🚫 Secrets are not stored in the repository.
🔥 Firestore security rules are included in the project.
📄 .env.example provides a configuration template without exposing secrets.

Never commit API keys or other sensitive credentials to GitHub.

🚀 Getting Started
Prerequisites

Make sure the following are available:
Node.js
Python
Google Cloud project
Gemini credentials
Firebase / Firestore configuration
1️⃣ Clone the Repository
git clone https://github.com/priyanagamani12-dev/taskflow-ai-agent.git
cd taskflow-ai-agent
2️⃣ Configure Environment Variables

Use the provided:

.env.example

as the configuration template.

Add the required credentials locally.

Never commit API keys or secrets to GitHub.

3️⃣ Install Dependencies

Install the required frontend and backend dependencies according to the project configuration.

4️⃣ Run the Application

Start the frontend and backend using the configured project commands.

🧪 Example Agent Scenario

Imagine a user has several tasks:

📌 Prepare project presentation
📌 Fix a small UI issue
📌 Complete an important project submission
📌 Review documentation

Instead of simply displaying the list, TaskFlow AI evaluates the available tasks and identifies the task with the highest impact.

The agent can then:

🎯 Select the priority
        ↓
🧭 Plan the next action
        ↓
⚙️ Execute an available tool
        ↓
🔄 Update task progress
        ↓
☁️ Save the state

This demonstrates how TaskFlow AI moves beyond a traditional task manager toward an agentic workflow assistant.

🌟 Why TaskFlow AI?

Traditional task managers mainly answer:

"What tasks do I have?"

TaskFlow AI focuses on a more proactive question:

"What should I work on next?"

By combining:

🧠 AI reasoning
🤖 Agentic decision-making
⚙️ Tool execution
🔄 Task state management
☁️ Persistent cloud storage

TaskFlow AI turns a simple task list into an intelligent workflow assistant.

🏆 Built for the All Things Agentic Hackathon

TaskFlow AI was built for the All Things Agentic Hackathon to demonstrate how an AI agent can move beyond simple conversational responses and interact with tools and persistent application state.

The project demonstrates:

Understand
    ↓
Prioritize
    ↓
Plan
    ↓
Execute
    ↓
Update
    ↓
Remember
Google Technologies Used
🧠 Google Gemini
🤖 Google ADK
🔥 Google Cloud Firestore
☁️ Google Cloud Run

Built with:

Google Gemini + Google ADK + Python + FastAPI + React + Google Cloud

👩‍💻 Author

Priyanka Maddela

Built for the All Things Agentic Hackathon.
