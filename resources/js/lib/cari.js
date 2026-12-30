import D from '../konversi.json' with { type: 'json' };
import { $, el, lencana } from './util.js';

/** Semua pasangan format: satu baris per ekstensi asal dan tujuan. */
export const PASANGAN = Object.entries(D.jenis).flatMap(([jenis, J]) => {
    const ke = Object.values(J.ke).flat();
    return J.ext.flatMap((ext, i) => ke.filter((k) => k !== ext).map((k, j) => ({ jenis, ext, ke: k, urut: i * 2 + j })));
});

/** Seberapa cocok satu kata dengan satu format. 0 berarti tidak cocok. */
function cocok(kata, fmt) {
    if (kata === fmt) return 4;
    const s = D.sebutan[kata]?.indexOf(fmt) ?? -1;
    if (s >= 0) return 3.5 - s * 0.3;
    if (fmt.startsWith(kata)) return 2 - (fmt.length - kata.length) * 0.1;
    if (kata.length > 1) for (const [n, f] of Object.entries(D.sebutan)) if (n.startsWith(kata) && f.includes(fmt)) return 1.5 - f.indexOf(fmt) * 0.2;
    return 0;
}
const cocokSemua = (kata, fmt) => {
    let n = 0;
    for (const k of kata) {
        const c = cocok(k, fmt);
        if (!c) return 0;
        n += c;
    }
    return n / kata.length;
};

const ABAIKAN = new Set(['ubah', 'mengubah', 'konversi', 'convert', 'jadikan', 'dari', 'file', 'format', 'cara', 'ekstrak', 'ambil']);
export function cariPasangan(tanya, batas = 12) {
    const t = ` ${tanya.toLowerCase().replace(/->|→|=>|>/g, ' ke ').replace(/[^\p{L}\p{N}.\s]/gu, ' ')} `.replace(/\s+/g, '  ');
    const [kiri, kanan] = t.split(/ (?:ke|jadi|menjadi|to|into) /).map((b) => b.trim().split(/\s+/).map((k) => k.replace(/^\.+|\.+$/g, '')).filter((k) => k && !ABAIKAN.has(k)));
    if (!kiri.length && !kanan?.length) return [];
    const nilai = (p) => {
        if (kanan) {
            const a = kiri.length ? cocokSemua(kiri, p.ext) : 1;
            const b = kanan.length ? cocokSemua(kanan, p.ke) : 1;
            return a && b && a + b;
        }
        // Tanpa kata "ke": "pdf word" dibaca asal lalu tujuan, satu kata dicari di kedua sisi
        let n = Math.max(cocokSemua(kiri, p.ext) + 0.5, cocokSemua(kiri, p.ke));
        if (n <= 0.5) n = 0;
        for (let i = 1; i < kiri.length; i++) {
            const a = cocokSemua(kiri.slice(0, i), p.ext);
            const b = cocokSemua(kiri.slice(i), p.ke);
            if (a && b) n = Math.max(n, a + b + 1);
        }
        return n;
    };
    return PASANGAN.map((p) => ({ ...p, nilai: nilai(p) })).filter((p) => p.nilai).sort((a, b) => b.nilai - a.nilai || a.urut - b.urut).slice(0, batas);
}

// Sering dicari, tetapi belum ada pembaca yang bisa berjalan di browser
const BELUM = [
    [/\b(doc|ppt)\b/, 'File .doc dan .ppt lama perlu disimpan ulang dulu sebagai DOCX atau PPTX.'],
    [/\b(mobi|azw3?|kindle)\b/, 'Format Kindle (MOBI, AZW) belum didukung. EPUB bisa.'],
    [/\b(dwg|dxf|cdr|ai|eps|indd)\b/, 'File AutoCAD, CorelDRAW, Illustrator, dan InDesign belum didukung. Ekspor dulu ke PDF atau SVG.'],
    [/\b(pages|numbers|keynote)\b/, 'File Pages, Numbers, dan Keynote perlu diekspor dulu ke Word, Excel, atau PowerPoint.'],
];
export const namaFormat = (f) => D.format[f] ?? f.toUpperCase();

/** saatPilih(p): dipakai halaman konversi supaya file yang sudah dimasukkan tidak hilang. Tanpa itu, tautannya dibuka biasa. */
export function pasangCari(saatPilih) {
    const kotak = $('#cari-format');
    const daftar = $('#hasil-cari');
    const kabar = $('#kabar-cari');
    const semula = kabar.textContent;
    const tampil = () => {
        const q = kotak.value.trim();
        const hasil = cariPasangan(q);
        daftar.replaceChildren(...hasil.map((p) => el('li', {}, el('a', {
            class: 'flex items-center gap-2 rounded-2xl border border-garis p-2.5 no-underline hover:border-biru', href: `/alat/konversi?${new URLSearchParams({ dari: p.jenis, ke: p.ke, ext: p.ext })}`,
            onclick: (e) => {
                if (!saatPilih || e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                kotak.value = '';
                tampil();
                saatPilih(p);
            },
        }, lencana(p.jenis, p.ext), el('span', { 'aria-hidden': 'true' }, '→'), lencana(jenisDari(p.ke), p.ke), el('span', { class: 'ml-1 leading-tight' }, `${p.ext.toUpperCase()} ke ${namaFormat(p.ke)}`)))));
        const ingat = BELUM.find(([r]) => r.test(q.toLowerCase()))?.[1];
        kabar.textContent = !q ? semula : [hasil.length ? (hasil.length === 12 ? '12 yang paling cocok. Tulis lebih lengkap untuk mempersempit.' : `${hasil.length} konversi cocok.`) : 'Belum ada konversi seperti itu. Coba nama formatnya saja, misalnya "pdf".', ingat].filter(Boolean).join(' ');
    };
    kotak.oninput = tampil;
    kotak.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); $('a', daftar)?.click(); }
        if (e.key === 'Escape') { kotak.value = ''; tampil(); }
    };
    tampil();
}
export const jenisDari = (ext) => Object.keys(D.jenis).find((j) => D.jenis[j].ext.includes(ext)) ?? (ext.startsWith('tar') ? 'arsip' : 'lain');