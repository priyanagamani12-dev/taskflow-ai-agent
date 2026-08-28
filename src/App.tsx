import React, { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Sparkles,
  Send,
  Plus,
  Play,
  Trash2,
  Bot,
  Database,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Zap,
  Activity,
  Layers
} from 'lucide-react';
import { Task, ChatMessage, SystemHealth } from './types';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<SystemHealth | null>(null);

  // New task form state
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newDueDate, setNewDueDate] = useState('today');
  const [creating, setCreating] = useState(false);

  // Autonomous action state
  const [startingNext, setStartingNext] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: 'Hello! I am TaskFlow AI powered by Gemini 3.6 Flash. I can help manage your workflow, prioritize tasks based on urgency and priority scoring, retrieve live time/weather, or autonomously start your next highest-impact task. How can I assist you?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [userInput, setUserInput] = useState('');
  const [agentThinking, setAgentThinking] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Firestore diagnostics state
  const [diagnosticsRunning, setDiagnosticsRunning] = useState(false);
  const [diagnosticsResult, setDiagnosticsResult] = useState<any>(null);
  const [showDiagnosticsModal, setShowDiagnosticsModal] = useState(false);

  useEffect(() => {
    fetchTasks();
    fetchHealth();
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, agentThinking]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/tasks');
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setHealth(data);
      }
    } catch (err) {
      console.error('Failed to fetch system health:', err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    try {
      setCreating(true);
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          priority: newPriority,
          due_date: newDueDate.trim()
        })
      });
      if (res.ok) {
        const createdTask = await res.json();
        setTasks(prev => [createdTask, ...prev.filter(t => t.id !== createdTask.id)]);
        setNewTitle('');
        setNewDueDate('today');
        setActionNotice(`Task created: "${createdTask.title}"`);
        setTimeout(() => setActionNotice(null), 4000);
        fetchHealth();
      }
    } catch (err) {
      console.error('Task creation error:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleStartTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/start`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks(prev => prev.map(t => (t.id === taskId ? data.task : t)));
          setActionNotice(`Task #${taskId} is now In Progress.`);
          setTimeout(() => setActionNotice(null), 4000);
        }
      }
    } catch (err) {
      console.error('Start task error:', err);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/complete`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.task) {
          setTasks(prev => prev.map(t => (t.id === taskId ? data.task : t)));
          setActionNotice(`Task #${taskId} marked as Completed.`);
          setTimeout(() => setActionNotice(null), 4000);
        }
      }
    } catch (err) {
      console.error('Complete task error:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
      if (res.ok) {
        setTasks(prev => prev.filter(t => t.id !== taskId));
        setActionNotice(`Task #${taskId} deleted.`);
        setTimeout(() => setActionNotice(null), 3000);
        fetchHealth();
      }
    } catch (err) {
      console.error('Delete task error:', err);
    }
  };

  const handleStartNextTask = async () => {
    try {
      setStartingNext(true);
      const res = await fetch('/api/tasks/start-next', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.selected_task) {
          setTasks(prev => prev.map(t => (t.id === data.selected_task.id ? data.selected_task : t)));
          setActionNotice(data.message);
          setTimeout(() => setActionNotice(null), 6000);
        } else {
          setActionNotice(data.message || 'No pending tasks to start.');
          setTimeout(() => setActionNotice(null), 4000);
        }
      }
    } catch (err) {
      console.error('Start next task error:', err);
    } finally {
      setStartingNext(false);
    }
  };

  const handleSendMessage = async (customPrompt?: string) => {
    const text = customPrompt || userInput;
    if (!text.trim() || agentThinking) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!customPrompt) setUserInput('');
    setAgentThinking(true);

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          history: chatMessages.map(m => ({ sender: m.sender, text: m.text }))
        })
      });

      if (res.ok) {
        const data = await res.json();
        const agentMsg: ChatMessage = {
          id: `agent-${Date.now()}`,
          sender: 'agent',
          text: data.reply || "I've completed your request.",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          toolExecutions: data.toolExecutions
        };
        setChatMessages(prev => [...prev, agentMsg]);
        // Refresh tasks and health in case agent created/updated tasks
        fetchTasks();
        fetchHealth();
      } else {
        setChatMessages(prev => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            sender: 'agent',
            text: 'I encountered an issue contacting the backend. Please try again.',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (err) {
      setChatMessages(prev => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          sender: 'agent',
          text: 'Network connectivity error. Please check your connection.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setAgentThinking(false);
    }
  };

  const runFirestoreDiagnostics = async () => {
    try {
      setDiagnosticsRunning(true);
      setShowDiagnosticsModal(true);
      const res = await fetch('/api/health/firestore');
      const data = await res.json();
      setDiagnosticsResult(data);
    } catch (err: any) {
      setDiagnosticsResult({
        status: 'error',
        errorMessage: err?.message || String(err)
      });
    } finally {
      setDiagnosticsRunning(false);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (filterStatus === 'all') return true;
    return t.status === filterStatus;
  });

  const pendingCount = tasks.filter(t => t.status === 'pending').length;
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  const getPriorityBadge = (priority: Task['priority']) => {
    switch (priority) {
      case 'high':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">High</span>;
      case 'medium':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">Medium</span>;
      case 'low':
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">Low</span>;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: Task['status']) => {
    switch (status) {
      case 'pending':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-700 border border-stone-200"><Circle className="w-3 h-3 text-stone-400" /> Pending</span>;
      case 'in_progress':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200"><Clock className="w-3 h-3 text-indigo-500 animate-pulse" /> In Progress</span>;
      case 'completed':
        return <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Completed</span>;
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-stone-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm font-bold text-xl">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-stone-900 tracking-tight">TaskFlow AI</h1>
                <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium border border-indigo-200">
                  v1.4.1
                </span>
              </div>
              <p className="text-xs text-stone-500 hidden sm:block">
                Intelligent ReAct Agent & Autonomous Task Execution
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Model Badge */}
            <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 border border-stone-200 text-xs text-stone-700">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span className="font-medium">gemini-3.6-flash</span>
            </div>

            {/* Firestore Status / Test */}
            <button
              id="firestore-diagnostics-btn"
              onClick={runFirestoreDiagnostics}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs text-emerald-800 transition cursor-pointer"
              title="Click to run live Firestore CRUD verification"
            >
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-medium hidden sm:inline">Firestore:</span>
              <span className="font-semibold">{health?.firestore ? 'Connected' : 'Active'}</span>
            </button>

            {/* A2A Protocol Info */}
            <a
              href="/.well-known/agent-card.json"
              target="_blank"
              rel="noreferrer"
              className="hidden lg:flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 border border-stone-200 text-xs text-stone-600 transition"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>A2A Card</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Center Column: Task Manager */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Action Notification Banner */}
          {actionNotice && (
            <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3.5 flex items-center justify-between text-indigo-900 text-sm animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{actionNotice}</span>
              </div>
              <button
                onClick={() => setActionNotice(null)}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Autonomous Prioritization Bar */}
          <div className="bg-gradient-to-r from-indigo-900 to-indigo-800 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden">
            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-indigo-200 text-xs font-semibold tracking-wide uppercase">
                  <Zap className="w-4 h-4 text-amber-300" />
                  Autonomous Agent Workflow
                </div>
                <h2 className="text-lg font-bold text-white mt-1">Smart Task Prioritizer</h2>
                <p className="text-xs text-indigo-200 mt-0.5">
                  Calculates urgency and priority metrics to automatically pick and execute your next task.
                </p>
              </div>
              <button
                id="start-next-task-btn"
                onClick={handleStartNextTask}
                disabled={startingNext || pendingCount === 0}
                className="w-full sm:w-auto px-4 py-2.5 bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-stone-900 font-bold rounded-xl text-sm transition shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                {startingNext ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Prioritizing...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Next Task</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick Add Task Form */}
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs">
            <h3 className="text-sm font-semibold text-stone-900 mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4 text-indigo-600" />
              Add New Task
            </h3>
            <form onSubmit={handleCreateTask} className="flex flex-col gap-3">
              <input
                id="task-title-input"
                type="text"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
                placeholder="What needs to be done? (e.g. Deploy cloud run release)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm placeholder:text-stone-400"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-stone-500 font-medium">Priority:</span>
                  <div className="inline-flex rounded-lg border border-stone-200 p-0.5 bg-stone-50">
                    {(['low', 'medium', 'high'] as const).map(p => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setNewPriority(p)}
                        className={`px-2.5 py-1 rounded-md capitalize font-medium transition cursor-pointer ${
                          newPriority === p
                            ? 'bg-white shadow-xs text-indigo-700 font-semibold'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <span className="text-stone-500 font-medium ml-2">Due:</span>
                  <input
                    type="text"
                    value={newDueDate}
                    onChange={e => setNewDueDate(e.target.value)}
                    placeholder="today, tomorrow, 2026-08-30"
                    className="w-28 px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-xs focus:outline-none focus:bg-white"
                  />
                </div>

                <button
                  id="create-task-submit-btn"
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  className="px-4 py-2 bg-stone-900 hover:bg-stone-800 active:bg-black text-white text-xs font-semibold rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5"
                >
                  {creating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>Add Task</span>
                </button>
              </div>
            </form>
          </div>

          {/* Task List Header & Filters */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden flex flex-col">
            <div className="p-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3 bg-stone-50/50">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-stone-900 text-base">Task Queue</h3>
                <span className="text-xs px-2 py-0.5 rounded-full bg-stone-200 text-stone-700 font-semibold">
                  {tasks.length} total
                </span>
              </div>

              {/* Status Filter Tabs */}
              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs">
                {(
                  [
                    { key: 'all', label: 'All', count: tasks.length },
                    { key: 'pending', label: 'Pending', count: pendingCount },
                    { key: 'in_progress', label: 'Active', count: inProgressCount },
                    { key: 'completed', label: 'Done', count: completedCount }
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setFilterStatus(tab.key)}
                    className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 ${
                      filterStatus === tab.key
                        ? 'bg-white shadow-xs text-indigo-700 font-semibold'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterStatus === tab.key ? 'bg-indigo-100 text-indigo-800' : 'bg-stone-200 text-stone-600'}`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Task Item Cards */}
            <div className="p-4 divide-y divide-stone-100 flex flex-col gap-2">
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-stone-400 gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                  <span className="text-xs">Loading tasks from store...</span>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center text-stone-400 text-center">
                  <Layers className="w-8 h-8 text-stone-300 mb-2" />
                  <p className="text-sm font-medium text-stone-600">No tasks in this category</p>
                  <p className="text-xs text-stone-400 mt-0.5">Use the form above or ask the Gemini Agent to create one.</p>
                </div>
              ) : (
                filteredTasks.map(task => (
                  <div
                    key={task.id}
                    className={`p-3.5 rounded-xl border transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      task.status === 'in_progress'
                        ? 'bg-indigo-50/40 border-indigo-200 ring-1 ring-indigo-200/60'
                        : task.status === 'completed'
                        ? 'bg-stone-50/70 border-stone-200 opacity-80'
                        : 'bg-white border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="text-xs font-mono font-bold text-stone-400 mt-0.5 shrink-0">
                        #{task.id}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-medium break-words ${
                            task.status === 'completed' ? 'line-through text-stone-400' : 'text-stone-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-stone-500">
                          {getPriorityBadge(task.priority)}
                          {getStatusBadge(task.status)}
                          {task.due_date && (
                            <span className="inline-flex items-center gap-1 text-stone-500 text-[11px]">
                              <Clock className="w-3 h-3 text-stone-400" />
                              Due: {task.due_date}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {task.status === 'pending' && (
                        <button
                          onClick={() => handleStartTask(task.id)}
                          className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition flex items-center gap-1 border border-indigo-200 cursor-pointer"
                          title="Mark task in progress"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Start</span>
                        </button>
                      )}

                      {task.status !== 'completed' && (
                        <button
                          onClick={() => handleCompleteTask(task.id)}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition flex items-center gap-1 border border-emerald-200 cursor-pointer"
                          title="Mark completed"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Complete</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: AI Assistant Chat & Tool Execution Visualizer */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs flex flex-col h-[650px] overflow-hidden">
            {/* Chat Header */}
            <div className="p-4 border-b border-stone-200 bg-stone-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">TaskFlow AI Assistant</h3>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Gemini 3.6 Flash Active
                  </div>
                </div>
              </div>

              <button
                onClick={() =>
                  setChatMessages([
                    {
                      id: 'welcome-reset',
                      sender: 'agent',
                      text: 'Workflow context refreshed. How can I help with your tasks or scheduling?',
                      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    }
                  ])
                }
                className="p-1.5 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded-lg transition text-xs cursor-pointer"
                title="Reset conversation"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Prompt Chips */}
            <div className="px-4 py-2 border-b border-stone-100 bg-stone-50/40 flex items-center gap-1.5 overflow-x-auto text-[11px] no-scrollbar">
              <button
                onClick={() => handleSendMessage('Which task should I work on next, and why?')}
                className="px-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-indigo-300 text-stone-700 font-medium whitespace-nowrap transition cursor-pointer hover:text-indigo-600 shrink-0"
              >
                🤔 Which task next, and why?
              </button>
              <button
                onClick={() => handleSendMessage('start my next task')}
                className="px-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-indigo-300 text-stone-700 font-medium whitespace-nowrap transition cursor-pointer hover:text-indigo-600 shrink-0"
              >
                ⚡ Start next task
              </button>
              <button
                onClick={() => handleSendMessage('list all pending tasks')}
                className="px-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-indigo-300 text-stone-700 font-medium whitespace-nowrap transition cursor-pointer hover:text-indigo-600 shrink-0"
              >
                📋 List pending
              </button>
              <button
                onClick={() => handleSendMessage('create task: Update test suite priority high due today')}
                className="px-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-indigo-300 text-stone-700 font-medium whitespace-nowrap transition cursor-pointer hover:text-indigo-600 shrink-0"
              >
                ➕ Create high priority
              </button>
              <button
                onClick={() => handleSendMessage("what's the weather in San Francisco?")}
                className="px-2.5 py-1 rounded-full bg-white border border-stone-200 hover:border-indigo-300 text-stone-700 font-medium whitespace-nowrap transition cursor-pointer hover:text-indigo-600 shrink-0"
              >
                🌤️ Weather
              </button>
            </div>

            {/* Messages Scroll Area */}
            <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3.5 bg-stone-50/20">
              {chatMessages.map(msg => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-xs shadow-xs'
                        : 'bg-white text-stone-800 border border-stone-200 rounded-bl-xs shadow-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.text}</p>

                    {/* Tool Executions Badge display */}
                    {msg.toolExecutions && msg.toolExecutions.length > 0 && (
                      <div className="mt-2.5 pt-2.5 border-t border-stone-100 flex flex-col gap-1.5 text-[11px]">
                        <div className="text-stone-400 font-semibold uppercase tracking-wider text-[10px] flex items-center gap-1">
                          <Activity className="w-3 h-3 text-indigo-500" />
                          Tool Execution Traces
                        </div>
                        {msg.toolExecutions.map((te, idx) => (
                          <div
                            key={idx}
                            className="bg-stone-50 border border-stone-200 rounded-lg p-2 font-mono text-[11px] text-stone-700"
                          >
                            <div className="font-bold text-indigo-700">⚙️ {te.tool}()</div>
                            {te.result && (
                              <div className="text-stone-600 mt-1 text-[10px] whitespace-pre-wrap">
                                {te.result}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-stone-400 mt-1 px-1">{msg.timestamp}</span>
                </div>
              ))}

              {agentThinking && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 p-2.5 rounded-xl self-start animate-pulse">
                  <Bot className="w-4 h-4 animate-bounce" />
                  <span>TaskFlow AI is analyzing tools and reasoning...</span>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat Input Bar */}
            <div className="p-3 border-t border-stone-200 bg-white">
              <form
                onSubmit={e => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={userInput}
                  onChange={e => setUserInput(e.target.value)}
                  placeholder="Ask agent to prioritize, create, or finish tasks..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs sm:text-sm placeholder:text-stone-400"
                />
                <button
                  type="submit"
                  disabled={agentThinking || !userInput.trim()}
                  className="p-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 shadow-xs"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Firestore Live Diagnostic Modal */}
      {showDiagnosticsModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border border-stone-200 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-base text-stone-900">Firestore Live Diagnostics</h3>
              </div>
              <button
                onClick={() => setShowDiagnosticsModal(false)}
                className="text-stone-400 hover:text-stone-600 text-sm font-semibold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Direct verification of live Cloud Firestore CRUD operations (Write, Read, Update, Delete) against the provisioned project.
            </p>

            {diagnosticsRunning ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin" />
                <span className="text-xs font-medium text-stone-600">Performing live Firestore transactions...</span>
              </div>
            ) : diagnosticsResult ? (
              <div className="flex flex-col gap-2.5 text-xs">
                <div
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    diagnosticsResult.status === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <span className="font-semibold">Overall Status:</span>
                  <span className="uppercase font-bold">{diagnosticsResult.status}</span>
                </div>

                <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex flex-col gap-1.5 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Project ID:</span>
                    <span className="font-semibold text-stone-800">{diagnosticsResult.projectId || 'potent-kiln-9dtd0'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Live Write:</span>
                    <span className={diagnosticsResult.writeSuccess ? 'text-emerald-600 font-bold' : 'text-stone-400'}>
                      {diagnosticsResult.writeSuccess ? 'PASSED ✓' : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Live Read:</span>
                    <span className={diagnosticsResult.readSuccess ? 'text-emerald-600 font-bold' : 'text-stone-400'}>
                      {diagnosticsResult.readSuccess ? 'PASSED ✓' : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Live Update:</span>
                    <span className={diagnosticsResult.updateSuccess ? 'text-emerald-600 font-bold' : 'text-stone-400'}>
                      {diagnosticsResult.updateSuccess ? 'PASSED ✓' : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Live Delete:</span>
                    <span className={diagnosticsResult.deleteSuccess ? 'text-emerald-600 font-bold' : 'text-stone-400'}>
                      {diagnosticsResult.deleteSuccess ? 'PASSED ✓' : 'N/A'}
                    </span>
                  </div>
                </div>

                {diagnosticsResult.details && (
                  <p className="text-[11px] text-stone-600 bg-stone-100 p-2.5 rounded-lg border border-stone-200">
                    {diagnosticsResult.details}
                  </p>
                )}
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
              <button
                onClick={runFirestoreDiagnostics}
                disabled={diagnosticsRunning}
                className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Re-test
              </button>
              <button
                onClick={() => setShowDiagnosticsModal(false)}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
