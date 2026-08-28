import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  Firestore as WebFirestore
} from 'firebase/firestore';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(cors());
app.use(express.json());

// ============================================================
// Types
// ============================================================
export interface Task {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  due_date: string;
  status: 'pending' | 'in_progress' | 'completed';
  created_at?: string;
}

// ============================================================
// Helper: Safe Async Execution with Timeout
// ============================================================
async function withTimeout<T>(promise: Promise<T>, timeoutMs: number = 3000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
}

// ============================================================
// Firebase Firestore Client Initialization
// ============================================================
const TASKS_COLLECTION = 'tasks';
let firestoreDb: WebFirestore | null = null;
let firestoreInitialized = false;

function getFirestoreDb(): WebFirestore | null {
  if (firestoreInitialized) return firestoreDb;
  firestoreInitialized = true;

  try {
    let firebaseConfig: Record<string, any> = {};

    // 1. Try loading from provisioned firebase-applet-config.json
    const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf-8');
      firebaseConfig = JSON.parse(raw);
    } else {
      firebaseConfig = {
        projectId: process.env.FIRESTORE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || 'taskflow-449ea',
        apiKey: process.env.FIREBASE_API_KEY || '',
        authDomain: `${process.env.FIRESTORE_PROJECT_ID || 'taskflow-449ea'}.firebaseapp.com`
      };
    }

    if (firebaseConfig.projectId) {
      const fbApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
      const databaseId = firebaseConfig.firestoreDatabaseId || process.env.FIRESTORE_DATABASE || '(default)';
      firestoreDb = getFirestore(fbApp, databaseId);
      console.log(`[TaskFlowAI] Connected to Firebase Firestore for project: ${firebaseConfig.projectId}, database: ${databaseId}`);
    }
  } catch (err) {
    console.warn('[TaskFlowAI] Firebase Firestore initialization error:', err);
    firestoreDb = null;
  }

  return firestoreDb;
}

// In-memory initial seed cache
const inMemoryTasks: Task[] = [
  {
    id: '1',
    title: 'Review production deployment pipeline',
    priority: 'high',
    due_date: 'today',
    status: 'pending',
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    title: 'Prepare quarterly sprint retrospective report',
    priority: 'medium',
    due_date: 'tomorrow',
    status: 'pending',
    created_at: new Date().toISOString()
  },
  {
    id: '3',
    title: 'Update API documentation and schema references',
    priority: 'low',
    due_date: 'next week',
    status: 'completed',
    created_at: new Date().toISOString()
  }
];

let nextIdCounter = 4;

async function getNextTaskId(): Promise<string> {
  const db = getFirestoreDb();
  if (db) {
    try {
      const colRef = collection(db, TASKS_COLLECTION);
      const snapshot = await withTimeout(getDocs(colRef), 2000);
      if (!snapshot.empty) {
        const existingIds = snapshot.docs
          .map(d => parseInt(d.id, 10))
          .filter(n => !isNaN(n));
        if (existingIds.length > 0) {
          return String(Math.max(...existingIds) + 1);
        }
      }
    } catch {
      // Fall through to memory calculation
    }
  }
  const maxId = inMemoryTasks.reduce((max, t) => {
    const num = parseInt(t.id, 10);
    return isNaN(num) ? max : Math.max(max, num);
  }, 0);
  return String(Math.max(maxId + 1, nextIdCounter++));
}

