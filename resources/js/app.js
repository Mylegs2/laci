import { catatRiwayat } from './lib/riwayat.js';

// Aktivitas yang baru selesai di server (simpan tautan, buat shortlink, masuk) dititipkan lewat halaman ini
if (document.body.dataset.catat) catatRiwayat(JSON.parse(document.body.dataset.catat));

// Hal kecil yang dipakai di semua halaman.
document.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-menu], [data-buka], [data-tutup], [data-salin]');
    if (!t) return;
    if (t.matches('[data-menu]')) {
        const terbuka = !document.getElementById('menu').classList.toggle('hidden');
        t.setAttribute('aria-expanded', terbuka);
    }
    if (t.dataset.buka) document.getElementById(t.dataset.buka).showModal();
    if (t.matches('[data-tutup]')) t.closest('dialog').close();
    if (t.dataset.salin) {
        const semula = (t.dataset.semula ??= t.textContent);
        try {
            await navigator.clipboard.writeText(t.dataset.salin);
            t.textContent = 'Tersalin';
            setTimeout(() => (t.textContent = semula), 1500);
        } catch {
            prompt('Salin alamat ini:', t.dataset.salin); // http tanpa localhost tidak punya akses clipboard
        }
    }
});
document.addEventListener('submit', (e) => {
    if (e.target.dataset.yakin && !confirm(e.target.dataset.yakin)) e.preventDefault();
});

// Pustaka berat hanya dimuat di halaman yang memakainya.
const halaman = {
    beranda: () => import('./halaman/beranda.js'),
    alat: () => import('./halaman/alat.js'),
    konversi: () => import('./halaman/konversi.js'),
    kompres: () => import('./halaman/kompres.js'),
    pdf: () => import('./halaman/pdf.js'),
    qr: () => import('./halaman/qr.js'),
    tautan: () => import('./halaman/tautan.js'),
};
halaman[document.body.dataset.page]?.();