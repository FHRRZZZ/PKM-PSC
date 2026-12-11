import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { Button } from "../../components/Button";
import MessageError from "../../components/MessageError";
import SearchInput from "../../components/SearchInput";
import { deleteUlasan, getUlasanAdmin, updateUlasan } from "../../api/ulasan";

const statusStyle = {
  draft: "bg-amber-100 text-amber-700",
  terbit: "bg-emerald-100 text-emerald-700",
  arsip: "bg-slate-100 text-slate-600",
};

export default function UlasanPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      setItems(await getUlasanAdmin());
    } catch (err) {
      setError(err.message || "Gagal memuat ulasan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(
    () => ({
      semua: items.length,
      draft: items.filter((item) => item.status === "draft").length,
      terbit: items.filter((item) => item.status === "terbit").length,
      arsip: items.filter((item) => item.status === "arsip").length,
    }),
    [items],
  );

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchesStatus =
          statusFilter === "semua" || item.status === statusFilter;
        const haystack =
          `${item.nama_lengkap || ""} ${item.lokasi || ""} ${item.teks || ""}`.toLowerCase();
        return matchesStatus && haystack.includes(query.trim().toLowerCase());
      }),
    [items, query, statusFilter],
  );

  // Seleksi: ulasan pengunjung dipetakan di sini — terbit / sembunyikan.
  const setStatus = async (item, statusBaru) => {
    if (item.status === statusBaru) return;
    try {
      // Optimistic update agar tombol terasa instan
      setItems((current) =>
        current.map((it) =>
          it.id === item.id ? { ...it, status: statusBaru } : it,
        ),
      );
      await updateUlasan(item.id, { status: statusBaru });
    } catch (err) {
      setError(err.message || "Gagal mengubah status ulasan.");
      await load();
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Hapus ulasan dari ${item.nama_lengkap}?`)) return;
    try {
      await deleteUlasan(item.id);
      await load();
    } catch (err) {
      setError(err.message || "Gagal menghapus ulasan.");
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <div className="mb-6">
          <p className="text-xs text-slate-500">
            Admin &gt; <b className="text-slate-800">Ulasan</b>
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            Seleksi Ulasan Pengguna
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Semua ulasan yang dikirim pengunjung dari landing page dipetakan di
            sini. Pilih <b>Terbitkan</b> untuk menampilkan ulasan di landing
            page, atau <b>Sembunyikan</b> untuk menolaknya.
          </p>
        </div>

        <MessageError message={error} onClose={() => setError("")} />

        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["semua", "Semua", "bg-slate-900 text-white"],
            ["draft", "Menunggu seleksi", "bg-amber-500 text-white"],
            ["terbit", "Tampil di landing page", "bg-emerald-600 text-white"],
            ["arsip", "Disembunyikan", "bg-slate-400 text-white"],
          ].map(([key, label, badge]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-md border p-3 text-left transition ${
                statusFilter === key
                  ? "border-slate-800 bg-white shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-400"
              }`}
            >
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${badge}`}
              >
                {counts[key]}
              </span>
              <p className="mt-1 text-xs font-semibold text-slate-700">
                {label}
              </p>
            </button>
          ))}
        </div>

        <div className="mb-4">
          <SearchInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, lokasi, atau isi ulasan..."
          />
        </div>

        {loading ? (
          <div className="rounded-md border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
            Memuat data ulasan...
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-md border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {item.nama_lengkap}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.lokasi || "Lokasi tidak dicantumkan"} ·{" "}
                      {"★".repeat(item.rating)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[item.status] || statusStyle.draft}`}
                  >
                    {item.status === "terbit"
                      ? "Tampil di landing page"
                      : item.status === "draft"
                        ? "Menunggu seleksi"
                        : "Disembunyikan"}
                  </span>
                </div>
                <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-700">
                  {item.teks}
                </p>
                {item.balasan && (
                  <div className="mt-3 rounded-md bg-red-50 p-3 text-xs leading-5 text-slate-700">
                    <b className="text-red-700">Balasan 119:</b> {item.balasan}
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant={item.status === "terbit" ? "secondary" : "primary"}
                    onClick={() => setStatus(item, "terbit")}
                    disabled={item.status === "terbit"}
                  >
                    ✓ Terbitkan
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setStatus(
                        item,
                        item.status === "draft" ? "arsip" : "draft",
                      )
                    }
                  >
                    {item.status === "draft"
                      ? "Tolak (arsipkan)"
                      : "Tunda (kembali ke seleksi)"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setStatus(item, "arsip")}
                    disabled={item.status === "arsip"}
                  >
                    Sembunyikan
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    onClick={() => remove(item)}
                  >
                    Hapus
                  </Button>
                </div>
              </article>
            ))}
            {filtered.length === 0 && (
              <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 lg:col-span-2">
                Belum ada ulasan yang sesuai.
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