const taskStore = {
  async create(title: string, priority: string = 'medium', due_date: string = ''): Promise<Task> {
    const validPriority = (['low', 'medium', 'high'].includes(priority.toLowerCase())
      ? priority.toLowerCase()
      : 'medium') as Task['priority'];

    const id = await getNextTaskId();
    const newTask: Task = {
      id,
      title: title.trim(),
      priority: validPriority,
      due_date: due_date.trim(),
      status: 'pending',
      created_at: new Date().toISOString()
    };

    const db = getFirestoreDb();
    if (db) {
      try {
        const docRef = doc(db, TASKS_COLLECTION, id);
        await withTimeout(setDoc(docRef, newTask), 2500);
      } catch (e) {
        console.warn('[TaskFlowAI] Firestore task creation warning:', e);
      }
    }

    // Keep memory cache updated
    const existingIndex = inMemoryTasks.findIndex(t => t.id === id);
    if (existingIndex >= 0) {
      inMemoryTasks[existingIndex] = newTask;
    } else {
      inMemoryTasks.push(newTask);
    }
    return newTask;
  },

  async get(id: string): Promise<Task | null> {
    const strId = String(id).trim();
    const db = getFirestoreDb();
    if (db) {
      try {
        const docRef = doc(db, TASKS_COLLECTION, strId);
        const docSnap = await withTimeout(getDoc(docRef), 2000);
        if (docSnap.exists()) {
          return docSnap.data() as Task;
        }
      } catch {
        // Fall back to memory
      }
    }
    return inMemoryTasks.find(t => t.id === strId) || null;
  },

  async listAll(): Promise<Task[]> {
    const db = getFirestoreDb();
    if (db) {
      try {
        const colRef = collection(db, TASKS_COLLECTION);
        const snapshot = await withTimeout(getDocs(colRef), 2500);
        if (!snapshot.empty) {
          const tasks = snapshot.docs.map(d => d.data() as Task);
          for (const t of tasks) {
            const idx = inMemoryTasks.findIndex(m => m.id === t.id);
            if (idx >= 0) {
              inMemoryTasks[idx] = t;
            } else {
              inMemoryTasks.push(t);
            }
          }
          return tasks.sort((a, b) => parseInt(a.id, 10) - parseInt(b.id, 10));
        }
      } catch {
        // Fall back to memory
      }
    }
    return [...inMemoryTasks].sort((a, b) => parseInt(a.id, 10) - parseInt(b.id, 10));
  },

  async updateStatus(id: string, status: Task['status']): Promise<Task | null> {
    const strId = String(id).trim();
    const db = getFirestoreDb();
    if (db) {
      try {
        const docRef = doc(db, TASKS_COLLECTION, strId);
        await withTimeout(updateDoc(docRef, { status }), 2000);
      } catch {
        // Continue to update memory
      }
    }
    const task = inMemoryTasks.find(t => t.id === strId);
    if (task) {
      task.status = status;
      return task;
    }
    return null;
  },

  async delete(id: string): Promise<boolean> {
    const strId = String(id).trim();
    let found = false;
    const db = getFirestoreDb();
    if (db) {
      try {
        const docRef = doc(db, TASKS_COLLECTION, strId);
        const docSnap = await withTimeout(getDoc(docRef), 2000);
        if (docSnap.exists()) {
          await withTimeout(deleteDoc(docRef), 2000);
          found = true;
        }
      } catch {
        // Fall back to memory check
      }
    }
    const memIndex = inMemoryTasks.findIndex(t => t.id === strId);
    if (memIndex >= 0) {
      inMemoryTasks.splice(memIndex, 1);
      found = true;
    }
    return found;
  }
};

// ============================================================
// Agent Tools
// ============================================================
function toolGetWeather(query: string): string {
  const q = (query || '').toLowerCase();
  if (q.includes('sf') || q.includes('san francisco')) {
    return "It's 60 degrees and foggy.";
  }
  return "It's 90 degrees and sunny.";
}

