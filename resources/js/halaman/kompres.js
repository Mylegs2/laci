import { $, el, ukuran, ekstensi, lencana, namaDasar, unduh, unduhZip, pasangTaruh, pesan } from '../lib/util.js';
import { catatRiwayat } from '../lib/riwayat.js';
import { bukaGambar, ukurUlang, simpanGambar } from '../lib/gambar.js';

/** Dicatat saat diunduh, karena hasilnya berubah terus selama penggeser digerakkan. */
const catat = (g) => catatRiwayat({ jenis: 'kompres', aksi: 'Mengompres gambar', nama: g.file.name, ket: `${ukuran(g.file.size)} jadi ${ukuran(g.hasil.blob.size)}` });

const aturan = $('#aturan');
const isi = [];
let dilihat;
let putaran = 0;
const EXT = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png' };

async function olah(g) {
    const o = Object.fromEntries(new FormData(aturan));
    const mime = o.format === 'auto' ? (g.file.type === 'image/jpeg' || /\.hei[cf]$/i.test(g.file.name) ? 'image/jpeg' : 'image/webp') : o.format;
    const c = ukurUlang(g.canvas, +o.lebar, +o.tinggi, !!o.rasio);
    let blob = await simpanGambar(c, mime, o.kualitas / 100);
    // Jangan pernah memberi hasil yang lebih berat dari aslinya kalau tidak ada yang berubah selain mutu
    const tetap = blob.size >= g.file.size && mime === g.file.type && c.width === g.canvas.width && c.height === g.canvas.height;
    if (tetap) blob = g.file;
    return { blob, tetap, w: c.width, h: c.height, nama: `${namaDasar(g.file.name)}-kecil.${EXT[mime]}` };
}

function tampil() {
    const awal = isi.reduce((a, g) => a + g.file.size, 0);
    const akhir = isi.reduce((a, g) => a + (g.hasil?.blob.size ?? g.file.size), 0);
    const p = Math.round((1 - akhir / awal) * 100);
    $('#total').textContent = `${ukuran(awal)} menjadi ${ukuran(akhir)}, ${p >= 0 ? `hemat ${p}%` : `lebih besar ${-p}%`}`;
    for (const g of isi) {
        if (!g.hasil) continue;
        const h = g.hasil;
        const s = Math.round((1 - h.blob.size / g.file.size) * 100);
        g.info.textContent = `${ukuran(g.file.size)} menjadi ${ukuran(h.blob.size)} (${h.tetap ? 'sudah paling kecil, file asli dipakai' : s >= 0 ? `hemat ${s}%` : `lebih besar ${-s}%`}), ${h.w} x ${h.h} px`;
        g.lihat.setAttribute('aria-pressed', g === dilihat);
    }
    if (dilihat?.hasil) {
        for (const [id, b] of [['#sebelum', dilihat.asli], ['#sesudah', dilihat.hasil.blob]]) {
            const img = $(id);
            if (img.blob === b) continue;
            URL.revokeObjectURL(img.src);
            img.blob = b;
            img.src = URL.createObjectURL(b);
        }
    }
}

async function ulangSemua() {
    const ini = ++putaran;
    // Yang sedang dilihat didahulukan supaya geseran terasa langsung
    for (const g of [...isi].sort((a, b) => (b === dilihat) - (a === dilihat))) {
        let hasil;
        try { hasil = await olah(g); } catch (e) { if (ini === putaran) pesan(e.message); return; }
        if (ini !== putaran) return; // aturan sudah diganti lagi
        pesan('');
        g.hasil = hasil;
        tampil();
    }
}

let jeda;
aturan.oninput = () => {
    $('#nilai-kualitas').textContent = aturan.elements.kualitas.value;
    clearTimeout(jeda);
    jeda = setTimeout(ulangSemua, 120);
};
aturan.onsubmit = (e) => e.preventDefault();

const geser = () => {
    const v = $('#geser').value;
    $('#sebelum').style.clipPath = `inset(0 ${100 - v}% 0 0)`;
    $('#garis').style.left = `calc(${v}% - 2px)`;
};
$('#geser').oninput = geser;
geser();

$('#unduh-semua').onclick = () => {
    const jadi = isi.filter((g) => g.hasil);
    const h = jadi.map((g) => g.hasil);
    jadi.forEach(catat);
    h.length === 1 ? unduh(h[0].blob, h[0].nama) : unduhZip(h, 'gambar-kecil.zip');
};

pasangTaruh(async (files) => {
    const gagal = [];
    for (const file of files) {
        pesan(`Membuka ${file.name}`);
        try {
            const canvas = await bukaGambar(file);
            const g = { file, canvas, info: el('p', { class: 'bantuan' }) };
            g.asli = /\.hei[cf]$/i.test(file.name) ? await simpanGambar(canvas, 'image/png') : file;
            g.lihat = el('button', { type: 'button', class: 'cip', 'aria-pressed': 'false', onclick: () => { dilihat = g; tampil(); } }, 'Bandingkan');
            $('#daftar').append(el('li', { class: 'baris-file' }, lencana('gambar', ekstensi(file.name)),
                el('div', { class: 'grow min-w-0' }, el('p', { class: 'font-medium break-all' }, file.name), g.info), g.lihat,
                el('button', { type: 'button', class: 'tombol-kecil min-h-9', onclick: () => { if (g.hasil) { unduh(g.hasil.blob, g.hasil.nama); catat(g); } } }, 'Unduh')));
            isi.push(g);
            dilihat ??= g;
        } catch { gagal.push(file.name); }
    }
    pesan('');
    $('#kerja').hidden = !isi.length;
    if (isi.length) await ulangSemua();
    if (gagal.length) pesan(`Tidak bisa dibuka sebagai gambar: ${gagal.join(', ')}.`);
});