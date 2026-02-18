import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import * as api from '../api/client';
import Modal from '../components/Modal';
import {
  Plus, Calendar, Clock, CheckCircle2, XCircle, BookOpen,
  Tag, Users, Loader2, ChevronRight, Edit2, Trash2, AlertCircle
} from 'lucide-react';

interface Presenter { id: string; name: string; email: string; }
interface Training {
  id: string; title: string; description: string; scheduled_date: string;
  status: string; topic_area: string; recording_url: string; notes: string;
  created_by: string; presenters: Presenter[];
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  planned:     { label: 'Planned',     color: 'bg-blue-100 text-blue-700',   icon: <Clock size={12} /> },
  in_progress: { label: 'In Progress', color: 'bg-yellow-100 text-yellow-700', icon: <BookOpen size={12} /> },
  completed:   { label: 'Completed',   color: 'bg-green-100 text-green-700', icon: <CheckCircle2 size={12} /> },
  cancelled:   { label: 'Cancelled',   color: 'bg-gray-100 text-gray-500',   icon: <XCircle size={12} /> },
};

interface TrainingFormData {
  title: string; description: string; scheduled_date: string;
  status: string; topic_area: string; notes: string; presenter_ids: string[];
}

const EMPTY_FORM: TrainingFormData = {
  title: '', description: '', scheduled_date: '', status: 'planned',
  topic_area: '', notes: '', presenter_ids: [],
};

export default function TrainingsPage() {
  const { isAdmin } = useAuth();
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [presenters, setPresenters] = useState<Presenter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TrainingFormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tRes, pRes] = await Promise.all([api.getTrainings(), isAdmin ? api.getPresenters() : Promise.resolve({ data: [] })]);
      setTrainings(tRes.data);
      setPresenters(pRes.data);
    } catch {
      setError('Failed to load trainings.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (t: Training) => {
    setEditingId(t.id);
    setForm({
      title: t.title || '', description: t.description || '',
      scheduled_date: t.scheduled_date ? t.scheduled_date.split('T')[0] : '',
      status: t.status || 'planned', topic_area: t.topic_area || '',
      notes: t.notes || '', presenter_ids: t.presenters.map((p) => p.id),
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.updateTraining(editingId, form);
      } else {
        await api.createTraining(form);
      }
      setShowForm(false);
      await load();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to save training');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTraining(id);
      setDeleteConfirm(null);
      await load();
    } catch {
      alert('Failed to delete training');
    }
  };

  const togglePresenter = (id: string) => {
    setForm((f) => ({
      ...f,
      presenter_ids: f.presenter_ids.includes(id)
        ? f.presenter_ids.filter((x) => x !== id)
        : [...f.presenter_ids, id],
    }));
  };

  const filtered = filter === 'all' ? trainings : trainings.filter((t) => t.status === filter);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">TGIT Trainings</h1>
          <p className="text-gray-500 text-sm mt-0.5">Weekly customer success training sessions</p>
        </div>
        {isAdmin && (
          <button onClick={openCreate} className="btn-primary">
            <Plus size={18} /> New Training
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-lg w-fit mb-6">
        {['all', 'planned', 'in_progress', 'completed', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              filter === s ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {s === 'all' ? 'All' : STATUS_CONFIG[s]?.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-400">
          <Loader2 size={28} className="animate-spin" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle size={18} /> {error}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <BookOpen size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No trainings found</p>
          {isAdmin && <p className="text-sm mt-1">Create your first training to get started.</p>}
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((t) => {
            const sc = STATUS_CONFIG[t.status] || STATUS_CONFIG.planned;
            return (
              <div key={t.id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-1">
                      <span className={`badge ${sc.color} gap-1`}>
                        {sc.icon} {sc.label}
                      </span>
                      {t.topic_area && (
                        <span className="badge bg-purple-50 text-purple-700">
                          <Tag size={10} className="mr-1" />{t.topic_area}
                        </span>
                      )}
                    </div>
                    <Link to={`/trainings/${t.id}`} className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors">
                      {t.title}
                    </Link>
                    {t.description && <p className="text-gray-500 text-sm mt-1 line-clamp-2">{t.description}</p>}

                    <div className="flex flex-wrap items-center gap-4 mt-3">
                      {t.scheduled_date && (
                        <span className="flex items-center gap-1.5 text-sm text-gray-500">
                          <Calendar size={14} />
                          {new Date(t.scheduled_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      )}
                      {t.presenters.length > 0 && (
                        <span className="flex items-center gap-1.5 text-sm text-gray-500">
                          <Users size={14} />
                          {t.presenters.map((p) => p.name).join(', ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link to={`/trainings/${t.id}`} className="btn-secondary !px-2.5 !py-1.5 text-xs">
                      View <ChevronRight size={14} />
                    </Link>
                    {isAdmin && (
                      <>
                        <button onClick={() => openEdit(t)} className="btn-secondary !px-2.5 !py-1.5">
                          <Edit2 size={14} />
                        </button>
                        <button onClick={() => setDeleteConfirm(t.id)} className="btn-secondary !px-2.5 !py-1.5 text-red-600 hover:bg-red-50 hover:border-red-200">
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showForm && (
        <Modal title={editingId ? 'Edit Training' : 'New Training'} onClose={() => setShowForm(false)} size="lg">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="label">Title *</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="e.g. Onboarding Best Practices" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Scheduled Date</label>
                <input type="date" className="input" value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} />
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <div>
              <label className="label">Topic Area</label>
              <input className="input" value={form.topic_area} onChange={(e) => setForm({ ...form, topic_area: e.target.value })} placeholder="e.g. Product, Process, Technical" />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input resize-none" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will this training cover?" />
            </div>
            <div>
              <label className="label">Notes</label>
              <textarea className="input resize-none" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Internal notes, resources, etc." />
            </div>
            <div>
              <label className="label">Presenters</label>
              <div className="border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-48 overflow-y-auto">
                {presenters.length === 0 ? (
                  <p className="text-sm text-gray-400 p-3">No presenters available. Add users with presenter or admin roles first.</p>
                ) : (
                  presenters.map((p) => (
                    <label key={p.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer">
                      <input type="checkbox" checked={form.presenter_ids.includes(p.id)} onChange={() => togglePresenter(p.id)} className="rounded" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.email}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : editingId ? 'Save Changes' : 'Create Training'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <Modal title="Delete Training" onClose={() => setDeleteConfirm(null)} size="sm">
          <p className="text-gray-600 mb-6">Are you sure you want to delete this training? This action cannot be undone.</p>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
