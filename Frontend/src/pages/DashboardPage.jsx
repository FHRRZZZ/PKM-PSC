import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from 'react-router-dom';
import { getBeritaPublik } from "../api/berita";
import { getHeroSlides } from "../api/hero";
import { getKontak } from "../api/kontak";
import { getLayananPublik } from "../api/layanan";
import { getGaleriPSC } from "../api/galeriPsc";
import { getUlasan } from "../api/ulasan";
import { getHomepageIntros } from "../api/homepageIntro";
import { alurApi, dokterApi, getProfil, jamApi, jadwalApi } from "../api/klinik";
import { formatJam, groupAlurBerobat, namaHariIni, normalHari, statusBuka, toArray, useNow } from "../pages/klinik/KlinikUtils";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const WHATSAPP_AMBULANS_URL = 'https://wa.me/6285161308250?text=Halo%2C%20saya%20ingin%20memesan%20ambulans.';
const DEFAULT_INTRO = {
  title: "Pelayanan Medis Darurat PSC 119 siaga setiap saat",
  quote: '"Kami selalu hadir kapan pun Anda membutuhkan."',
  description: "Tidak peduli siang atau malam, tim kami siap memberikan dukungan penuh untuk setiap kebutuhan Anda. Bantuan profesional tersedia hanya dalam satu panggilan.",
  image: "/image/intro.webp",
};

function getImageUrl(path) {
  return path?.startsWith("http") ? path : `${API_URL}${path}`;
}

function getIntroImageUrl(path) {
  if (!path) return DEFAULT_INTRO.image;
  return path?.startsWith("/image/") ? path : getImageUrl(path);
}

const steps = [
  {
    number: "1",
    title: "TELEPON 119",
    description:
      "Hubungi nomor darurat 119 untuk kondisi gawat darurat seperti serangan jantung, stroke, kecelakaan kerja, atau kecelakaan lalu lintas.",
    note: "Langkah pertama",
  },
  {
    number: "2",
    title: "JELASKAN SITUASI",
    description:
      "Jangan panik dan beritahukan kondisi gejala pasien serta jumlah korban yang membutuhkan pertolongan.",
    note: "Identifikasi pasien",
  },
  {
    number: "3",
    title: "BERITAHU LOKASI",
    description:
      "Beritahukan lokasi kepada petugas secara rinci agar penjemputan dapat dilakukan segera dan dirujuk ke rumah sakit yang tepat.",
    note: "Akurasi rute",
  },
  {
    number: "4",
    title: "DAPATKAN AMBULANS",
    description:
      "Tunggu petugas datang. Tetap aktifkan handphone jika operator memandu tindakan pertolongan pertama.",
    note: "Penanganan di tempat",
  },
];


function SectionTitle({ children, light = false }) {
  return (
    <h2
      className={`text-2xl font-bold leading-tight sm:text-3xl ${
        light ? "text-white" : "text-gray-900"
      }`}
    >
      {children}
    </h2>
  );
}

function EmergencyButton({ href, children = "Hubungi Hotline", outline = false }) {
  return (
    <a
      href={href}
      className={`inline-flex items-center justify-center rounded-lg px-5 py-3 text-sm font-bold transition ${
        outline
          ? "border border-white/60 bg-white/10 text-white hover:bg-white/20"
          : "bg-gradient-to-b from-red-600 to-red-800 text-white shadow-md hover:brightness-110"
      }`}
    >
      {children}
    </a>
  );
}

