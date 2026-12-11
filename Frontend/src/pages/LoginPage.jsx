import { useEffect, useState } from 'react';
import { useNavigate,Link } from 'react-router-dom';
import { useAuth } from "../context/AuthContextBaru.jsx"; // Sesuaikan path dengan struktur folder proyek Anda
import { usePageSeo } from "../utils/seo.js";

export default function LoginPage() {
  usePageSeo({
    title: 'Masuk CMS | PSC 119 Depok',
    description: 'Halaman masuk panel admin CMS PSC 119 Dinas Kesehatan Kota Depok.',
    noindex: true,
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attemptsRemaining, setAttemptsRemaining] = useState(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined;
    const timer = window.setTimeout(
      () => setCooldownSeconds((seconds) => Math.max(0, seconds - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cooldownSeconds > 0) return;
    setError('');
    setLoading(true);
    setAttemptsRemaining(null);

    try {
      await login(email, password);
      navigate('/admin'); // Redirect ke dashboard CMS setelah sukses
    } catch (err) {
      setError(err.message || 'Email atau kata sandi salah');
      if (Number.isInteger(err.attemptsRemaining)) {
        setAttemptsRemaining(err.attemptsRemaining);
      }
      if (err.retryAfterSeconds > 0) {
        setCooldownSeconds(err.retryAfterSeconds);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      {/* Sisi Kiri: Panel Dekoratif Merah (Hidden di layar mobile kecil, muncul di lg) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#8C0808] via-[#A30A0A] to-[#4A0202] text-white flex-col justify-between p-12 relative overflow-hidden">
        {/* Dekorasi latar */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-red-400/20 blur-3xl" />
          <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]" />
          <svg className="absolute right-0 top-0 h-full w-2/3 opacity-10" viewBox="0 0 400 600" fill="none" preserveAspectRatio="xMaxYMid slice">
            <path d="M60 600 L200 300 L280 460 L340 180 L400 320 L400 600 Z" fill="white" />
            <path d="M0 600 L80 420 L160 600 Z" fill="white" />
          </svg>
          {/* garis EKG */}
          <svg className="absolute bottom-40 left-0 w-full opacity-20" viewBox="0 0 600 60" fill="none" preserveAspectRatio="none">
            <path d="M0 30 H120 L140 8 L160 52 L180 14 L200 46 L215 30 H340 L360 10 L380 50 L400 30 H600" stroke="white" strokeWidth="2" />
          </svg>
        </div>

        {/* Header: logo + badge */}
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 overflow-hidden rounded-md bg-white/10 p-2 ring-1 ring-white/20 backdrop-blur">
              <img src="/image/logo.png" alt="Logo Kota Depok 119" className="h-full w-full object-contain" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight">PSC 119</p>
              <p className="text-xs text-red-200">Dinas Kesehatan Kota Depok</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold ring-1 ring-white/20 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Siaga 24/7
          </span>
        </div>

        {/* Konten Bagian Tengah */}
        <div className="relative my-auto max-w-lg">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight mb-3">
            Konten Manajemen Sistem<br />Kegawatdaruratan Medis
          </h1>
          <p className="text-red-200 text-sm leading-relaxed max-w-md">
            Satu pintu untuk memantau laporan darurat, mengelola klinik, layanan,
            dan konten publik PSC 119 Kota Depok — cepat, terpadu, dan responsif.
          </p>

          {/* Statistik */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[['24/7', 'Siaga Darurat'], ['119', 'Nomor Panggilan'], ['<5mnt', 'Respons Cepat']].map(([angka, label]) => (
              <div key={label} className="rounded-md bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
                <p className="text-xl font-extrabold">{angka}</p>
                <p className="mt-0.5 text-[11px] text-red-200">{label}</p>
              </div>
            ))}
          </div>

          {/* Daftar keunggulan */}
          <ul className="mt-8 space-y-3 text-sm">
            {[
              'Pantau laporan darurat medis secara real-time',
              'Kelola klinik, jadwal dokter, dan fasilitas',
              'Perbarui berita, layanan, dan galeri publik',
            ].map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/15 text-[11px] ring-1 ring-white/20">✓</span>
                <span className="text-red-100">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer Sisi Kiri */}
        <div className="relative flex items-center justify-between text-xs text-red-300">
          <span>Sistem Informasi Kegawatdaruratan Medis Terpadu</span>
          <span className="font-semibold text-red-200">Kota Depok · PSC 119</span>
        </div>
      </div>

      {/* Sisi Kanan: Form Login */}
      <div className="flex-1 flex flex-col justify-between p-8 sm:p-12 lg:p-24">
        {/* Tombol Kembali di Pojok Kiri Atas */}
        <div>
          <Link
            to="/"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="text-sm text-stone-600 hover:text-stone-900 flex items-center gap-1 transition-colors font-medium"
          >
            &lt; Kembali
          </Link>
        </div>

        {/* Konten Utama Form */}
        <div className="max-w-md w-full mx-auto my-auto py-8">
          <div className="text-center mb-8">
            <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md bg-red-50 ring-1 ring-red-100 lg:hidden">
              <img src="/image/logo.png" alt="Logo PSC 119" className="h-10 w-10 object-contain" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
              Masuk Akun
            </h2>
            <p className="text-sm text-stone-500 mt-1">
              Panel CMS · Layanan Kegawatdaruratan PSC 119
            </p>
          </div>

          {/* Notifikasi Error dari Backend */}
          {error && (
            <div className="mb-6 p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md">
              {error}
              {attemptsRemaining !== null && attemptsRemaining > 0 && (
                <p className="mt-1">Sisa percobaan: {attemptsRemaining}.</p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Input Email */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@gmail.com"
                className="w-full px-4 py-3 bg-white border border-stone-300 rounded-md text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent transition-all"
              />
            </div>

            {/* Input Kata Sandi */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 uppercase tracking-wider mb-2">
                Kata Sandi
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi Anda"
                  className="w-full px-4 py-3 bg-white border border-stone-300 rounded-md text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-transparent transition-all pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                <span aria-hidden="true">{showPassword ? '🙈' : '👁'}</span>
                </button>
              </div>
            </div>

            {/* Opsi Ingat Saya & Lupa Kata Sandi */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-red-600 border-stone-300 rounded focus:ring-red-500"
                />
                <span className="text-stone-600 select-none">Ingat Saya</span>
              </label>

              <a
                href="#lupa-sandi"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Silakan hubungi Superadmin untuk reset kata sandi.');
                }}
                className="text-red-700 hover:text-red-800 font-medium text-xs sm:text-sm"
              >
                Lupa Kata Sandi?
              </a>
            </div>

            {/* Tombol Login */}
            <button
              type="submit"
              disabled={loading || cooldownSeconds > 0}
              className="w-full py-3 px-4 bg-[#A30A0A] hover:bg-[#850808] text-white font-semibold rounded-md shadow-md transition-colors text-sm disabled:opacity-50"
            >
              {loading ? 'Memproses...' : cooldownSeconds > 0 ? `Coba lagi dalam ${cooldownSeconds} detik` : 'Login'}
            </button>
          </form>
        </div>

        {/* Footer Hak Cipta */}
        <div className="text-center text-xs text-stone-400 pt-6">
          © 2026 Dinas Kesehatan Kota Depok
        </div>
      </div>
    </div>
  );
}
