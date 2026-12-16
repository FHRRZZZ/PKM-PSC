import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '../../components/Button';
import ConfirmDialog from '../../components/ConfirmDialog';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/layout/PageHeader';
import SearchInput from '../../components/SearchInput';
import { createAdmin, deleteAdmin, getAdmins, updateAdmin } from '../../api/admins';

const emptyForm = { username: '', email: '', password: '' };

function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak valid';

  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(date);
}

export default function AdminAccountsPage() {
  const [admins, setAdmins] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [pendingDelete, setPendingDelete] = useState(null);

  const loadAdmins = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setAdmins(await getAdmins());
    } catch (requestError) {
      setError(requestError.message || 'Gagal memuat daftar akun admin.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchAdmins = async () => {
      try {
        const data = await getAdmins();
        if (isMounted) {
          setAdmins(data);
          setError('');
        }
      } catch (requestError) {
        if (isMounted) {
          setError(requestError.message || 'Gagal memuat daftar akun admin.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAdmins();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredAdmins = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    if (!searchTerm) return admins;

    return admins.filter((admin) =>
      `${admin.username} ${admin.email}`.toLowerCase().includes(searchTerm),
    );
  }, [admins, query]);

  const openCreateForm = () => {
    setEditingAdmin(null);
    setForm(emptyForm);
    setIsFormOpen(true);
    setError('');
    setSuccess('');
  };

  const openEditForm = (admin) => {
    setEditingAdmin(admin);
    setForm({ username: admin.username, email: admin.email, password: '' });
    setIsFormOpen(true);
    setError('');
    setSuccess('');
  };

  const closeForm = () => {
    if (saving) return;
    setIsFormOpen(false);
    setEditingAdmin(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      if (editingAdmin) {
        const payload = {
          username: form.username,
          email: form.email,
        };
        if (form.password) payload.password = form.password;
        await updateAdmin(editingAdmin.id, payload);
      } else {
        await createAdmin(form);
      }

      setEditingAdmin(null);
      setForm(emptyForm);
      setIsFormOpen(false);
      await loadAdmins();
      setSuccess(editingAdmin ? 'Akun admin berhasil diperbarui.' : 'Akun admin berhasil ditambahkan.');
    } catch (requestError) {
      setError(requestError.message || 'Gagal menyimpan akun admin.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete || deleting) return;

    setDeleting(true);
    setError('');
    setSuccess('');

    try {
      await deleteAdmin(pendingDelete.id);
      setPendingDelete(null);
      await loadAdmins();
      setSuccess('Akun admin berhasil dihapus.');
    } catch (requestError) {
      setError(requestError.message || 'Gagal menghapus akun admin.');
      setPendingDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <PageHeader
          breadcrumb={[{ label: 'Admin', to: '/admin' }, { label: 'Kelola Admin' }]}
          title="Kelola Akun Admin"
          subtitle="Tambah, perbarui, atau hapus akun admin biasa. Akun superadmin tidak dikelola dari halaman ini."
        />

        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
            {success}
          </div>
        )}

        <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="w-full min-w-0 sm:flex-1">
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari username atau email..."
              />
              <p className="mt-2 text-xs text-slate-500">
                {filteredAdmins.length} akun admin
              </p>
            </div>
            <Button type="button" onClick={openCreateForm}>
              Tambah akun admin
            </Button>
          </div>

          {loading ? (
            <p className="p-6 text-sm text-slate-500">Memuat daftar akun admin...</p>
          ) : filteredAdmins.length === 0 ? (
            <div className="p-8 text-center sm:p-10">
              <p className="text-sm font-medium text-slate-700">
                {query ? 'Akun admin tidak ditemukan.' : 'Belum ada akun admin.'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {query ? 'Coba kata kunci lain.' : 'Tambahkan akun admin untuk mulai mengelolanya.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[640px] w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Username</th>
                    <th className="px-5 py-3 font-bold">Email</th>
                    <th className="px-5 py-3 font-bold">Dibuat</th>
                    <th className="px-5 py-3 text-right font-bold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAdmins.map((admin) => (
                    <tr key={admin.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-800">{admin.username}</td>
                      <td className="px-5 py-4 text-slate-600">{admin.email}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(admin.createdAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className="w-auto px-3 py-2 text-xs"
                            onClick={() => openEditForm(admin)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            className="w-auto px-3 py-2 text-xs"
                            onClick={() => setPendingDelete(admin)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-form-title"
            className="my-auto w-full max-w-lg rounded-md bg-white p-5 shadow-xl sm:p-6"
          >
            <h2 id="admin-form-title" className="text-lg font-bold text-slate-900">
              {editingAdmin ? 'Edit akun admin' : 'Tambah akun admin'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Role akun ditetapkan sebagai admin dan tidak dapat diubah di halaman ini.
            </p>
            {error && (
              <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {error}
              </p>
            )}

            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="admin-username" className="block text-sm font-medium text-slate-700">
                  Username
                </label>
                <input
                  id="admin-username"
                  name="username"
                  autoComplete="username"
                  required
                  value={form.username}
                  onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                />
              </div>

              <div>
                <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700">
                  Email
                </label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
                  {editingAdmin ? 'Password baru (opsional)' : 'Password awal'}
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required={!editingAdmin}
                  minLength={12}
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder={editingAdmin ? 'Kosongkan jika tidak ingin mengganti' : 'Minimal 12 karakter'}
                  className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
                />
                <p className="mt-1 text-xs text-slate-500">Password minimal 12 karakter.</p>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={closeForm} disabled={saving}>
                  Batal
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? 'Menyimpan...' : editingAdmin ? 'Simpan perubahan' : 'Tambah akun'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Hapus akun admin"
        message={`Akun "${pendingDelete?.username || ''}" akan dihapus permanen.`}
        confirmText={deleting ? 'Menghapus...' : 'Hapus'}
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
      />
    </DashboardLayout>
  );
}
