import React, { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  FileText,
  NotebookPen,
  Pin,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { WorkNote } from '../../types';

export function NotesPage() {
  const { showToast } = useToast();
  const [notes, setNotes] = useState<WorkNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Selected note & editor state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const selectedNote = notes.find((n) => n._id === selectedId) || null;

  const fetchNotes = useCallback(
    async (query: string) => {
      try {
        const res = await api.get<{ success: boolean; data: WorkNote[] }>('/notes', {
          params: query.trim() ? { q: query.trim() } : undefined,
        });
        setNotes(res.data.data);
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Failed to load technical notes.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotes(searchQuery);
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, fetchNotes]);

  const selectNote = (note: WorkNote) => {
    setIsCreating(false);
    setSelectedId(note._id);
    setTitle(note.title);
    setContent(note.content);
    setTagsInput((note.tags || []).join(', '));
    setIsPinned(note.isPinned);
  };

  const startNewNote = () => {
    setIsCreating(true);
    setSelectedId(null);
    setTitle('');
    setContent('');
    setTagsInput('');
    setIsPinned(false);
  };

  const parseTags = (raw: string): string[] =>
    raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Please provide a note title.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content,
        tags: parseTags(tagsInput),
        isPinned,
      };

      if (isCreating || !selectedNote) {
        const res = await api.post<{ success: boolean; data: WorkNote }>('/notes', payload);
        showToast('Technical note created.');
        setIsCreating(false);
        setSelectedId(res.data.data._id);
      } else {
        await api.patch(`/notes/${selectedNote._id}`, payload);
        showToast('Note saved.');
      }

      await fetchNotes(searchQuery);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save note.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/notes/${id}`);
      showToast('Note deleted.');
      if (selectedId === id) {
        setSelectedId(null);
        setTitle('');
        setContent('');
        setTagsInput('');
      }
      fetchNotes(searchQuery);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete note.'), 'error');
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4 overflow-hidden">
      {/* Header */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-uplift-navy flex items-center gap-2">
            <NotebookPen className="h-6 w-6 text-uplift-blue" />
            <span>Technical Work Notebook</span>
          </h2>
          <p className="text-sm text-uplift-muted mt-0.5">
            Distraction-free knowledge base for architecture decisions, snippets, and work references.
          </p>
        </div>

        <button
          type="button"
          onClick={startNewNote}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light transition"
        >
          <Plus className="h-4 w-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Split Notebook Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-5 overflow-hidden">
        {/* Notes Sidebar (4 cols) */}
        <div className="h-44 lg:h-full lg:col-span-4 shrink-0 min-h-0 bg-white rounded-2xl border border-uplift-border shadow-card flex flex-col overflow-hidden">
          <div className="shrink-0 p-4 border-b border-uplift-border">
            <div className="relative">
              <Search className="h-4 w-4 text-uplift-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes by title, content, or tag..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-blue/30"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-uplift-border">
            {loading ? (
              <LoadingSpinner label="Loading notes..." />
            ) : notes.length === 0 ? (
              <div className="p-8 text-center">
                <FileText className="h-8 w-8 text-uplift-muted mx-auto mb-2" />
                <p className="text-sm font-medium text-uplift-navy">No matching notes</p>
                <p className="text-xs text-uplift-muted mt-1">
                  Create a note to store technical insights and documentation.
                </p>
              </div>
            ) : (
              notes.map((note) => {
                const isSelected = note._id === selectedId && !isCreating;
                return (
                  <button
                    key={note._id}
                    type="button"
                    onClick={() => selectNote(note)}
                    className={`w-full text-left p-4 transition ${
                      isSelected
                        ? 'bg-uplift-blue-soft/70 border-l-4 border-l-uplift-blue'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-uplift-navy truncate">
                        {note.title}
                      </p>
                      {note.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-uplift-teal shrink-0 mt-0.5" />
                      )}
                    </div>
                    <p className="text-xs text-uplift-muted mt-1 line-clamp-2">
                      {note.content || 'Empty note'}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {(note.tags || []).slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-uplift-muted"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                      <span className="text-[10px] text-uplift-muted">
                        {new Date(note.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Note Editor / Detail View (8 cols) */}
        <div className="flex-1 min-h-0 lg:h-full lg:col-span-8 bg-white rounded-2xl border border-uplift-border shadow-card flex flex-col overflow-hidden">
          {!selectedNote && !isCreating ? (
            <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center p-10 text-center">
              <NotebookPen className="h-12 w-12 text-uplift-blue/70 mb-3" />
              <h3 className="text-lg font-semibold text-uplift-navy">
                Select a note or create a new one
              </h3>
              <p className="text-sm text-uplift-muted mt-1 max-w-md">
                Keep API designs, debugging checklists, command snippets, and meeting notes neatly organized.
              </p>
              <button
                type="button"
                onClick={startNewNote}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-uplift-teal text-white text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Create First Note</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col p-6 space-y-4 overflow-hidden">
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-uplift-border">
                <div className="flex items-center gap-3 text-xs text-uplift-muted">
                  {selectedNote && (
                    <>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Created: {new Date(selectedNote.createdAt).toLocaleString()}
                      </span>
                      <span>•</span>
                      <span>
                        Modified: {new Date(selectedNote.updatedAt).toLocaleString()}
                      </span>
                    </>
                  )}
                  {isCreating && <span className="font-semibold text-uplift-teal">New Draft</span>}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPinned((p) => !p)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                      isPinned
                        ? 'bg-uplift-teal-soft border-uplift-teal/40 text-uplift-teal'
                        : 'bg-white border-uplift-border text-uplift-muted hover:text-uplift-navy'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                    <span>{isPinned ? 'Pinned' : 'Pin'}</span>
                  </button>

                  {selectedNote && (
                    <button
                      type="button"
                      onClick={() => handleDelete(selectedNote._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save Note'}</span>
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Note Title (e.g., PostgreSQL Connection Pool Tuning)"
                className="shrink-0 w-full text-xl font-bold text-uplift-navy placeholder:text-slate-300 focus:outline-none"
                required
              />

              <div className="shrink-0 flex items-center gap-2">
                <Tag className="h-4 w-4 text-uplift-muted shrink-0" />
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="Comma-separated tags (e.g., backend, mongodb, architecture)"
                  className="w-full text-xs text-uplift-navy placeholder:text-slate-400 focus:outline-none py-1 border-b border-transparent focus:border-uplift-border"
                />
              </div>

              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write technical notes, architecture decisions, commands, or code snippets here..."
                className="flex-1 min-h-0 w-full resize-none overflow-y-auto font-mono text-sm leading-relaxed text-uplift-text bg-slate-50/70 rounded-xl border border-uplift-border p-4 focus:outline-none focus:ring-2 focus:ring-uplift-blue/25"
              />
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
