import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getLayananPublik } from "../../api/layanan";

const PANDUAN_LINKS = [
  { label: "Alur Berobat", to: "/panduan/alur-berobat" },
  { label: "FAQ", to: "/panduan/faq" },
];

const TENTANG_LINKS = [
  { label: "Profil Klinik", to: "/tentang/profil-klinik" },
  { label: "Struktur Organisasi", to: "/tentang/struktur-organisasi" },
  { label: "Galeri", to: "/tentang/galeri-psc" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [open, setOpen] = useState(false);
  const [ambulanceServices, setAmbulanceServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState("");
  const { pathname } = useLocation();
  const floating = scrolled && pinned;

  useEffect(() => {
    let active = true;
    getLayananPublik("ambulans")
      .then((items) => {
        if (active) setAmbulanceServices(Array.isArray(items) ? items : []);
      })
      .catch((error) => {
        if (active) setServicesError(error.message || "Gagal memuat layanan ambulans.");
      })
      .finally(() => {
        if (active) setServicesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      if (y <= 20) setPinned(true); // kembali ke atas -> aktifkan lagi
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Tutup sidebar saat pindah halaman
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Esc untuk menutup + kunci scroll body saat sidebar terbuka
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Tutup otomatis bila layar diperlebar ke desktop
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = (e) => e.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const menuItems = [
    { label: "Beranda", to: "/" },
    {
      label: "Layanan",
      to: "/layanan",
      children: ambulanceServices.map((service) => ({
        label: service.nama,
        to: `/layanan/${service.slug}`,
      })),
      loading: servicesLoading,
      error: servicesError,
    },
    { label: "Panduan", to: "/panduan", children: PANDUAN_LINKS },
    { label: "Tentang", to: "/tentang", children: TENTANG_LINKS },
    { label: "Berita", to: "/berita" },
  ];

  const linkClass = (item, mobile = false) => {
    const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
    if (mobile) {
      return `block rounded-md px-4 py-3 text-sm font-semibold transition ${
        active
          ? "bg-red-50 text-red-700"
          : "text-gray-700 hover:bg-gray-50 hover:text-red-700"
      }`;
    }
    return `group relative inline-flex flex-col items-center text-xs font-semibold transition sm:text-sm ${
      active ? "text-red-700" : "text-gray-700 hover:text-red-700"
    }`;
  };

  const menuContents = (item, mobile = false) => {
    if (item.loading) return <p className="px-3 py-2 text-sm text-slate-500">Memuat layanan ambulans...</p>;
    if (item.error) return <p role="alert" className="px-3 py-2 text-sm text-red-700">{item.error}</p>;
    if (!item.children?.length) {
      return <p className="px-3 py-2 text-sm text-slate-500">Belum ada layanan ambulans.</p>;
    }
    return item.children.map((child) => (
      <Link
        key={child.to}
        to={child.to}
        onClick={mobile ? () => setOpen(false) : undefined}
        className={`block rounded-md px-3 py-2 text-sm text-slate-700 transition hover:bg-red-50 hover:text-red-700 ${
          mobile ? "pl-7" : ""
        }`}
      >
        {child.label}
      </Link>
    ));
  };

  return (
    <nav className={`${pinned ? "sticky" : "relative"} top-0 z-50`}>
      {/* Info bar di atas navbar */}
      <div className="hidden bg-[#243042] text-white md:block">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-2 text-xs sm:px-6">
          <div className="flex items-center gap-5">
            <a href="tel:119" className="inline-flex items-center gap-1.5 font-semibold text-red-200 transition hover:text-white">
              <span aria-hidden="true">📞</span> Darurat: 119
            </a>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span aria-hidden="true">📍</span> Jl. Nusantara No. 1, Kota Depok
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              Siaga 24/7
            </span>
          </div>
          <Link to="/login" className="text-slate-300 transition hover:text-white">
            Login Admin
          </Link>
        </div>
      </div>

      <div
        className={`mx-auto bg-white transition-all duration-300 ease-in-out ${
          floating
            ? "w-[calc(100%-2rem)] max-w-[1100px] translate-y-4 rounded-md bg-white/90 shadow-lg backdrop-blur-md"
            : "w-full max-w-full translate-y-0 rounded-none shadow-sm"
        }`}
      >
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-5 px-5 py-3 sm:px-6">
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="PSC 119 Depok, beranda"
            className="flex shrink-0 items-center gap-2"
          >
            <img
              src="/image/logo.png"
              alt=""
              className="h-11 w-10 object-contain"
            />
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                PSC 119 Depok
              </span>
              <span className="hidden text-[10px] font-medium text-slate-500 sm:block">
                Public Safety Center
              </span>
            </span>
          </Link>

          {/* Menu desktop */}
          <div className="hidden flex-wrap items-center justify-end gap-x-7 gap-y-2 md:flex">
            {menuItems.map((item) => (
              <div key={item.to} className="group relative">
                <Link
                  to={item.to}
                  onClick={() => item.to === "/" && window.scrollTo({ top: 0, behavior: "smooth" })}
                  className={linkClass(item)}
                >
                  {item.label}
                  <span aria-hidden="true" className={`mt-1 h-0.5 w-full origin-left transition-transform duration-200 group-hover:scale-x-100 ${(item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)) ? "scale-x-100" : "scale-x-0"} bg-red-700`} />
                </Link>
                {item.children && (
                  <div className="invisible absolute left-0 top-full z-50 w-64 pt-3 opacity-0 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                    <div className="max-h-80 overflow-y-auto rounded-md border border-slate-100 bg-white p-2 shadow-xl">
                      {menuContents(item)}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Tombol X desktop */}
          <button
            type="button"
            onClick={() => setPinned(false)}
            aria-label="Berhenti mengikuti navbar"
            tabIndex={floating ? 0 : -1}
            className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-red-700 md:flex ${
              floating ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          >
            ✕
          </button>

          {/* Tombol hamburger (mobile) */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
            aria-expanded={open}
            aria-controls="sidebar-menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-700 transition hover:bg-gray-100 hover:text-red-700 md:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-6 w-6"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {/* Sidebar mobile (di luar div ber-transform agar fixed relatif ke layar) */}
      <div
        className={`fixed inset-0 z-50 md:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-slate-900/50 transition-opacity duration-300 motion-reduce:transition-none ${
            open ? "opacity-100" : "opacity-0"
          }`}
        />
        <aside
          id="sidebar-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className={`absolute right-0 top-0 flex h-full w-72 max-w-[85%] flex-col bg-white shadow-xl transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2">
              <img src="/image/logo.png" alt="" className="h-11 w-10 object-contain" />
              <span className="leading-tight">
                <span className="block text-sm font-extrabold text-slate-900">PSC 119 Depok</span>
                <span className="text-[10px] font-medium text-slate-500">Public Safety Center</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup menu"
              tabIndex={open ? 0 : -1}
              className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-red-700"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-4">
            {menuItems.map((item) => (
              <div key={item.to} className="mb-1">
                <Link
                  to={item.to}
                  onClick={() => {
                    if (item.to === "/") window.scrollTo({ top: 0, behavior: "smooth" });
                    setOpen(false);
                  }}
                  className={linkClass(item, true)}
                >
                  {item.label}
                </Link>
                {item.children && (
                  <div className="ml-3 border-l border-slate-200 py-1">
                    {menuContents(item, true)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </nav>
  );
}