function toolGetCurrentTime(query: string): string {
  const q = (query || '').toLowerCase();
  if (q.includes('sf') || q.includes('san francisco')) {
    const now = new Date();
    const sfTime = now.toLocaleString('en-US', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    return `The current time for query ${query} is ${sfTime} PDT`;
  }
  return `Sorry, I don't have timezone information for query: ${query}.`;
}

async function toolCreateTask(title: string, priority: string = 'medium', due_date: string = '') {
  let validPriority = 'medium';
  if (['low', 'medium', 'high'].includes((priority || '').toLowerCase())) {
    validPriority = priority.toLowerCase();
  }
  const task = await taskStore.create(title, validPriority, due_date);
  return {
    message: `Task created successfully. Task ID: ${task.id}. Title: ${task.title}. Priority: ${task.priority}. Due date: ${task.due_date || 'not specified'}.`,
    task
  };
}

async function toolListTasks(status: string = 'pending') {
  const s = (status || 'pending').toLowerCase();
  const all = await taskStore.listAll();
  let matching: Task[] = [];
  if (s === 'all') {
    matching = all;
  } else if (['pending', 'in_progress', 'completed'].includes(s)) {
    matching = all.filter(t => t.status === s);
  } else {
    matching = all.filter(t => t.status === 'pending');
  }

  if (matching.length === 0) {
    return { message: `No ${s} tasks found.`, tasks: [] };
  }

  const lines = matching.map(
    t => `ID: ${t.id} | Title: ${t.title} | Priority: ${t.priority} | Due: ${t.due_date || 'not specified'} | Status: ${t.status}`
  );
  return { message: lines.join('\n'), tasks: matching };
}

async function toolCompleteTask(taskId: string) {
  const strId = String(taskId || '').trim();
  const task = await taskStore.get(strId);
  if (!task) {
    return { message: `Task with ID ${strId} was not found.`, success: false };
  }
  if (task.status === 'completed') {
    return { message: `Task ${strId} is already completed.`, success: true, task };
  }
  const updated = await taskStore.updateStatus(strId, 'completed');
  return {
    message: `Task ${strId} completed successfully: ${task.title}`,
    success: true,
    task: updated || { ...task, status: 'completed' as const }
  };
}

async function toolStartTask(taskId: string) {
  const strId = String(taskId || '').trim();
  const task = await taskStore.get(strId);
  if (!task) {
    return { message: `Task with ID ${strId} was not found.`, success: false };
  }
  if (task.status === 'completed') {
    return { message: `Task ${strId} is already completed.`, success: false, task };
  }
  if (task.status === 'in_progress') {
    return { message: `Task ${strId} is already in progress.`, success: true, task };
  }
  const updated = await taskStore.updateStatus(strId, 'in_progress');
  return {
    message: `Task ${strId} is now in progress: ${task.title}`,
    success: true,
    task: updated || { ...task, status: 'in_progress' as const }
  };
}

function calculatePriorityScore(t: Task): number {
  switch (t.priority) {
    case 'high': return 3;
    case 'medium': return 2;
    case 'low': return 1;
    default: return 2;
  }
}

function calculateDueDateScore(t: Task): number {
  const due = (t.due_date || '').toLowerCase();
  if (!due) return 0;
  if (due.includes('today') || due.includes('tomorrow') || due.includes('1 day')) return 3;
  if (due.includes('two days') || due.includes('2 days') || due.includes('three days') || due.includes('3 days')) return 2;
  if (due.includes('next week')) return 1;
  return 0;
}

function analyzePrioritizedTasks(pendingTasks: Task[]): {
  recommendedTask: Task | null;
  priorityScore: number;
  dueDateScore: number;
  explanation: string;
} {
  if (!pendingTasks || pendingTasks.length === 0) {
    return {
      recommendedTask: null,
      priorityScore: 0,
      dueDateScore: 0,
      explanation: 'There are currently no pending tasks in your queue.'
    };
  }

  const ranked = [...pendingTasks].sort((a, b) => {
    const pA = calculatePriorityScore(a);
    const pB = calculatePriorityScore(b);
    if (pB !== pA) return pB - pA;
    const dA = calculateDueDateScore(a);
    const dB = calculateDueDateScore(b);
    if (dB !== dA) return dB - dA;
    return parseInt(a.id, 10) - parseInt(b.id, 10);
  });

  const selected = ranked[0];
  const pScore = calculatePriorityScore(selected);
  const dScore = calculateDueDateScore(selected);

  const priorityLabel = selected.priority.toUpperCase();
  const dueLabel = selected.due_date ? selected.due_date : 'not specified';

  let analysisDetails = `Task #${selected.id} ("${selected.title}") has the highest priority (${priorityLabel})`;
  if (selected.due_date) {
    analysisDetails += ` and the most urgent deadline ("${dueLabel}")`;
  }
  analysisDetails += ` among your ${pendingTasks.length} pending task(s).`;

  if (ranked.length > 1) {
    const otherSummaries = ranked
      .slice(1)
      .map(t => `#${t.id} "${t.title}" (${t.priority} priority, due: ${t.due_date || 'not specified'})`)
      .join('; ');
    analysisDetails += ` Other pending tasks (${otherSummaries}) have lower priority ratings or later deadlines.`;
  }

  const explanation = `Based on your task priority and due-date urgency, you should work on **Task #${selected.id}: "${selected.title}"** next.\n\n**Why:**\n- **Priority:** ${priorityLabel}\n- **Due Date:** ${dueLabel}\n- **Reasoning:** ${analysisDetails}`;

  return {
    recommendedTask: selected,
    priorityScore: pScore,
    dueDateScore: dScore,
    explanation
  };
}

async function toolStartNextTask() {
  const all = await taskStore.listAll();
  const pendingTasks = all.filter(t => t.status === 'pending');
  if (pendingTasks.length === 0) {
    return { message: 'There are no pending tasks to start.', selected_task: null };
  }

  const analysis = analyzePrioritizedTasks(pendingTasks);
  const selected = analysis.recommendedTask || pendingTasks[0];

  await taskStore.updateStatus(selected.id, 'in_progress');
  selected.status = 'in_progress';

  return {
    message: `I automatically selected and started task ${selected.id}: ${selected.title}. Priority: ${selected.priority}. Due: ${selected.due_date || 'not specified'}. This task was selected because it has the highest combination of priority and due-date urgency.`,
    selected_task: selected
  };
}

// ============================================================
// Gemini Function Declarations & Config
// ============================================================
const functionDeclarations = [
  {
    name: 'create_task',
    description: 'Creates a new task with a title, priority (low, medium, high), and optional due date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'The task title or description.' },
        priority: { type: Type.STRING, description: 'Task priority: low, medium, or high.' },
        due_date: { type: Type.STRING, description: 'Optional due date, such as "today", "tomorrow", or "2026-08-30".' }
      },
      required: ['title']
    }
  },
  {
    name: 'list_tasks',
    description: 'Lists tasks filtered by status: pending, in_progress, completed, or all.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING, description: 'Filter by pending, in_progress, completed, or all.' }
      }
    }
  },
  {
    name: 'complete_task',
    description: 'Marks a task as completed given its task ID.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        task_id: { type: Type.STRING, description: 'The numeric ID of the task to complete.' }
      },
      required: ['task_id']
    }
  },
  {
    name: 'start_task',
    description: 'Starts a specific pending task given its task ID.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        task_id: { type: Type.STRING, description: 'The numeric ID of the task to start.' }
      },
      required: ['task_id']
    }
  },
  {
    name: 'start_next_task',
    description: 'Automatically chooses the most important pending task considering priority and due-date urgency, and marks it as in_progress.',
    parameters: {
      type: Type.OBJECT,
      properties: {}
    }
  },
  {
    name: 'get_weather',
    description: 'Gets simulated weather information for a location.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'The location to get weather for (e.g. San Francisco).' }
      },
      required: ['query']
    }
  },
  {
    name: 'get_current_time',
    description: 'Gets current time for a city or timezone.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'City or timezone query (e.g. San Francisco).' }
      },
      required: ['query']
    }
  }
];

