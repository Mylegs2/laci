// Dokumen digambar dulu sebagai halaman di iframe terpisah, lalu dipotret per lembar.
// Di atas tiap foto ditaruh teks tak terlihat, jadi PDF-nya tetap bisa dicari dan disalin.
import html2canvas from 'html2canvas-pro';
import { namaDasar } from './util.js';
import { MIME, simpanGambar } from './gambar.js';
import { PDFDocument, StandardFonts, TextRenderingMode, setTextRenderingMode } from 'pdf-lib';

const SKALA = 2;
const PX_KE_PT = 0.75;

export async function panggung(lebar, kerja) {
    const f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true');
    f.style.cssText = `position:fixed;left:-20000px;top:0;border:0;width:${lebar}px;height:1200px`;
    document.body.append(f);
    // Tanpa doctype, iframe memakai aturan tata letak lama dan tinggi barisnya beda dengan hasil potretan
    f.contentDocument.write('<!doctype html><html><head></head><body></body></html>');
    f.contentDocument.close();
    f.contentDocument.body.style.cssText = 'margin:0;background:#fff;font-family:Calibri,Carlito,Arial,sans-serif';
    try {
        return await kerja(f.contentDocument.body, f.contentDocument);
    } finally {
        f.remove();
    }
}

function kataDi(akar) {
    const doc = akar.ownerDocument;
    const asal = akar.getBoundingClientRect();
    const jalan = doc.createTreeWalker(akar, NodeFilter.SHOW_TEXT);
    const r = doc.createRange();
    const kata = [];
    while (jalan.nextNode()) {
        for (const m of jalan.currentNode.data.matchAll(/\S+/g)) {
            r.setStart(jalan.currentNode, m.index);
            r.setEnd(jalan.currentNode, m.index + m[0].length);
            const b = r.getBoundingClientRect();
            if (b.width && b.height) kata.push({ t: m[0], x: b.left - asal.left, y: b.top - asal.top, w: b.width, h: b.height });
        }
    }
    return kata;
}

/** Cari garis potong sebelum batas yang tidak membelah baris teks atau gambar. */
export function garisPotong(dari, batas, benda) {
    let y = batas;
    for (let geser = true; geser; ) {
        geser = false;
        for (const b of benda) {
            if (b.y < y - 0.5 && b.y + b.h > y + 0.5) {
                y = b.y;
                geser = true;
            }
        }
    }
    return y > dari + 20 ? y : batas; // benda lebih tinggi dari satu halaman: terpaksa dibelah
}

/** Pecah elemen menjadi lembar-lembar. Ukuran dalam piksel CSS (96 per inci). */
export async function potret(node, { tinggi, atas = 0, bawah = 0, lapor = () => {} } = {}) {
    const asal = node.getBoundingClientRect();
    const lebar = Math.ceil(asal.width);
    const total = Math.ceil(asal.height);
    tinggi ??= total;
    const kata = kataDi(node);
    const benda = [...kata, ...[...node.querySelectorAll('img,svg,canvas,tr')].map((g) => {
        const b = g.getBoundingClientRect();
        return { y: b.top - asal.top, h: b.height };
    })];

    const potong = [];
    const akhir = total - bawah;
    if (total <= tinggi + 2) potong.push({ dari: 0, sampai: total, geser: 0 });
    else {
        for (let dari = 0; dari < akhir - 1; ) {
            const geser = dari === 0 ? 0 : atas;
            const batas = dari + tinggi - geser - bawah;
            const sampai = batas >= akhir ? akhir : garisPotong(dari, batas, benda);
            potong.push({ dari, sampai, geser });
            dari = sampai;
        }
    }

    const lembar = [];
    for (const [i, p] of potong.entries()) {
        lapor(i + 1, potong.length);
        const foto = await html2canvas(node, { scale: SKALA, backgroundColor: '#ffffff', logging: false, x: 0, y: p.dari, width: lebar, height: Math.ceil(p.sampai - p.dari), windowWidth: lebar, windowHeight: tinggi });
        const c = document.createElement('canvas');
        c.width = lebar * SKALA;
        c.height = Math.max(tinggi, p.geser + p.sampai - p.dari) * SKALA;
        const x = c.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(foto, 0, p.geser * SKALA);
        lembar.push({
            canvas: c, lebar, tinggi: c.height / SKALA,
            kata: kata.filter((k) => k.y >= p.dari - 1 && k.y < p.sampai - 1).map((k) => ({ ...k, y: k.y - p.dari + p.geser })),
        });
    }
    return lembar;
}

/** lembar[] menjadi PDF. maks (pt) mengecilkan halaman yang terlalu lebar (tabel Excel). */
export async function jadiPdf(lembar) {
    const pdf = await PDFDocument.create();
    const huruf = await pdf.embedFont(StandardFonts.Helvetica);
    for (const l of lembar) {
        const k = Math.min(PX_KE_PT, (l.maks ?? Infinity) / l.lebar);
        const hal = pdf.addPage([l.lebar * k, l.tinggi * k]);
        const blob = await new Promise((r) => l.canvas.toBlob(r, 'image/jpeg', 0.92));
        hal.drawImage(await pdf.embedJpg(await blob.arrayBuffer()), { x: 0, y: 0, width: l.lebar * k, height: l.tinggi * k });
        hal.pushOperators(setTextRenderingMode(TextRenderingMode.Invisible));
        for (const w of l.kata) {
            try {
                const besar = Math.min(w.h * 0.8, (w.w / huruf.widthOfTextAtSize(w.t, 1)) || w.h) * k;
                hal.drawText(w.t + ' ', { x: w.x * k, y: (l.tinggi - w.y - w.h * 0.78) * k, size: besar, font: huruf });
            } catch {
                // shortcut: huruf di luar WinAnsi (Arab, Mandarin) tampil di gambar tetapi tidak bisa dicari, sematkan font Unicode bila diperlukan
            }
        }
    }
    return new Blob([await pdf.save()], { type: 'application/pdf' });
}

/** lembar[] ke format tujuan mana pun yang berupa halaman bergambar. */
export async function lembarKe(lembar, ke, namaFile, opsi, lapor) {
    const n = namaDasar(namaFile);
    if (ke === 'pdf') return [{ nama: `${n}.pdf`, blob: await jadiPdf(lembar) }];
    if (ke === 'mp4' || ke === 'gif') {
        const { gambarKeFilm } = await import('./media.js');
        return [{ nama: `${n}.${ke}`, blob: await gambarKeFilm(lembar.map((l) => l.canvas), +opsi.detik || 5, ke, lapor) }];
    }
    return Promise.all(lembar.map(async (l, i) => ({ nama: lembar.length > 1 ? `${n}-${i + 1}.${ke}` : `${n}.${ke}`, blob: await simpanGambar(l.canvas, MIME[ke]) })));
}