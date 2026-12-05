"use client";

import { useEffect, useRef, useState } from 'react';
import { Map as MapIcon, Plus, Edit, Trash2, CheckCircle, Clock, Circle, Calendar, X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { AdminPageError, AdminPageLoading } from '@/components/admin/AdminPageStatus';
import { useModalAccessibility } from '@/hooks/useModalAccessibility';
import { AdminPageHeader, adminPrimaryButton } from '@/components/admin/AdminUI';
import { sortRoadmapItems } from '@/lib/roadmap';

export default function AdminRoadmap() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const formTriggerRef = useRef(null);
  const titleInputRef = useRef(null);
  const modalRef = useModalAccessibility(isFormOpen, () => setIsFormOpen(false), titleInputRef, formTriggerRef);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'planned',
    category: 'feature',
    priority: 'medium',
    progress: 0,
    target_date: '',
  });

  useEffect(() => {
    loadRoadmap();
  }, []);

  async function loadRoadmap() {
    try {
      setLoadError('');
      const { data, error } = await supabase
        .from('roadmap')
        .select('*')
        .order('priority', { ascending: false });

      if (error) throw error;
      setItems(sortRoadmapItems(data));
    } catch (error) {
      console.error('Error loading roadmap:', error);
      setLoadError(error.message || 'Roadmap data could not be loaded.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSaving) return;

    const entry = {
      ...formData,
      title: formData.title.trim(),
      description: formData.description.trim(),
      target_date: formData.target_date || null,
    };

    setIsSaving(true);
    setFormError('');
    try {
      if (editingItem) {
        const { error } = await supabase
          .from('roadmap')
          .update(entry)
          .eq('id', editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('roadmap').insert(entry);
        if (error) throw error;
      }

      setIsFormOpen(false);
      setEditingItem(null);
      setFormData({
        title: '',
        description: '',
        status: 'planned',
        category: 'feature',
        priority: 'medium',
        progress: 0,
        target_date: '',
      });
      await loadRoadmap();
    } catch (error) {
      console.error('Error saving roadmap item:', error);
      setFormError(`The item could not be saved. ${error.message || 'Please try again.'}`);
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteItem(id) {
    const item = items.find((roadmapItem) => roadmapItem.id === id);
    if (!confirm(`Delete “${item?.title || 'this roadmap item'}”? This action cannot be undone.`)) return;

    setActionError('');
    try {
      const { error } = await supabase.from('roadmap').delete().eq('id', id);
      if (error) throw error;
      await loadRoadmap();
    } catch (error) {
      console.error('Error deleting roadmap item:', error);
      setActionError(`“${item?.title || 'The item'}” could not be deleted. ${error.message || 'Please try again.'}`);
    }
  }

  function openForm(item, event) {
    if (event?.currentTarget) formTriggerRef.current = event.currentTarget;
    if (item) {
      setEditingItem(item);
      setFormData({
        title: item.title || '',
        description: item.description || '',
        status: item.status || 'planned',
        category: item.category || 'feature',
        priority: item.priority || 'medium',
        progress: Number(item.progress) || 0,
        target_date: item.target_date || '',
      });
    } else {
      setEditingItem(null);
      setFormData({
        title: '',
        description: '',
        status: 'planned',
        category: 'feature',
        priority: 'medium',
        progress: 0,
        target_date: '',
      });
    }
    setFormError('');
    setIsFormOpen(true);
  }

  const statusConfig = {
    completed: { label: 'Completed', icon: CheckCircle, color: 'text-ink-success', bg: 'bg-green-500/10', border: 'border-green-500/20' },
    in_progress: { label: 'In Progress', icon: Clock, color: 'text-ink-warning', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
    planned: { label: 'Planned', icon: Circle, color: 'text-fg-subtle', bg: 'bg-slate-500/10', border: 'border-slate-500/20' },
  };

  const priorityConfig = {
    low: { label: 'Low', color: 'text-fg-subtle' },
    medium: { label: 'Medium', color: 'text-ink-warning' },
    high: { label: 'High', color: 'text-ink-danger' },
  };

  const categoryConfig = {
    feature: { label: 'Feature', color: 'text-ink-brand' },
    improvement: { label: 'Improvement', color: 'text-ink-success' },
    bug_fix: { label: 'Bug Fix', color: 'text-ink-danger' },
  };

  if (isLoading) {
    return <AdminPageLoading label="Loading roadmap" />;
  }

  if (loadError) {
    return <AdminPageError message={loadError} onRetry={() => window.location.reload()} />;
  }

  return (
    <div>
      <AdminPageHeader
        icon={MapIcon}
        title="Roadmap"
        description="Planned, in-progress and finished work shown on the public roadmap page."
        actions={(
          <button type="button" onClick={(event) => openForm(null, event)} className={adminPrimaryButton}>
            <Plus size={18} aria-hidden="true" />
            Add item
          </button>
        )}
      />

      {actionError && <p role="alert" className="mb-6 rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-ink-danger">{actionError}</p>}
      <div className="space-y-8">
        {(['completed', 'in_progress', 'planned']).map((status) => {
          const config = statusConfig[status];
          const StatusIcon = config.icon;
          const sectionItems = items.filter((i) => i.status === status);

          return (
            <div key={status}>
              <div className="flex items-center gap-3 mb-4">
                <StatusIcon className={config.color} size={24} />
                <h2 className="text-2xl font-bold text-fg">{config.label}</h2>
                <span className="text-fg-subtle">({sectionItems.length})</span>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {sectionItems.map((item) => (
                  <div
                    key={item.id}
                    className="border border-fg/10 rounded-xl p-6 hover:border-fg/20 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${(categoryConfig[item.category] || categoryConfig.feature).color}`}>
                        {(categoryConfig[item.category] || categoryConfig.feature).label}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={(event) => openForm(item, event)}
                          className="flex h-9 w-9 items-center justify-center hover:bg-fg/10 rounded-lg transition-colors"
                          aria-label={`Edit roadmap item: ${item.title}`}
                          title="Edit roadmap item"
                        >
                          <Edit size={14} className="text-fg-subtle" />
                        </button>
                        <button
                          onClick={() => deleteItem(item.id)}
                          className="flex h-9 w-9 items-center justify-center hover:bg-fg/10 rounded-lg transition-colors"
                          aria-label={`Delete roadmap item: ${item.title}`}
                          title="Delete roadmap item"
                        >
                          <Trash2 size={14} className="text-ink-danger" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-semibold text-fg mb-2">{item.title}</h3>
                    <p className="text-fg-subtle text-sm mb-4">{item.description}</p>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-fg-subtle">Progress</span>
                        <span className={(priorityConfig[item.priority] || priorityConfig.medium).color}>
                          {(priorityConfig[item.priority] || priorityConfig.medium).label} priority
                        </span>
                      </div>
                      <div className="h-2 bg-fg/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500 transition-all duration-500"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-xs text-fg-subtle">
                        <span>{item.progress}%</span>
                        {item.target_date && (
                          <span className="flex items-center gap-1">
                            <Calendar size={12} />
                            {new Date(`${item.target_date}T00:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC' })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {sectionItems.length === 0 && (
                <div className="text-center py-8 border border-dashed border-fg/10 rounded-xl text-fg-subtle">
                  No items in this section
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div ref={modalRef} className="bg-surface border border-fg/10 rounded-2xl w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="roadmap-form-title" tabIndex={-1}>
            <div className="flex items-center justify-between mb-6">
              <h2 id="roadmap-form-title" className="text-xl font-bold text-fg">
                {editingItem ? 'Edit Item' : 'New Roadmap Item'}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-fg-subtle hover:text-fg"
                aria-label="Close roadmap item form"
                title="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="roadmap-title" className="block text-sm font-medium text-fg-muted mb-2">
                  Title
                </label>
                <input
                  ref={titleInputRef}
                  id="roadmap-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="Feature name"
                  required
                />
              </div>

              <div>
                <label htmlFor="roadmap-description" className="block text-sm font-medium text-fg-muted mb-2">
                  Description
                </label>
                <textarea
                  id="roadmap-description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                  placeholder="Describe this item"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="roadmap-status" className="block text-sm font-medium text-fg-muted mb-2">
                    Status
                  </label>
                  <select
                    id="roadmap-status"
                    value={formData.status}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, status: value });
                    }}
                    className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="roadmap-category" className="block text-sm font-medium text-fg-muted mb-2">
                    Category
                  </label>
                  <select
                    id="roadmap-category"
                    value={formData.category}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, category: value });
                    }}
                    className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="feature">Feature</option>
                    <option value="improvement">Improvement</option>
                    <option value="bug_fix">Bug Fix</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="roadmap-priority" className="block text-sm font-medium text-fg-muted mb-2">
                    Priority
                  </label>
                  <select
                    id="roadmap-priority"
                    value={formData.priority}
                    onChange={(e) => {
                      const value = e.target.value;
                      setFormData({ ...formData, priority: value });
                    }}
                    className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="roadmap-target-date" className="block text-sm font-medium text-fg-muted mb-2">
                    Target Date
                  </label>
                  <input
                    id="roadmap-target-date"
                    type="date"
                    value={formData.target_date}
                    onChange={(e) => setFormData({ ...formData, target_date: e.target.value })}
                    className="w-full bg-fg/5 border border-fg/10 rounded-lg px-4 py-2 text-fg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="roadmap-progress" className="block text-sm font-medium text-fg-muted mb-2">
                  Progress: {formData.progress}%
                </label>
                <input
                  id="roadmap-progress"
                  type="range"
                  min="0"
                  max="100"
                  value={formData.progress}
                  onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                  className="w-full"
                  aria-valuenow={formData.progress}
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuetext={`${formData.progress} percent`}
                />
              </div>

              {formError && <p role="alert" className="rounded-lg border border-red-400/30 bg-red-500/10 p-3 text-sm text-ink-danger">{formError}</p>}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="flex-1 px-4 py-2 bg-fg/5 hover:bg-fg/10 text-fg rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 px-4 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {isSaving ? 'Saving…' : editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
