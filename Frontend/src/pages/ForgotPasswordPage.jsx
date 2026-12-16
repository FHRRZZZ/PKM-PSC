import { useState } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordRecovery } from '../api/auth';
import { LOGIN_PATH } from '../utils/routes';
import { usePageSeo } from '../utils/seo';

export default function ForgotPasswordPage() {
  usePageSeo({
    title: 'Lupa Kata Sandi | PSC 119 Depok',
    description: 'Minta bantuan pemulihan akun CMS PSC 119 Depok melalui WhatsApp.',
    noindex: true,
  });

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [accountFound, setAccountFound] = useState(null);
  const [supportWaNumber, setSupportWaNumber] = useState('');

  const hasSupportWaNumber = /^[1-9]\d{7,14}$/.test(supportWaNumber);
  const supportWaUrl = hasSupportWaNumber
    ? `https://wa.me/${supportWaNumber}?text=${encodeURIComponent(
        'Halo, saya memerlukan bantuan pemulihan akun CMS PSC 119. Email akun saya: [isi email akun].',
      )}`
    : '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setAccountFound(null);
    setLoading(true);
    try {
      const result = await requestPasswordRecovery({ email });
      setAccountFound(result.accountFound);
      setSupportWaNumber(result.supportWaNumber || '');
    } catch (requestError) {
      setError(requestError.message || 'Akun tidak dapat diperiksa.');
    } finally {
      setLoading(false);
    }
  };

  const retry = () => {
    setAccountFound(null);
    setSupportWaNumber('');
    setError('');
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-md bg-white p-6 shadow-lg ring-1 ring-stone-200 sm:p-10">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-md bg-red-50 ring-1 ring-red-100">
            <img src="/image/logo.png" alt="Logo PSC 119" className="h-10 w-10 object-contain" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Lupa Kata Sandi?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">
            Periksa email akun CMS Anda, lalu hubungi superadmin melalui WhatsApp untuk meminta bantuan.
            Reset kata sandi dilakukan manual setelah verifikasi.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {accountFound === null ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-stone-700">
                Email Akun CMS
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#A30A0A] px-4 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#850808] disabled:opacity-50"
            >
              {loading ? 'Memeriksa akun...' : 'Periksa akun'}
            </button>
          </form>
        ) : accountFound ? (
          <div role="status" className="rounded-md border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-800">
            <p>Email terdaftar pada akun admin. Untuk meminta bantuan, hubungi superadmin melalui WhatsApp.</p>
            {hasSupportWaNumber ? (
              <a
                href={supportWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center rounded-md bg-green-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-green-800"
              >
                Hubungi Superadmin via WhatsApp
              </a>
            ) : (
              <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
                Nomor WhatsApp bantuan belum dikonfigurasi. Hubungi administrator melalui kanal resmi yang tersedia.
              </p>
            )}
            <p className="mt-3 text-xs text-green-900">
              WhatsApp akan terbuka dengan pesan draft. Tambahkan email akun jika perlu, lalu tekan Kirim. Jangan kirim kata sandi atau kode rahasia.
            </p>
          </div>
        ) : (
          <div role="status" className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-900">
            Email tersebut tidak ditemukan pada akun admin. Periksa kembali alamat email atau hubungi administrator melalui kanal resmi.
          </div>
        )}

        {accountFound !== null && (
          <button
            type="button"
            onClick={retry}
            className="mt-4 w-full rounded-md border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
          >
            Periksa email lain
          </button>
        )}

        <div className="mt-6 text-center">
          <Link to={LOGIN_PATH} className="text-sm font-medium text-red-700 hover:text-red-800">
            Kembali ke Login
          </Link>
        </div>
      </section>
    </main>
  );
}
