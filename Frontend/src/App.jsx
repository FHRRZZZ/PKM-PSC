import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import './index.css';
import ProtectedRoute from "./components/ProtectedRoute";
import { LOGIN_PATH } from "./utils/routes";

// Eagerly load only the most critical public pages
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import ForbiddenPage from "./pages/ForbiddenPage";
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));

// Public pages — lazy loaded
const LayananDetail     = lazy(() => import('./pages/layanan/LayananDetail'));
const BeritaPublikPage  = lazy(() => import('./pages/berita/BeritaPublikPage'));
const BeritaDetailPublikPage = lazy(() => import('./pages/berita/BeritaDetailPublikPage'));
const SearchPage        = lazy(() => import('./pages/SearchPage'));
const KlinikCatalogPage = lazy(() => import('./pages/klinik/KlinikCatalogPage'));
const KlinikDetail      = lazy(() => import('./pages/klinik/KlinikDetail'));
const PanduanDetail     = lazy(() => import('./components/public/PanduanDetail'));

// Admin pages — lazy loaded (never needed on first visit)
const AdminDashboard    = lazy(() => import('./pages/admins/AdminsPage'));
const AdminAccountsPage = lazy(() => import('./pages/admins/AdminAccountsPage'));
const BeritaPage        = lazy(() => import('./pages/berita/BeritaPage'));
const FaqPage           = lazy(() => import('./pages/faq/FaqPage'));
const KontakPage        = lazy(() => import('./pages/kontak/KontakPage'));
const LayananPage       = lazy(() => import('./pages/layanan/LayananPage'));
const FormBerita        = lazy(() => import('./pages/berita/FormBerita'));
const FormFaq           = lazy(() => import('./pages/faq/FormFaq'));
const FormLayanan       = lazy(() => import('./pages/layanan/FormLayanan'));
const ProfilKlinik      = lazy(() => import('./pages/klinik/ProfilKlinik'));
const JamOperasional    = lazy(() => import('./pages/klinik/JamOperasional'));
const DokterJadwal      = lazy(() => import('./pages/klinik/DokterJadwal'));
const StrukturOrganisasi= lazy(() => import('./pages/klinik/StrukturOrganisasi'));
const InformasiPasien   = lazy(() => import('./pages/klinik/InformasiPasien'));
const HeroPage          = lazy(() => import('./pages/hero/HeroPage'));
const ActivityLogPage   = lazy(() => import('./pages/activity/ActivityLogPage'));
const KlinikManagePage  = lazy(() => import('./pages/klinik/KlinikManagePage'));
const GaleriPSCPage     = lazy(() => import('./pages/galeri/GaleriPSCPage'));
const UlasanPage        = lazy(() => import('./pages/ulasan/UlasanPage'));
const IntroPage         = lazy(() => import('./pages/intro/IntroPage'));
const TarifPage         = lazy(() => import('./pages/layanan/TarifPage'));

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pencarian" element={<SearchPage />} />
          <Route path={LOGIN_PATH} element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/login" element={<Navigate to={LOGIN_PATH} replace />} />
          <Route path="/layanan" element={<LayananDetail />} />
          <Route path="/layanan/:slug" element={<LayananDetail />} />
          <Route path="/berita" element={<BeritaPublikPage />} />
          <Route path="/berita/:slug" element={<BeritaDetailPublikPage />} />
          <Route path="/klinik" element={<KlinikCatalogPage />} />
          <Route path="/klinik/:slug" element={<KlinikDetail />} />
          <Route path="/tentang" element={<KlinikDetail />} />
          <Route path="/tentang/:slug" element={<KlinikDetail />} />
          <Route path="/panduan" element={<PanduanDetail />} />
          <Route path="/panduan/:slug" element={<PanduanDetail />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<ProtectedRoute roles={['admin', 'superadmin']} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/berita" element={<BeritaPage />} />
              <Route path="/admin/berita/tambah" element={<FormBerita />} />
              <Route path="/admin/galeri-psc" element={<GaleriPSCPage />} />
              <Route path="/admin/ulasan" element={<UlasanPage />} />
              <Route path="/admin/faq" element={<FaqPage />} />
              <Route path="/admin/faq/tambah" element={<FormFaq />} />
              <Route path="/admin/kontak" element={<KontakPage />} />
              <Route path="/admin/hero" element={<HeroPage />} />
              <Route path="/admin/intro" element={<IntroPage />} />
              <Route path="/admin/tarif" element={<TarifPage />} />
              <Route path="/admin/klinik" element={<LayananPage clinicCatalog />} />
              <Route path="/admin/klinik/kelola" element={<KlinikManagePage />} />
              <Route path="/admin/klinik/profil" element={<ProfilKlinik />} />
              <Route path="/admin/klinik/jam-operasional" element={<JamOperasional />} />
              <Route path="/admin/klinik/dokter" element={<DokterJadwal />} />
              <Route path="/admin/klinik/struktur-organisasi" element={<StrukturOrganisasi />} />
              <Route path="/admin/klinik/informasi-pasien" element={<InformasiPasien />} />
              <Route element={<ProtectedRoute roles={['superadmin']} />}>
                <Route path="/admin/log-aktivitas" element={<ActivityLogPage />} />
                <Route path="/admin/akun-admin" element={<AdminAccountsPage />} />
              </Route>
            </Route>
            <Route path="/admin/layanan" element={<LayananPage />} />
            <Route path="/admin/layanan/tambah" element={<FormLayanan />} />
          </Route>
          <Route path="/forbidden" element={<ForbiddenPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
