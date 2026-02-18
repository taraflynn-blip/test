import React, { useEffect, useState, useCallback } from 'react';
import * as api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import {
  Lightbulb, Plus, ThumbsUp, ThumbsDown, Loader2, AlertCircle,
  CheckCircle2, XCircle, Calendar, Trash2, Filter, TrendingUp
} from 'lucide-react';

interface Topic {
  id: string; title: string; description: string; submitted_by: string;
  submitter_name: string; status: string; created_at: string;
  score: number; upvotes: number; downvotes: number; user_vote: number;
}

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  open:      { label: 'Open',      color: 'bg-blue-100 text-blue-700' },
  approved:  { label: 'Approved',  color: 'bg-green-100 text-green-700' },
  rejected:  { label: 'Rejected',  color: 'bg-red-100 text-red-600' },
  scheduled: { label: 'Scheduled', color: 'bg-purple-100 text-purple-700' },
};

type SortKey = 'score' | 'newest' | 'oldest';

export default function TopicsPage() {
  const { isAdmin } = useAuth();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSubmit, setShowSubmit] = useState(false);
  const [form, setForm] = useState({ title: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [voting, setVoting] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Topic | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('score');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getTopics();
      setTopics(res.data);
    } catch {
      setError('Failed to load topics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createTopic(form);
      setShowSubmit(false);
      setForm({ title: '', description: '' });
      await load();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to submit topic');
    } finally {
      setSaving(false);
    }
  };

  const handleVote = async (topic: Topic, newVote: 1 | -1) => {
    const vote = topic.user_vote === newVote ? 0 : newVote;
    setVoting(topic.id);
    try {
      const res = await api.voteTopic(topic.id, vote as 1 | -1 | 0);
      setTopics((prev) => prev.map((t) => t.id === topic.id ? res.data : t));
    } catch {
      alert('Failed to vote');
    } finally {
      setVoting(null);
    }
  };

  const handleStatusChange = async (topic: Topic, status: string) => {
    try {
      const res = await api.updateTopicStatus(topic.id, status);
      setTopics((prev) => prev.map((t) => t.id === topic.id ? res.data : t));
    } catch {
      alert('Failed to update status');
    }
  };

  const handleDelete = async (topic: Topic) => {
    try {
      await api.deleteTopic(topic.id);
      setDeleteConfirm(null);
      setTopics((prev) => prev.filter((t) => t.id !== topic.id));
    } catch {
      alert('Failed to delete topic');
    }
  };

  const filtered = topics
    .filter((t) => filterStatus === 'all' || t.status === filterStatus)
    .sort((a, b) => {
      if (sort === 'score') return b.score - a.score;
      if (sort === 'newest') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Training Topic Ideas</h1>
          <p className="text-gray-500 text-sm mt-0.5">Submit ideas and vote on what you'd like to learn</p>
        </div>
        <button onClick={() => setShowSubmit(true)} className="btn-primary">
          <Plus size={18} /> Submit Idea
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-gray-400" />
          <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
            {['all', 'open', 'approved', 'scheduled', 'rejected'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors capitalize ${
                  filterStatus === s ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {s === 'all' ? 'All' : STATUS_CONFIG[s]?.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <TrendingUp size={15} className="text-gray-400" />
          <select
            className="text-sm border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            <option value="score">Top Voted</option>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total', count: topics.length, color: 'text-gray-700' },
          { label: 'Open', count: topics.filter((t) => t.status === 'open').length, color: 'text-blue-600' },
          { label: 'Approved', count: topics.filter((t) => t.status === 'approved').length, color: 'text-green-600' },
          { label: 'Scheduled', count: topics.filter((t) => t.status === 'scheduled').length, color: 'text-purple-600' },
        ].map(({ label, count, color }) => (
          <div key={label} className="card p-3 text-center">
            <p className={`text-xl font-bold ${color}`}>{count}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Topics list */}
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
          <Lightbulb size={40} className="mx-auto mb-3 opacity-40" />
          <p className="font-medium">No topics yet</p>
          <p className="text-sm mt-1">Be the first to submit a training idea!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((topic) => {
            const sc = STATUS_CONFIG[topic.status] || STATUS_CONFIG.open;
            const isVoting = voting === topic.id;
            return (
              <div key={topic.id} className="card p-4 flex gap-4">
                {/* Vote column */}
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleVote(topic, 1)}
                    disabled={isVoting}
                    className={`p-2 rounded-lg transition-colors ${
                      topic.user_vote === 1
                        ? 'bg-green-100 text-green-600'
                        : 'text-gray-400 hover:bg-green-50 hover:text-green-500'
                    }`}
                    title="Upvote"
                  >
                    <ThumbsUp size={16} />
                  </button>
                  <span className={`text-sm font-bold ${
                    topic.score > 0 ? 'text-green-600' : topic.score < 0 ? 'text-red-500' : 'text-gray-500'
                  }`}>
                    {topic.score > 0 ? `+${topic.score}` : topic.score}
                  </span>
                  <button
                    onClick={() => handleVote(topic, -1)}
                    disabled={isVoting}
                    className={`p-2 rounded-lg transition-colors ${
                      topic.user_vote === -1
                        ? 'bg-red-100 text-red-500'
                        : 'text-gray-400 hover:bg-red-50 hover:text-red-400'
                    }`}
                    title="Downvote"
                  >
                    <ThumbsDown size={16} />
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${sc.color}`}>{sc.label}</span>
                      </div>
                      <h3 className="font-semibold text-gray-900">{topic.title}</h3>
                      {topic.description && (
                        <p className="text-sm text-gray-500 mt-1 leading-relaxed">{topic.description}</p>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={topic.status}
                          onChange={(e) => handleStatusChange(topic, e.target.value)}
                          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="open">Open</option>
                          <option value="approved">Approved</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="rejected">Rejected</option>
                        </select>
                        <button
                          onClick={() => setDeleteConfirm(topic)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                    <span>Submitted by <strong className="text-gray-600">{topic.submitter_name}</strong></span>
                    <span className="flex items-center gap-1">
                      <Calendar size={11} />
                      {new Date(topic.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                    <span className="flex items-center gap-1 text-green-500">
                      <ThumbsUp size={11} /> {topic.upvotes}
                    </span>
                    <span className="flex items-center gap-1 text-red-400">
                      <ThumbsDown size={11} /> {topic.downvotes}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submit Idea Modal */}
      {showSubmit && (
        <Modal title="Submit a Training Idea" onClose={() => setShowSubmit(false)} size="md">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-700 flex items-start gap-2">
              <Lightbulb size={16} className="mt-0.5 shrink-0" />
              <p>Have a great training topic idea? Share it with the team! Others can upvote topics they want to see covered.</p>
            </div>
            <div>
              <label className="label">Topic Title *</label>
              <input
                className="input"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
                placeholder="e.g. Advanced Troubleshooting Techniques"
                autoFocus
              />
            </div>
            <div>
              <label className="label">Description (optional)</label>
              <textarea
                className="input resize-none"
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what this training would cover, why it's valuable, and any specific aspects you'd like addressed..."
              />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button type="button" className="btn-secondary" onClick={() => setShowSubmit(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <><Loader2 size={16} className="animate-spin" /> Submitting...</> : 'Submit Idea'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <Modal title="Delete Topic" onClose={() => setDeleteConfirm(null)} size="sm">
          <p className="text-gray-600 mb-6">
            Delete "<strong>{deleteConfirm.title}</strong>"? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