function Reveal({ children, className = "", delay = 0, from = "up" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hidden = {
    up: "translate-y-8",
    left: "-translate-x-8",
    right: "translate-x-8",
  }[from];

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? "translate-x-0 translate-y-0 opacity-100" : `${hidden} opacity-0`
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const [services, setServices] = useState([]);
  const [news, setNews] = useState([]);
  const [contact, setContact] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [introSlides, setIntroSlides] = useState([{ ...DEFAULT_INTRO, id: 'default' }]);
  const [clinicHours, setClinicHours] = useState([]);
  const [clinicDoctors, setClinicDoctors] = useState([]);
  const [clinicSchedule, setClinicSchedule] = useState([]);
  const [alurItems, setAlurItems] = useState([]);
  const [alurError, setAlurError] = useState("");
  const [contentError, setContentError] = useState("");
  const [activeService, setActiveService] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const [heroSlides, setHeroSlides] = useState([]);
  const [galeriPSC, setGaleriPSC] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeHero, setActiveHero] = useState(0);
  const [activeIntro, setActiveIntro] = useState(0);
  const [activeAlurCategory, setActiveAlurCategory] = useState(0);
  const introCarouselRef = useRef(null);
  const alurCarouselRef = useRef(null);
  const now = useNow();

  const [selectedGaleri, setSelectedGaleri] = useState(null);
  const selectedService = services[activeService];
  const hotlineNumber = String(contact?.hotline || '').replace(/[^\d+]/g, '');
  const hotlineHref = hotlineNumber ? `tel:${hotlineNumber}` : '';


  useEffect(() => {
    let mounted = true;

    Promise.all([getLayananPublik(), getBeritaPublik(), getKontak()])
      .then(([serviceData, newsData, contactData]) => {
        if (!mounted) return;
        setServices(Array.isArray(serviceData) ? serviceData : []);
        setNews(Array.isArray(newsData) ? newsData : []);
        setContact(Array.isArray(contactData) ? contactData[0] || null : null);
      })
      .catch((error) => {
        if (mounted) setContentError(error.message || "Gagal memuat konten.");
      });

    const loadClinicData = () => {
      Promise.all([getProfil(), jamApi.list(), dokterApi.list(), jadwalApi.list()])
        .then(([clinicData, hoursData, doctorsData, scheduleData]) => {
          if (!mounted) return;
          setClinic(clinicData || null);
          setClinicHours(toArray(hoursData));
          setClinicDoctors(toArray(doctorsData).filter((doctor) => doctor.is_active !== false));
          setClinicSchedule(toArray(scheduleData).filter((schedule) => schedule.is_active !== false));
        })
        .catch(() => {
          // Section Klinik tetap tampil dengan fallback meskipun data CMS belum tersedia.
        });
    };

    loadClinicData();
    const clinicRefresh = window.setInterval(loadClinicData, 3000);

    return () => {
      mounted = false;
      window.clearInterval(clinicRefresh);
    };
  }, []);

  useEffect(() => {
    if (!selectedGaleri) return;
    const onKey = (e) => e.key === "Escape" && setSelectedGaleri(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [selectedGaleri]);

  useEffect(() => {
    let mounted = true;
    getHeroSlides().then((items) => {
      if (mounted) setHeroSlides(Array.isArray(items) ? items : []);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    getHomepageIntros()
      .then((data) => {
        if (mounted) setIntroSlides(Array.isArray(data) ? data : []);
      })
      .catch((error) => {
        if (mounted) setContentError(error.message || "Gagal memuat konten INTRO.");
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    alurApi.list()
      .then((data) => {
        if (mounted) setAlurItems(toArray(data));
      })
      .catch((error) => {
        if (mounted) setAlurError(error.message || "Gagal memuat alur berobat.");
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    getGaleriPSC().then((items) => setGaleriPSC(Array.isArray(items) ? items : [])).catch(() => {});
  }, []);

  useEffect(() => {
    getUlasan().then((items) => setReviews(Array.isArray(items) ? items : [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (heroSlides.length < 2) return undefined;
    const timer = window.setInterval(() => setActiveHero((index) => (index + 1) % heroSlides.length), 6000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const clinicStatus = statusBuka(clinicHours, now);
  const todayClinicHours = clinicHours.filter((row) => normalHari(row.hari) === namaHariIni(now));
  const todayClinicSchedule = clinicSchedule
    .filter((row) => normalHari(row.hari) === namaHariIni(now))
    .sort((a, b) => String(a.jam_mulai).localeCompare(String(b.jam_mulai)));
  const scheduleCount = clinicSchedule.length;
  const alurGroups = useMemo(() => groupAlurBerobat(alurItems), [alurItems]);
  const heroSlide = heroSlides[activeHero];
  const heroBackground = heroSlide?.background_image ? getImageUrl(heroSlide.background_image) : null;

  const goToIntro = (index) => {
    const carousel = introCarouselRef.current;
    if (!carousel || !introSlides.length) return;
    const nextIndex = Math.max(0, Math.min(index, introSlides.length - 1));
    carousel.scrollTo({
      left: nextIndex * carousel.clientWidth,
      behavior: 'smooth',
    });
    setActiveIntro(nextIndex);
  };

  const syncActiveIntro = (event) => {
    const carousel = event.currentTarget;
    if (carousel.clientWidth > 0) {
      setActiveIntro(Math.round(carousel.scrollLeft / carousel.clientWidth));
    }
  };

  const goToAlurCategory = (index) => {
    const carousel = alurCarouselRef.current;
    if (!carousel || !alurGroups.length) return;
    const nextIndex = Math.max(0, Math.min(index, alurGroups.length - 1));
    carousel.scrollTo({
      left: nextIndex * carousel.clientWidth,
      behavior: "smooth",
    });
    setActiveAlurCategory(nextIndex);
  };

  const syncActiveAlurCategory = (event) => {
    const carousel = event.currentTarget;
    if (carousel.clientWidth > 0) {
      setActiveAlurCategory(Math.round(carousel.scrollLeft / carousel.clientWidth));
    }
  };
  
  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      setSearchMessage("Masukkan nama layanan yang ingin dicari.");
      return;
    }

    const foundIndex = services.findIndex((service) =>
      `${service.nama} ${service.deskripsi}`
        .toLowerCase()
        .includes(query)
    );

    if (foundIndex !== -1) {
      setActiveService(foundIndex);
      setSearchMessage(`Layanan "${services[foundIndex].nama}" ditemukan.`);
      document.getElementById("layanan")?.scrollIntoView({
        behavior: "smooth",
      });
    } else {
      setSearchMessage(
        "Layanan tidak ditemukan. Silakan hubungi petugas melalui 119."
      );
    }
  };

  return (
  <main className="min-h-screen overflow-x-clip bg-[#f7f8fc] font-sans text-gray-900">
  {/* NAVBAR */}
  <Navbar />

      {/* HERO */}
      <header
        id="beranda"
        className="relative bg-gradient-to-r from-[#6e1212] via-[#ba2020] to-[#d94646] bg-cover bg-center py-16 text-white sm:py-20"
        style={heroBackground ? { backgroundImage: `linear-gradient(90deg, rgba(74, 8, 8, .94) 0%, rgba(153, 20, 20, .78) 50%, rgba(112, 15, 15, .52) 100%), url("${heroBackground}")` } : undefined}
      >
        {/* <img src="/image/574c2-ambulans-removebg-preview.png" className="pointer-events-none absolute bottom-10 right-0 w-full object-contain object-right opacity-30 md:right-8 md:w-[45%] md:opacity-70 [mask-image:linear-gradient(to_left,black_60%,transparent)]" aria-hidden="true" alt=""/> */}
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="max-w-xl">

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-red-100">
              {heroSlide?.eyebrow || 'Dinas Kesehatan Kota Depok'}
            </p>
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
              {heroSlide?.title || 'Unit Kegawatdaruratan PSC 119 Kota Depok'}
            </h1>

            <p className="mt-4 mb-6 max-w-md text-sm leading-7 text-white/90">
              {heroSlide?.description || "Layanan ambulans dan respons medis darurat untuk seluruh warga Kota Depok, siaga setiap saat."}
            </p>
            
            {/* <a
              href={WHATSAPP_AMBULANS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-green-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-red-800"
            >
              Pesan Ambulans
            </a> */}
            
            {hotlineHref && (
                <EmergencyButton href={hotlineHref}>Hubungi Hotline</EmergencyButton>
            )}
                  
            <form
              onSubmit={handleSearch}
              className="mt-7 flex max-w-md gap-2"
              role="search"
            >
              <input
                type="search"
                aria-label="Cari layanan"
                placeholder="Cari layanan tersedia"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="min-w-0 flex-1 rounded-lg border-0 bg-white px-4 py-3 text-sm text-gray-900 outline-none ring-red-300 focus:ring-2"
              />
              <button
                type="submit"
                className="rounded-lg bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50"
              >
                Cari
              </button>
            </form>

            {searchMessage && (
              <p
                aria-live="polite"
                className="mt-2 text-xs font-medium text-white"
              >
                {searchMessage}
              </p>
            )}

            {contentError && (
              <p className="mt-2 text-xs font-medium text-yellow-100" role="alert">
                {contentError}
              </p>
            )}

            <p className="mt-3 text-xs text-white/80">
              Untuk keadaan darurat, hubungi 119.
            </p>
            {heroSlides.length > 1 && <div className="mt-5 flex items-center gap-2" aria-label="Navigasi slide hero">
              {heroSlides.map((slide, index) => <button key={slide.id} type="button" onClick={() => setActiveHero(index)} aria-label={`Buka slide ${index + 1}`} className={`h-1.5 rounded-full transition-all ${index === activeHero ? 'w-8 bg-white' : 'w-2 bg-white/50'}`} />)}
            </div>}
          </div>
        </div>
      </header>

      {/* STATISTIK */}
      <div className="relative z-10 mx-auto -mt-10 max-w-[1100px] px-5">
        <div className="grid grid-cols-2 gap-4 rounded-2xl bg-white p-5 shadow-xl md:grid-cols-4 md:px-7">
          {[
            ["24 Jam", "Siaga setiap hari"],
            ["119", "Satu nomor darurat"],
            ["Gratis", "Bagi kondisi gawat darurat"],
            ["Se-Kota Depok", "Jangkauan layanan"],
          ].map(([number, description]) => (
            <div key={number}>
              <b className="block text-lg font-bold text-red-700 sm:text-xl">
                {number}
              </b>
              <span className="text-xs text-gray-500">{description}</span>
            </div>
          ))}
        </div>
      </div>

      {/* INTRO */}
      {introSlides.length > 0 && (
        <section className="mx-auto max-w-[1100px] px-5 py-16 md:py-20">
          <div
            ref={introCarouselRef}
            onScroll={syncActiveIntro}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
            style={{ scrollbarWidth: 'none' }}
            aria-label="Informasi pengenalan PSC 119"
          >
            {introSlides.map((item) => (
              <article
                key={item.id}
                className="grid min-w-full snap-start items-center gap-10 px-2 py-3 md:grid-cols-[1.2fr_1fr]"
              >
                <div>
                  <SectionTitle>{item.title}</SectionTitle>

                  {item.quote && (
                    <em className="mt-4 block text-sm text-gray-700">{item.quote}</em>
                  )}

                  <p className="my-5 max-w-lg text-sm leading-7 text-gray-600">
                    {item.description}
                  </p>

                  {hotlineHref && (
                    <EmergencyButton href={hotlineHref}>Hubungi Hotline</EmergencyButton>
                  )}
                </div>

                <div className="overflow-hidden rounded-2xl">
                  <img
                    src={getIntroImageUrl(item.image)}
                    alt={item.title}
                    className="h-64 w-full object-contain md:h-80"
                  />
                </div>
              </article>
            ))}
          </div>

          {introSlides.length > 1 && (
            <div className="mt-4 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => goToIntro(activeIntro - 1)}
                disabled={activeIntro === 0}
                aria-label="Intro sebelumnya"
                className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ←
              </button>
              <div className="flex items-center gap-2" aria-label="Pilih slide Intro">
                {introSlides.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToIntro(index)}
                    aria-label={`Buka Intro ${index + 1}`}
                    aria-current={activeIntro === index ? 'true' : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      activeIntro === index ? 'w-7 bg-red-700' : 'w-2.5 bg-slate-300'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToIntro(activeIntro + 1)}
                disabled={activeIntro === introSlides.length - 1}
                aria-label="Intro berikutnya"
                className="rounded-full border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                →
              </button>
            </div>
          )}
        </section>
      )}

      {/* AKSES CEPAT */}
      <section className="mx-auto max-w-[1100px] px-5 pb-14">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="grid md:grid-cols-[1.1fr_2fr]">
            <div className="bg-[#243042] px-6 py-6 text-white sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">Pusat informasi</p>
              <h2 className="mt-2 text-xl font-bold leading-tight">Butuh informasi sebelum menghubungi kami?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Akses layanan, jadwal Klinik, dan kabar terbaru PSC 119 dari satu tempat.
              </p>
            </div>

            <div className="grid sm:grid-cols-3">
              <a href="#layanan" className="group border-b border-slate-200 px-5 py-6 transition hover:bg-red-50 sm:border-b-0 sm:border-r">
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Layanan
                  <span className="text-red-700 transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">{services.length}</span>
                <span className="text-xs text-slate-500">layanan tersedia</span>
              </a>
              <a href="#klinik" className="group border-b border-slate-200 px-5 py-6 transition hover:bg-red-50 sm:border-b-0 sm:border-r">
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Klinik
                  <span className="text-red-700 transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">{clinicDoctors.length || '—'}</span>
                <span className="text-xs text-slate-500">dokter terdaftar</span>
              </a>
              <a href="#berita" className="group px-5 py-6 transition hover:bg-red-50">
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Berita
                  <span className="text-red-700 transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">{news.length}</span>
                <span className="text-xs text-slate-500">informasi terbaru</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* LAYANAN */}
      <section id="layanan" className="scroll-mt-20 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-[1100px] px-5">
          <SectionTitle>Layanan Tersedia</SectionTitle>

          <div
            className="mt-7 grid grid-cols-2 overflow-hidden rounded-xl shadow-md sm:grid-cols-4"
            role="tablist"
            aria-label="Kategori layanan"
          >
            {services.map((service, index) => (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={activeService === index}
                onClick={() => setActiveService(index)}
                className={`border-r border-gray-200 px-3 py-3 text-sm font-semibold transition ${
                  activeService === index
                    ? "bg-gradient-to-b from-red-600 to-red-800 text-white"
                    : "bg-white text-gray-700 hover:bg-red-50 hover:text-red-700"
                }`}
              >
                {service.nama}
              </button>
            ))}
          </div>

          <div
            key={activeService}
            className="mt-8 grid items-center gap-7 animate-fade-up md:grid-cols-[240px_1fr]"
            role="tabpanel"
          >
            <div className="grid min-h-48 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-900 via-blue-500 to-slate-200">
              {selectedService?.foto ? (
                <img
                  src={getImageUrl(selectedService.foto)}
                  alt={selectedService.nama}
                  className="h-full min-h-48 w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-2xl bg-white/90 text-4xl font-bold text-red-700 shadow-lg">
                  119
                </div>
              )}
            </div>

            <div>
              <h3 className="text-xl font-bold text-gray-900">
                {selectedService?.nama || "Memuat layanan..."}
              </h3>

              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600">
                {selectedService?.deskripsi || "Belum ada layanan tersedia."}
              </p>

              <ul className="my-5 grid gap-3 text-sm sm:grid-cols-2">
                {selectedService?.checks?.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    {/* <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red-700 text-xs text-white">
                      ✓
                    </span> */}
                    {item}
                  </li>
                ))}
              </ul>

              {selectedService?.slug && (
                <Link
                  to={`/layanan/${selectedService.slug}`}
                  className="inline-flex items-center justify-center rounded-xl bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800"
                >
                  Lihat selengkapnya
                </Link>
              )}
            </div>
          </div>

        </div>
      </section>

      {/* KLINIK */}
      <section id="klinik" className="scroll-mt-20 border-y border-slate-200 bg-[#eef2f6] py-14 sm:py-16">
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-stretch">
            <div className="relative min-h-[280px] overflow-hidden rounded-2xl bg-[#243042]">
              {clinic?.foto ? (
                <img
                  src={getImageUrl(clinic.foto)}
                  alt={clinic.nama || 'Klinik PSC 119'}
                  className="absolute inset-0 h-full w-full object-cover opacity-75"
                />
              ) : (
                <img
                  src="/image/intro.webp"
                  alt="Fasilitas PSC 119"
                  className="absolute inset-0 h-full w-full object-cover opacity-60"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#182333] via-[#182333]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6 text-white sm:p-8">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-red-200">Katalog klinik</p>
                <h2 className="max-w-sm text-2xl font-bold leading-tight sm:text-3xl">
                  Pilih klinik sesuai kebutuhanmu
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">
                  Lihat informasi setiap klinik PSC 119 secara lengkap dalam satu tempat.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700">Informasi klinik</p>
                  <h2 className="mt-2 text-2xl font-bold text-slate-900">Pilih klinik sebelum melihat detail</h2>
                </div>
                {false && clinicStatus && (
                  <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${clinicStatus.buka ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    <span className={`h-2 w-2 rounded-full ${clinicStatus.buka ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {clinicStatus.buka ? 'Buka sekarang' : 'Tutup sekarang'}
                  </span>
                )}
              </div>

              <div className="grid gap-5 py-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Profil klinik</p>
                  {false && todayClinicHours.length ? todayClinicHours.map((row) => (
                    <p key={row.id} className="mt-1 text-sm font-semibold text-slate-800">
                      {row.is_tutup ? 'Tutup' : `${formatJam(row.jam_buka)} – ${formatJam(row.jam_tutup)}`}
                    </p>
                  )) : <p className="mt-1 text-sm text-slate-500">Lihat jadwal lengkap</p>}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Tenaga medis</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 hidden">{clinicDoctors.length || '—'}</p><p className="mt-1 text-sm font-semibold text-slate-800">Per klinik</p>
                  <p className="text-xs text-slate-500">dokter terdaftar</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Jadwal praktik</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 hidden">{scheduleCount || '—'}</p><p className="mt-1 text-sm font-semibold text-slate-800">Per klinik</p>
                  <p className="text-xs text-slate-500">sesi tersedia</p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Jadwal praktik hari ini · {namaHariIni(now)}
                  </p>
                  <span className="text-xs text-slate-400">
                    diperbarui otomatis
                  </span>
                </div>
                {false && todayClinicSchedule.length ? (
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {todayClinicSchedule.slice(0, 4).map((schedule) => (
                      <li key={schedule.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
                        <span className="min-w-0 truncate font-medium text-slate-800">
                          {schedule.dokter?.nama || 'Dokter Klinik'}
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-red-700">
                          {formatJam(schedule.jam_mulai)} – {formatJam(schedule.jam_selesai)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 rounded-lg bg-slate-50 px-3 py-3 text-sm text-slate-500">
                    Belum ada jadwal praktik yang diinput untuk hari ini.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/tentang/profil-klinik"
                  className="inline-flex items-center rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
                >
                  Lihat detail klinik
                </Link>
                <Link
                  to="/klinik"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:text-red-700"
                >
                  Lihat layanan klinik
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ALUR BEROBAT */}
      {(alurGroups.length > 0 || alurError) && (
          <section
            id="alur-berobat"
            className="scroll-mt-20 bg-[#6b7080] py-14 text-center text-white sm:py-16"
          >
            <div className="mx-auto max-w-[1100px] px-5">
              {alurError ? (
                <p
                  className="mx-auto max-w-md rounded-lg bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700"
                  role="alert"
                >
                  {alurError}
                </p>
              ) : (
                <>
                  <div
                    ref={alurCarouselRef}
                    onScroll={syncActiveAlurCategory}
                    className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden"
                    style={{ scrollbarWidth: "none" }}
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Kategori alur berobat"
                  >
                    {alurGroups.map((group) => (
                      <article
                        key={group.key}
                        className="min-w-full snap-start px-1 py-2"
                        role="group"
                        aria-roledescription="slide"
                      >
                        <header className="mx-auto mb-8 max-w-3xl text-center">
                          <SectionTitle light>{group.judul}</SectionTitle>
                          {group.deskripsi && (
                            <p className="mt-3 text-sm leading-6 text-white/80">
                              {group.deskripsi}
                            </p>
                          )}
                        </header>

                        <div className="grid min-w-0 grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
                          {group.items.map((item, index) => (
                            <article
                              key={item.id}
                              className="h-full min-w-0 rounded-lg border-t-4 border-red-700 bg-white px-5 py-6 text-center text-gray-900 shadow-sm"
                            >
                              <div className="mx-auto mb-4 grid h-9 w-9 place-items-center rounded-full bg-red-700 text-sm font-bold text-white">
                                {index + 1}
                              </div>
                              <h3 className="break-words text-xs font-bold sm:text-sm">
                                {item.judul}
                              </h3>
                              <p className="mt-3 break-words text-xs leading-6 text-gray-600">
                                {item.deskripsi}
                              </p>
                            </article>
                          ))}
                        </div>
                      </article>
                    ))}
                  </div>

                  {alurGroups.length > 1 && (
                    <div className="mt-6 flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => goToAlurCategory(activeAlurCategory - 1)}
                        disabled={activeAlurCategory === 0}
                        aria-label="Kategori alur sebelumnya"
                        className="rounded-full border border-white/40 px-3 py-1.5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        ←
                      </button>
                      <div
                        className="flex items-center gap-2"
                        aria-label="Pilih kategori alur berobat"
                      >
                        {alurGroups.map((group, index) => (
                          <button
                            key={group.key}
                            type="button"
                            onClick={() => goToAlurCategory(index)}
                            aria-label={`Buka kategori ${index + 1}: ${group.judul}`}
                            aria-current={activeAlurCategory === index ? "true" : undefined}
                            className={`h-2.5 rounded-full transition-all ${
                              activeAlurCategory === index
                                ? "w-7 bg-white"
                                : "w-2.5 bg-white/40 hover:bg-white/60"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => goToAlurCategory(activeAlurCategory + 1)}
                        disabled={activeAlurCategory === alurGroups.length - 1}
                        aria-label="Kategori alur berikutnya"
                        className="rounded-full border border-white/40 px-3 py-1.5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        →
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

      {/* BERITA */}
      <section
          id="berita"
          className="scroll-mt-20 bg-gradient-to-br from-red-600 to-red-900 py-10 text-white sm:py-12"
        >
          <div className="mx-auto max-w-[1100px] px-5">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Reveal>
                <SectionTitle light>Berita &amp; Informasi Edukasi</SectionTitle>
              </Reveal>
              <a
                href="/berita"
                className="text-xs font-semibold text-white hover:underline"
              >
                Lihat Semua Berita →
              </a>
            </div>

            <div
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: "none" }}
              >
                {news.map((item) => (
                  <article
                    key={item.id}
                    className="relative flex aspect-[3/4] w-[calc(50%-6px)] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-md bg-gradient-to-b from-slate-500 to-slate-900 p-3.5 shadow-lg lg:w-[calc(25%-9px)]"
                  >
                    {item.foto && (
                      <img
                        src={getImageUrl(item.foto)}
                        alt={item.judul}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/85" />
                    <time className="relative mb-2 w-fit bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {new Date(item.tanggal_terbit || item.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </time>
                    <h3 className="relative line-clamp-3 text-sm font-bold leading-snug text-white">
                      {item.judul}
                    </h3>
                  </article>
                ))}
              </div>
              {!news.length && (
                <p className="text-sm text-white/80">Belum ada berita yang diterbitkan.</p>
              )}
          </div>
        </section>

      {/* GALERI PSC */}
      {galeriPSC.length > 0 && (
          <section id="galeri-psc" className="scroll-mt-20 bg-white py-12 sm:py-14">
            <div className="mx-auto max-w-[1100px] px-5">
              <div className="mb-6">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-700">
                  Dokumentasi PSC
                </p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  Galeri PSC Kota Depok
                </h2>
              </div>

              <div
                className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 [&::-webkit-scrollbar]:hidden"
                style={{ scrollbarWidth: "none" }}
              >
                {galeriPSC.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedGaleri(item)}
                    aria-label={`Perbesar foto: ${item.judul}`}
                    className="group min-w-[260px] flex-1 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <img
                      src={getImageUrl(item.foto)}
                      alt={item.judul}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="p-4">
                      <h3 className="truncate text-base font-bold text-slate-900">{item.judul}</h3>
                      {item.deskripsi && (
                        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{item.deskripsi}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {selectedGaleri && (
              <div
                className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
                role="dialog"
                aria-modal="true"
                aria-label={selectedGaleri.judul}
                onClick={() => setSelectedGaleri(null)}
              >
                <div
                  className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedGaleri(null)}
                    aria-label="Tutup"
                    className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-lg text-slate-700 shadow transition hover:bg-red-700 hover:text-white"
                  >
                    ✕
                  </button>
                  <img
                    src={getImageUrl(selectedGaleri.foto)}
                    alt={selectedGaleri.judul}
                    className="max-h-[70vh] w-full bg-slate-100 object-contain"
                  />
                  <div className="p-4">
                    <h3 className="text-lg font-bold text-slate-900">{selectedGaleri.judul}</h3>
                    {selectedGaleri.deskripsi && (
                      <p className="mt-1 text-sm leading-6 text-slate-500">{selectedGaleri.deskripsi}</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      {/* ULASAN */}
      <section id="ulasan" className="scroll-mt-20 bg-[#f7f8fc] py-14 sm:py-16">
        <div className="mx-auto max-w-[900px] px-5">
          <h2 className="text-center text-2xl font-bold text-gray-900 sm:text-3xl">
            Survey Kepuasan Masyarakat
          </h2>

          <p className="mx-auto mb-12 mt-4 max-w-2xl text-center text-sm leading-6 text-gray-500">
            Bukti nyata respon cepat dan transparansi pelayanan kegawatdaruratan
            medis <b>PSC 119 Dinas Kesehatan Kota Depok</b>. Suara warga adalah
            tolak ukur integritas kami.
          </p>

          <div className="space-y-12 px-3 sm:px-8">
            {reviews.map((review) => (
              <div key={review.id || review.initials} className="flex flex-col gap-6">
                {/* Ulasan warga: kiri */}
              <Reveal
                from="left"
                className="w-full max-w-[420px] self-start sm:w-[60%] sm:max-w-none">
                <article className="relative rounded-lg bg-white p-4 text-xs shadow-md">
                  <div
                    className={`absolute -left-3 -top-2 grid h-7 w-7 place-items-center rounded-full text-[9px] font-bold text-white ${
                      review.blue ? "bg-blue-600" : "bg-pink-600"
                    }`}
                  >
                    {review.initials}
                  </div>

                  <div className="font-bold text-gray-900">
                    {review.name}
                    <span className="ml-2 font-normal text-gray-500">
                      {review.location}
                    </span>
                  </div>

                  <div className="mt-2 text-amber-500">
                    ★★★★★
                    <b className="ml-2 text-gray-500">{review.rating}</b>
                  </div>

                  <q className="my-3 block leading-6 text-gray-700">
                    {review.message}
                  </q>

                  <div
                    className={`text-[10px] font-bold ${
                      review.blue ? "text-blue-600" : "text-red-700"
                    }`}
                  >
                    ♥ {review.appreciation}
                    <span className="ml-3 font-normal text-gray-500">
                      {review.tag}
                    </span>
                  </div>
              </article>
            </Reveal>
                
                {/* Balasan dispatcher: kanan */}
                {review.balasan && <Reveal
                  from="right"
                  delay={150}
                  className="w-full max-w-[380px] self-end sm:w-[55%] sm:max-w-none"
                >
                  <article className="relative rounded-lg bg-white p-4 text-xs shadow-md">
                    <div className="absolute -right-3 -top-2 grid h-7 w-7 place-items-center rounded-full bg-red-700 text-[9px] font-bold text-white">
                    119
                  </div>

                  <div className="text-right font-bold text-red-700">
                    PSC 119 Dispatcher
                    <span className="block text-[10px] font-normal text-gray-500">
                      Dinas Kesehatan Kota Depok
                    </span>
                  </div>

                  <q className="mt-3 block leading-6 text-gray-700">
                    {review.balasan}
                  </q>
                  </article>
                </Reveal>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BAND INFORMASI */}
      <section className="bg-gradient-to-r from-red-700 to-red-900 py-5 text-white">
        <div className="mx-auto grid max-w-[1100px] grid-cols-2 gap-5 px-5 text-center md:grid-cols-4">
          {[
            ["24/7 Jam", "Siaga melayani selalu"],
            ["119", "Nomor Gawat Darurat"],
            ["Medis", "Petugas Medis Bersertifikat"],
            ["Konsultasi", "Melayani sesi konsultasi"],
          ].map(([title, description]) => (
            <div key={title}>
              <b className="block text-xl font-bold sm:text-2xl">{title}</b>
              <span className="text-xs text-white/85">{description}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FOOTER */}
      <Footer contact={contact} />
    </main>
  );
}
