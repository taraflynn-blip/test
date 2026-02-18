import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import * as api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import {
  ArrowLeft, Calendar, Users, Tag, BookOpen, CheckCircle2,
  Clock, XCircle, Link2, FileText, Loader2, AlertCircle
} from 'lucide-react';

interface Training {
  id: string; title: string; description: string; scheduled_date: string;
  status: string; topic_area: string; recording_url: string; notes: string;
  presenters: { id: string; name: string; email: string }[];
  created_at: string;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  planned:     { label: 'Planned',     color: 'bg-blue-100 text-blue-700',   icon: <Clock size={14} /> },
  in_progress: { label: 'In Progress', color: 'bg-yellow-100 text-yellow-700', icon: <BookOpen size={14} /> },
  completed:   { label: 'Completed',   color: 'bg-green-100 text-green-700', icon: <CheckCircle2 size={14} /> },
  cancelled:   { label: 'Cancelled',   color: 'bg-gray-100 text-gray-500',   icon: <XCircle size={14} /> },
};

export default function TrainingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const [training, setTraining] = useState<Training | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.getTraining(id)
      .then((res) => setTraining(res.data))
      .catch(() => setError('Training not found or you do not have access.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-gray-400">
      <Loader2 size={28} className="animate-spin" />
    </div>
  );

  if (error || !training) return (
    <div className="p-6">
      <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
        <AlertCircle size={18} /> {error || 'Training not found'}
      </div>
      <Link to="/trainings" className="btn-secondary mt-4 w-fit">
        <ArrowLeft size={16} /> Back to Trainings
      </Link>
    </div>
  );

  const sc = STATUS_CONFIG[training.status] || STATUS_CONFIG.planned;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link to="/trainings" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft size={16} /> Back to Trainings
      </Link>

      <div className="card p-6 mb-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className={`badge ${sc.color} gap-1.5`}>{sc.icon} {sc.label}</span>
              {training.topic_area && (
                <span className="badge bg-purple-50 text-purple-700">
                  <Tag size={10} className="mr-1" />{training.topic_area}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{training.title}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
          {/* Left column */}
          <div className="space-y-5">
            {training.description && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <FileText size={14} /> Description
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">{training.description}</p>
              </div>
            )}

            {training.notes && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1.5">Notes</h3>
                <p className="text-gray-600 text-sm leading-relaxed bg-gray-50 p-3 rounded-lg">{training.notes}</p>
              </div>
            )}

            {training.recording_url && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Link2 size={14} /> Recording
                </h3>
                <a href={training.recording_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-sm break-all">
                  {training.recording_url}
                </a>
              </div>
            )}
          </div>

          {/* Right column */}
          <div className="space-y-5">
            {training.scheduled_date && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Calendar size={14} /> Scheduled Date
                </h3>
                <p className="text-gray-600 text-sm">
                  {new Date(training.scheduled_date).toLocaleDateString('en-US', {
                    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'
                  })}
                </p>
              </div>
            )}

            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                <Users size={14} /> Presenters ({training.presenters.length})
              </h3>
              {training.presenters.length === 0 ? (
                <p className="text-gray-400 text-sm">No presenters assigned</p>
              ) : (
                <div className="space-y-2">
                  {training.presenters.map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5 p-2.5 bg-gray-50 rounded-lg">
                      <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                        <span className="text-blue-700 text-xs font-bold">{p.name.charAt(0)}</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-1.5">Created</h3>
              <p className="text-gray-500 text-sm">
                {new Date(training.created_at).toLocaleDateString('en-US', {
                  month: 'long', day: 'numeric', year: 'numeric'
                })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
