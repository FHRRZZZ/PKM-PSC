import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from 'react-router-dom';
import { getBeritaPublik } from "../api/berita";
import { getHeroSlides } from "../api/hero";
import { getKontak } from "../api/kontak";
import { getLayananPublik } from "../api/layanan";
import { getGaleriPSC } from "../api/galeriPsc";
import { getUlasan, kirimUlasanPublik, apresiasiUlasan } from "../api/ulasan";
import { hasRiskyContent } from "../utils/validation";
import { getHomepageIntros } from "../api/homepageIntro";
import { alurApi, dokterApi, getProfil } from "../api/klinik";
import { groupAlurBerobat, toArray } from "../pages/klinik/KlinikUtils";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Icon from "../components/ui/Icon";
import { usePageSeo } from "../utils/seo";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const WHATSAPP_MESSAGE = 'Halo, saya ingin memesan ambulans.';
const DEFAULT_INTRO = {
  title: "Pelayanan Medis Darurat PSC 119 siaga setiap saat",
  quote: '"Kami selalu hadir kapan pun Anda membutuhkan."',
  description: "Tidak peduli siang atau malam, tim kami siap memberikan dukungan penuh untuk setiap kebutuhan Anda. Bantuan profesional tersedia hanya dalam satu panggilan.",
  image: "/image/intro.webp",
};

// Label ringkas khusus mobile (desktop tetap memakai data aslinya)
const STATS_MOBILE = [
  ["24 Jam", "Siaga"],
  ["119", "Nomor darurat"],
  ["Gratis", "Gawat darurat"],
  ["Se-Depok", "Jangkauan"],
];

const BAND_MOBILE = [
  ["24/7", "Siaga"],
  ["119", "Gawat darurat"],
  ["Medis", "Bersertifikat"],
  ["Konsultasi", "Tersedia"],
];

function toWhatsAppNumber(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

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
      className={`text-2xl font-bold leading-tight max-md:text-xl sm:text-3xl ${
        light ? "text-white" : "text-gray-900"
      }`}
    >
      {children}
    </h2>
  );
}

function EmergencyButton({ href, children = "Hubungi Hotline", outline = false, external = false, className = "" }) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={`inline-flex items-center justify-center rounded-md px-5 py-3 text-sm font-bold transition ${
        outline
          ? "border border-white/60 bg-white/10 text-white hover:bg-white/20"
          : "bg-gradient-to-b from-red-600 to-red-800 text-white shadow-md hover:brightness-110"
      } ${className}`}
    >
      {children}
    </a>
  );
}

