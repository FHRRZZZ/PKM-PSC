import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getFaqsPublik } from '../api/faq';
import { getBeritaPublik } from '../api/berita';
import { alurApi } from '../api/klinik';
import { getLayananPublik } from '../api/layanan';
import Footer from '../components/layout/Footer';
import Navbar from '../components/layout/Navbar';
import { usePageSeo } from '../utils/seo';

function asArray(data) {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.data) ? data.data : [];
}

function normalizeSearchText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('id')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function SearchResults({ query }) {
  const [results, setResults] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(Boolean(query));

  useEffect(() => {
    if (!query) return undefined;
    let active = true;

    const sources = [
      { label: 'layanan ambulans', load: () => getLayananPublik('ambulans') },
      { label: 'layanan klinik', load: () => getLayananPublik('klinik') },
      { label: 'berita', load: getBeritaPublik },
      { label: 'FAQ', load: getFaqsPublik },
      { label: 'alur berobat', load: alurApi.list },
    ];

    Promise.all(
      sources.map(async (source) => {
        try {
          return { label: source.label, data: asArray(await source.load()) };
        } catch (error) {
          return {
            label: source.label,
            error: error.message || `Gagal memuat ${source.label}.`,
          };
        }
      })
    ).then((loaded) => {
      if (!active) return;

      const failures = loaded
        .filter((source) => source.error)
        .map((source) => `${source.label}: ${source.error}`);
      const [ambulance, clinic, news, faqs, alur] = loaded.map((source) => source.data || []);
      const candidates = [
        ...ambulance.map((item) => ({
          type: 'Layanan Ambulans',
          id: item.id,
          title: item.nama,
          description: item.deskripsi,
          to: `/layanan/${item.slug}`,
        })),
        ...clinic.map((item) => ({
          type: 'Layanan Klinik',
          id: item.id,
          title: item.nama,
          description: item.deskripsi,
          to: `/layanan/${item.slug}?jenis=klinik`,
        })),
        ...news.map((item) => ({
          type: 'Berita',
          id: item.id,
          title: item.judul,
          description: item.deskripsi,
          to: `/berita/${item.slug}`,
        })),
        ...faqs.map((item) => ({
          type: 'FAQ',
          id: item.id,
          title: item.pertanyaan,
          description: item.jawaban,
          to: '/panduan/faq',
        })),
        ...alur.map((item) => ({
          type: 'Alur Berobat',
          id: item.id,
          title: item.judul,
          description: item.deskripsi,
          to: '/panduan/alur-berobat',
        })),
      ];
      const queryTerms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
      setResults(
        candidates.filter((item) => {
          const searchableText = normalizeSearchText(`${item.title || ''} ${item.description || ''}`);
          return queryTerms.length > 0 && queryTerms.every((term) => searchableText.includes(term));
        })
      );
      setErrors(failures);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [query]);

  if (!query) {
    return (
      <p className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Masukkan kata kunci untuk mencari layanan, berita, FAQ, atau alur berobat.
      </p>
    );
  }

  return (
    <div aria-live="polite">
      {loading ? (
        <p className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Mencari informasi...
        </p>
      ) : (
        <>
          {errors.length > 0 && (
            <div role="alert" className="mb-5 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Sebagian sumber pencarian gagal dimuat: {errors.join('; ')}
            </div>
          )}
          <p className="mb-4 text-sm text-slate-600">
            {results.length} hasil untuk <strong className="text-slate-900">“{query}”</strong>
          </p>
          {results.length > 0 ? (
            <ul className="grid gap-4 md:grid-cols-2">
              {results.map((item) => (
                <li key={`${item.type}-${item.id}`}>
                  <article className="h-full rounded-md border border-slate-200 bg-white p-5 shadow-sm transition hover:border-red-200 hover:shadow-md">
                    <p className="text-xs font-bold uppercase tracking-wide text-red-700">{item.type}</p>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">
                      <Link to={item.to} className="hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
                        {item.title}
                      </Link>
                    </h2>
                    {item.description && (
                      <p className="mt-2 line-clamp-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                        {item.description}
                      </p>
                    )}
                    <Link to={item.to} className="mt-4 inline-block text-sm font-semibold text-red-700 hover:text-red-900">
                      Lihat informasi →
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Tidak ada hasil yang cocok. Coba kata kunci lain.
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const inputRef = useRef(null);
  const query = (searchParams.get('q') || '').trim();

  usePageSeo({
    title: query ? `Hasil pencarian “${query}” | PSC 119 Depok` : 'Pencarian | PSC 119 Depok',
    description: 'Cari informasi layanan, berita, FAQ, dan panduan PSC 119 Kota Depok.',
    canonicalPath: '/pencarian',
  });

  const submitSearch = (event) => {
    event.preventDefault();
    const nextQuery = inputRef.current?.value.trim() || '';
    setSearchParams(nextQuery ? { q: nextQuery } : {});
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <Navbar />
      <main className="mx-auto min-h-[60vh] max-w-[1100px] px-5 pb-16 pt-28">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-700">Pencarian</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">Temukan informasi PSC 119</h1>
        <form onSubmit={submitSearch} role="search" className="mt-6 flex max-w-2xl gap-2">
          <input
            key={query}
            ref={inputRef}
            type="search"
            defaultValue={query}
            aria-label="Kata kunci pencarian"
            placeholder="Cari layanan, berita, FAQ..."
            className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/10"
          />
          <button
            type="submit"
            className="rounded-md bg-red-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
          >
            Cari
          </button>
        </form>
        <section className="mt-8" aria-label="Hasil pencarian">
          <SearchResults key={query} query={query} />
        </section>
      </main>
      <Footer />
    </div>
  );
}
