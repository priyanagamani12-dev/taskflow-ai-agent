# ⚡ TaskFlow AI

### An Autonomous AI Agent That Turns Tasks Into Action

TaskFlow AI is an autonomous AI task-management agent that helps users decide what matters most and move tasks forward.

Instead of simply storing a list of tasks, TaskFlow AI uses an AI agent to:

**Understand → Prioritize → Plan → Execute → Remember**

> **Don't just tell me what I need to do. Help me move the work forward.**

---

## 🎯 The Problem

When people have many tasks, the difficult part isn't always creating the task.

The difficult questions are:

- What should I work on first?
- Which task has the highest impact?
- What should I do next?
- What have I already completed?
- Can I continue where I stopped?

Traditional task managers mainly help users record and track work.

TaskFlow AI explores a different approach: **let an AI agent help manage and execute the work.**

---

## 💡 The Solution

TaskFlow AI turns a task list into an intelligent workflow.

User
  ↓
Describe / Create Tasks
  ↓
AI Agent
  ↓
Understand
  ↓
Prioritize
  ↓
Plan
  ↓
Execute
  ↓
Update Task
  ↓
Persist State in Firestore


The agent is part of the execution workflow instead of simply generating a text response.

✨ Key Features
🧠 Intelligent Prioritization

The agent evaluates available tasks and identifies the highest-impact task that should be handled first.

🤖 Autonomous Execution

TaskFlow AI goes beyond recommending a task. The agent can use available tools and actions to execute the workflow.

🔄 Multi-Step Workflows

Tasks can be handled as a sequence of actions rather than a single AI response.

💾 Persistent Task State

Task progress is stored in Google Cloud Firestore, allowing state to survive beyond a single interaction.

📊 Task Dashboard

Users can view tasks, priorities, due dates, progress, and execution status in one place.

🧠 How the AI Agent Works

User Request
     ↓
Understand the Task
     ↓
Evaluate Available Tasks
     ↓
Prioritize Highest-Impact Task
     ↓
Plan the Next Action
     ↓
Execute Through Agent Tools
     ↓
Update Task State
     ↓
Persist in Firestore

This allows TaskFlow AI to maintain progress instead of treating every interaction as completely new.

☁️ Technology Stack
Technology	Purpose
Gemini	AI reasoning and task intelligence
Google ADK	AI agent development
Python	Agent/backend
FastAPI	Backend API
React + TypeScript	Web application
Cloud Firestore	Persistent task state
Cloud Run	Backend deployment
Docker	Containerization

🏗️ Architecture

TaskFlow AI connects the user interface, backend API, AI agent, Gemini, agent tools, and persistent Firestore storage.

The detailed architecture is available in:

ARCHITECTURE.md

🌐 Try TaskFlow AI

🚀 Live Application

https://remix-taskflow-ai-3264.ai.studio

💻 Source Code

https://github.com/priyanagamani12-dev/taskflow-ai-agent

🎥 Demo Video

https://vimeo.com/1222006136

🛠️ Run Locally
1. Clone the repository
git clone https://github.com/priyanagamani12-dev/taskflow-ai-agent.git
cd taskflow-ai-agent
2. Configure environment variables

Use the provided:

.env.example

Add the required configuration values locally.

Never commit API keys or secrets to GitHub.

3. Install dependencies

Install the required frontend and backend dependencies according to the project configuration.

4. Run the application

Start the frontend and backend using the project's configured commands.

📁 Project Structure
taskflow-ai-agent/
│
├── src/                    # React + TypeScript frontend
│
├── taskflow-ai/            # AI agent backend
│   ├── app/
│   ├── tests/
│   ├── ARCHITECTURE.md
│   └── ...
│
├── Dockerfile
├── firestore.rules
├── .env.example
├── package.json
├── server.ts
└── README.md

🔐 Security
API keys and secrets are provided through environment variables.
Secrets should never be committed to GitHub.
Firestore security rules are included in the project.
.env.example provides a safe configuration template.

🏆 Why TaskFlow AI?

Most task managers answer:

"What do I have to do?"

TaskFlow AI explores a more proactive question:

"What should I do next, and can an AI agent help move it forward?"

By combining AI reasoning, agentic execution, and persistent cloud state, TaskFlow AI turns a traditional task list into an intelligent workflow assistant.

🏁 Built For

All Things Agentic Hackathon

Built using:

Google Gemini • Google ADK • Google Cloud
