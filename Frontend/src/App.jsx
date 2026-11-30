import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from "react-router-dom";
import './index.css';
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/admins/AdminsPage";
import ForbiddenPage from "./pages/ForbiddenPage";
import ProtectedRoute from "./components/ProtectedRoute";
import BeritaPage from "./pages/berita/BeritaPage";
import FaqPage from "./pages/faq/FaqPage";
import KontakPage from "./pages/kontak/KontakPage";
import LayananPage from "./pages/layanan/LayananPage";
import FormBerita from "./pages/berita/FormBerita";
import FormFaq from "./pages/faq/FormFaq";
import FormLayanan from "./pages/layanan/FormLayanan";
import ProfilKlinik from "./pages/klinik/ProfilKlinik";
import JamOperasional from "./pages/klinik/JamOperasional";
import DokterJadwal from "./pages/klinik/DokterJadwal";
import StrukturOrganisasi from "./pages/klinik/StrukturOrganisasi";
import InformasiPasien from "./pages/klinik/InformasiPasien";
import LayananDetail from "./pages/layanan/LayananDetail";
import BeritaPublikPage from './pages/berita/BeritaPublikPage';
import BeritaDetailPublikPage from './pages/berita/BeritaDetailPublikPage';
import KlinikDetail from './pages/klinik/KlinikDetail';
import HeroPage from './pages/hero/HeroPage';
import ActivityLogPage from './pages/activity/ActivityLogPage';
import KlinikManagePage from './pages/klinik/KlinikManagePage';
import KlinikCatalogPage from './pages/klinik/KlinikCatalogPage';
import GaleriPSCPage from './pages/galeri/GaleriPSCPage';
import UlasanPage from './pages/ulasan/UlasanPage';
import PanduanDetail from './components/public/PanduanDetail'

const IntroPage = lazy(() => import('./pages/intro/IntroPage'));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/login" element={<LoginPage />} />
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
            <Route
              path="/admin/intro"
              element={
                <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat CMS Intro...</div>}>
                  <IntroPage />
                </Suspense>
              }
            />
            <Route path="/admin/klinik" element={<LayananPage clinicCatalog />} />
            <Route path="/admin/klinik/kelola" element={<KlinikManagePage />} />
            <Route path="/admin/klinik/profil" element={<ProfilKlinik />} />
            <Route path="/admin/klinik/jam-operasional" element={<JamOperasional />} />
            <Route path="/admin/klinik/dokter" element={<DokterJadwal />} />
            <Route path="/admin/klinik/struktur-organisasi" element={<StrukturOrganisasi />} />
            <Route path="/admin/klinik/informasi-pasien" element={<InformasiPasien />} />
            <Route element={<ProtectedRoute roles={['superadmin']} />}>
              <Route path="/admin/log-aktivitas" element={<ActivityLogPage />} />
            </Route>
          </Route>
          <Route path="/admin/layanan" element={<LayananPage />} />
          <Route path="/admin/layanan/tambah" element={<FormLayanan />} />
        </Route>
        <Route path="/forbidden" element={<ForbiddenPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