const AGENT_SYSTEM_INSTRUCTION = `You are TaskFlowAI, an intelligent task-management assistant.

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

TASK PRIORITIZATION AND RECOMMENDATIONS:
- When the user asks which task they should work on next, what to prioritize, or asks for a recommendation with reasoning (e.g., "Which task should I work on next, and why?", "What should I work on next?", "What task should I prioritize?"):
  1. Use list_tasks with "pending" to retrieve the current pending tasks.
  2. Analyze the retrieved tasks by comparing their priority (high > medium > low) and due-date urgency (e.g., today > tomorrow > next week).
  3. Formulate a clear recommendation naming the task, its ID, priority, and due date, with a detailed explanation of why it is the most critical task to focus on next.
  4. Do NOT call start_next_task or change the task's status unless the user explicitly requested to start the task.

AUTONOMOUS TASK EXECUTION:
- When the user explicitly instructs you to START or EXECUTE the next task (e.g., "start my next task", "start next task", "start the next task", "choose and start the next task", "autonomously start my next task"):
  - Use start_next_task to automatically pick and mark the most urgent task as in_progress.
  - Let the start_next_task tool make the selection and perform the state transition.

IMPORTANT:
- Do not claim a task was created, listed, started, or completed unless the corresponding tool successfully performed the operation.
- Be concise, accurate, and helpful.`;

async function executeTool(name: string, args: Record<string, any>): Promise<{ result: string; meta?: any }> {
  switch (name) {
    case 'create_task': {
      const title = args.title || args.name || 'New Task';
      const priority = args.priority || 'medium';
      const dueDate = args.due_date || args.dueDate || '';
      const res = await toolCreateTask(title, priority, dueDate);
      return { result: res.message, meta: res.task };
    }
    case 'list_tasks': {
      const status = args.status || 'pending';
      const res = await toolListTasks(status);
      return { result: res.message, meta: res.tasks };
    }
    case 'complete_task': {
      const taskId = String(args.task_id ?? args.id ?? '').trim();
      const res = await toolCompleteTask(taskId);
      return { result: res.message, meta: res.task };
    }
    case 'start_task': {
      const taskId = String(args.task_id ?? args.id ?? '').trim();
      const res = await toolStartTask(taskId);
      return { result: res.message, meta: res.task };
    }
    case 'start_next_task': {
      const res = await toolStartNextTask();
      return { result: res.message, meta: res.selected_task };
    }
    case 'get_weather': {
      const query = args.query || args.location || args.city || '';
      return { result: toolGetWeather(query) };
    }
    case 'get_current_time': {
      const query = args.query || args.location || args.city || '';
      return { result: toolGetCurrentTime(query) };
    }
    default:
      return { result: `Unknown tool: ${name}` };
  }
}

