import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import ProfileLayout from '../../components/public/ProfileLayout';
import { getGaleriPSC } from '../../api/galeriPsc';
import { getLayananPublik } from '../../api/layanan';
import {
  alurApi,
  dokterApi,
  getProfil,
  jadwalApi,
  jamApi,
  strukturApi,
} from '../../api/klinik';
import { fotoUrl } from '../berita/BeritaUtils';
import { usePageSeo } from '../../utils/seo';
import {
  URUTAN_HARI,
  aktif,
  formatJam,
  groupAlurBerobat,
  namaHariIni,
  normalHari,
  statusBuka,
  toArray,
  urutHari,
  useNow,
} from './KlinikUtils';

const SECTIONS = [
  { slug: 'profil-klinik', label: 'Profil Klinik' },
  { slug: 'layanan-klinik', label: 'Layanan Klinik' },
  { slug: 'jam-operasional', label: 'Jam Operasional' },
  { slug: 'dokter-jadwal', label: 'Dokter & Jadwal' },
  { slug: 'struktur-organisasi', label: 'Struktur Organisasi' },
  { slug: 'informasi-pasien', label: 'Informasi Pasien' },
  { slug: 'galeri-psc', label: 'Galeri PSC' },
];

const buildMenu = () => SECTIONS.map((s) => ({
  label: s.label,
  to: `/tentang/${s.slug}`,
}));

const AMBIL = {
  'profil-klinik': async () => ({ profil: await getProfil() }),
  'layanan-klinik': async () => ({ layanan: toArray(await getLayananPublik('klinik')) }),
  'jam-operasional': async () => ({ jam: toArray(await jamApi.list()) }),
  'dokter-jadwal': async () => {
    const [d, j] = await Promise.all([dokterApi.list(), jadwalApi.list()]);
    return { dokter: toArray(d), jadwal: toArray(j) };
  },
  'struktur-organisasi': async () => ({ struktur: toArray(await strukturApi.list()) }),
  'informasi-pasien': async () => {
    return { alur: toArray(await alurApi.list()) };
  },
  'galeri-psc': async () => ({ galeri: toArray(await getGaleriPSC()) }),
};

function BadgeHariIni() {
  return (
    <span className="rounded-full bg-red-700 px-2 py-0.5 text-[11px] font-semibold text-white">
      Hari ini
    </span>
  );
}

function FotoDokter({ src, nama }) {
  const [gagal, setGagal] = useState(false);
  const url = fotoUrl(src);
  useEffect(() => setGagal(false), [url]);

  if (!url || gagal) {
    const inisial = String(nama || '?')
      .replace(/^(dr\.?|drg\.?)\s*/i, '')
      .split(/\s+/)
      .slice(0, 2)
      .map((k) => k[0])
      .join('')
      .toUpperCase();
    return (
      <div
        role="img"
        aria-label={nama}
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-red-900 to-red-600"
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-lg font-bold text-red-700 shadow-lg">
          {inisial}
        </span>
      </div>
    );
  }
  return (
    <img
      src={url}
      alt={nama}
      loading="lazy"
      onError={() => setGagal(true)}
      className="h-20 w-20 shrink-0 rounded-full bg-slate-100 object-cover object-top"
    />
  );
}

