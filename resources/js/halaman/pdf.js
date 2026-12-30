import Sortable from 'sortablejs';
import { PDFDocument, degrees } from 'pdf-lib';
import { $, el, namaDasar, unduh, unduhZip, pasangTaruh, pesan, bacaRentang } from '../lib/util.js';
import { catatRiwayat } from '../lib/riwayat.js';
import { bukaPdf, gambarHalaman } from '../lib/pdf.js';

let halaman = []; // {dok, indeks, putar, terpilih, kotak}
const daftar = $('#halaman');
const terpilih = () => halaman.filter((h) => h.terpilih);

function segarkan() {
    halaman.forEach((h, i) => {
        h.tombol.setAttribute('aria-pressed', h.terpilih);
        h.tombol.setAttribute('aria-label', `Halaman ${i + 1}, ${h.dok.nama} halaman ${h.indeks + 1}`);
        h.nomor.textContent = i + 1;
        h.kotak.classList.toggle('!border-biru', h.terpilih);
        h.kotak.classList.toggle('!bg-[#bcd5ff]', h.terpilih);
        h.gambar.style.transform = `rotate(${h.putar}deg)`;
    });
    const n = terpilih().length;
    $('#hitung').textContent = `${halaman.length} halaman${n ? `, ${n} dipilih` : ''}`;
    for (const a of ['putar', 'buang', 'ambil']) $(`[data-aksi=${a}]`).disabled = !n;
    $('#kerja').hidden = !halaman.length;
}

function pindah(h, arah) {
    const i = halaman.indexOf(h);
    const j = i + arah;
    if (j < 0 || j >= halaman.length) return;
    halaman.splice(i, 1);
    halaman.splice(j, 0, h);
    daftar.insertBefore(h.kotak, halaman[j + 1]?.kotak ?? null);
    segarkan();
}

function tambah(dok, indeks) {
    const h = { dok, indeks, putar: 0, terpilih: false };
    h.gambar = el('span', { class: 'block size-full grid place-items-center transition-transform' });
    h.nomor = el('span', { class: 'font-semibold' });
    h.tombol = el('button', { type: 'button', class: 'block w-full aspect-square bg-dinding rounded-xl p-2 overflow-hidden', onclick: () => { h.terpilih = !h.terpilih; segarkan(); } }, h.gambar);
    const geser = (a, t, l) => el('button', { type: 'button', class: 'px-2 min-h-9 min-w-9', 'aria-label': l, onclick: () => pindah(h, a) }, t);
    h.kotak = el('li', { class: 'bg-kertas border-2 border-garis rounded-2xl p-2' }, h.tombol,
        el('div', { class: 'flex items-center justify-between pt-1' }, geser(-1, '←', 'Geser ke depan'), h.nomor, geser(1, '→', 'Geser ke belakang')));
    halaman.push(h);
    daftar.append(h.kotak);
    return h;
}

Sortable.create(daftar, { animation: 150, delay: 150, delayOnTouchOnly: true, onEnd: () => {
    const urut = [...daftar.children];
    halaman.sort((a, b) => urut.indexOf(a.kotak) - urut.indexOf(b.kotak));
    segarkan();
} });

async function rakit(daftarHal) {
    const pdf = await PDFDocument.create();
    const salinan = new Map();
    // Sekali salin per file sumber, supaya font dan gambar yang sama tidak berlipat
    for (const dok of new Set(daftarHal.map((h) => h.dok))) {
        const milik = daftarHal.filter((h) => h.dok === dok);
        (await pdf.copyPages(dok.sumber, milik.map((h) => h.indeks))).forEach((p, i) => salinan.set(milik[i], p));
    }
    for (const h of daftarHal) {
        const p = pdf.addPage(salinan.get(h));
        p.setRotation(degrees((p.getRotation().angle + h.putar) % 360));
    }
    return new Blob([await pdf.save()], { type: 'application/pdf' });
}

const CATAT = {
    gabung: () => new Set(halaman.map((h) => h.dok)).size > 1 ? 'Menggabung PDF' : 'Menyusun ulang PDF',
    ambil: () => 'Mengambil halaman PDF',
    pisah: () => 'Memisah halaman PDF',
};
const aksi = {
    semua: () => halaman.forEach((h) => (h.terpilih = true)),
    kosong: () => halaman.forEach((h) => (h.terpilih = false)),
    putar: () => terpilih().forEach((h) => (h.putar += 90)),
    buang: () => {
        terpilih().forEach((h) => h.kotak.remove());
        halaman = halaman.filter((h) => !h.terpilih);
    },
    gabung: async () => unduh(await rakit(halaman), new Set(halaman.map((h) => h.dok)).size > 1 ? 'gabungan.pdf' : `${halaman[0].dok.nama}-baru.pdf`),
    ambil: async () => unduh(await rakit(terpilih()), `${terpilih()[0].dok.nama}-pilihan.pdf`),
    pisah: async () => {
        const nol = String(halaman.length).length;
        const files = [];
        for (const [i, h] of halaman.entries()) files.push({ nama: `halaman-${String(i + 1).padStart(nol, '0')}.pdf`, blob: await rakit([h]) });
        await unduhZip(files, 'halaman-terpisah.zip');
    },
};
for (const b of document.querySelectorAll('[data-aksi]')) {
    b.onclick = async () => {
        pesan('');
        b.disabled = true;
        const a = b.dataset.aksi;
        try {
            await aksi[a]();
            if (CATAT[a]) {
                const dipakai = a === 'ambil' ? terpilih() : halaman;
                catatRiwayat({ jenis: 'aturpdf', aksi: CATAT[a](), nama: [...new Set(dipakai.map((h) => `${h.dok.nama}.pdf`))].join(', '), ket: `${dipakai.length} halaman` });
            }
        } catch (e) { console.error(e); pesan('PDF gagal dibuat. Salah satu filenya mungkin rusak.'); }
        b.disabled = false;
        segarkan();
    };
}
$('#rentang').oninput = (e) => {
    const r = bacaRentang(e.target.value, halaman.length);
    e.target.setAttribute('aria-invalid', r === null);
    pesan(r === null ? `Tulis seperti 1-3, 5. Halaman yang ada: 1 sampai ${halaman.length}.` : '');
    if (r) { halaman.forEach((h, i) => (h.terpilih = r.includes(i))); segarkan(); }
};

pasangTaruh(async (files) => {
    const gagal = [];
    for (const file of files) {
        try {
            const data = await file.arrayBuffer();
            const lihat = await bukaPdf(data.slice(0)); // pdf.js mengambil alih buffernya
            const dok = { nama: namaDasar(file.name), sumber: await PDFDocument.load(data) };
            const baru = Array.from({ length: lihat.numPages }, (_, i) => tambah(dok, i));
            segarkan();
            for (const h of baru) {
                const hal = await lihat.getPage(h.indeks + 1);
                const v = hal.getViewport({ scale: 1 });
                const c = await gambarHalaman(hal, 320 / Math.max(v.width, v.height));
                c.className = 'max-w-full max-h-full min-h-0 shadow';
                h.gambar.append(c);
            }
            await lihat.loadingTask.destroy();
        } catch (e) { console.error(e); gagal.push(`${file.name}: ${/dikunci|encrypted/i.test(e.message) ? 'dikunci kata sandi' : 'tidak bisa dibaca sebagai PDF'}`); }
    }
    pesan(gagal.join('. '));
});