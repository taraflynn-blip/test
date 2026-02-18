import React, { useEffect, useState, useCallback } from 'react';
import * as api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import { Plus, Users, Shield, Mic, Eye, Trash2, Edit2, Loader2, AlertCircle, Search } from 'lucide-react';

interface User { id: string; name: string; email: string; role: string; created_at: string; }

const ROLE_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  admin:     { label: 'Admin',     color: 'bg-red-100 text-red-700',    icon: <Shield size={12} /> },
  presenter: { label: 'Presenter', color: 'bg-blue-100 text-blue-700',  icon: <Mic size={12} /> },
  viewer:    { label: 'Viewer',    color: 'bg-gray-100 text-gray-600',  icon: <Eye size={12} /> },
};

interface CreateForm { name: string; email: string; password: string; role: string; }

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editRole, setEditRole] = useState<{ user: User; role: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<User | null>(null);
  const [form, setForm] = useState<CreateForm>({ name: '', email: '', password: '', role: 'viewer' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getUsers();
      setUsers(res.data);
    } catch {
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createUser(form);
      setShowCreate(false);
      setForm({ name: '', email: '', password: '', role: 'viewer' });
      await load();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to create user');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleUpdate = async () => {
    if (!editRole) return;
    setSaving(true);
    try {
      await api.updateUserRole(editRole.user.id, editRole.role);
      setEditRole(null);
      await load();
    } catch {
      alert('Failed to update role');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user: User) => {
    try {
      await api.deleteUser(user.id);
      setDeleteConfirm(null);
      await load();
    } catch {
      alert('Failed to delete user');
    }
  };

  const filtered = users.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const counts = {
    admin: users.filter((u) => u.role === 'admin').length,
    presenter: users.filter((u) => u.role === 'presenter').length,
    viewer: users.filter((u) => u.role === 'viewer').length,
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage access control and roles</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={18} /> Add User
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {Object.entries(counts).map(([role, count]) => {
          const rc = ROLE_CONFIG[role];
          return (
            <div key={role} className="card p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{rc.label}s</p>
                  <p className="text-2xl font-bold text-gray-900 mt-0.5">{count}</p>
                </div>
                <span className={`badge ${rc.color} gap-1 text-sm py-1 px-2.5`}>{rc.icon} {rc.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          className="input pl-9"
          placeholder="Search users by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48 text-gray-400">
          <Loader2 size={28} className="animate-spin" />
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertCircle size={18} /> {error}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">User</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Role</th>
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Joined</th>
                <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((u) => {
                const rc = ROLE_CONFIG[u.role] || ROLE_CONFIG.viewer;
                const isMe = u.id === currentUser?.id;
                return (
                  <tr key={u.id} className={`hover:bg-gray-50 ${isMe ? 'bg-blue-50/40' : ''}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-blue-700 text-xs font-bold">{u.name.charAt(0)}</span>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{u.name} {isMe && <span className="text-xs text-blue-500">(you)</span>}</p>
                          <p className="text-xs text-gray-400">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${rc.color} gap-1`}>{rc.icon} {rc.label}</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {!isMe && (
                          <>
                            <button
                              onClick={() => setEditRole({ user: u, role: u.role })}
                              className="btn-secondary !px-2.5 !py-1.5 text-xs"
                              title="Change role"
                            >
                              <Edit2 size={14} /> Role
                            </button>
                            <button
                              onClick={() => setDeleteConfirm(u)}
                              className="btn-secondary !px-2.5 !py-1.5 text-red-600 hover:bg-red-50 hover:border-red-200"
                              title="Delete user"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-10 text-gray-400 text-sm">
                    No users found matching your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create User Modal */}
      {showCreate && (
        <Modal title="Add New User" onClose={() => setShowCreate(false)} size="sm">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="label">Full Name *</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Jane Smith" />
            </div>
            <div>
              <label className="label">Email *</label>
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="jane@example.com" />
            </div>
            <div>
              <label className="label">Password *</label>
              <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required placeholder="Min. 6 characters" minLength={6} />
            </div>
            <div>
              <label className="label">Role *</label>
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="viewer">Viewer</option>
                <option value="presenter">Presenter</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Role Modal */}
      {editRole && (
        <Modal title={`Change Role — ${editRole.user.name}`} onClose={() => setEditRole(null)} size="sm">
          <div className="space-y-4">
            <p className="text-sm text-gray-500">Select a new role for <strong>{editRole.user.name}</strong>.</p>
            <div className="space-y-2">
              {['viewer', 'presenter', 'admin'].map((r) => {
                const rc = ROLE_CONFIG[r];
                return (
                  <label key={r} className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${editRole.role === r ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <input type="radio" name="role" value={r} checked={editRole.role === r} onChange={() => setEditRole({ ...editRole, role: r })} className="sr-only" />
                    <span className={`badge ${rc.color} gap-1`}>{rc.icon} {rc.label}</span>
                    <span className="text-sm text-gray-600">
                      {r === 'admin' && 'Full access: manage trainings, users, and topics'}
                      {r === 'presenter' && 'Can view and manage tagged trainings; vote on topics'}
                      {r === 'viewer' && 'Can submit ideas and vote on topics only'}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <button className="btn-secondary" onClick={() => setEditRole(null)}>Cancel</button>
              <button className="btn-primary" onClick={handleRoleUpdate} disabled={saving}>
                {saving ? <><Loader2 size={16} className="animate-spin" /> Saving...</> : 'Update Role'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <Modal title="Delete User" onClose={() => setDeleteConfirm(null)} size="sm">
          <p className="text-gray-600 mb-6">
            Are you sure you want to delete <strong>{deleteConfirm.name}</strong>? This cannot be undone.
          </p>
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => handleDelete(deleteConfirm)}>Delete User</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
