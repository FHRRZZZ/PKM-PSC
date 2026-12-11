import { useEffect, useState } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Button } from "../../components/Button";
import ConfirmDialog from "../../components/ConfirmDialog";
import MessageError from "../../components/MessageError";
import {
  createTarifKategori,
  createTarifItem,
  deleteTarifItem,
  deleteTarifKategori,
  getTarifItems,
  getTarifKategori,
  updateTarifItem,
  uploadTarifExcel,
} from "../../api/tarif";
import { sanitizeForm, hasRiskyContent } from "../../utils/validation";

const rupiah = (v) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));

const initialKategori = { nama: "", deskripsi: "", urutan: 0 };
const initialItem = { nama: "", tarif: "", satuan: "" };

export default function TarifPage() {
  const [kategori, setKategori] = useState([]);
  const [items, setItems] = useState([]);
  const [activeKategori, setActiveKategori] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [kategoriForm, setKategoriForm] = useState(initialKategori);
  const [editingKategori, setEditingKategori] = useState(null);
  const [itemForm, setItemForm] = useState(initialItem);
  const [editingItem, setEditingItem] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null); // { type, item }
  const [excelFile, setExcelFile] = useState(null);
  const [importInfo, setImportInfo] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [k, i] = await Promise.all([getTarifKategori(), getTarifItems()]);
      setKategori(Array.isArray(k) ? k : []);
      setItems(Array.isArray(i) ? i : []);
      setError("");
    } catch (err) {
      setError(err.message || "Gagal memuat data tarif.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const itemsByKategori = (kategoriId) =>
    items.filter((i) => String(i.kategori_id) === String(kategoriId));

  const submitKategori = async (e) => {
    e.preventDefault();
    const clean = sanitizeForm(kategoriForm, {
      nama: "Nama Kategori",
      deskripsi: "Deskripsi",
    });
    if (!clean.nama) {
      setFormError("Nama kategori wajib diisi.");
      window.alert("Peringatan: Nama kategori wajib diisi.");
      return;
    }
    try {
      setSaving(true);
      setFormError("");
      const body = {
        nama: clean.nama,
        deskripsi: clean.deskripsi,
        urutan: Number(clean.urutan) || 0,
      };
      if (editingKategori) await updateTarifKategori(editingKategori.id, body);
      else await createTarifKategori(body);
      setKategoriForm(initialKategori);
      setEditingKategori(null);
      await load();
    } catch (err) {
      setFormError(err.message || "Gagal menyimpan kategori.");
    } finally {
      setSaving(false);
    }
  };

  const submitItem = async (e) => {
    e.preventDefault();
    const clean = sanitizeForm(itemForm, {
      nama: "Nama Item",
      satuan: "Satuan",
    });
    if (!clean.nama || clean.tarif === "") {
      setFormError("Nama item dan tarif wajib diisi.");
      window.alert("Peringatan: Nama item dan tarif wajib diisi.");
      return;
    }
    const tarif = Number(
      String(clean.tarif)
        .replace(/[^0-9.,-]/g, "")
        .replace(/\./g, "")
        .replace(",", "."),
    );
    if (!Number.isFinite(tarif) || tarif < 0) {
      setFormError("Tarif harus angka >= 0.");
      window.alert("Peringatan: Tarif harus angka >= 0.");
      return;
    }
    try {
      setSaving(true);
      setFormError("");
      const body = {
        nama: clean.nama,
        tarif,
        satuan: clean.satuan,
        kategori_id: Number(activeKategori),
      };
      if (editingItem) await updateTarifItem(editingItem.id, body);
      else await createTarifItem(body);
      setItemForm(initialItem);
      setEditingItem(null);
      await load();
    } catch (err) {
      setFormError(err.message || "Gagal menyimpan item tarif.");
    } finally {
      setSaving(false);
    }
  };

  const doImport = async () => {
    if (!excelFile) {
      window.alert(
        "Peringatan: Pilih file Excel (.xlsx / .xls / .csv) terlebih dahulu.",
      );
      return;
    }
    try {
      setSaving(true);
      setFormError("");
      const result = await uploadTarifExcel(excelFile);
      setImportInfo(result.message || "Import selesai.");
      if (result.errors?.length)
        setImportInfo(`${result.message} Rincian: ${result.errors.join("; ")}`);
      setExcelFile(null);
      await load();
    } catch (err) {
      setFormError(err.message || "Gagal mengimpor file Excel.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!pendingDelete) return;
    try {
      if (pendingDelete.type === "kategori")
        await deleteTarifKategori(pendingDelete.item.id);
      else await deleteTarifItem(pendingDelete.item.id);
      setPendingDelete(null);
      await load();
    } catch (err) {
      setError(err.message || "Gagal menghapus data.");
      setPendingDelete(null);
    }
  };

  const inputCls =
    "w-full min-w-0 rounded-md border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-red-500";

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <div className="mb-6">
          <p className="text-xs text-slate-500">
            Admin &gt; <b className="text-slate-800">Rincian Tarif</b>
          </p>
          <h1 className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            Kategori &amp; Rincian Tarif
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola kategori tarif dan rincian tarif layanan. Tarif dapat
            diunggah otomatis dari file Excel.
          </p>
        </div>

        <MessageError message={error} onClose={() => setError("")} />

        {/* Upload Excel */}
        <section className="mb-6 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="font-bold text-slate-900">
            Upload Tarif Otomatis (Excel)
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Format kolom: <b>Kategori</b> | <b>Nama Item</b> | <b>Tarif</b> |{" "}
            <b>Satuan</b> (baris pertama = header).{" "}
            <a
              href={`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/tarif/template`}
              className="font-semibold text-red-700 hover:underline"
            >
              Unduh template Excel
            </a>
            .
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
              className="flex-1 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-red-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-red-700 hover:file:bg-red-100"
            />
            <Button
              type="button"
              onClick={doImport}
              disabled={saving}
              className="w-full sm:w-auto"
            >
              {saving ? "Memproses..." : "Import Excel"}
            </Button>
          </div>
          {importInfo && (
            <p className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
              {importInfo}
            </p>
          )}
        </section>

        <div className="grid min-w-0 gap-6 lg:grid-cols-[1fr_1.6fr]">
          {/* Kategori */}
          <section className="min-w-0 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-bold text-slate-900">
              {editingKategori ? "Edit Kategori" : "Tambah Kategori"}
            </h2>
            <form onSubmit={submitKategori} className="mt-3 space-y-3">
              <input
                value={kategoriForm.nama}
                onChange={(e) =>
                  setKategoriForm({ ...kategoriForm, nama: e.target.value })
                }
                placeholder="Nama kategori (mis. Tindakan)"
                className={inputCls}
                required
              />
              <input
                value={kategoriForm.deskripsi}
                onChange={(e) =>
                  setKategoriForm({
                    ...kategoriForm,
                    deskripsi: e.target.value,
                  })
                }
                placeholder="Deskripsi (opsional)"
                className={inputCls}
              />
              <input
                type="number"
                min="0"
                value={kategoriForm.urutan}
                onChange={(e) =>
                  setKategoriForm({ ...kategoriForm, urutan: e.target.value })
                }
                placeholder="Urutan"
                className={inputCls}
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={saving} className="flex-1">
                  {editingKategori ? "Simpan Kategori" : "Tambah Kategori"}
                </Button>
                {editingKategori && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingKategori(null);
                      setKategoriForm(initialKategori);
                    }}
                  >
                    Batal
                  </Button>
                )}
              </div>
            </form>

            <div className="mt-5 divide-y divide-slate-100 rounded-md border border-slate-200">
              {kategori.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between gap-3 p-3"
                >
                  <button
                    type="button"
                    onClick={() => setActiveKategori(String(k.id))}
                    className={`min-w-0 flex-1 text-left ${String(k.id) === activeKategori ? "font-bold text-red-700" : "text-slate-700"}`}
                  >
                    {k.nama}
                    <span className="ml-2 text-xs text-slate-400">
                      ({itemsByKategori(k.id).length} item)
                    </span>
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-blue-700"
                    onClick={() => {
                      setEditingKategori(k);
                      setKategoriForm({
                        nama: k.nama,
                        deskripsi: k.deskripsi || "",
                        urutan: k.urutan || 0,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-600"
                    onClick={() =>
                      setPendingDelete({ type: "kategori", item: k })
                    }
                  >
                    Hapus
                  </button>
                </div>
              ))}
              {kategori.length === 0 && (
                <p className="p-4 text-center text-sm text-slate-500">
                  Belum ada kategori tarif.
                </p>
              )}
            </div>
          </section>

          {/* Item tarif */}
          <section className="min-w-0 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="font-bold text-slate-900">
              {editingItem ? "Edit Item Tarif" : "Tambah Item Tarif"}
              {activeKategori && (
                <span className="ml-2 text-sm font-normal text-slate-500">
                  kategori:{" "}
                  {kategori.find((k) => String(k.id) === activeKategori)?.nama}
                </span>
              )}
            </h2>
            <MessageError
              message={formError}
              onClose={() => setFormError("")}
            />
            <form
              onSubmit={submitItem}
              className="mt-3 grid gap-3 sm:grid-cols-3"
            >
              <input
                value={itemForm.nama}
                onChange={(e) =>
                  setItemForm({ ...itemForm, nama: e.target.value })
                }
                placeholder="Nama item tarif"
                className={`${inputCls} sm:col-span-2`}
                required
              />
              <input
                value={itemForm.tarif}
                onChange={(e) =>
                  setItemForm({ ...itemForm, tarif: e.target.value })
                }
                placeholder="Tarif (mis. 150000)"
                className={inputCls}
                required
              />
              <input
                value={itemForm.satuan}
                onChange={(e) =>
                  setItemForm({ ...itemForm, satuan: e.target.value })
                }
                placeholder="Satuan (mis. per tindakan)"
                className={inputCls}
              />
              <div className="flex gap-2 sm:col-span-3">
                <Button
                  type="submit"
                  disabled={saving || !activeKategori}
                  className="flex-1"
                >
                  {editingItem ? "Simpan Item" : "Tambah Item"}
                </Button>
                {editingItem && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setEditingItem(null);
                      setItemForm(initialItem);
                    }}
                  >
                    Batal
                  </Button>
                )}
              </div>
            </form>

            <div className="mt-5 max-h-[480px] divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200">
              {activeKategori ? (
                itemsByKategori(activeKategori).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-800">
                        {item.nama}
                      </p>
                      <p className="text-xs text-slate-400">
                        {item.satuan || "-"}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold text-red-700">
                      {rupiah(item.tarif)}
                    </p>
                    <div className="flex shrink-0 gap-3 text-xs">
                      <button
                        type="button"
                        className="font-semibold text-blue-700"
                        onClick={() => {
                          setEditingItem(item);
                          setItemForm({
                            nama: item.nama,
                            tarif: String(item.tarif),
                            satuan: item.satuan || "",
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="font-semibold text-red-600"
                        onClick={() => setPendingDelete({ type: "item", item })}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="p-4 text-center text-sm text-slate-500">
                  Pilih kategori di sebelah kiri untuk melihat rincian tarif.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={remove}
        message={
          pendingDelete?.type === "kategori"
            ? `Kategori "${pendingDelete.item.nama}" beserta seluruh item tarifnya akan dihapus.`
            : `Item tarif "${pendingDelete?.item?.nama}" akan dihapus.`
        }
      />
    </DashboardLayout>
  );
}
