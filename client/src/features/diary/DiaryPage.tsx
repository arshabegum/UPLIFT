import React, { useCallback, useEffect, useState } from 'react';
import {
  BookHeart,
  Calendar,
  Edit3,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { api, getApiErrorMessage } from '../../services/api';
import { DiaryCategory, DiaryEntry, DiaryImage } from '../../types';

const CATEGORIES: DiaryCategory[] = [
  'Appreciation',
  'Achievements',
  'Project Milestones',
  'Learning Experiences',
  'Personal Memories',
  'Other',
];

const CATEGORY_COLORS: Record<DiaryCategory, string> = {
  Appreciation: 'bg-rose-50 text-rose-700 border-rose-200',
  Achievements: 'bg-amber-50 text-amber-800 border-amber-200',
  'Project Milestones': 'bg-uplift-blue-soft text-uplift-navy border-blue-200',
  'Learning Experiences': 'bg-uplift-teal-soft text-uplift-teal border-teal-200',
  'Personal Memories': 'bg-purple-50 text-purple-700 border-purple-200',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function DiaryPage() {
  const { showToast } = useToast();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | DiaryCategory>('All');

  // Detail viewer modal
  const [activeEntry, setActiveEntry] = useState<DiaryEntry | null>(null);

  // Create/Edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<DiaryCategory>('Personal Memories');
  const [existingImages, setExistingImages] = useState<DiaryImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const fetchEntries = useCallback(async () => {
    try {
      const params =
        selectedCategory !== 'All' ? { category: selectedCategory } : undefined;
      const res = await api.get<{ success: boolean; data: DiaryEntry[] }>('/diary', { params });
      setEntries(res.data.data);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load diary entries.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, showToast]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    return () => {
      newPreviews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [newPreviews]);

  const openCreateModal = () => {
    setEditingEntry(null);
    setTitle('');
    setDescription('');
    setEntryDate(new Date().toISOString().slice(0, 10));
    setCategory('Personal Memories');
    setExistingImages([]);
    setRemovedImageIds([]);
    setNewFiles([]);
    setNewPreviews([]);
    setEditorOpen(true);
  };

  const openEditModal = (entry: DiaryEntry) => {
    setEditingEntry(entry);
    setTitle(entry.title);
    setDescription(entry.description);
    setEntryDate(new Date(entry.entryDate).toISOString().slice(0, 10));
    setCategory(entry.category);
    setExistingImages(entry.images || []);
    setRemovedImageIds([]);
    setNewFiles([]);
    setNewPreviews([]);
    setActiveEntry(null);
    setEditorOpen(true);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const urls = files.map((f) => URL.createObjectURL(f));
    setNewFiles((prev) => [...prev, ...files]);
    setNewPreviews((prev) => [...prev, ...urls]);
    e.target.value = '';
  };

  const removeNewFile = (idx: number) => {
    URL.revokeObjectURL(newPreviews[idx]);
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
    setNewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const markExistingImageForRemoval = (imgId: string) => {
    setExistingImages((prev) => prev.filter((img) => img._id !== imgId));
    setRemovedImageIds((prev) => [...prev, imgId]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showToast('Please enter a title and description.', 'error');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('entryDate', entryDate);
      formData.append('category', category);

      if (removedImageIds.length > 0) {
        formData.append('removeImageIds', JSON.stringify(removedImageIds));
      }
      newFiles.forEach((file) => {
        formData.append('images', file);
      });

      if (editingEntry) {
        await api.patch(`/diary/${editingEntry._id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('Diary memory updated.');
      } else {
        await api.post('/diary', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        showToast('New memory preserved in your diary.');
      }

      setEditorOpen(false);
      fetchEntries();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save diary entry.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    try {
      await api.delete(`/diary/${entryId}`);
      setActiveEntry(null);
      showToast('Diary entry deleted.');
      fetchEntries();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete diary entry.'), 'error');
    }
  };

  const handleDeleteSingleImageInView = async (entryId: string, imageId: string) => {
    try {
      await api.delete(`/diary/${entryId}/images/${imageId}`);
      showToast('Photo removed from memory.');
      if (activeEntry && activeEntry._id === entryId) {
        setActiveEntry({
          ...activeEntry,
          images: activeEntry.images.filter((i) => i._id !== imageId),
        });
      }
      fetchEntries();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to remove photo.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Warm Journal Header */}
      <div className="bg-uplift-cream rounded-2xl border border-amber-200/70 p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-uplift-teal uppercase tracking-wider">
            <BookHeart className="h-4 w-4" />
            <span>Private Personal Journal</span>
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-serif font-semibold text-uplift-navy">
            Your Memories &amp; Milestones
          </h2>
          <p className="mt-1 text-sm text-uplift-muted max-w-2xl">
            A calm, private space to preserve appreciation notes, project wins, growth reflections, and meaningful moments with photos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-uplift-navy text-white text-sm font-semibold hover:bg-uplift-navy-light transition shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Diary Entry</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
            selectedCategory === 'All'
              ? 'bg-uplift-navy text-white border-uplift-navy'
              : 'bg-white text-uplift-muted border-uplift-border hover:text-uplift-navy'
          }`}
        >
          All Memories
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              selectedCategory === cat
                ? 'bg-uplift-teal text-white border-uplift-teal'
                : 'bg-white text-uplift-muted border-uplift-border hover:text-uplift-navy'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Chronological Entries */}
      {loading ? (
        <LoadingSpinner label="Opening your personal diary..." />
      ) : entries.length === 0 ? (
        <div className="bg-uplift-cream rounded-2xl border border-dashed border-amber-300/80 p-12 text-center">
          <BookHeart className="h-10 w-10 text-uplift-teal mx-auto mb-3 opacity-80" />
          <h3 className="text-lg font-serif font-semibold text-uplift-navy">
            No diary memories yet
          </h3>
          <p className="text-sm text-uplift-muted mt-1 max-w-md mx-auto">
            Capture an achievement, a moment of gratitude, or a milestone you want to remember.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 transition"
          >
            <Plus className="h-4 w-4" />
            <span>Write Your First Memory</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {entries.map((entry) => (
            <article
              key={entry._id}
              onClick={() => setActiveEntry(entry)}
              className="cursor-pointer bg-uplift-cream/80 hover:bg-uplift-cream rounded-2xl border border-amber-200/70 p-6 shadow-card hover:shadow-card-hover transition"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                        CATEGORY_COLORS[entry.category]
                      }`}
                    >
                      {entry.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-uplift-muted font-medium">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(entry.entryDate).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                  <h3 className="text-xl font-serif font-semibold text-uplift-navy">
                    {entry.title}
                  </h3>
                </div>

                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openEditModal(entry)}
                    className="p-2 rounded-lg text-uplift-muted hover:text-uplift-navy hover:bg-white transition"
                    aria-label="Edit diary entry"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry._id)}
                    className="p-2 rounded-lg text-uplift-muted hover:text-red-600 hover:bg-red-50 transition"
                    aria-label="Delete diary entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 text-sm text-uplift-text/90 leading-relaxed line-clamp-3 whitespace-pre-line">
                {entry.description}
              </p>

              {entry.images && entry.images.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {entry.images.slice(0, 4).map((img) => (
                    <img
                      key={img._id}
                      src={img.url}
                      alt={img.originalName}
                      className="h-24 w-28 object-cover rounded-xl border border-amber-200/80 shadow-xs"
                    />
                  ))}
                  {entry.images.length > 4 && (
                    <div className="h-24 w-24 rounded-xl bg-amber-100/70 border border-amber-200 flex items-center justify-center text-xs font-semibold text-uplift-navy">
                      +{entry.images.length - 4} more
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Full Entry Detail Modal */}
      {activeEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-uplift-navy/60 backdrop-blur-xs">
          <div className="bg-uplift-cream w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-200 shadow-2xl p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={`text-xs font-semibold px-3 py-0.5 rounded-full border ${
                      CATEGORY_COLORS[activeEntry.category]
                    }`}
                  >
                    {activeEntry.category}
                  </span>
                  <span className="text-xs text-uplift-muted">
                    {new Date(activeEntry.entryDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <h2 className="mt-2.5 text-2xl font-serif font-semibold text-uplift-navy">
                  {activeEntry.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActiveEntry(null)}
                className="p-2 rounded-xl text-uplift-muted hover:bg-white"
                aria-label="Close entry viewer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 text-sm sm:text-base text-uplift-text leading-relaxed whitespace-pre-line">
              {activeEntry.description}
            </div>

            {activeEntry.images && activeEntry.images.length > 0 && (
              <div className="mt-6">
                <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-3">
                  Attached Photos ({activeEntry.images.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeEntry.images.map((img) => (
                    <div
                      key={img._id}
                      className="relative group rounded-xl overflow-hidden border border-amber-200 bg-white"
                    >
                      <img
                        src={img.url}
                        alt={img.originalName}
                        className="w-full h-56 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteSingleImageInView(activeEntry._id, img._id)
                        }
                        className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-red-600/90 text-white opacity-90 hover:opacity-100 transition"
                        title="Remove image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 pt-4 border-t border-amber-200/80 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => handleDeleteEntry(activeEntry._id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete Entry</span>
              </button>
              <button
                type="button"
                onClick={() => openEditModal(activeEntry)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-uplift-navy text-white text-xs font-semibold hover:bg-uplift-navy-light"
              >
                <Edit3 className="h-4 w-4" />
                <span>Edit Memory</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Entry Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-uplift-navy/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-uplift-border shadow-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-uplift-border">
              <h2 className="text-xl font-serif font-semibold text-uplift-navy">
                {editingEntry ? 'Edit Diary Memory' : 'Preserve a New Memory'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg text-uplift-muted hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-uplift-navy mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give this memory a meaningful title..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-teal/30"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-uplift-navy mb-1">
                    Entry Date *
                  </label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-uplift-navy mb-1">
                    Category *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DiaryCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm bg-white"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-uplift-navy mb-1">
                  Reflection / Story *
                </label>
                <textarea
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write what happened, how it felt, or what you learned..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-uplift-border text-sm focus:outline-none focus:ring-2 focus:ring-uplift-teal/30"
                  required
                />
              </div>

              {/* Existing images when editing */}
              {existingImages.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-uplift-muted uppercase tracking-wide mb-2">
                    Saved Photos
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {existingImages.map((img) => (
                      <div key={img._id} className="relative">
                        <img
                          src={img.url}
                          alt={img.originalName}
                          className="h-20 w-24 object-cover rounded-xl border border-uplift-border"
                        />
                        <button
                          type="button"
                          onClick={() => markExistingImageForRemoval(img._id)}
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow"
                          title="Remove photo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upload Multiple Images */}
              <div>
                <label className="block text-sm font-medium text-uplift-navy mb-1.5">
                  Photos (Optional, up to 8 images)
                </label>
                <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border-2 border-dashed border-uplift-border hover:border-uplift-teal bg-slate-50 cursor-pointer transition">
                  <ImagePlus className="h-5 w-5 text-uplift-teal" />
                  <span className="text-sm font-medium text-uplift-navy">
                    Choose multiple photos to upload
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>

                {newPreviews.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {newPreviews.map((src, idx) => (
                      <div key={src} className="relative">
                        <img
                          src={src}
                          alt={`Preview ${idx + 1}`}
                          className="h-20 w-24 object-cover rounded-xl border border-uplift-border"
                        />
                        <button
                          type="button"
                          onClick={() => removeNewFile(idx)}
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-uplift-navy text-white flex items-center justify-center shadow"
                          title="Remove selected image"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-uplift-muted hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-uplift-teal text-white text-sm font-semibold hover:bg-uplift-teal/90 disabled:opacity-60 transition"
                >
                  {saving
                    ? 'Saving...'
                    : editingEntry
                    ? 'Update Memory'
                    : 'Save Memory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
