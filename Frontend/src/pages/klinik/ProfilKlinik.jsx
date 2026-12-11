import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { Button } from '../../components/Button';
import { getProfil, updateProfil, buildBody } from '../../api/klinik';
import { getLayananAdmin } from '../../api/layanan';
import { sanitizeForm } from '../../utils/validation';
import {
  Field,
  LoadingBox,
  Notice,
  PageHeader,
  PhotoInput,
  inputCls,
  useFlash,
} from './KlinikUI';

const FIELDS = [
  'nama', 'deskripsi', 'melayani', 'alamat', 'telepon', 'whatsapp', 'email',
  'maps_embed', 'akreditasi', 'akreditasi_tahun', 'izin_operasional_nomor',
  'izin_operasional_penerbit', 'izin_operasional_file',
];

const toForm = (p = {}) => ({
  ...Object.fromEntries(FIELDS.map((f) => [f, p[f] ?? ''])),
  foto: null,
  fotoUrl: p.foto || '',
});

const Card = ({ title, children }) => (
  <section className="min-w-0 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
    <h2 className="mb-5 text-base font-bold text-slate-900">{title}</h2>
    <div className="space-y-5">{children}</div>
  </section>
);

export default function ProfilKlinik() {
  const [form, setForm] = useState(toForm());
  const [services, setServices] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [otherServices, setOtherServices] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [msg, flash] = useFlash();

  useEffect(() => {
    Promise.all([getProfil(), getLayananAdmin('klinik')])
      .then(([profile, serviceRows]) => {
        const availableServices = Array.isArray(serviceRows) ? serviceRows : [];
        const currentServices = String(profile.melayani || '')
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
        const matchedNames = new Set(availableServices.map((service) => service.nama));

        setForm(toForm(profile));
        setServices(availableServices);
        setSelectedServices(
          availableServices
            .filter((service) => currentServices.includes(service.nama))
            .map((service) => String(service.id))
        );
        setOtherServices(currentServices.filter((name) => !matchedNames.has(name)).join(', '));
      })
      .catch((err) => setError(err.message || 'Gagal memuat profil klinik.'))
      .finally(() => setLoading(false));
  }, []);

  const change = (f) => (e) => setForm((c) => ({ ...c, [f]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    // Sanitasi seluruh field teks profil + alert peringatan bila ada konten HTML/script
    const clean = sanitizeForm(form, {
      nama: 'Nama Klinik', deskripsi: 'Deskripsi', melayani: 'Melayani', alamat: 'Alamat',
      maps_embed: 'Maps Embed', akreditasi: 'Akreditasi',
    });
    if (!clean.nama.trim()) return setError('Nama klinik wajib diisi.');

    setSaving(true);
    setError('');
    try {
      const selectedNames = services
        .filter((service) => selectedServices.includes(String(service.id)))
        .map((service) => service.nama);
      const additionalNames = otherServices
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);
      const data = {
        ...Object.fromEntries(FIELDS.map((field) => [field, clean[field]])),
        melayani: [...selectedNames, ...additionalNames].join(', '),
      };
      const saved = await updateProfil(buildBody(data, form.foto));
      setForm(toForm(saved));
      const savedServices = String(saved.melayani || '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      setSelectedServices(
        services
          .filter((service) => savedServices.includes(service.nama))
          .map((service) => String(service.id))
      );
      setOtherServices(savedServices.filter((name) => !selectedNames.includes(name)).join(', '));
      flash('Profil klinik berhasil disimpan.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan profil klinik.');
    } finally {
      setSaving(false);
    }
  };

  const text = (name, label, props = {}) => (
    <Field label={label} required={props.required}>
      <input
        value={form[name]}
        onChange={change(name)}
        className={inputCls}
        {...props}
      />
    </Field>
  );

  return (
    <DashboardLayout>
      <div className="min-h-screen min-w-0 bg-slate-50">
        <PageHeader
          title="Profil Klinik"
          desc="Kelola identitas, kontak, layanan, dan perizinan klinik."
        />
        <Notice message={msg} error={error} onCloseError={() => setError('')} />

        {loading ? (
          <LoadingBox text="Memuat profil klinik..." />
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
              <Card title="Profil & Kontak">
                {text('nama', 'Nama Klinik', { required: true, placeholder: 'Nama klinik' })}
                <Field label="Deskripsi">
                  <textarea rows={4} value={form.deskripsi} onChange={change('deskripsi')} className={`${inputCls} resize-y`} />
                </Field>
                <fieldset className="text-sm font-semibold text-slate-800">
                  <legend>Layanan Klinik</legend>
                  <span className="mt-1 block text-xs font-normal text-slate-400">Pilih layanan yang tersedia di klinik.</span>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {services.map((service) => (
                      <label key={service.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-red-300 hover:bg-red-50">
                        <input
                          type="checkbox"
                          checked={selectedServices.includes(String(service.id))}
                          onChange={() => setSelectedServices((current) => current.includes(String(service.id))
                            ? current.filter((id) => id !== String(service.id))
                            : [...current, String(service.id)])}
                          className="h-4 w-4 accent-red-700"
                        />
                        <span>{service.nama}</span>
                      </label>
                    ))}
                  </div>
                  <Field label="Layanan lainnya" hint="Pisahkan dengan koma (opsional)">
                    <textarea
                      rows={2}
                      value={otherServices}
                      onChange={(event) => setOtherServices(event.target.value)}
                      className={`${inputCls} resize-y`}
                    />
                  </Field>
                </fieldset>
                <Field label="Alamat">
                  <textarea rows={3} value={form.alamat} onChange={change('alamat')} className={`${inputCls} resize-y`} />
                </Field>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {text('telepon', 'Telepon')}
                  {text('whatsapp', 'WhatsApp')}
                </div>
                {text('email', 'Email', { type: 'email' })}
                <Field label="Maps Embed" hint="(URL embed Google Maps)">
                  <textarea rows={2} value={form.maps_embed} onChange={change('maps_embed')} className={`${inputCls} resize-y`} />
                </Field>
              </Card>

              <div className="min-w-0 space-y-6">
                <Card title="Foto Klinik">
                  <PhotoInput
                    file={form.foto}
                    url={form.fotoUrl}
                    label="Foto Utama"
                    onChange={(foto) => setForm((c) => ({ ...c, foto }))}
                  />
                </Card>
                <Card title="Akreditasi & Izin Operasional">
                  {text('akreditasi', 'Akreditasi', { placeholder: 'Mis. Paripurna' })}
                  {text('akreditasi_tahun', 'Tahun Akreditasi')}
                  {text('izin_operasional_nomor', 'Nomor Izin Operasional')}
                  {text('izin_operasional_penerbit', 'Penerbit Izin')}
                  {text('izin_operasional_file', 'File Izin Operasional', { placeholder: '/uploads/izin.pdf' })}
                </Card>
              </div>
            </div>

            <Card title="Informasi Pendukung Klinik">
              <p className="-mt-2 text-sm text-slate-500">Akses pengelolaan struktur klinik dan informasi pasien.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Link to="/admin/klinik/struktur-organisasi" className="rounded-md border border-slate-200 p-4 transition hover:border-red-300 hover:bg-red-50">
                  <p className="font-bold text-slate-900">Struktur Klinik</p>
                  <p className="mt-1 text-sm text-slate-500">Kelola penanggung jawab dan struktur pengelola klinik.</p>
                  <span className="mt-3 inline-block text-sm font-bold text-red-700">Kelola data →</span>
                </Link>
                <Link to="/admin/klinik/informasi-pasien" className="rounded-md border border-slate-200 p-4 transition hover:border-red-300 hover:bg-red-50">
                  <p className="font-bold text-slate-900">Informasi Pasien</p>
                  <p className="mt-1 text-sm text-slate-500">Kelola alur berobat pasien.</p>
                  <span className="mt-3 inline-block text-sm font-bold text-red-700">Kelola data →</span>
                </Link>
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving} className="w-full sm:w-auto">
                {saving ? 'Menyimpan...' : 'Simpan Profil'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </DashboardLayout>
  );
}