async function fallbackAgentProcess(message: string): Promise<{ reply: string; toolExecutions: any[] }> {
  const msg = message.toLowerCase().trim();
  const toolExecutions: any[] = [];

  // 1. Explicit start next task command (Action / State Mutation)
  const isStartNextCommand =
    /\b(start\s+(my\s+|the\s+)?next\s+task|start\s+next|run\s+next\s+task|begin\s+next\s+task|execute\s+next\s+task|autonomously\s+start)\b/i.test(msg) ||
    (msg.startsWith('start') && msg.includes('next') && !msg.includes('which') && !msg.includes('why') && !msg.includes('what'));

  if (isStartNextCommand) {
    const res = await toolStartNextTask();
    toolExecutions.push({ tool: 'start_next_task', args: {}, result: res.message });
    return { reply: res.message, toolExecutions };
  }

  // 2. Prioritization and recommendation query (e.g. "Which task should I work on next, and why?", "What should I work on next?")
  const isPrioritizationQuery =
    /\b(which\s+task|what\s+task|what\s+should\s+i|which\s+one\s+should\s+i|recommend\s+(a\s+)?task|prioritize\s+task|what\s+to\s+work\s+on|work\s+on\s+next|do\s+next|focus\s+on\s+next|highest\s+priority\s+task)\b/i.test(msg) ||
    ((msg.includes('which') || msg.includes('what') || msg.includes('recommend') || msg.includes('suggest') || msg.includes('priorit')) &&
      (msg.includes('next') || msg.includes('work on') || msg.includes('priority') || msg.includes('due') || msg.includes('why')));

  if (isPrioritizationQuery) {
    const listRes = await toolListTasks('pending');
    toolExecutions.push({ tool: 'list_tasks', args: { status: 'pending' }, result: listRes.message });

    const analysis = analyzePrioritizedTasks(listRes.tasks);
    return {
      reply: analysis.explanation,
      toolExecutions
    };
  }

  // 3. Task Creation
  if (msg.startsWith('create task') || msg.startsWith('add task') || msg.includes('create a task') || msg.includes('add a task')) {
    let title = message.replace(/create\s+(a\s+)?task\s*(to|for|:)?/i, '').replace(/add\s+(a\s+)?task\s*(to|for|:)?/i, '').trim();
    let priority = 'medium';
    let dueDate = '';
    if (msg.includes('high priority') || msg.includes('urgent')) priority = 'high';
    else if (msg.includes('low priority')) priority = 'low';
    if (msg.includes('today')) dueDate = 'today';
    else if (msg.includes('tomorrow')) dueDate = 'tomorrow';
    else if (msg.includes('next week')) dueDate = 'next week';
    if (!title) title = 'New task created via TaskFlowAI';

    const res = await toolCreateTask(title, priority, dueDate);
    toolExecutions.push({ tool: 'create_task', args: { title, priority, due_date: dueDate }, result: res.message });
    return {
      reply: `I've created your task: "${title}". ${res.message}`,
      toolExecutions
    };
  }

  // 4. Start specific task by ID
  if (msg.startsWith('start task') || msg.includes('start task #') || (msg.includes('start') && /\b\d+\b/.test(msg))) {
    const idMatch = msg.match(/\b\d+\b/);
    if (idMatch) {
      const res = await toolStartTask(idMatch[0]);
      toolExecutions.push({ tool: 'start_task', args: { task_id: idMatch[0] }, result: res.message });
      return { reply: res.message, toolExecutions };
    }
  }

  // 5. Task Listing
  if (msg.includes('list') || msg.includes('show') || msg.includes('tasks') || msg.includes('queue') || msg.includes('pending')) {
    let status = 'all';
    if (msg.includes('pending')) status = 'pending';
    else if (msg.includes('in progress') || msg.includes('active')) status = 'in_progress';
    else if (msg.includes('completed') || msg.includes('done')) status = 'completed';
    const res = await toolListTasks(status);
    toolExecutions.push({ tool: 'list_tasks', args: { status }, result: res.message });
    return {
      reply: `Here are the ${status} tasks:\n\n${res.message}`,
      toolExecutions
    };
  }

  // 6. Complete task
  if (msg.includes('complete task') || msg.includes('finish task') || msg.includes('done with task') || msg.includes('mark complete')) {
    const idMatch = msg.match(/\b\d+\b/);
    if (idMatch) {
      const res = await toolCompleteTask(idMatch[0]);
      toolExecutions.push({ tool: 'complete_task', args: { task_id: idMatch[0] }, result: res.message });
      return { reply: res.message, toolExecutions };
    }
  }

  // 7. Weather
  if (msg.includes('weather')) {
    const res = toolGetWeather(message);
    toolExecutions.push({ tool: 'get_weather', args: { query: message }, result: res });
    return { reply: res, toolExecutions };
  }

  // 8. Time
  if (msg.includes('time')) {
    const res = toolGetCurrentTime(message);
    toolExecutions.push({ tool: 'get_current_time', args: { query: message }, result: res });
    return { reply: res, toolExecutions };
  }

  return {
    reply: "Hello! I am TaskFlowAI. You can ask me questions like 'Which task should I work on next, and why?', ask me to list pending tasks, create new tasks, or say 'start my next task' for autonomous execution.",
    toolExecutions
  };
}

