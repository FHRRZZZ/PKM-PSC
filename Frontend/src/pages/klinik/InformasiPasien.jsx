import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Button } from '../../components/Button';
import ConfirmDialog from '../../components/ConfirmDialog';
import { Plus } from '../../components/Icons';
import { alurApi } from '../../api/klinik';
import { sanitizeForm } from '../../utils/validation';
import {
  ActiveBadge,
  EmptyBox,
  Field,
  FormModal,
  LoadingBox,
  Notice,
  PageHeader,
  RowActions,
  Toggle,
  Toolbar,
  inputCls,
  useFlash,
} from './KlinikUI';

const SECTIONS = {
  alur: {
    label: 'Alur Berobat',
    api: alurApi,
    titleKey: 'judul',
    titleLabel: 'Judul Langkah',
    descRequired: true,
    addLabel: 'Tambah Langkah',
    emptyTitle: 'Belum ada alur berobat.',
  },
};

function Section({ type, onError, onFlash }) {
  const cfg = SECTIONS[type];
  const { api, titleKey } = cfg;
  const initial = { [titleKey]: '', deskripsi: '', urutan: 0, is_active: true };

  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [form, setForm] = useState(initial);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ nama: '', judul: '', deskripsi: '' });
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryError, setCategoryError] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);
  const [pendingCategoryDelete, setPendingCategoryDelete] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const [data, categoryData] = await Promise.all([
        api.list(),
        api.listCategories(),
      ]);
      setItems(Array.isArray(data) ? data : []);
      setCategories(Array.isArray(categoryData) ? categoryData : []);
    } catch (err) {
      onError(err.message || `Gagal memuat ${cfg.label.toLowerCase()} dan kategori.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openForm = (item) => {
    setFormError('');
    setEditing(item || 'new');
    const defaultCategoryId = String(categories[0]?.id || '');
    setForm(
      item
        ? {
            [titleKey]: item[titleKey] || '',
            deskripsi: item.deskripsi || '',
            urutan: item.urutan ?? 0,
            is_active: item.is_active,
            kategori_id: String(item.kategori_id || item.kategori?.id || ''),
          }
        : {
            ...initial,
            urutan: nextOrder(defaultCategoryId),
            kategori_id: defaultCategoryId,
          }
    );
  };

  const nextOrder = (kategoriId) => {
    const currentOrders = items
      .filter((item) => String(item.kategori_id) === String(kategoriId))
      .map((item) => Number(item.urutan));
    return currentOrders.length ? Math.max(...currentOrders) + 1 : 0;
  };

  const onChange = (f) => (e) => setForm((c) => ({ ...c, [f]: e.target.value }));
  const changeCategory = (e) => {
    const kategoriId = e.target.value;
    setForm((current) => ({
      ...current,
      kategori_id: kategoriId,
      ...(editing === 'new' ? { urutan: nextOrder(kategoriId) } : {}),
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    // Sanitasi input teks + alert peringatan bila ada konten HTML/script
    const clean = sanitizeForm(form, { judul: cfg.titleLabel, deskripsi: 'Deskripsi' });
    if (!clean[titleKey].trim()) return setFormError(`${cfg.titleLabel} wajib diisi.`);
    if (cfg.descRequired && !clean.deskripsi.trim()) return setFormError('Deskripsi wajib diisi.');
    if (!clean.kategori_id) return setFormError('Kategori alur berobat wajib dipilih.');
    if (Number(clean.urutan) < 0 || !Number.isInteger(Number(clean.urutan)))
      return setFormError('Urutan harus bilangan bulat ≥ 0.');

    const body = {
      ...clean,
      kategori_id: Number(form.kategori_id),
      urutan: Number(form.urutan || 0),
    };
    try {
      setSaving(true);
      setFormError('');
      if (editing === 'new') await api.create(body);
      else await api.update(editing.id, body);
      setEditing(null);
      onFlash(`${cfg.label} berhasil disimpan.`);
      await load();
    } catch (err) {
      setFormError(err.message || 'Gagal menyimpan data.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await api.remove(pendingDelete.id);
      onFlash('Data berhasil dihapus.');
      await load();
    } catch (err) {
      onError(err.message || 'Gagal menghapus data.');
    } finally {
      setPendingDelete(null);
    }
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    const clean = sanitizeForm(categoryForm, { nama: 'Nama Kategori', judul: 'Judul Kategori', deskripsi: 'Deskripsi Kategori' });
    const body = {
      nama: clean.nama,
      judul: clean.judul,
      deskripsi: clean.deskripsi,
    };
    if (!body.nama) {
      setCategoryError('Nama kategori wajib diisi.');
      return;
    }
    if (!body.judul) {
      setCategoryError('Judul kategori wajib diisi.');
      return;
    }
    if (!body.deskripsi) {
      setCategoryError('Deskripsi kategori wajib diisi.');
      return;
    }

    try {
      setSavingCategory(true);
      setCategoryError('');
      const category = editingCategory
        ? await api.updateCategory(editingCategory.id, body)
        : await api.createCategory(body);
      const updatedCategories = await api.listCategories();
      setCategories(updatedCategories);
      if (editingCategory) {
        setItems((current) =>
          current.map((item) =>
            String(item.kategori_id) === String(category.id)
              ? { ...item, kategori: category }
              : item
          )
        );
      } else if (category?.id) {
        setForm((current) => ({
          ...current,
          kategori_id: String(category.id),
          ...(editing === 'new' ? { urutan: nextOrder(category.id) } : {}),
        }));
      }
      setCategoryForm({ nama: '', judul: '', deskripsi: '' });
      setEditingCategory(null);
    } catch (err) {
      setCategoryError(err.message || 'Gagal menyimpan kategori.');
    } finally {
      setSavingCategory(false);
    }
  };

  const removeCategory = async () => {
    if (!pendingCategoryDelete) return;
    try {
      await api.removeCategory(pendingCategoryDelete.id);
      const updatedCategories = await api.listCategories();
      setCategories(updatedCategories);
      if (form.kategori_id === String(pendingCategoryDelete.id)) {
        setForm((current) => ({
          ...current,
          kategori_id: String(updatedCategories[0]?.id || ''),
        }));
      }
      setCategoryError('');
    } catch (err) {
      setCategoryError(err.message || 'Gagal menghapus kategori.');
    } finally {
      setPendingCategoryDelete(null);
    }
  };

  const closeCategoryModal = () => {
    setCategoryOpen(false);
    setCategoryForm({ nama: '', judul: '', deskripsi: '' });
    setEditingCategory(null);
    setCategoryError('');
  };

  return (
    <>
      <Toolbar>
        <p className="text-sm text-slate-500">{items.length} data</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setCategoryError('');
              setCategoryOpen(true);
            }}
            className="w-full sm:w-auto"
          >
            Kelola Kategori
          </Button>
          <Button
            type="button"
            onClick={() => openForm()}
            className="flex w-full items-center justify-center gap-2 sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            {cfg.addLabel}
          </Button>
        </div>
      </Toolbar>

      {loading ? (
        <LoadingBox />
      ) : items.length === 0 ? (
        <EmptyBox title={cfg.emptyTitle} hint="Tambahkan data pertama." />
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
            >
              <div className="flex min-w-0 gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-bold text-red-700">
                  {item.urutan}
                </span>
                <div className="min-w-0">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-red-700">
                    {item.kategori?.nama || 'Umum'}
                  </p>
                  <p className="break-words font-bold text-slate-900">{item[titleKey]}</p>
                  <p className="mt-1 whitespace-pre-line break-words text-xs leading-relaxed text-slate-500">
                    {item.deskripsi || 'Tidak ada deskripsi.'}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                <ActiveBadge active={item.is_active} />
                <RowActions onEdit={() => openForm(item)} onDelete={() => setPendingDelete(item)} />
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <FormModal
          title={`${editing === 'new' ? 'Tambah' : 'Edit'} ${cfg.label}`}
          onClose={() => setEditing(null)}
          onSubmit={submit}
          saving={saving}
          error={formError}
          onCloseError={() => setFormError('')}
        >
          <Field label={cfg.titleLabel} required>
            <input value={form[titleKey]} onChange={onChange(titleKey)} className={inputCls} />
          </Field>
          <Field label="Kategori Alur" required>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select
                value={form.kategori_id}
                onChange={changeCategory}
                className={`${inputCls} flex-1`}
                required
              >
                <option value="">Pilih kategori</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.nama}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCategoryError('');
                  setCategoryOpen(true);
                }}
                className="w-full whitespace-nowrap sm:mt-2 sm:w-auto"
              >
                Kelola Kategori
              </Button>
            </div>
          </Field>
          <Field label="Deskripsi" required={cfg.descRequired}>
            <textarea
              rows={5}
              value={form.deskripsi}
              onChange={onChange('deskripsi')}
              className={`${inputCls} resize-y`}
            />
          </Field>
          <Field label="Urutan" hint="(angka kecil tampil lebih dulu)">
            <input
              type="number"
              min={0}
              step={1}
              value={form.urutan}
              onChange={onChange('urutan')}
              className={inputCls}
            />
          </Field>
          <Toggle
            label="Tampilkan di website"
            checked={form.is_active}
            onChange={(v) => setForm((c) => ({ ...c, is_active: v }))}
          />
        </FormModal>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={remove}
        message={`"${pendingDelete?.[titleKey] || ''}" akan dihapus.`}
      />

      {categoryOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-5">
          <div className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-md bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                Kelola Kategori Alur Berobat
              </h2>
              <button
                type="button"
                onClick={closeCategoryModal}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xl text-slate-500 hover:bg-slate-100"
                aria-label="Tutup"
              >
                &times;
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto p-4 sm:p-5">
              {categoryError && (
                <div className="mb-4 rounded-md border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                  {categoryError}
                </div>
              )}
              <form onSubmit={saveCategory} className="space-y-3">
                <input
                  value={categoryForm.nama}
                  onChange={(e) => setCategoryForm((current) => ({ ...current, nama: e.target.value }))}
                  placeholder="Nama kategori (pengelompokan)"
                  maxLength={100}
                  className="w-full min-w-0 rounded-md border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-red-500"
                  required
                />
                <input
                  value={categoryForm.judul}
                  onChange={(e) => setCategoryForm((current) => ({ ...current, judul: e.target.value }))}
                  placeholder="Judul yang tampil di slide"
                  maxLength={200}
                  className="w-full min-w-0 rounded-md border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-red-500"
                  required
                />
                <textarea
                  value={categoryForm.deskripsi}
                  onChange={(e) => setCategoryForm((current) => ({ ...current, deskripsi: e.target.value }))}
                  placeholder="Deskripsi kategori yang tampil di slide"
                  rows={3}
                  className="w-full min-w-0 resize-y rounded-md border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-red-500"
                  required
                />
                <Button type="submit" disabled={savingCategory} className="w-full sm:w-auto">
                  {savingCategory ? 'Menyimpan...' : editingCategory ? 'Simpan Kategori' : 'Tambah Kategori'}
                </Button>
              </form>

              <div className="mt-5 max-h-64 overflow-y-auto rounded-md border border-slate-200">
                {categories.length > 0 ? (
                  <div className="divide-y divide-slate-100">
                    {categories.map((category) => (
                      <div
                        key={category.id}
                        className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                      >
                        <div className="min-w-0">
                          <p className="break-words text-xs font-medium text-slate-500">{category.nama}</p>
                          <p className="mt-1 break-words text-sm font-bold text-slate-800">{category.judul || category.nama}</p>
                          {category.deskripsi && (
                            <p className="mt-1 line-clamp-2 break-words text-xs text-slate-500">{category.deskripsi}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-4 text-xs">
                          <button
                            type="button"
                            className="font-semibold text-blue-700"
                            onClick={() => {
                              setEditingCategory(category);
                              setCategoryForm({
                                nama: category.nama || '',
                                judul: category.judul || category.nama || '',
                                deskripsi: category.deskripsi || '',
                              });
                              setCategoryError('');
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="font-semibold text-red-600"
                            onClick={() => setPendingCategoryDelete(category)}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="p-5 text-center text-sm text-slate-500">
                    Belum ada kategori alur berobat.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingCategoryDelete)}
        onCancel={() => setPendingCategoryDelete(null)}
        onConfirm={removeCategory}
        message={`Kategori "${pendingCategoryDelete?.nama || ''}" yang masih dipakai langkah tidak dapat dihapus.`}
      />
    </>
  );
}

export default function InformasiPasien() {
  const [error, setError] = useState('');
  const [msg, flash] = useFlash();

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <PageHeader
          title="Informasi Pasien"
          desc="Kelola alur berobat pasien."
        />
        <Notice message={msg} error={error} onCloseError={() => setError('')} />

        <Section type="alur" onError={setError} onFlash={flash} />
      </div>
    </DashboardLayout>
  );
}