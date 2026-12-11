import { useEffect, useState } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Button } from "../../components/Button";
import MessageError from "../../components/MessageError";
import { validateImageFile } from "../../utils/validation";
import {
  createGaleriPSC,
  deleteGaleriPSC,
  getGaleriPSCAdmin,
  updateGaleriPSC,
} from "../../api/galeriPsc";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const empty = {
  judul: "",
  deskripsi: "",
  urutan: 0,
  is_active: true,
  foto: null,
  fotoUrl: "",
};
export default function GaleriPSCPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const load = () =>
    getGaleriPSCAdmin()
      .then(setItems)
      .catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const body = form.foto
      ? new FormData()
      : {
          judul: form.judul,
          deskripsi: form.deskripsi,
          urutan: Number(form.urutan),
          is_active: form.is_active,
          ...(form.fotoUrl ? { foto: form.fotoUrl } : {}),
        };
    if (form.foto) {
      body.append("judul", form.judul);
      body.append("deskripsi", form.deskripsi);
      body.append("urutan", String(form.urutan));
      body.append("is_active", String(form.is_active));
      body.append("foto", form.foto);
    }
    try {
      if (editing) await updateGaleriPSC(editing.id, body);
      else await createGaleriPSC(body);
      setEditing(null);
      setForm(empty);
      load();
    } catch (err) {
      setError(err.message);
    }
  };
  const edit = (item) => {
    setEditing(item);
    setForm({ ...item, foto: null, fotoUrl: item.foto });
  };
  const remove = async (id) => {
    if (window.confirm("Hapus foto galeri PSC ini?")) {
      await deleteGaleriPSC(id);
      load();
    }
  };
  return (
    
    <DashboardLayout>
      <div className="min-h-screen bg-slate-50">
        <MessageError message={error} onClose={() => setError('')} />
        <div className="mb-6">
          <p className="text-xs text-slate-500">Admin &gt; CMS</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Galeri PSC</h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola foto kegiatan dan layanan PSC untuk landing page.
          </p>
        </div>
        <form
          onSubmit={submit}
          className="mb-6 grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2"
        >
          <input
            required
            placeholder="Judul foto"
            value={form.judul}
            onChange={(e) => setForm({ ...form, judul: e.target.value })}
            className="rounded-md border p-3 text-sm"
          />
          <input
            placeholder="Deskripsi"
            value={form.deskripsi}
            onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
            className="rounded-md border p-3 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="Urutan"
            value={form.urutan}
            onChange={(e) => setForm({ ...form, urutan: e.target.value })}
            className="rounded-md border p-3 text-sm"
          />
          <input
            required={!editing}
            type="file"
            accept="image/jpeg,image/jpg,.jpg,.jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              if (file && !validateImageFile(file).ok) {
                e.target.value = '';
                return;
              }
              setForm({ ...form, foto: file });
            }}
            className="rounded-md border p-3 text-sm"
          />
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit">
              {editing ? "Simpan Perubahan" : "Tambah Foto"}
            </Button>
            {editing && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setForm(empty);
                }}
              >
                Batal
              </Button>
            )}
          </div>
        </form>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-md border bg-white shadow-sm"
            >
              <img
                src={`${API_URL}${item.foto}`}
                alt={item.judul}
                className="aspect-video w-full object-cover"
              />
              <div className="p-4">
                <h2 className="font-bold">{item.judul}</h2>
                <p className="mt-1 text-sm text-slate-500">{item.deskripsi}</p>
                <div className="mt-4 flex gap-4 text-sm">
                  <button
                    onClick={() => edit(item)}
                    className="font-semibold text-blue-700"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(item.id)}
                    className="font-semibold text-red-700"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
