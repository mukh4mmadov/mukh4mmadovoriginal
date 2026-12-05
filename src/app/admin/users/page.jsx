"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Users, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { downloadCsv } from '@/lib/admin/csv.mjs';
import { usersRepository } from '@/lib/supabase/repositories/users.repository';
import { AdminPageError, AdminPageLoading } from '@/components/admin/AdminPageStatus';
import { AdminPageHeader } from '@/components/admin/AdminUI';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setError('');
      const data = await usersRepository.getAllUsers();
      const { data: profiles } = await supabase.from('profiles').select('id, created_at, is_admin');
      const byId = new Map((profiles || []).map((profile) => [profile.id, profile]));
      setUsers(data.map((user) => ({ ...user, ...(byId.get(user.user_id || user.id) ? { joined_at: byId.get(user.user_id || user.id).created_at, is_admin: byId.get(user.user_id || user.id).is_admin } : {}) })));
    } catch (err) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter((user) => !query || [user.email, user.full_name, user.username]
    .some((value) => value?.toLowerCase().includes(query)));

  if (loading) {
    return <div><AdminPageHeader icon={Users} title="Users" /><AdminPageLoading label="Loading users" /></div>;
  }

  if (error) {
    return <div><AdminPageHeader icon={Users} title="Users" /><AdminPageError message={error} onRetry={() => window.location.reload()} /></div>;
  }

  return (
    <div>
      <AdminPageHeader icon={Users} title="Users" description="Registered learners (guest profiles are excluded), most recently active first. Open a learner to see everything they have done. Attempt figures use exact saved attempts; older progress without question-level records is not included." />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search users by name, email, or username"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users by name, email, or username..."
            className="min-h-11 w-full bg-fg/5 border border-fg/10 rounded-lg pl-10 pr-4 py-2 text-fg placeholder:text-fg-faint focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <p className="shrink-0 text-sm text-fg-subtle" aria-live="polite">
          {query ? `${filteredUsers.length} of ${users.length} learners` : `${users.length} learners`}
        </p>
        <button
          type="button"
          onClick={() => downloadCsv(`learners-${new Date().toISOString().slice(0, 10)}.csv`, filteredUsers, [
            { label: 'Name', value: (u) => u.full_name },
            { label: 'Username', value: (u) => u.username },
            { label: 'Email', value: (u) => u.email },
            { label: 'Joined', value: (u) => u.joined_at },
            { label: 'Admin', value: (u) => (u.is_admin ? 'yes' : 'no') },
            { label: 'Saved attempts', value: (u) => u.passages_completed ?? 0 },
            { label: 'Accuracy %', value: (u) => (u.average_score != null ? Math.round(u.average_score) : '') },
            { label: 'Last saved attempt', value: (u) => u.last_activity },
            { label: 'User id', value: (u) => u.user_id || u.id },
          ])}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-fg/10 px-3 text-sm text-fg hover:bg-fg/5"
        >
          <Download size={15} aria-hidden="true" /> Export CSV
        </button>
      </div>

      <div className="max-w-full overflow-x-auto rounded-xl border border-fg/10 bg-fg/5" role="region" aria-label="Users table" tabIndex={0}>
        <table className="w-full min-w-[793px]">
          <thead>
            <tr className="border-b border-fg/10">
              <th className="text-left p-4 text-sm font-medium text-fg-subtle">User</th>
              <th className="text-left p-4 text-sm font-medium text-fg-subtle">Email</th>
              <th className="text-center p-4 text-sm font-medium text-fg-subtle">Saved Attempts</th>
              <th className="text-center p-4 text-sm font-medium text-fg-subtle">Accuracy</th>
              <th className="text-center p-4 text-sm font-medium text-fg-subtle">Last Saved Attempt</th>
              <th className="text-center p-4 text-sm font-medium text-fg-subtle">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center p-8 text-fg-subtle">
                  {query ? 'No learners match your search.' : 'No registered learners yet.'}
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.user_id || user.id} className="border-b border-fg/10 hover:bg-fg/5 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-brand-500/20 rounded-full flex items-center justify-center">
                        <Users size={20} className="text-ink-brand" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-medium text-fg"><Link href={`/admin/users/${user.user_id || user.id}`} className="underline-offset-2 hover:text-ink-brand hover:underline">{user.full_name || user.email || 'Unknown'}</Link>{user.is_admin && <span className="ml-2 rounded-full bg-brand-500/20 px-2 py-0.5 text-xs font-semibold text-ink-brand">Admin</span>}</p>
                        {user.username && (
                          <p className="text-xs text-fg-subtle">@{user.username}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-fg-muted">{user.email}{user.joined_at && <p className="text-xs text-fg-faint">Joined {new Date(user.joined_at).toLocaleDateString()}</p>}</td>
                  <td className="p-4 text-center text-sm text-fg">{user.passages_completed ?? 0}</td>
                  <td className="p-4 text-center text-sm text-fg">
                    {user.average_score != null ? `${Math.round(user.average_score)}%` : 'N/A'}
                  </td>
                  <td className="p-4 text-center text-sm text-fg-subtle">
                    {user.last_activity ? new Date(user.last_activity).toLocaleDateString() : 'Never'}
                  </td>
                  <td className="p-4 text-center">
                    <Link href={`/admin/users/${user.user_id || user.id}`} className="inline-flex min-h-9 items-center rounded-lg bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-600" aria-label={`Open ${user.full_name || user.email || 'this learner'}`}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
