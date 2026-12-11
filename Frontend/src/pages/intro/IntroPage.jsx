import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import PageHeader from '../../components/layout/PageHeader';
import ConfirmDialog from '../../components/ConfirmDialog';
import MessageError from '../../components/MessageError';
import { Button } from '../../components/Button';
import { getKontak } from '../../api/kontak';
import { validateImageFile } from '../../utils/validation';
import {
  createHomepageIntro,
  deleteHomepageIntro,
  getHomepageIntrosAdmin,
  updateHomepageIntro,
} from '../../api/homepageIntro';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const EMPTY_FORM = {
  title: '',
  quote: '',
  description: '',
  image: '/image/intro.webp',
  urutan: 0,
  is_active: true,
};

function imageUrl(path) {
  if (!path || path.startsWith('/image/') || path.startsWith('http')) return path || '';
  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

function fetchContent() {
  return Promise.all([getHomepageIntrosAdmin(), getKontak()]);
}

export default function IntroPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [hotline, setHotline] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const previewUrl = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : imageUrl(form.image)),
    [form.image, imageFile]
  );

  useEffect(() => () => {
    if (imageFile && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
  }, [imageFile, previewUrl]);

  const load = async () => {
    try {
      setLoading(true);
      const [introData, contacts] = await fetchContent();
      setItems(Array.isArray(introData) ? introData : []);
      setHotline(Array.isArray(contacts) ? contacts[0]?.hotline || '' : '');
    } catch (err) {
      setError(err.message || 'Gagal memuat konten INTRO.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetchContent()
      .then(([introData, contacts]) => {
        if (!mounted) return;
        setItems(Array.isArray(introData) ? introData : []);
        setHotline(Array.isArray(contacts) ? contacts[0]?.hotline || '' : '');
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Gagal memuat konten INTRO.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const startNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, urutan: items.length });
    setImageFile(null);
    setError('');
    setSuccess('');
  };

  const edit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      quote: item.quote || '',
      description: item.description || '',
      image: item.image || '/image/intro.webp',
      urutan: item.urutan ?? 0,
      is_active: item.is_active,
    });
    setImageFile(null);
    setError('');
    setSuccess('');
  };

  const change = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const body = new FormData();
    body.append('title', form.title.trim());
    body.append('quote', form.quote.trim());
    body.append('description', form.description.trim());
    body.append('urutan', String(form.urutan));
    body.append('is_active', String(form.is_active));
    if (imageFile) body.append('image', imageFile);

    try {
      const saved = editingId
        ? await updateHomepageIntro(editingId, body)
        : await createHomepageIntro(body);
      setEditingId(saved.id);
      setForm({
        title: saved.title,
        quote: saved.quote || '',
        description: saved.description,
        image: saved.image || '/image/intro.webp',
        urutan: saved.urutan,
        is_active: saved.is_active,
      });
      setImageFile(null);
      setSuccess('Konten INTRO berhasil disimpan.');
      await load();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan konten INTRO.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      await deleteHomepageIntro(pendingDelete.id);
      if (editingId === pendingDelete.id) startNew();
      setSuccess('Konten INTRO berhasil dihapus.');
      await load();
    } catch (err) {
      setError(err.message || 'Gagal menghapus konten INTRO.');
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <PageHeader
          breadcrumb={[{ label: 'CMS' }, { label: 'Intro Landing Page' }]}
          title="Intro Landing Page"
          subtitle="Kelola beberapa konten INTRO yang tampil sebagai carousel di halaman depan."
          actions={
            <Button type="button" onClick={startNew}>
              + Tambah Intro
            </Button>
          }
        />

        <div className="mb-6 space-y-3">
          <MessageError message={error} onClose={() => setError('')} />
          <MessageError
            message={success}
            type="success"
            onClose={() => setSuccess('')}
          />
        </div>

        <div className="grid min-w-0 gap-6 xl:grid-cols-[1fr_1.1fr]">
          <section className="min-w-0 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">Daftar Intro</h2>
            <p className="mt-1 text-xs text-slate-500">
              Urutan menentukan posisi slide. Nonaktifkan untuk menyembunyikan slide.
            </p>

            {loading ? (
              <p className="mt-5 text-sm text-slate-500">Memuat konten...</p>
            ) : items.length ? (
              <div className="mt-5 space-y-3">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className={`overflow-hidden rounded-md border ${
                      editingId === item.id
                        ? 'border-red-300 ring-2 ring-red-50'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex gap-4 p-3">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-md bg-slate-100">
                        {item.image && (
                          <img
                            src={imageUrl(item.image)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700">
                            Urutan {item.urutan}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                              item.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                        <h3 className="mt-2 break-words text-sm font-bold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                          {item.description}
                        </p>
                        <div className="mt-2 flex gap-4 text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() => edit(item)}
                            className="text-blue-700 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(item)}
                            className="text-red-700 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-5 rounded-md bg-slate-50 p-4 text-sm text-slate-500">
                Belum ada item Intro. Tambahkan konten pertama melalui form.
              </p>
            )}
          </section>

          <form
            onSubmit={submit}
            className="min-w-0 space-y-5 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {editingId ? 'Edit Intro' : 'Intro Baru'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Kutipan boleh dikosongkan. Gambar JPG/PNG, maksimal 5 MB.
              </p>
            </div>

            <label className="block text-sm font-semibold text-slate-800">
              Judul *
              <input
                value={form.title}
                onChange={change('title')}
                maxLength={200}
                required
                className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-red-500"
              />
            </label>

            <label className="block text-sm font-semibold text-slate-800">
              Kutipan (opsional)
              <input
                value={form.quote}
                onChange={change('quote')}
                maxLength={300}
                className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-red-500"
              />
            </label>

            <label className="block text-sm font-semibold text-slate-800">
              Deskripsi *
              <textarea
                value={form.description}
                onChange={change('description')}
                rows={5}
                required
                className="mt-2 w-full resize-y rounded-md border border-slate-200 px-3 py-2.5 text-sm font-normal outline-none focus:border-red-500"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-800">
                Urutan
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.urutan}
                  onChange={change('urutan')}
                  required
                  className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2.5 text-sm font-normal"
                />
              </label>
              <label className="flex items-center gap-2 self-end rounded-md border border-slate-100 p-3 text-sm font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={Boolean(form.is_active)}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      is_active: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-red-700"
                />
                Tampilkan slide
              </label>
            </div>

            <label className="block text-sm font-semibold text-slate-800">
              Gambar Intro
              <div className="mt-2 flex min-h-48 items-center justify-center overflow-hidden rounded-md border-2 border-dashed border-slate-200 bg-slate-50 p-4">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview gambar Intro"
                    className="max-h-64 max-w-full object-contain"
                  />
                ) : (
                  <span className="text-sm font-normal text-slate-500">
                    Belum ada gambar
                  </span>
                )}
              </div>
              <input
                type="file"
                accept="image/jpeg,image/jpg,.jpg,.jpeg"
                onChange={(event) => {
                  const file = event.target.files?.[0] || null;
                  if (file && !validateImageFile(file).ok) {
                    event.target.value = '';
                    return;
                  }
                  setImageFile(file);
                }}
                className="mt-3 block w-full text-xs font-normal text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-red-50 file:px-3 file:py-2 file:font-semibold file:text-red-700"
              />
            </label>

            <div className="rounded-md border border-slate-100 bg-slate-50 p-4">
              <p className="text-sm font-semibold text-slate-800">Tombol Hotline</p>
              <p className="mt-1 text-sm text-slate-600">
                Nomor tujuan diambil dari CMS Kontak:
                {' '}
                <span className="font-semibold">{hotline || 'belum diatur'}</span>
              </p>
              <Link
                to="/admin/kontak"
                className="mt-2 inline-block text-sm font-semibold text-red-700 hover:underline"
              >
                Atur nomor di CMS Kontak
              </Link>
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Intro'}
              </Button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={remove}
        message={`Intro "${pendingDelete?.title || ''}" akan dihapus.`}
      />
    </DashboardLayout>
  );
}