function JamOperasional({ rows, now }) {
  const hari = namaHariIni(now);
  const status = statusBuka(rows, now);
  const urut = [...rows].sort((a, b) => urutHari(a.hari) - urutHari(b.hari));

  if (urut.length === 0) {
    return (
      <div className="rounded-md border border-slate-200 p-8 text-center">
        <p className="font-medium text-slate-700">Jam operasional belum tersedia.</p>
      </div>
    );
  }

  return (
    <div>
      {status && (
        <p
          className={`mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
            status.buka ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
          }`}
          role="status"
        >
          <span
            className={`h-2 w-2 rounded-full ${status.buka ? 'bg-emerald-500' : 'bg-slate-400'}`}
            aria-hidden="true"
          />
          {status.buka
            ? `Buka sekarang · sampai ${status.sampai}`
            : status.bukaLagi
              ? `Tutup · buka pukul ${status.bukaLagi}`
              : 'Tutup sekarang'}
        </p>
      )}

      <ul className="divide-y divide-slate-200 overflow-hidden rounded-md border border-slate-200">
        {urut.map((r) => {
          const hariIni = normalHari(r.hari) === hari;
          const jam =
            r.is_tutup || !r.jam_buka || !r.jam_tutup
              ? null
              : `${formatJam(r.jam_buka)} – ${formatJam(r.jam_tutup)}`;
          return (
            <li
              key={r.id}
              className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5 ${
                hariIni ? 'bg-red-50' : 'bg-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`font-semibold ${hariIni ? 'text-red-700' : 'text-slate-900'}`}>
                  {normalHari(r.hari)}
                </span>
                {hariIni && <BadgeHariIni />}
              </div>
              <div className="text-right">
                {jam ? (
                  <span className="font-medium text-slate-700">{jam}</span>
                ) : (
                  <span className="font-medium text-slate-400">Tutup</span>
                )}
                {r.keterangan && <p className="text-xs text-slate-500">{r.keterangan}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function DetailList({ label, items }) {
  const list = (items || []).filter(Boolean);
  if (list.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <ul className="mt-1 space-y-1 text-xs leading-5 text-slate-600">
        {list.map((item, i) => (
          <li key={i} className="flex gap-1.5">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-red-500" aria-hidden="true" />
            <span className="break-words">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProfilDokterDialog({ dokter, jadwal, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    const activeElement = document.activeElement;
    closeButtonRef.current?.focus();
    const tutupDenganEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', tutupDenganEscape);
    return () => {
      window.removeEventListener('keydown', tutupDenganEscape);
      activeElement?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profil-dokter-title"
        className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md bg-white shadow-xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <FotoDokter src={dokter.foto} nama={dokter.nama} />
            <div className="min-w-0">
              <h2 id="profil-dokter-title" className="break-words text-xl font-bold text-slate-900">
                {dokter.nama}
              </h2>
              {dokter.spesialisasi && (
                <p className="mt-1 break-words text-sm font-medium text-red-700">{dokter.spesialisasi}</p>
              )}
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup profil dokter"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-2xl leading-none text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-600"
          >
            ×
          </button>
        </header>

        <div className="space-y-5 p-5 sm:p-6">
          <p className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">Nomor STR: </span>
            {dokter.no_str || 'Belum tersedia'}
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            <DetailList label="Lulusan / Pendidikan" items={String(dokter.lulusan || '').split('\n')} />
            <DetailList label="Pelatihan" items={String(dokter.pelatihan || '').split('\n')} />
          </div>

          <section className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-600">Jadwal praktik</h3>
            {jadwal.length === 0 ? (
              <p className="mt-2 text-sm text-slate-400">Belum ada jadwal praktik.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {jadwal.map((item) => (
                  <li key={item.id} className="py-3 first:pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-800">
                        {normalHari(item.hari)}, {formatJam(item.jam_mulai)} – {formatJam(item.jam_selesai)}
                      </span>
                      {item.status_libur && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                          Dokter libur
                        </span>
                      )}
                    </div>
                    {(item.kuota_pasien || item.ruang || item.catatan) && (
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {[
                          item.kuota_pasien ? `Kuota ${item.kuota_pasien} pasien` : null,
                          item.ruang ? `Ruang ${item.ruang}` : null,
                          item.catatan || null,
                        ].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}

function DaftarDokter({ dokter, jadwal }) {
  const list = dokter.filter((d) => aktif(d.is_active));
  const [dokterTerpilih, setDokterTerpilih] = useState(null);
  const tutupProfil = useCallback(() => setDokterTerpilih(null), []);

  const jadwalPerDokter = useMemo(() => {
    const peta = new Map();
    jadwal
      .filter((j) => aktif(j.is_active))
      .sort((a, b) => urutHari(a.hari) - urutHari(b.hari) || String(a.jam_mulai).localeCompare(String(b.jam_mulai)))
      .forEach((j) => {
        const arr = peta.get(j.dokter_id) || [];
        arr.push(j);
        peta.set(j.dokter_id, arr);
      });
    return peta;
  }, [jadwal]);

  if (list.length === 0) {
    return (
      <div className="rounded-md border border-slate-200 p-8 text-center">
        <p className="font-medium text-slate-700">Belum ada data dokter.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {list.map((d) => {
        return (
          <article
            key={d.id}
            className="flex min-w-0 flex-col rounded-md border border-slate-200 bg-white p-4 sm:p-5"
          >
            <div className="flex min-w-0 items-center gap-4">
              <FotoDokter src={d.foto} nama={d.nama} />
              <div className="min-w-0">
                <h3 className="break-words text-base font-bold leading-snug text-slate-900">{d.nama}</h3>
                {d.spesialisasi && (
                  <p className="mt-1 break-words text-sm font-medium text-red-700">{d.spesialisasi}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDokterTerpilih(d)}
              className="mt-4 self-end text-sm font-semibold text-red-700 underline decoration-red-200 underline-offset-4 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            >
              Lihat profil
            </button>
          </article>
        );
      })}
      {dokterTerpilih && (
        <ProfilDokterDialog
          dokter={dokterTerpilih}
          jadwal={jadwalPerDokter.get(dokterTerpilih.id) || []}
          onClose={tutupProfil}
        />
      )}
    </div>
  );
}

function JadwalPraktik({ dokter, jadwal, now }) {
  const hari = namaHariIni(now);

  const peta = useMemo(() => new Map(dokter.map((d) => [d.id, d])), [dokter]);
  // Jadwal bertanda libur tetap ditampilkan agar pasien tahu, dengan badge "Dokter libur".

  const perHari = useMemo(() => {
    const hasil = Object.fromEntries(URUTAN_HARI.map((h) => [h, []]));
    jadwal
      .filter((j) => aktif(j.is_active))
      .forEach((j) => {
        const d = peta.get(j.dokter_id) || j.dokter;
        if (d && !aktif(d.is_active)) return;
        const h = normalHari(j.hari);
        if (!hasil[h]) return;
        hasil[h].push({ ...j, namaDokter: d?.nama || 'Dokter', spesialisasi: d?.spesialisasi });
      });
    Object.values(hasil).forEach((arr) =>
      arr.sort((a, b) => String(a.jam_mulai).localeCompare(String(b.jam_mulai)))
    );
    return hasil;
  }, [jadwal, peta]);

  const adaJadwal = URUTAN_HARI.some((h) => perHari[h].length > 0);

  if (!adaJadwal) {
    return (
      <div className="rounded-md border border-slate-200 p-8 text-center">
        <p className="font-medium text-slate-700">Jadwal praktik belum tersedia.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {URUTAN_HARI.map((h) => {
        const items = perHari[h];
        const hariIni = h === hari;
        return (
          <section
            key={h}
            className={`overflow-hidden rounded-md border ${hariIni ? 'border-red-200' : 'border-slate-200'}`}
          >
            <header
              className={`flex items-center gap-2 px-4 py-2.5 sm:px-5 ${hariIni ? 'bg-red-50' : 'bg-slate-50'}`}
            >
              <h3 className={`font-semibold ${hariIni ? 'text-red-700' : 'text-slate-900'}`}>{h}</h3>
              {hariIni && <BadgeHariIni />}
            </header>

            {items.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-400 sm:px-5">Tidak ada jadwal praktik.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((j) => (
                  <li
                    key={j.id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="break-words font-medium text-slate-900">{j.namaDokter}</p>
                      {j.spesialisasi && <p className="break-words text-sm text-slate-500">{j.spesialisasi}</p>}
                    </div>
                    <div className="text-right">
                      {j.status_libur ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-700">Dokter libur</span>
                      ) : (
                        <p className="font-medium text-slate-700">
                          {formatJam(j.jam_mulai)} – {formatJam(j.jam_selesai)}
                          {j.kuota_pasien ? ` · Kuota ${j.kuota_pasien} pasien` : ''}
                        </p>
                      )}
                      {j.ruang && <p className="text-xs text-slate-500">{j.ruang}</p>}
                      {j.catatan && <p className="text-xs text-slate-500">{j.catatan}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ProfilPublik({ profil }) {
  if (!profil) return <p className="text-slate-500">Profil klinik belum tersedia.</p>;
  const foto = fotoUrl(profil.foto);
  return (
    <div className="grid gap-5 md:grid-cols-[1.25fr_.75fr]">
      <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        {foto && (
          <img
            src={foto}
            alt={`Foto ${profil.nama || 'klinik'}`}
            className="mb-5 aspect-[16/7] w-full rounded-md bg-slate-100 object-cover"
            loading="lazy"
          />
        )}
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-700">Tentang klinik</p>
        <h3 className="mt-2 text-xl font-bold text-slate-900">{profil.nama}</h3>
        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">{profil.deskripsi || 'Informasi profil klinik belum dilengkapi.'}</p>
        {profil.melayani && <div className="mt-5 border-t border-slate-100 pt-5"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Melayani</p><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{profil.melayani}</p></div>}
      </section>
      <section className="self-start rounded-md bg-[#182433] p-5 text-white shadow-sm sm:p-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-300">Informasi kontak</p>
        <dl className="mt-5 space-y-4 text-sm">
          <div><dt className="text-slate-400">Alamat</dt><dd className="mt-1 leading-6">{profil.alamat || 'Belum tersedia'}</dd></div>
          <div><dt className="text-slate-400">Telepon</dt><dd className="mt-1"><a className="font-semibold text-red-200 hover:text-white" href={`tel:${String(profil.telepon || '119').replace(/\D/g, '') || '119'}`}>{profil.telepon || '119'}</a></dd></div>
          {profil.email && <div><dt className="text-slate-400">Email</dt><dd className="mt-1 break-words">{profil.email}</dd></div>}
          {profil.akreditasi && <div><dt className="text-slate-400">Akreditasi</dt><dd className="mt-1 font-semibold">{profil.akreditasi}{profil.akreditasi_tahun ? ` · ${profil.akreditasi_tahun}` : ''}</dd></div>}
        </dl>
      </section>
    </div>
  );
}

function buildStructureTree(rows) {
  const activeRows = rows
    .filter((item) => aktif(item.is_active))
    .sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0));
  const nodes = new Map(activeRows.map((item) => [item.id, { ...item, children: [] }]));
  const roots = [];

  nodes.forEach((node) => {
    const parent = nodes.get(node.parent_id);
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  });

  return roots;
}

function OrgFoto({ src, nama }) {
  const [gagal, setGagal] = useState(false);
  const url = fotoUrl(src);
  const inisial = String(nama || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((kata) => kata[0])
    .join('')
    .toUpperCase();

  return (
    <div
      role="img"
      aria-label={nama}
      className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-red-900 to-red-600 text-lg font-bold text-white"
    >
      {url && !gagal ? (
        <img
          src={url}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setGagal(true)}
        />
      ) : (
        <span>{inisial}</span>
      )}
    </div>
  );
}

function OrgNode({ node }) {
  const isUnit = node.tipe === 'unit';

  return (
    <li className="flex flex-col items-center">
      <article
        className={
          isUnit
            ? 'min-w-52 rounded-md border border-red-100 bg-red-50 px-6 py-4 text-center shadow-sm'
            : 'w-40 rounded-md border border-slate-200 bg-white p-3 text-center shadow-sm sm:w-44'
        }
      >
        {isUnit ? (
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-red-500">Unit</p>
        ) : (
          <OrgFoto key={fotoUrl(node.foto) || node.id} src={node.foto} nama={node.nama} />
        )}
        <h3 className={`${isUnit ? 'text-base text-red-900' : 'mt-2 text-sm text-slate-900'} break-words font-bold`}>
          {node.nama}
        </h3>
        {!isUnit && node.jabatan && (
          <p className="break-words text-xs text-red-700">{node.jabatan}</p>
        )}
      </article>
      {node.children.length > 0 && (
        <>
          <span className="h-5 w-px bg-slate-300" aria-hidden="true" />
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-6 border-t border-slate-300 pt-5">
            {node.children.map((child) => (
              <OrgNode key={child.id} node={child} />
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

function StrukturPublik({ rows }) {
  const roots = buildStructureTree(rows);
  if (!roots.length) return <p className="text-slate-500">Struktur organisasi belum tersedia.</p>;

  return (
    <div className="overflow-x-auto pb-2">
      <ul className="flex min-w-max flex-wrap justify-center gap-x-4 gap-y-6 sm:min-w-0">
        {roots.map((node) => (
          <OrgNode key={node.id} node={node} />
        ))}
      </ul>
    </div>
  );
}

function InformasiPasienPublik({ alur }) {
  const carouselRef = useRef(null);
  const [activeGroup, setActiveGroup] = useState(0);
  const groups = useMemo(() => groupAlurBerobat(alur), [alur]);

  const goToGroup = (index) => {
    const carousel = carouselRef.current;
    if (!carousel || !groups.length) return;
    const nextIndex = Math.max(0, Math.min(index, groups.length - 1));
    carousel.scrollTo({
      left: nextIndex * carousel.clientWidth,
      behavior: 'smooth',
    });
    setActiveGroup(nextIndex);
  };

  const syncActiveGroup = (event) => {
    const carousel = event.currentTarget;
    if (carousel.clientWidth > 0) {
      setActiveGroup(Math.round(carousel.scrollLeft / carousel.clientWidth));
    }
  };

  return (
    <section>
      <h3 className="mb-3 text-lg font-bold text-slate-900">Alur Berobat</h3>
      {groups.length === 0 ? (
        <p className="text-slate-500">Alur berobat belum tersedia.</p>
      ) : (
        <>
          <div
            ref={carouselRef}
            onScroll={syncActiveGroup}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
            role="region"
            aria-roledescription="carousel"
            aria-label="Kategori alur berobat"
          >
            {groups.map((group) => (
              <div key={group.key} className="min-w-full snap-start px-1 py-2">
                <header className="mb-6 text-center">
                  <h4 className="text-2xl font-bold text-slate-900 sm:text-3xl">{group.judul}</h4>
                  {group.deskripsi && (
                    <p className="mx-auto mt-3 max-w-3xl text-sm leading-6 text-slate-600">
                      {group.deskripsi}
                    </p>
                  )}
                </header>
                <div className="space-y-3">
                  {group.items.map((item, index) => (
                    <article key={item.id} className="flex gap-3 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-red-50 text-sm font-bold text-red-700">
                        {index + 1}
                      </span>
                      <div>
                        <h5 className="font-bold text-slate-900">{item.judul}</h5>
                        <p className="mt-1 text-sm leading-6 text-slate-600">{item.deskripsi}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {groups.length > 1 && (
            <div className="mt-5 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => goToGroup(activeGroup - 1)}
                disabled={activeGroup === 0}
                aria-label="Kategori sebelumnya"
                className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ←
              </button>
              <div className="flex items-center gap-2" aria-label="Pilih kategori alur berobat">
                {groups.map((group, index) => (
                  <button
                    key={group.key}
                    type="button"
                    onClick={() => goToGroup(index)}
                    aria-label={`Buka kategori ${index + 1}: ${group.judul}`}
                    aria-current={activeGroup === index ? 'true' : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      activeGroup === index ? 'w-7 bg-red-700' : 'w-2.5 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToGroup(activeGroup + 1)}
                disabled={activeGroup === groups.length - 1}
                aria-label="Kategori berikutnya"
                className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function GaleriPublik({ items }) {
  const galeri = items
    .filter((item) => aktif(item.is_active))
    .sort((a, b) => a.urutan - b.urutan);

  if (!galeri.length) return <p className="text-slate-500">Belum ada foto Galeri PSC.</p>;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {galeri.map((item) => (
        <article key={item.id} className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <img
            src={fotoUrl(item.foto) || '/image/intro.webp'}
            alt={item.judul}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="p-4">
            <h3 className="font-bold text-slate-900">{item.judul}</h3>
            {item.deskripsi && <p className="mt-1 text-sm leading-6 text-slate-600">{item.deskripsi}</p>}
          </div>
        </article>
      ))}
    </div>
  );
}

function LayananKlinikPublik({ items }) {
  if (!items.length) return <p className="text-slate-500">Belum ada layanan klinik yang tersedia.</p>;

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <Link
          key={item.id}
          to={`/layanan/${item.slug}?jenis=klinik`}
          className="group overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-red-200 hover:shadow-lg"
        >
          <img
            src={fotoUrl(item.foto) || '/image/intro.webp'}
            alt={item.nama}
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="p-4">
            <h3 className="font-bold text-slate-900 group-hover:text-red-700">{item.nama}</h3>
            {item.deskripsi && <p className="mt-1 line-clamp-3 text-sm leading-6 text-slate-600">{item.deskripsi}</p>}
            <p className="mt-3 border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
              {item.tarif_is_active && item.tarif
                ? `Tarif mulai Rp${Number(item.tarif).toLocaleString('id-ID')}`
                : 'Informasi layanan tersedia di klinik'}
            </p>
            <span className="mt-3 inline-flex text-sm font-bold text-red-700">Lihat detail →</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function KlinikDetail() {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const menu = useMemo(() => buildMenu(), []);
  const now = useNow();
  const aliases = {
    profil: 'profil-klinik',
    'klinik-detail': 'profil-klinik',
    'galeri-fasilitas': 'galeri-psc',
  };
  const sectionSlug =
    !slug
      ? 'profil-klinik'
      : aliases[slug] || slug;
  const index = SECTIONS.findIndex((s) => s.slug === sectionSlug);
  const section = index >= 0 ? SECTIONS[index] : null;

  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profil, setProfil] = useState(null);

  useEffect(() => {
    getProfil().then(setProfil).catch(() => {});
  }, []);

  useEffect(() => {
    if (!section) return undefined;
    let batal = false;
    setLoading(true);
    setError('');
    setData({});
    AMBIL[section.slug]()
      .then((hasil) => !batal && setData(hasil))
      .catch((err) => !batal && setError(err.message || 'Gagal memuat data klinik.'))
      .finally(() => !batal && setLoading(false));
    return () => {
      batal = true;
    };
  }, [section]);

  usePageSeo({
    title: section
      ? `${section.label} | Klinik PSC 119 Depok`
      : 'Informasi Klinik | PSC 119 Depok',
    description:
      profil?.deskripsi ||
      `Informasi ${section?.label?.toLowerCase() || 'klinik'}, jadwal dokter, jam operasional, dan layanan Klinik PSC 119 Kota Depok.`,
    canonicalPath: section ? `/tentang/${section.slug}` : '/tentang/profil-klinik',
  });

  if (!slug) return <Navigate to={menu[0].to} replace />;
  if (pathname.startsWith('/klinik/')) {
    return <Navigate to={`/tentang/${sectionSlug}`} replace />;
  }
  if (aliases[slug]) {
    return <Navigate to={`/tentang/${sectionSlug}`} replace />;
  }

  const prev = index > 0 ? menu[index - 1] : null;
  const next = index >= 0 && index < menu.length - 1 ? menu[index + 1] : null;

  return (
    <ProfileLayout
      title={section?.label || 'Klinik'}
      crumbs={[{ label: 'Klinik', to: menu[0].to }, ...(section ? [{ label: section.label }] : [])]}
      menu={menu}
      menuHorizontal
      prev={prev}
      next={next}
    >
      {!section ? (
        <div className="rounded-md border border-slate-200 p-8 text-center">
          <p className="font-medium text-slate-700">Halaman tidak ditemukan.</p>
          <Link
            to={menu[0].to}
            className="mt-3 inline-block text-sm font-semibold text-red-700 hover:text-red-900"
          >
            Lihat informasi klinik
          </Link>
        </div>
      ) : loading ? (
        <div
          className="rounded-md border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700"
          aria-busy="true"
          aria-live="polite"
        >
          Memuat {section.label.toLowerCase()}...
        </div>
      ) : error ? (
        <div role="alert" className="rounded-md border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <article>
          <section className="mb-8 overflow-hidden rounded-md border border-slate-200 bg-[#243042] text-white shadow-sm">
            <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-[1.4fr_1fr] md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Klinik PSC 119</p>
                <h2 className="mt-2 text-2xl font-bold leading-tight">{profil?.nama || 'Informasi Klinik PSC 119'}</h2>
                <p className="mt-2 text-sm leading-6 text-slate-300">{profil?.deskripsi || 'Informasi jadwal, tenaga medis, dan layanan Klinik PSC 119 Kota Depok.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                <div><p className="text-xs text-slate-400">Alamat</p><p className="mt-1 text-sm font-semibold text-white">{profil?.alamat || 'Kota Depok'}</p></div>
                <div><p className="text-xs text-slate-400">Kontak</p><a href={`tel:${String(profil?.telepon || '119').replace(/\D/g, '') || '119'}`} className="mt-1 block text-sm font-semibold text-red-200 hover:text-white">{profil?.telepon || '119'}</a></div>
              </div>
            </div>
          </section>
          <h2 className="mb-6 break-words text-2xl font-bold text-slate-900 sm:text-3xl">{section.label}</h2>
          {section.slug === 'profil-klinik' && <ProfilPublik profil={data.profil || profil} />}
          {section.slug === 'layanan-klinik' && <LayananKlinikPublik items={data.layanan || []} />}
          {section.slug === 'jam-operasional' && <JamOperasional rows={data.jam || []} now={now} />}
          {section.slug === 'dokter-jadwal' && (
            <div className="space-y-10">
              <DaftarDokter dokter={data.dokter || []} jadwal={data.jadwal || []} />
              <section>
                <h3 className="mb-5 text-xl font-bold text-slate-900">Jadwal Praktik</h3>
                <JadwalPraktik dokter={data.dokter || []} jadwal={data.jadwal || []} now={now} />
              </section>
            </div>
          )}
          {section.slug === 'struktur-organisasi' && <StrukturPublik rows={data.struktur || []} />}
          {section.slug === 'informasi-pasien' && <InformasiPasienPublik alur={data.alur || []} />}
          {section.slug === 'galeri-psc' && <GaleriPublik items={data.galeri || []} />}
        </article>
      )}
    </ProfileLayout>
  );
}