// ============================================================
// API Endpoints
// ============================================================
app.get('/api/health', async (req, res) => {
  const all = await taskStore.listAll();
  res.json({
    status: 'ok',
    version: '1.4.1',
    agent: 'TaskFlowAI',
    model: 'gemini-3.6-flash',
    firestore: !!getFirestoreDb(),
    tasks_count: all.length
  });
});

app.get('/api/health/firestore', async (req, res) => {
  const db = getFirestoreDb();
  if (!db) {
    return res.status(500).json({
      status: 'error',
      details: 'Firestore client is not initialized.'
    });
  }

  const testId = `health-check-${Date.now()}`;
  const testData: Task = {
    id: testId,
    title: 'Verification task for live Firestore persistence',
    priority: 'high',
    due_date: 'today',
    status: 'pending',
    created_at: new Date().toISOString()
  };

  try {
    const docRef = doc(db, TASKS_COLLECTION, testId);

    // 1. Live Write
    await setDoc(docRef, testData);

    // 2. Live Read
    const docSnap = await getDoc(docRef);
    const readData = docSnap.exists() ? (docSnap.data() as Task) : null;

    // 3. Live Update
    await updateDoc(docRef, { status: 'completed' });
    const updatedSnap = await getDoc(docRef);
    const updatedData = updatedSnap.exists() ? (updatedSnap.data() as Task) : null;

    // 4. Live Delete
    await deleteDoc(docRef);
    const deletedSnap = await getDoc(docRef);

    res.json({
      status: 'ok',
      projectId: 'taskflow-449ea',
      writeSuccess: true,
      readSuccess: !!readData && readData.id === testId,
      updateSuccess: !!updatedData && updatedData.status === 'completed',
      deleteSuccess: !deletedSnap.exists(),
      details: 'All live CRUD operations verified against Firebase project taskflow-449ea.'
    });
  } catch (error: any) {
    res.status(500).json({
      status: 'error',
      errorCode: error?.code,
      errorMessage: error?.message || String(error),
      details: 'Failed to execute direct Firestore operation.'
    });
  }
});

app.get('/api/tasks', async (req, res) => {
  const status = req.query.status as string;
  const all = await taskStore.listAll();
  if (status && status !== 'all') {
    return res.json(all.filter(t => t.status === status));
  }
  res.json(all);
});

app.post('/api/tasks', async (req, res) => {
  const { title, priority, due_date } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  const task = await taskStore.create(title, priority, due_date);
  res.status(201).json(task);
});

