import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Edit3, Plus, Trash2, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { TodoTask } from '../../types';

interface TodoListWidgetProps {
  todos: TodoTask[];
  todayKey: string;
  onChanged: () => void;
}

export function TodoListWidget({ todos, todayKey, onChanged }: TodoListWidgetProps) {
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [showAllDates, setShowAllDates] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [adding, setAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [editDate, setEditDate] = useState(todayKey);

  const filteredTodos = useMemo(() => {
    if (showAllDates) return todos;
    return todos.filter((t) => t.dueDate === selectedDate);
  }, [todos, selectedDate, showAllDates]);

  const completedCount = filteredTodos.filter((t) => t.completed).length;
  const totalCount = filteredTodos.length;
  const completionPct = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setAdding(true);
    try {
      await api.post('/dashboard/todos', {
        title: newTitle.trim(),
        dueDate: selectedDate,
        priority: newPriority,
      });
      setNewTitle('');
      showToast('To-do task added.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add task.'), 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (todo: TodoTask) => {
    try {
      await api.patch(`/dashboard/todos/${todo._id}`, { completed: !todo.completed });
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update task.'), 'error');
    }
  };

  const startEdit = (todo: TodoTask) => {
    setEditingId(todo._id);
    setEditTitle(todo.title);
    setEditPriority(todo.priority);
    setEditDate(todo.dueDate);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim()) return;
    try {
      await api.patch(`/dashboard/todos/${id}`, {
        title: editTitle.trim(),
        priority: editPriority,
        dueDate: editDate,
      });
      setEditingId(null);
      showToast('To-do updated.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update task.'), 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/dashboard/todos/${id}`);
      showToast('To-do deleted.');
      onChanged();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete task.'), 'error');
    }
  };

  const priorityBadge = (priority: TodoTask['priority']) => {
    if (priority === 'high') return 'bg-red-50 text-red-700 border-red-200';
    if (priority === 'low') return 'bg-slate-100 text-slate-600 border-slate-200';
    return 'bg-uplift-blue-soft text-uplift-blue border-blue-200';
  };

  return (
    <div className="bg-white rounded-2xl border border-uplift-border p-6 shadow-card space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-uplift-navy">Daily To-Do List</h3>
          <p className="text-xs text-uplift-muted mt-0.5">
            {completedCount} of {totalCount} completed ({completionPct}%)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex items-center">
            <Calendar className="h-3.5 w-3.5 text-uplift-muted absolute left-2.5 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setShowAllDates(false);
              }}
              className="pl-8 pr-2.5 py-1.5 rounded-lg border border-uplift-border text-xs font-medium text-uplift-navy focus:outline-none focus:ring-2 focus:ring-uplift-blue/30"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAllDates((s) => !s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
              showAllDates
                ? 'bg-uplift-navy text-white border-uplift-navy'
                : 'bg-white text-uplift-muted border-uplift-border hover:text-uplift-navy'
            }`}
          >
            {showAllDates ? 'Showing All' : 'View All'}
          </button>
        </div>
      </div>

      {/* Completion Summary Bar */}
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-uplift-teal rounded-full transition-all duration-300"
          style={{ width: `${completionPct}%` }}
        />
      </div>

      {/* Add To-Do Form */}
      <form onSubmit={handleAddTodo} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={`Add a task for ${selectedDate}...`}
          className="flex-1 px-3.5 py-2 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30 focus:border-uplift-blue"
        />
        <select
          value={newPriority}
          onChange={(e) => setNewPriority(e.target.value as 'low' | 'medium' | 'high')}
          className="px-3 py-2 rounded-xl border border-uplift-border text-sm bg-white text-uplift-navy focus:outline-none"
        >
          <option value="high">High Priority</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          disabled={adding || !newTitle.trim()}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light disabled:opacity-50 transition"
        >
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </form>

      {/* To-Do Items */}
      {filteredTodos.length === 0 ? (
        <div className="py-8 text-center rounded-xl bg-slate-50 border border-dashed border-uplift-border">
          <p className="text-sm font-medium text-uplift-navy">No tasks scheduled</p>
          <p className="text-xs text-uplift-muted mt-1">
            Add a task above to plan your day.
          </p>
        </div>
      ) : (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {filteredTodos.map((todo) => (
            <div
              key={todo._id}
              className={`p-3 rounded-xl border transition ${
                todo.completed
                  ? 'bg-slate-50/70 border-uplift-border/80'
                  : 'bg-white border-uplift-border hover:border-uplift-blue/40'
              }`}
            >
              {editingId === todo._id ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-uplift-border text-sm"
                  />
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-uplift-border text-xs"
                  />
                  <select
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="px-2 py-1.5 rounded-lg border border-uplift-border text-xs bg-white"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(todo._id)}
                      className="px-3 py-1.5 rounded-lg bg-uplift-teal text-white text-xs font-semibold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg text-uplift-muted hover:bg-slate-100"
                      aria-label="Cancel edit"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggle(todo)}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    {todo.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-uplift-teal shrink-0" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-300 hover:text-uplift-blue shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          todo.completed ? 'line-through text-uplift-muted' : 'text-uplift-navy'
                        }`}
                      >
                        {todo.title}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-uplift-muted">{todo.dueDate}</span>
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${priorityBadge(
                            todo.priority
                          )}`}
                        >
                          {todo.priority}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(todo)}
                      className="p-1.5 rounded-lg text-uplift-muted hover:text-uplift-navy hover:bg-slate-100"
                      aria-label="Edit task"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(todo._id)}
                      className="p-1.5 rounded-lg text-uplift-muted hover:text-red-600 hover:bg-red-50"
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
