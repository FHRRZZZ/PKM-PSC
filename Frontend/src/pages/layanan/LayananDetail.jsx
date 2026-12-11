import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import ProfileLayout from '../../components/public/ProfileLayout';
import { getLayananPublik } from '../../api/layanan';
import { getTarifItems, getTarifKategori } from '../../api/tarif';
import { usePageSeo } from '../../utils/seo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const rupiah = (v) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(v));

function Foto({ src, alt }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className="flex aspect-video w-full min-w-0 items-center justify-center rounded-md bg-gradient-to-br from-red-900 to-red-600">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-xl font-bold text-red-700 shadow-lg">
          119
        </span>
      </div>
    );
  }
  return (
    <div className="relative aspect-video w-full min-w-0 overflow-hidden rounded-md bg-slate-100">
      <img
        src={`${API_URL}${src}`}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

export default function LayananDetail() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const jenis = searchParams.get('jenis') === 'klinik' ? 'klinik' : 'ambulans';
  const clinicServices = jenis === 'klinik';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tarif, setTarif] = useState({ kategori: [], items: [] });

  // Satu request: daftar layanan aktif dipakai untuk sidebar, detail, dan prev/next
  useEffect(() => {
    getLayananPublik(jenis)
      .then((data) => setItems(Array.isArray(data) ? data : []))
      .catch((err) => setError(err.message || 'Gagal memuat layanan.'))
      .finally(() => setLoading(false));

    // Muat rincian tarif berkategori (publik)
    Promise.all([getTarifKategori(), getTarifItems()])
      .then(([kategori, itemList]) => setTarif({
        kategori: Array.isArray(kategori) ? kategori : [],
        items: Array.isArray(itemList) ? itemList : [],
      }))
      .catch(() => {});
  }, [jenis]);

  const index = items.findIndex((i) => i.slug === slug);
  const current = index >= 0 ? items[index] : null;

  const menu = useMemo(
    () => items.map((i) => ({
      label: i.nama,
      to: `/layanan/${i.slug}${clinicServices ? '?jenis=klinik' : ''}`,
    })),
    [clinicServices, items]
  );

  const serviceJsonLd = useMemo(
    () =>
      current
        ? {
            '@context': 'https://schema.org',
            '@type': 'Service',
            name: current.nama,
            description: current.deskripsi,
            provider: {
              '@type': 'MedicalOrganization',
              name: 'UPTD PSC 119 Dinas Kesehatan Kota Depok',
            },
            areaServed: {
              '@type': 'City',
              name: 'Kota Depok',
            },
          }
        : null,
    [current]
  );

  usePageSeo({
    title: current
      ? `${current.nama} | ${clinicServices ? 'Layanan Klinik' : 'Layanan Ambulans'} PSC 119 Depok`
      : `${clinicServices ? 'Layanan Klinik' : 'Layanan Ambulans'} | PSC 119 Depok`,
    description:
      current?.deskripsi ||
      `Informasi ${clinicServices ? 'layanan klinik' : 'layanan ambulans dan kegawatdaruratan'} PSC 119 Dinas Kesehatan Kota Depok.`,
    image: current?.foto ? `${API_URL}${current.foto}` : '/image/logo.png',
    jsonLd: serviceJsonLd,
  });

  if (!loading && !error && !slug && items.length > 0) {
    return <Navigate to={`/layanan/${items[0].slug}${clinicServices ? '?jenis=klinik' : ''}`} replace />;
  }

  const prev = index > 0 ? menu[index - 1] : null;
  const next = index >= 0 && index < menu.length - 1 ? menu[index + 1] : null;

  const showTarif = current?.tarif_is_active && current.tarif !== null && current.tarif !== '';

  return (
    <ProfileLayout
      title={current?.nama || 'Layanan'}
      crumbs={[
        { label: clinicServices ? 'Layanan Klinik' : 'Layanan Ambulans', to: clinicServices ? '/klinik' : '/layanan' },
        ...(current ? [{ label: current.nama }] : []),
      ]}
      menu={menu}
      prev={prev}
      next={next}
    >
      {loading ? (
        <div className="rounded-md border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">
          Memuat layanan...
        </div>
      ) : error ? (
        <div className="rounded-md border border-red-100 bg-red-50 p-4 text-sm text-red-700">{error}</div>
      ) : !current ? (
        <div className="rounded-md border border-slate-200 p-8 text-center">
          <p className="font-medium text-slate-700">
            {items.length === 0 ? 'Belum ada layanan.' : 'Layanan tidak ditemukan.'}
          </p>
          {items.length > 0 && (
            <Link
              to={`/layanan/${items[0].slug}${clinicServices ? '?jenis=klinik' : ''}`}
              className="mt-3 inline-block text-sm font-semibold text-red-700 hover:text-red-900"
            >
              Lihat layanan lainnya
            </Link>
          )}
        </div>
      ) : (
        <article className="w-full min-w-0 max-w-full">
          <h2 className="text-2xl font-bold text-slate-900 [overflow-wrap:anywhere] sm:text-3xl">
            {current.nama}
          </h2>

          <div className="mt-6 w-full min-w-0">
            <Foto src={current.foto} alt={current.nama} />
          </div>

          <p className="mt-6 whitespace-pre-line text-base leading-relaxed text-slate-700 [overflow-wrap:anywhere]">
            {current.deskripsi}
          </p>

          {showTarif && (
            <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tarif</p>
              <p className="mt-1 text-xl font-bold text-red-700">{rupiah(current.tarif)}</p>
            </div>
          )}

          {tarif.kategori.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-bold text-slate-900">Rincian Tarif</h3>
              {tarif.kategori.map((k) => {
                const rows = tarif.items.filter((i) => String(i.kategori_id) === String(k.id));
                if (rows.length === 0) return null;
                return (
                  <div key={k.id} className="mt-4 overflow-hidden rounded-md border border-slate-200">
                    <p className="bg-slate-50 px-4 py-2.5 font-semibold text-slate-800">{k.nama}</p>
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-slate-100">
                        {rows.map((i) => (
                          <tr key={i.id}>
                            <td className="px-4 py-2.5 text-slate-700">{i.nama}</td>
                            <td className="px-4 py-2.5 text-right font-semibold text-slate-900">{rupiah(i.tarif)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      )}
    </ProfileLayout>
  );
}