/* Khusus mobile: satu garis "angka + label", bisa digeser. */
function InlineStats({ items, dark = false }) {
  return (
    <ul
      className={`flex items-center divide-x overflow-x-auto [&::-webkit-scrollbar]:hidden ${
        dark ? "divide-white/25" : "divide-slate-200"
      }`}
      style={{ scrollbarWidth: "none" }}
    >
      {items.map(([title, description]) => (
        <li
          key={title}
          className="flex shrink-0 items-baseline gap-1.5 whitespace-nowrap px-4 first:pl-0 last:pr-0"
        >
          <b className={`text-sm font-bold ${dark ? "text-white" : "text-red-700"}`}>{title}</b>
          <span className={`text-[11px] ${dark ? "text-white/85" : "text-gray-500"}`}>{description}</span>
        </li>
      ))}
    </ul>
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
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [clinicServices, setClinicServices] = useState([]);
  const [news, setNews] = useState([]);
  const [contact, setContact] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [introSlides, setIntroSlides] = useState([{ ...DEFAULT_INTRO, id: 'default' }]);
  const [clinicDoctors, setClinicDoctors] = useState([]);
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
  const [openAlurStep, setOpenAlurStep] = useState(0); // mobile accordion
  const introCarouselRef = useRef(null);
  const alurCarouselRef = useRef(null);

  const [selectedGaleri, setSelectedGaleri] = useState(null);
  const selectedService = services[activeService];
  const hotlineNumber = String(contact?.hotline || '').replace(/[^\d+]/g, '');
  const hotlineHref = hotlineNumber ? `tel:${hotlineNumber}` : '';
  const whatsappNumber = toWhatsAppNumber(contact?.hotline);
  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`
    : '';

  usePageSeo({
    title: 'PSC 119 Depok | Layanan Ambulans & Kegawatdaruratan Medis 24 Jam',
    description:
      'UPTD PSC 119 Dinas Kesehatan Kota Depok. Layanan ambulans, evakuasi kegawatdaruratan medis 24 jam, panggilan darurat 119, alur berobat, dan layanan klinik Kota Depok.',
    canonicalPath: '/',
  });


  useEffect(() => {
    let mounted = true;

    Promise.all([getLayananPublik(), getLayananPublik('klinik'), getBeritaPublik(), getKontak()])
      .then(([serviceData, clinicServiceData, newsData, contactData]) => {
        if (!mounted) return;
        setServices(Array.isArray(serviceData) ? serviceData : []);
        setClinicServices(Array.isArray(clinicServiceData) ? clinicServiceData : []);
        setNews(Array.isArray(newsData) ? newsData : []);
        setContact(Array.isArray(contactData) ? contactData[0] || null : null);
      })
      .catch((error) => {
        if (mounted) setContentError(error.message || "Gagal memuat konten.");
      });

    const loadClinicData = () => {
      Promise.all([getProfil(), dokterApi.list()])
        .then(([clinicData, doctorsData]) => {
          if (!mounted) return;
          setClinic(clinicData || null);
          setClinicDoctors(toArray(doctorsData).filter((doctor) => doctor.is_active !== false));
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

  const alurGroups = useMemo(() => groupAlurBerobat(alurItems), [alurItems]);
  const activeAlurGroup = alurGroups[activeAlurCategory] || alurGroups[0];
  const heroSlide = heroSlides[activeHero];
  const heroBackground = heroSlide?.background_image ? getImageUrl(heroSlide.background_image) : null;
  const serviceGridColumns =
    services.length <= 1
      ? "grid-cols-1"
      : services.length === 2
        ? "grid-cols-2"
        : services.length === 3
          ? "grid-cols-2 sm:grid-cols-3"
          : "grid-cols-2 sm:grid-cols-4";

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

  const selectAlurCategoryMobile = (index) => {
    setActiveAlurCategory(index);
    setOpenAlurStep(0);
  };
  
  const handleSearch = (event) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) {
      setSearchMessage("Masukkan kata kunci pencarian.");
      return;
    }

    setSearchMessage("");
    navigate(`/pencarian?q=${encodeURIComponent(query)}`);
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-[#f7f8fc] text-gray-900">
      {/* NAVBAR */}
      <Navbar />

      {/* HERO */}
      <header
        id="beranda"
        className="relative min-h-[34rem] bg-gradient-to-r from-[#6e1212] via-[#ba2020] to-[#d94646] bg-cover bg-center py-16 text-white max-md:py-10 max-md:pb-10 md:min-h-[36rem] sm:py-20 sm:pb-[4.5rem]"
        style={
          heroBackground
            ? {
                backgroundImage: `linear-gradient(90deg, rgba(74, 8, 8, .94) 0%, rgba(153, 20, 20, .78) 50%, rgba(112, 15, 15, .52) 100%), url("${heroBackground}")`,
              }
            : undefined
        }
      >
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="max-w-xl md:max-w-3xl">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-red-100 max-md:mb-2 max-md:text-[11px] max-md:tracking-[0.2em]">
              {heroSlide?.eyebrow || "Dinas Kesehatan Kota Depok"}
            </p>
            <h1 className="text-3xl font-bold leading-tight max-md:text-2xl sm:text-4xl">
              {heroSlide?.title || "Unit Kegawatdaruratan PSC 119 Kota Depok"}
            </h1>

            <p className="mt-4 mb-6 max-w-md text-sm leading-7 text-white/90 max-md:mt-3 max-md:mb-4 max-md:line-clamp-3 max-md:text-xs max-md:leading-6 md:max-w-2xl">
              {heroSlide?.description ||
                "Layanan ambulans dan respons medis darurat untuk seluruh warga Kota Depok, siaga setiap saat."}
            </p>

            {whatsappHref && (
              <EmergencyButton href={whatsappHref} external>
                Hubungi Hotline
              </EmergencyButton>
            )}

            <form
              onSubmit={handleSearch}
              className="mt-7 flex max-w-md gap-2 max-md:mt-5"
              role="search"
            >
              <input
                type="search"
                aria-label="Cari informasi PSC 119"
                placeholder="Cari layanan, berita, FAQ..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchMessage("");
                }}
                className="min-w-0 flex-1 rounded-md border-0 bg-white px-4 py-3 text-sm text-gray-900 outline-none ring-red-300 focus:ring-2"
              />
              <button
                type="submit"
                className="rounded-md bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50"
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
              <p
                className="mt-2 text-xs font-medium text-yellow-100"
                role="alert"
              >
                {contentError}
              </p>
            )}

            <p className="mt-3 text-xs text-white/80">
              Untuk keadaan darurat, hubungi 119.
            </p>
            {heroSlides.length > 1 && (
              <div
                className="mt-5 flex items-center gap-2 max-md:mt-4"
                aria-label="Navigasi slide hero"
              >
                {heroSlides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveHero(index)}
                    aria-label={`Buka slide ${index + 1}`}
                    className={`h-1.5 rounded-full transition-all ${index === activeHero ? "w-8 bg-white" : "w-2 bg-white/50"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* STATISTIK */}
      <div className="relative z-10 mx-auto -mt-10 max-w-[1100px] px-5 max-md:-mt-6">
        {/* Desktop (asli) */}
        <div className="grid grid-cols-2 gap-4 rounded-md bg-white p-5 shadow-xl max-md:hidden md:grid-cols-4 md:px-7">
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
        {/* Mobile: satu garis */}
        <div className="rounded-md bg-white px-4 py-3 shadow-xl md:hidden">
          <InlineStats items={STATS_MOBILE} />
        </div>
      </div>

      {/* INTRO */}
      {introSlides.length > 0 && (
        <section className="mx-auto max-w-[1100px] px-5 py-16 max-md:py-8 md:py-20">
          <div
            ref={introCarouselRef}
            onScroll={syncActiveIntro}
            className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth"
            style={{ scrollbarWidth: "none" }}
            aria-label="Informasi pengenalan PSC 119"
          >
            {introSlides.map((item) => (
              <article
                key={item.id}
                className="grid min-w-full snap-start items-center gap-10 px-2 py-3 max-md:gap-4 md:grid-cols-[1.2fr_1fr]"
              >
                <div>
                  <SectionTitle>{item.title}</SectionTitle>

                  {item.quote && (
                    <em className="mt-4 block text-sm text-gray-700 max-md:mt-2 max-md:text-xs">
                      {item.quote}
                    </em>
                  )}

                  <p className="my-5 max-w-lg text-sm leading-7 text-gray-600 max-md:my-3 max-md:line-clamp-3 max-md:text-xs max-md:leading-6">
                    {item.description}
                  </p>

                  {whatsappHref && (
                    <EmergencyButton href={whatsappHref} external>
                      Hubungi Hotline
                    </EmergencyButton>
                  )}
                </div>

                <div className="overflow-hidden rounded-md">
                  <img
                    src={getIntroImageUrl(item.image)}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-64 w-full object-contain max-md:h-40 md:h-80"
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
                className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ←
              </button>
              <div
                className="flex items-center gap-2"
                aria-label="Pilih slide Intro"
              >
                {introSlides.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToIntro(index)}
                    aria-label={`Buka Intro ${index + 1}`}
                    aria-current={activeIntro === index ? "true" : undefined}
                    className={`h-2.5 rounded-full transition-all ${
                      activeIntro === index
                        ? "w-7 bg-red-700"
                        : "w-2.5 bg-slate-300"
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToIntro(activeIntro + 1)}
                disabled={activeIntro === introSlides.length - 1}
                aria-label="Intro berikutnya"
                className="rounded-md border border-slate-200 px-3 py-1.5 text-slate-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                →
              </button>
            </div>
          )}
        </section>
      )}

      {/* AKSES CEPAT */}
      <section className="mx-auto max-w-[1100px] px-5 pb-14 max-md:pb-6">
        {/* Desktop (asli) */}
        <div className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm max-md:hidden">
          <div className="grid md:grid-cols-[1.1fr_2fr]">
            <div className="bg-[#243042] px-6 py-6 text-white sm:px-8">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
                Pusat informasi
              </p>
              <h2 className="mt-2 text-xl font-bold leading-tight">
                Butuh informasi sebelum menghubungi kami?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Akses layanan, jadwal Klinik, dan kabar terbaru PSC 119 dari
                satu tempat.
              </p>
            </div>

            <div className="grid sm:grid-cols-3">
              <a
                href="#layanan"
                className="group border-b border-slate-200 px-5 py-6 transition hover:bg-red-50 sm:border-b-0 sm:border-r"
              >
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Layanan
                  <span
                    className="text-red-700 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">
                  {services.length}
                </span>
                <span className="text-xs text-slate-500">layanan tersedia</span>
              </a>
              <a
                href="#klinik"
                className="group border-b border-slate-200 px-5 py-6 transition hover:bg-red-50 sm:border-b-0 sm:border-r"
              >
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Klinik
                  <span
                    className="text-red-700 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">
                  {clinicDoctors.length || "—"}
                </span>
                <span className="text-xs text-slate-500">dokter terdaftar</span>
              </a>
              <a
                href="#berita"
                className="group px-5 py-6 transition hover:bg-red-50"
              >
                <span className="flex items-center justify-between text-sm font-bold text-slate-900">
                  Berita
                  <span
                    className="text-red-700 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    →
                  </span>
                </span>
                <span className="mt-2 block text-2xl font-bold text-red-700">
                  {news.length}
                </span>
                <span className="text-xs text-slate-500">
                  informasi terbaru
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Mobile: satu baris 3 chip */}
        <nav
          aria-label="Akses cepat"
          className="grid grid-cols-3 gap-2 md:hidden"
        >
          {[
            ["#layanan", "Layanan", services.length],
            ["#klinik", "Klinik", clinicDoctors.length || "—"],
            ["#berita", "Berita", news.length],
          ].map(([href, label, count]) => (
            <a
              key={href}
              href={href}
              className="flex items-center justify-between gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm transition hover:bg-red-50"
            >
              <span className="font-bold text-slate-900">{label}</span>
              <span className="font-bold text-red-700">{count} →</span>
            </a>
          ))}
        </nav>
      </section>

      {/* LAYANAN */}
      <section
        id="layanan"
        className="scroll-mt-20 bg-white py-14 max-md:py-8 sm:py-16"
      >
        <div className="mx-auto max-w-[1100px] px-5">
          <SectionTitle>Layanan Tersedia</SectionTitle>

          {/* Desktop (asli) */}
          <div
            className={`mt-7 grid overflow-hidden rounded-md shadow-md max-md:hidden ${serviceGridColumns}`}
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

          {/* Mobile: chip bisa digeser */}
          <div
            className="mt-4 flex snap-x gap-2 overflow-x-auto pb-1 md:hidden [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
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
                className={`shrink-0 snap-start whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
                  activeService === index
                    ? "border-red-700 bg-gradient-to-b from-red-600 to-red-800 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:bg-red-50 hover:text-red-700"
                }`}
              >
                {service.nama}
              </button>
            ))}
          </div>

          <div
            key={activeService}
            className="mt-8 grid items-start gap-7 animate-fade-up max-md:mt-4 max-md:gap-4 md:grid-cols-[240px_1fr]"
            role="tabpanel"
          >
            <div className="grid h-56 place-items-center overflow-hidden rounded-md bg-gradient-to-br from-blue-900 via-blue-500 to-slate-200 max-md:h-36">
              {selectedService?.foto ? (
                <img
                  src={getImageUrl(selectedService.foto)}
                  alt={selectedService.nama}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <div className="grid h-24 w-24 place-items-center rounded-md bg-white/90 text-4xl font-bold text-red-700 shadow-lg">
                  119
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold text-gray-900">
                {selectedService?.nama || "Memuat layanan..."}
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600">
                {selectedService?.deskripsi || "Belum ada layanan tersedia."}
              </p>

              <ul className="my-5 grid gap-3 text-sm max-md:my-3 max-md:gap-2 sm:grid-cols-2">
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
                  className="inline-flex items-center justify-center rounded-md bg-red-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800"
                >
                  Lihat selengkapnya
                  <Icon name="arrow-up-right" size={16} className="ml-2" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* KLINIK */}
      <section
        id="klinik"
        className="scroll-mt-20 border-y border-slate-200 bg-[#eef2f6] py-14 max-md:py-8 sm:py-16"
      >
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="grid gap-8 max-md:gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:items-stretch">
            {/* Foto: disembunyikan di mobile */}
            <div className="relative min-h-[280px] overflow-hidden rounded-md bg-[#243042] max-md:hidden">
              {clinic?.foto ? (
                <img
                  src={getImageUrl(clinic.foto)}
                  alt={clinic.nama || "Klinik PSC 119"}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-75"
                />
              ) : (
                <img
                  src="/image/intro.webp"
                  alt="Fasilitas PSC 119"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-60"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#182333] via-[#182333]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 p-6 text-white sm:p-8">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-red-200">
                  Layanan klinik
                </p>
                <h2 className="max-w-sm text-2xl font-bold leading-tight sm:text-3xl">
                  Pilih layanan klinik sesuai kebutuhanmu
                </h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">
                  Lihat informasi dan detail setiap layanan klinik PSC 119
                  secara terpisah.
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-md bg-white p-6 shadow-sm max-md:p-4 sm:p-8">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 max-md:items-center max-md:gap-2 max-md:pb-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700 max-md:hidden">
                      Layanan klinik
                    </p>
                    <h2 className="mt-2 text-2xl font-bold text-slate-900 max-md:mt-0 max-md:text-lg">
                      Detail per layanan klinik
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {clinicServices.length} layanan
                  </span>
                </div>

                {clinicServices.length > 0 ? (
                  <div className="grid gap-3 py-5 max-md:grid-cols-2 max-md:gap-2 max-md:py-3 sm:grid-cols-2">
                    {clinicServices.slice(0, 4).map((service) => (
                      <div
                        key={service.id}
                        className="flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50/60 p-4 transition hover:border-red-200 hover:bg-white max-md:p-3"
                      >
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">
                            {service.nama}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600 max-md:line-clamp-1">
                            {service.deskripsi ||
                              "Informasi layanan tersedia di halaman detail."}
                          </p>
                          {service.tarif_is_active &&
                            service.tarif !== null &&
                            service.tarif !== "" && (
                              <p className="mt-2 text-xs font-semibold text-slate-700">
                                Tarif mulai Rp
                                {Number(service.tarif).toLocaleString("id-ID")}
                              </p>
                            )}
                        </div>
                        <Link
                          to={`/layanan/${service.slug}?jenis=klinik`}
                          className="mt-3 inline-flex items-center text-xs font-bold text-red-700 transition hover:text-red-800 max-md:mt-2"
                        >
                          Lihat detail →
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="my-5 rounded-md bg-slate-50 px-4 py-4 text-sm text-slate-500 max-md:my-3 max-md:py-3">
                    Belum ada layanan klinik yang tersedia.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-5 max-md:pt-3">
                <Link
                  to="/tentang/profil-klinik"
                  className="inline-flex items-center rounded-md bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
                >
                  Detail Klinik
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
          className="scroll-mt-20 bg-[#6b7080] py-14 text-center text-white max-md:py-8 sm:py-16"
        >
          <div className="mx-auto max-w-[1100px] px-5">
            {alurError ? (
              <p
                className="mx-auto max-w-md rounded-md bg-red-50 px-4 py-3 text-center text-sm font-medium text-red-700"
                role="alert"
              >
                {alurError}
              </p>
            ) : (
              <>
                {/* Desktop (asli) */}
                <div
                  ref={alurCarouselRef}
                  onScroll={syncActiveAlurCategory}
                  className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth max-md:hidden [&::-webkit-scrollbar]:hidden"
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
                            className="h-full min-w-0 rounded-md border-t-4 border-red-700 bg-white px-5 py-6 text-center text-gray-900 shadow-sm"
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
                  <div className="mt-6 flex items-center justify-center gap-4 max-md:hidden">
                    <button
                      type="button"
                      onClick={() => goToAlurCategory(activeAlurCategory - 1)}
                      disabled={activeAlurCategory === 0}
                      aria-label="Kategori alur sebelumnya"
                      className="rounded-md border border-white/40 px-3 py-1.5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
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
                          aria-current={
                            activeAlurCategory === index ? "true" : undefined
                          }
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
                      className="rounded-md border border-white/40 px-3 py-1.5 text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      →
                    </button>
                  </div>
                )}

                {/* Mobile: tab kategori + stepper vertikal + accordion */}
                <div className="mx-auto max-w-xl md:hidden">
                  <header className="mb-4 text-center">
                    <SectionTitle light>{activeAlurGroup?.judul}</SectionTitle>
                    {activeAlurGroup?.deskripsi && (
                      <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/80">
                        {activeAlurGroup.deskripsi}
                      </p>
                    )}
                  </header>

                  {alurGroups.length > 1 && (
                    <div
                      className="mb-5 flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden"
                      style={{ scrollbarWidth: "none" }}
                      role="tablist"
                      aria-label="Kategori alur berobat"
                    >
                      {alurGroups.map((group, index) => (
                        <button
                          key={group.key}
                          type="button"
                          role="tab"
                          aria-selected={activeAlurCategory === index}
                          onClick={() => selectAlurCategoryMobile(index)}
                          className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                            activeAlurCategory === index
                              ? "border-white bg-white text-red-700"
                              : "border-white/40 text-white hover:bg-white/10"
                          }`}
                        >
                          {group.judul}
                        </button>
                      ))}
                    </div>
                  )}

                  <ol>
                    {activeAlurGroup?.items.map((item, index) => {
                      const open = openAlurStep === index;
                      const isLast = index === activeAlurGroup.items.length - 1;
                      return (
                        <li
                          key={item.id}
                          className={`relative pl-11 ${isLast ? "" : "pb-3"}`}
                        >
                          {!isLast && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-0 left-[15px] top-9 w-px bg-white/40"
                            />
                          )}
                          <span className="absolute left-0 top-1 grid h-8 w-8 place-items-center rounded-full bg-red-700 text-sm font-bold text-white ring-4 ring-[#6b7080]">
                            {index + 1}
                          </span>

                          <div className="rounded-md bg-white text-left text-gray-900 shadow-sm">
                            <button
                              type="button"
                              onClick={() => setOpenAlurStep(open ? -1 : index)}
                              aria-expanded={open}
                              aria-controls={`alur-panel-${item.id}`}
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                            >
                              <span className="break-words text-sm font-bold">
                                {item.judul}
                              </span>
                              <span
                                aria-hidden="true"
                                className={`shrink-0 text-red-700 transition-transform ${open ? "rotate-180" : ""}`}
                              >
                                ▾
                              </span>
                            </button>
                            <div
                              id={`alur-panel-${item.id}`}
                              className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                                open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                              }`}
                            >
                              <div className="overflow-hidden">
                                <p className="break-words px-4 pb-3 text-xs leading-6 text-gray-600">
                                  {item.deskripsi}
                                </p>
                              </div>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* BERITA */}
      <section
        id="berita"
        className="scroll-mt-20 bg-gradient-to-br from-red-600 to-red-900 py-10 text-white max-md:py-6 sm:py-12"
      >
        <div className="mx-auto max-w-[1100px] px-5">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 max-md:mb-3">
            <Reveal>
              <SectionTitle light>Berita &amp; Informasi Edukasi</SectionTitle>
            </Reveal>
            <Link
              to="/berita"
              className="text-xs font-semibold text-white hover:underline"
            >
              Lihat Semua Berita →
            </Link>
          </div>

          <div
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 max-md:gap-2 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {news.map((item) => (
              <article
                key={item.id}
                className="relative flex aspect-[3/4] w-[calc(50%-6px)] shrink-0 snap-start flex-col justify-end overflow-hidden rounded-md bg-gradient-to-b from-slate-500 to-slate-900 p-3.5 shadow-lg max-md:aspect-[4/5] max-md:w-[calc(50%-4px)] lg:w-[calc(25%-9px)]"
              >
                {item.slug && (
                  <Link
                    to={`/berita/${item.slug}`}
                    aria-label={item.judul}
                    className="absolute inset-0 z-10"
                  />
                )}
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
                  {new Date(
                    item.tanggal_terbit || item.createdAt,
                  ).toLocaleDateString("id-ID", {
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
            <p className="text-sm text-white/80">
              Belum ada berita yang diterbitkan.
            </p>
          )}
        </div>
      </section>

      {/* GALERI PSC */}
      {galeriPSC.length > 0 && (
        <section
          id="galeri-psc"
          className="scroll-mt-20 bg-white py-12 max-md:py-8 sm:py-14"
        >
          <div className="mx-auto max-w-[1100px] px-5">
            <div className="mb-6 max-md:mb-3">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-700">
                Dokumentasi PSC
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900 max-md:mt-1 max-md:text-xl sm:text-3xl">
                Galeri PSC Kota Depok
              </h2>
            </div>

            <div
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 max-md:gap-3 [&::-webkit-scrollbar]:hidden"
              style={{ scrollbarWidth: "none" }}
            >
              {galeriPSC.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedGaleri(item)}
                  aria-label={`Perbesar foto: ${item.judul}`}
                  className="group min-w-[260px] flex-1 snap-start overflow-hidden rounded-md border border-slate-200 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <img
                    src={getImageUrl(item.foto)}
                    alt={item.judul}
                    loading="lazy"
                    className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="p-4 max-md:p-3">
                    <h3 className="truncate text-base font-bold text-slate-900">
                      {item.judul}
                    </h3>
                    {item.deskripsi && (
                      <p className="mt-1 line-clamp-1 text-sm text-slate-500">
                        {item.deskripsi}
                      </p>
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
                className="relative w-full max-w-3xl overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xl"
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
                  <h3 className="text-lg font-bold text-slate-900">
                    {selectedGaleri.judul}
                  </h3>
                  {selectedGaleri.deskripsi && (
                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      {selectedGaleri.deskripsi}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
      {/* ULASAN */}
      <section
        id="ulasan"
        className="scroll-mt-20 bg-[#f7f8fc] py-14 max-md:py-8 sm:py-16"
      >
        {/* Desktop (asli) */}
        <div className="mx-auto max-w-[900px] px-5 max-md:hidden">
          <h2 className="text-center text-2xl font-bold text-gray-900 sm:text-3xl">
            Survey Kepuasan Masyarakat
          </h2>

          <p className="mx-auto mb-12 mt-4 max-w-2xl text-center text-sm leading-6 text-gray-500">
            Bukti nyata respon cepat dan transparansi pelayanan kegawatdaruratan
            medis <b>PSC 119 Dinas Kesehatan Kota Depok</b>. Suara warga adalah
            tolak ukur integritas kami.
          </p>

          <FormUlasanPublik />

          <div className="space-y-12 px-3 sm:px-8">
            {reviews.map((review) => (
              <div
                key={review.id || review.initials}
                className="flex flex-col gap-6"
              >
                {/* Ulasan warga: kiri */}
                <Reveal
                  from="left"
                  className="w-full max-w-[420px] self-start sm:w-[60%] sm:max-w-none"
                >
                  <article className="relative rounded-md bg-white p-4 text-xs shadow-md">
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
                    <ApresiasiButton review={review} />
                    <span className="ml-3 font-normal text-gray-500">
                      {review.tag}
                    </span>
                  </div>
              </article>
            </Reveal>
                
                {/* Balasan dispatcher: kanan */}
                {review.balasan && (
                  <Reveal
                    from="right"
                    delay={150}
                    className="w-full max-w-[380px] self-end sm:w-[55%] sm:max-w-none"
                  >
                    <article className="relative rounded-md bg-white p-4 text-xs shadow-md">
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
                  </Reveal>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Mobile: carousel geser, balasan di dalam kartu */}
        <div className="mx-auto max-w-[1100px] px-5 md:hidden">
          <h2 className="mb-3 text-xl font-bold text-gray-900">
            Survey Kepuasan Masyarakat
          </h2>
          <div
            className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none" }}
          >
            {reviews.slice(0, 6).map((review) => (
              <article
                key={review.id || review.initials}
                className="flex w-[85%] shrink-0 snap-start flex-col rounded-md bg-white p-3 text-xs shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white ${
                      review.blue ? "bg-blue-600" : "bg-pink-600"
                    }`}
                  >
                    {review.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-gray-900">
                      {review.name}
                      <span className="ml-1.5 font-normal text-gray-500">
                        {review.location}
                      </span>
                    </div>
                    <div className="text-amber-500">
                      ★<b className="ml-1 text-gray-500">{review.rating}</b>
                    </div>
                  </div>
                </div>

                <q className="mt-2 line-clamp-3 block leading-5 text-gray-700">
                  {review.message}
                </q>

                {review.balasan && (
                  <p className="mt-2 line-clamp-2 border-t border-slate-100 pt-2 text-[11px] leading-5 text-gray-600">
                    <b className="text-red-700">PSC 119: </b>
                    {review.balasan}
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BAND INFORMASI */}
      <section className="bg-gradient-to-r from-red-700 to-red-900 py-5 text-white max-md:py-3">
        {/* Desktop (asli) */}
        <div className="mx-auto grid max-w-[1100px] grid-cols-2 gap-5 px-5 text-center max-md:hidden md:grid-cols-4">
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
        {/* Mobile: satu garis */}
        <div className="mx-auto max-w-[1100px] px-5 md:hidden">
          <InlineStats items={BAND_MOBILE} dark />
        </div>
      </section>

      {/* FOOTER */}
      <Footer contact={contact} />
    </main>
  );
}

// ==================== FORM ULASAN PUBLIK (REVISI SOSIALISASI) ====================
// Pengunjung dapat menulis ulasan langsung dari landing page.
// Ulasan masuk sebagai DRAFT dan tampil setelah disetujui admin (moderasi).
const ulasanAwal = { nama_lengkap: '', lokasi: '', rating: '5', teks: '' };

// ==================== TOMBOL APRESIASI (♥) INTERAKTIF ====================
// 1 klik = 1 apresiasi per browser per ulasan (disimpan di localStorage),
// lalu dikirim ke server via POST /api/ulasan/:id/apresiasi.
const APRESIASI_KEY = 'ulasan_apresiasi';

const getApresiasiLokal = () => {
  try { return JSON.parse(localStorage.getItem(APRESIASI_KEY)) || {}; }
  catch { return {}; }
};

function ApresiasiButton({ review }) {
  const [jumlah, setJumlah] = useState(review.jumlahApresiasi ?? 0);
  const [sudah, setSudah] = useState(() => Boolean(getApresiasiLokal()[review.id]));
  const [animasi, setAnimasi] = useState(false);
  const [pop, setPop] = useState(false);

  const klik = async () => {
    if (sudah) return;
    // Optimistic: angka naik + animasi hati sebelum respons server
    setSudah(true);
    setJumlah((n) => n + 1);
    setAnimasi(true);
    window.setTimeout(() => setAnimasi(false), 600);
    setPop(true);
    window.setTimeout(() => setPop(false), 900);
    try {
      const lokal = getApresiasiLokal();
      lokal[review.id] = true;
      localStorage.setItem(APRESIASI_KEY, JSON.stringify(lokal));
      const hasil = await apresiasiUlasan(review.id);
      if (typeof hasil?.jumlahApresiasi === 'number') setJumlah(hasil.jumlahApresiasi);
    } catch {
      // Gagal: kembalikan seperti semula
      setSudah(false);
      setJumlah((n) => Math.max(0, n - 1));
      const lokal = getApresiasiLokal();
      delete lokal[review.id];
      localStorage.setItem(APRESIASI_KEY, JSON.stringify(lokal));
    }
  };

  return (
    <button
      type="button"
      onClick={klik}
      disabled={sudah}
      aria-label={sudah ? 'Anda sudah memberi apresiasi' : 'Beri apresiasi'}
      className={`group relative inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition-colors ${
        sudah ? 'cursor-default' : 'cursor-pointer hover:bg-red-50'
      }`}
    >
      <span
        className={`text-base leading-none transition-all duration-300 ${
          animasi ? 'scale-150' : 'scale-100'
        } ${sudah ? 'text-red-600' : 'text-red-500 group-hover:text-red-600'}`}
        style={{ display: 'inline-block' }}
      >
        {sudah ? '♥' : '♡'}
      </span>
      <span className={sudah ? 'text-red-600' : ''}>{jumlah} apresiasi</span>
      {pop && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 animate-bounce text-sm text-red-500"
        >
          ♥
        </span>
      )}
    </button>
  );
}

function FormUlasanPublik() {
  const [form, setForm] = useState(ulasanAwal);
  const [sending, setSending] = useState(false);
  const [pesan, setPesan] = useState(null); // { ok, text }

  const change = (f) => (e) => setForm((c) => ({ ...c, [f]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.nama_lengkap.trim() || !form.teks.trim()) {
      window.alert('Peringatan: Nama dan isi ulasan wajib diisi.');
      return;
    }
    if (hasRiskyContent(form.nama_lengkap) || hasRiskyContent(form.teks) || hasRiskyContent(form.lokasi)) {
      window.alert('Peringatan: input Anda mengandung kode HTML/script yang tidak diizinkan dan telah dibersihkan otomatis.');
    }
    if (form.teks.length > 2000) {
      window.alert('Peringatan: ulasan maksimal 2000 karakter.');
      return;
    }
    try {
      setSending(true);
      const hasil = await kirimUlasanPublik({
        nama_lengkap: form.nama_lengkap,
        lokasi: form.lokasi,
        rating: Number(form.rating),
        teks: form.teks,
      });
      setPesan({ ok: true, text: hasil.message || 'Ulasan terkirim, menunggu verifikasi admin.' });
      setForm(ulasanAwal);
    } catch (err) {
      window.alert(`Peringatan: ${err.message || 'Gagal mengirim ulasan.'}`);
      setPesan({ ok: false, text: err.message || 'Gagal mengirim ulasan.' });
    } finally {
      setSending(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-red-600 focus:bg-white focus:ring-2 focus:ring-red-600/10';
  const labelCls = 'block text-xs font-bold uppercase tracking-wide text-gray-600';
  const ratingNumber = Number(form.rating);

  return (
    <form
      onSubmit={submit}
      className="relative mx-auto mb-14 max-w-3xl rounded-lg border border-gray-200 bg-white p-6 text-left shadow-sm sm:p-8"
    >

      <div className="relative">
        <h3 className="text-xl font-bold text-gray-900 sm:text-2xl">Tulis Ulasan Anda</h3>
        <p className="mt-1 text-sm leading-6 text-gray-500">
          Bagikan pengalaman Anda menggunakan layanan <b className="text-gray-700">PSC 119</b>.
          Nama Anda akan dijaga kerahasiaannya dan ulasan tampil setelah diverifikasi tim kami.
        </p>
      </div>

      {pesan && (
        <div
          className={`relative mt-5 rounded-lg border-l-4 p-4 text-sm ${
            pesan.ok ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-red-600 bg-red-50 text-red-800'
          }`}
          role="status"
        >
          <span className="leading-6">{pesan.text}</span>
        </div>
      )}

      {/* Rating bintang interaktif */}
      <fieldset className="relative mt-6">
        <legend className="sr-only">Rating</legend>
        <span className={labelCls}>Beri Rating</span>
        <div className="mt-2 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((bintang) => (
            <button
              key={bintang}
              type="button"
              onClick={() => setForm((c) => ({ ...c, rating: String(bintang) }))}
              aria-label={`Beri rating ${bintang} dari 5`}
              aria-pressed={ratingNumber >= bintang}
              className={`text-3xl leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 ${
                ratingNumber >= bintang ? 'text-amber-400' : 'text-gray-300'
              }`}
            >
              ★
            </button>
          ))}
          <span className="ml-2 text-sm font-semibold text-gray-600">{ratingNumber} / 5</span>
        </div>
      </fieldset>

      <div className="relative mt-5 grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className={labelCls}>Nama Lengkap <span className="text-red-600">*</span></span>
          <input
            value={form.nama_lengkap}
            onChange={change('nama_lengkap')}
            required
            maxLength={150}
            className={`mt-1.5 ${inputCls}`}
            placeholder="Nama Anda (dijaga kerahasiaannya)"
          />
        </label>
        <label className="block">
          <span className={labelCls}>Lokasi / Kelurahan</span>
          <input
            value={form.lokasi}
            onChange={change('lokasi')}
            maxLength={100}
            className={`mt-1.5 ${inputCls}`}
            placeholder="Mis. Pancoran Mas"
          />
        </label>
      </div>

      <label className="relative mt-5 block">
        <span className={labelCls}>Isi Ulasan <span className="text-red-600">*</span></span>
        <textarea
          value={form.teks}
          onChange={change('teks')}
          required
          rows={5}
          maxLength={2000}
          className={`mt-1.5 ${inputCls} resize-y`}
          placeholder="Ceritakan pengalaman Anda dengan layanan PSC 119..."
        />
        <span className={`mt-1.5 block text-right text-xs font-medium ${form.teks.length > 1800 ? 'text-red-600' : 'text-gray-400'}`}>
          {form.teks.length}/2000 karakter
        </span>
      </label>

      <div className="relative mt-6 flex flex-col items-stretch justify-between gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center">
        <p className="text-xs leading-5 text-gray-400">
          Ulasan akan ditinjau oleh tim PSC 119 sebelum ditampilkan.
        </p>
        <button
          type="submit"
          disabled={sending}
          className="shrink-0 rounded-md bg-red-700 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? 'Mengirim...' : 'Kirim Ulasan'}
        </button>
      </div>
    </form>
  );
}
