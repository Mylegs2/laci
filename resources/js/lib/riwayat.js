import { $, el, lencana, ukuran, ekstensi } from './util.js';

// Disimpan di browser, terpisah untuk tiap akun. Nama file yang diolah tidak pernah dikirim ke server.
const KUNCI = `laci-riwayat${document.body.dataset.akun ? `-${document.body.dataset.akun}` : ''}`;
const BATAS = 100;

// Tulisan lencana, warna, dan halaman tujuan untuk aktivitas yang bukan file
const JENIS = {
    qr: ['QR', 'sheet', '/qr'],
    tautan: ['LINK', 'arsip', '/tautan'],
    shortlink: ['URL', 'docx', '/shortlink'],
    akun: ['AKUN', 'gambar', '/dasbor'],
    kompres: [null, 'gambar', '/alat/kompres-gambar'],
    aturpdf: ['PDF', 'pdf', '/alat/pdf'],
};

function baca() {
    try { return JSON.parse(localStorage.getItem(KUNCI)) ?? []; } catch { return []; }
}
function simpan(isi) {
    try { localStorage.setItem(KUNCI, JSON.stringify(isi)); } catch { /* mode privat: riwayat dilewati saja */ }
    tampil();
}

/** r: {jenis, aksi, nama, ket?, t?}. Waktu yang sama berarti halaman yang sama dimuat ulang, jadi tidak dicatat dua kali. */
export function catatRiwayat(r) {
    const lama = baca();
    if (r.t && lama.some((x) => x.t === r.t && x.aksi === r.aksi)) return;
    simpan([{ t: Date.now(), ...r }, ...lama].slice(0, BATAS));
}

const relatif = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
function kapan(t) {
    if (!t) return '';
    const detik = (Date.now() - t) / 1000;
    if (detik < 60) return 'baru saja';
    if (detik < 3600) return relatif.format(-Math.floor(detik / 60), 'minute');
    if (detik < 86400) return relatif.format(-Math.floor(detik / 3600), 'hour');
    return new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

let semua = false;
function tampil() {
    const daftar = $('#riwayat');
    if (!daftar) return;
    const isi = baca();
    const batas = +daftar.dataset.batas;
    daftar.replaceChildren(...isi.slice(0, semua ? BATAS : batas).map((r) => {
        const [tulisan, warna, ke] = JENIS[r.jenis] ?? [null, r.jenis, '/alat/konversi'];
        const aksi = r.aksi ?? `Mengubah ke ${r.ke.toUpperCase()}`; // catatan dari versi lama
        const ket = r.ket ?? (r.ukuran ? ukuran(r.ukuran) : '');
        return el('li', {}, el('a', { href: ke, class: 'flex items-center gap-3 p-3 no-underline rounded-2xl hover:text-biru' }, lencana(warna, tulisan ?? ekstensi(r.nama)),
            el('span', { class: 'min-w-0' }, el('span', { class: 'block truncate', title: r.nama }, r.nama), el('span', { class: 'block bantuan' }, [aksi, ket, kapan(r.t)].filter(Boolean).join(', ')))));
    }));
    $('#hapus-riwayat').hidden = !isi.length;
    const tombol = $('#semua-riwayat');
    if (tombol) {
        tombol.hidden = isi.length <= batas;
        tombol.textContent = semua ? 'Tampilkan sedikit' : `Tampilkan semua (${isi.length})`;
    }
}

export function pasangRiwayat() {
    $('#hapus-riwayat').onclick = () => simpan([]);
    const tombol = $('#semua-riwayat');
    if (tombol) tombol.onclick = () => { semua = !semua; tampil(); };
    tampil();
}