app.get('/api/tasks/:id', async (req, res) => {
  const task = await taskStore.get(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(task);
});

app.post('/api/tasks/:id/start', async (req, res) => {
  const result = await toolStartTask(req.params.id);
  if (!result.success && !result.task) {
    return res.status(404).json(result);
  }
  res.json(result);
});

app.post('/api/tasks/:id/complete', async (req, res) => {
  const result = await toolCompleteTask(req.params.id);
  if (!result.success && !result.task) {
    return res.status(404).json(result);
  }
  res.json(result);
});

app.delete('/api/tasks/:id', async (req, res) => {
  const success = await taskStore.delete(req.params.id);
  if (!success) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json({ message: `Task ${req.params.id} deleted` });
});

app.post('/api/tasks/start-next', async (req, res) => {
  const result = await toolStartNextTask();
  res.json(result);
});

app.post('/api/agent/chat', async (req, res) => {
  const { message, history } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const fallbackRes = await fallbackAgentProcess(message);
    return res.json(fallbackRes);
  }

  try {
    const ai = new GoogleGenAI({ apiKey, vertexai: false });
    const contents: any[] = [];

    if (Array.isArray(history)) {
      const userIdx = history.findIndex(h => h.sender === 'user');
      const validHistory = userIdx >= 0 ? history.slice(userIdx) : [];

      for (const h of validHistory.slice(-6)) {
        if (h.sender === 'user') {
          contents.push({ role: 'user', parts: [{ text: h.text }] });
        } else if (h.sender === 'agent') {
          contents.push({ role: 'model', parts: [{ text: h.text }] });
        }
      }
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents,
      config: {
        systemInstruction: AGENT_SYSTEM_INSTRUCTION,
        tools: [{ functionDeclarations: functionDeclarations as any }],
        temperature: 0.2
      }
    });

    const toolExecutions: any[] = [];
    const functionCalls = response.functionCalls;

    if (functionCalls && functionCalls.length > 0) {
      const toolResponses: any[] = [];
      for (const call of functionCalls) {
        const execution = await executeTool(call.name, (call.args || {}) as Record<string, any>);
        toolExecutions.push({
          tool: call.name,
          args: call.args || {},
          result: execution.result
        });
        toolResponses.push({
          name: call.name,
          response: { result: execution.result }
        });
      }

      const secondTurnContents = [
        ...contents,
        {
          role: 'model',
          parts: functionCalls.map(fc => ({
            functionCall: { name: fc.name, args: fc.args }
          }))
        },
        {
          role: 'user',
          parts: toolResponses.map(tr => ({
            functionResponse: {
              name: tr.name,
              response: tr.response
            }
          }))
        }
      ];

      const secondResponse = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: secondTurnContents,
        config: {
          systemInstruction: AGENT_SYSTEM_INSTRUCTION
        }
      });

      const replyText = secondResponse.text || toolExecutions.map(t => t.result).join('\n');
      return res.json({
        reply: replyText,
        toolExecutions
      });
    }

    return res.json({
      reply: response.text || "I've processed your request.",
      toolExecutions
    });
  } catch (error) {
    console.error('Gemini Agent processing error, falling back to local reasoning:', error);
    const fallbackRes = await fallbackAgentProcess(message);
    return res.json(fallbackRes);
  }
});

// A2A Agent Card endpoints
const agentCardData = {
  name: 'taskflow-ai',
  description: 'Intelligent task-management assistant powered by Gemini and Cloud Firestore',
  version: '1.4.1',
  capabilities: [
    'tasks.create',
    'tasks.list',
    'tasks.start',
    'tasks.complete',
    'tasks.start_next',
    'weather',
    'time'
  ],
  skills: [
    'tasks.create',
    'tasks.list',
    'tasks.start',
    'tasks.complete',
    'tasks.start_next',
    'weather',
    'time'
  ],
  supportedInterfaces: ['a2a/v1'],
  endpoints: {
    chat: '/api/agent/chat',
    tasks: '/api/tasks',
    start_next: '/api/tasks/start-next'
  }
};

app.get(['/.well-known/agent-card.json', '/a2a/app/.well-known/agent-card.json', '/a2a/taskflow-ai/.well-known/agent-card.json'], (req, res) => {
  res.json(agentCardData);
});

app.get('/a2a/taskflow-ai', (req, res) => {
  res.json(agentCardData);
});

// Serve frontend static assets from dist
const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  const indexPath = path.join(distPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send(`<!DOCTYPE html><html><head><title>TaskFlow AI</title></head><body style="font-family: sans-serif; padding: 2rem;"><h1>TaskFlow AI</h1><p>Initializing application...</p></body></html>`);
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TaskFlowAI Server running at http://0.0.0.0:${PORT}`);
});
