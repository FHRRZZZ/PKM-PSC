import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Button } from '../../components/Button';
import MessageError from '../../components/MessageError';
import SearchInput from '../../components/SearchInput';
import {
  createUlasan,
  deleteUlasan,
  getUlasanAdmin,
  updateUlasan,
} from '../../api/ulasan';

const emptyForm = {
  nama_lengkap: '',
  lokasi: '',
  rating: 5,
  teks: '',
  tag: '',
  jumlah_apresiasi: 0,
  balasan: '',
  warna_biru: false,
  status: 'draft',
  urutan: 0,
};

const statusStyle = {
  draft: 'bg-amber-100 text-amber-700',
  terbit: 'bg-emerald-100 text-emerald-700',
  arsip: 'bg-slate-100 text-slate-600',
};

export default function UlasanPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('semua');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setItems(await getUlasanAdmin());
    } catch (err) {
      setError(err.message || 'Gagal memuat ulasan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => items.filter((item) => {
    const matchesStatus = statusFilter === 'semua' || item.status === statusFilter;
    const haystack = `${item.nama_lengkap || ''} ${item.lokasi || ''} ${item.teks || ''}`.toLowerCase();
    return matchesStatus && haystack.includes(query.trim().toLowerCase());
  }), [items, query, statusFilter]);

  const edit = (item) => {
    setEditing(item);
    setForm({
      nama_lengkap: item.nama_lengkap || '',
      lokasi: item.lokasi || '',
      rating: item.rating || 5,
      teks: item.teks || '',
      tag: item.tag || '',
      jumlah_apresiasi: item.jumlah_apresiasi || 0,
      balasan: item.balasan || '',
      warna_biru: Boolean(item.warna_biru),
      status: item.status || 'draft',
      urutan: item.urutan || 0,
    });
  };

  const cancel = () => {
    setEditing(null);
    setForm(emptyForm);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        ...form,
        rating: Number(form.rating),
        jumlah_apresiasi: Number(form.jumlah_apresiasi),
        urutan: Number(form.urutan),
      };
      if (editing) await updateUlasan(editing.id, body);
      else await createUlasan(body);
      cancel();
      await load();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan ulasan.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus ulasan dari ${item.nama_lengkap}?`)) return;
    try {
      await deleteUlasan(item.id);
      await load();
      if (editing?.id === item.id) cancel();
    } catch (err) {
      setError(err.message || 'Gagal menghapus ulasan.');
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <div className="mb-6">
          <p className="text-xs text-slate-500">Admin &gt; <b className="text-slate-800">Ulasan</b></p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">CMS Ulasan Pengguna</h1>
          <p className="mt-1 text-sm text-slate-500">Kelola ulasan masyarakat dan balasan PSC 119 yang tampil di landing page.</p>
        </div>

        <MessageError message={error} onClose={() => setError('')} />

        <form onSubmit={submit} className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900">{editing ? 'Edit Ulasan' : 'Tambah Ulasan'}</h2>
            {editing && <button type="button" onClick={cancel} className="text-sm font-semibold text-slate-500 hover:text-slate-800">Batal</button>}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">Nama Lengkap (tersimpan rahasia)
              <input required value={form.nama_lengkap} onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Lokasi
              <input value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Rating
              <select value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal">
                {[1, 2, 3, 4, 5].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700 md:col-span-2">Teks Ulasan
              <textarea required rows={4} value={form.teks} onChange={(e) => setForm({ ...form, teks: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Tag Layanan
              <input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Jumlah Apresiasi
              <input type="number" min="0" value={form.jumlah_apresiasi} onChange={(e) => setForm({ ...form, jumlah_apresiasi: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700 md:col-span-2">Balasan PSC 119
              <textarea rows={3} value={form.balasan} onChange={(e) => setForm({ ...form, balasan: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
            <label className="text-sm font-semibold text-slate-700">Status
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal">
                <option value="draft">Draft</option>
                <option value="terbit">Terbit</option>
                <option value="arsip">Arsip</option>
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">Urutan Tampil
              <input type="number" min="0" value={form.urutan} onChange={(e) => setForm({ ...form, urutan: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal" />
            </label>
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.warna_biru} onChange={(e) => setForm({ ...form, warna_biru: e.target.checked })} />
            Gunakan warna biru untuk identitas ulasan
          </label>

          <div className="mt-5">
            <Button type="submit" disabled={saving}>{saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Tambah Ulasan'}</Button>
          </div>
        </form>

        <div className="mb-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="flex-1"><SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, lokasi, atau isi ulasan..." /></div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
            <option value="semua">Semua status</option>
            <option value="draft">Draft</option>
            <option value="terbit">Terbit</option>
            <option value="arsip">Arsip</option>
          </select>
        </div>

        {loading ? (
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">Memuat data ulasan...</div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filtered.map((item) => (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{item.nama_lengkap}</h3>
                    <p className="mt-1 text-xs text-slate-500">{item.lokasi || 'Lokasi tidak dicantumkan'} · {'★'.repeat(item.rating)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[item.status] || statusStyle.draft}`}>{item.status}</span>
                </div>
                <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-700">{item.teks}</p>
                {item.balasan && <div className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-slate-700"><b className="text-red-700">Balasan 119:</b> {item.balasan}</div>}
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                  <Button type="button" variant="outline" onClick={() => edit(item)}>Edit</Button>
                  <Button type="button" variant="danger" onClick={() => remove(item)}>Hapus</Button>
                </div>
              </article>
            ))}
            {filtered.length === 0 && <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 lg:col-span-2">Belum ada ulasan yang sesuai.</div>}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
