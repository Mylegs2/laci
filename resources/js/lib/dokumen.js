import { namaDasar, ekstensi } from './util.js';
import { panggung, potret, lembarKe } from './cetak.js';
import { keHtml, tulis } from './hub.js';
import { bukaPdf, gambarHalaman, barisHalaman, teksBaris, jadiParagraf } from './pdf.js';
import { MIME, simpanGambar } from './gambar.js';

const A4 = { lebar: 794, tinggi: 1123 };
const teks = (s) => new Blob([s], { type: 'text/plain;charset=utf-8' });
const satu = (file, ke, blob) => [{ nama: `${namaDasar(file.name)}.${ke}`, blob }];

async function rakitDocx(bagian) {
    const { Document, Packer } = await import('docx');
    return Packer.toBlob(new Document({ sections: bagian }));
}

export async function docx(file, ke, opsi, lapor) {
    // PDF dan gambar memakai tata letak asli Word, format lain cukup isinya
    if (ke !== 'pdf' && !MIME[ke]) return tulis(await keHtml(file), ke, file.name, lapor);
    const { renderAsync } = await import('docx-preview');
    return panggung(1100, async (badan, doc) => {
        try {
            await renderAsync(file, badan, doc.head, { inWrapper: false, useBase64URL: true });
        } catch {
            throw new Error('Dokumen Word tidak bisa dibaca. Pastikan formatnya .docx, bukan .doc lama.');
        }
        await doc.fonts.ready;
        await Promise.all([...doc.images].map((i) => i.decode().catch(() => {})));
        const bagian = [...badan.querySelectorAll('section')];
        const lembar = [];
        for (const s of bagian) {
            const g = doc.defaultView.getComputedStyle(s);
            lembar.push(...(await potret(s, { tinggi: parseFloat(g.minHeight) || A4.tinggi, atas: parseFloat(g.paddingTop), bawah: parseFloat(g.paddingBottom), lapor: () => lapor(`Menyusun halaman ${lembar.length + 1}`) })));
        }
        return lembarKe(lembar, ke, file.name, opsi, lapor);
    });
}

export const teksBiasa = async (file, ke, opsi, lapor) => tulis(await keHtml(file), ke, file.name, lapor);

export async function sheet(file, ke, opsi, lapor) {
    const XLSX = await import('@e965/xlsx');
    const asal = ekstensi(file.name);
    let buku;
    try {
        if (asal === 'json') {
            const isi = JSON.parse(await file.text());
            buku = XLSX.utils.book_new();
            // Objek berisi daftar ({"mahasiswa": [...]}) jadi satu lembar per daftar
            const daftar = Array.isArray(isi) ? { Data: isi } : Object.values(isi).every(Array.isArray) ? isi : { Data: [isi] };
            for (const [n, d] of Object.entries(daftar)) {
                const rata = d.map((b) => (b && typeof b === 'object' && !Array.isArray(b) ? Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v])) : { nilai: Array.isArray(b) ? JSON.stringify(b) : b }));
                XLSX.utils.book_append_sheet(buku, XLSX.utils.json_to_sheet(rata), n.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Data', true);
            }
        } else if (asal === 'csv' || asal === 'tsv') {
            // raw: nomor HP dan NIM berawalan nol tidak boleh berubah jadi angka
            buku = XLSX.read(await file.text(), { type: 'string', raw: true, ...(asal === 'tsv' && { FS: '\t' }) });
        } else buku = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    } catch (e) {
        console.error(e);
        throw new Error('Tabel tidak bisa dibaca. Filenya mungkin rusak atau dikunci kata sandi.');
    }
    const nama = namaDasar(file.name);
    if (['xlsx', 'xls', 'ods'].includes(ke)) return satu(file, ke, new Blob([XLSX.write(buku, { type: 'array', bookType: ke === 'xls' ? 'biff8' : ke })]));
    const terisi = buku.SheetNames.filter((n) => buku.Sheets[n]['!ref']);
    if (!terisi.length) throw new Error('Tabelnya kosong.');
    if (ke === 'csv' || ke === 'tsv') {
        return terisi.map((n) => ({
            nama: terisi.length > 1 ? `${nama} - ${n}.${ke}` : `${nama}.${ke}`,
            blob: new Blob(['\ufeff', XLSX.utils.sheet_to_csv(buku.Sheets[n], { FS: ke === 'tsv' ? '\t' : opsi.pemisah ?? ',' })], { type: 'text/csv' }),
        }));
    }
    if (ke === 'json') {
        const isi = Object.fromEntries(terisi.map((n) => [n, XLSX.utils.sheet_to_json(buku.Sheets[n], { defval: null })]));
        return satu(file, 'json', new Blob([JSON.stringify(terisi.length > 1 ? isi : isi[terisi[0]], null, 2)], { type: 'application/json' }));
    }
    if (ke !== 'pdf' && !MIME[ke]) {
        const a = (t) => String(t ?? '').replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
        const html = terisi.map((n) => `<h2>${a(n)}</h2><table>${XLSX.utils.sheet_to_json(buku.Sheets[n], { header: 1, raw: false, defval: '' }).map((r) => `<tr>${r.map((c) => `<td>${a(c)}</td>`).join('')}</tr>`).join('')}</table>`).join('');
        return tulis(html, ke, file.name, lapor);
    }
    const lembar = [];
    for (const n of terisi) {
        lapor(`Menyusun lembar ${n}`);
        const s = buku.Sheets[n];
        lembar.push(...(await panggung(6000, async (badan, doc) => {
            const r = XLSX.utils.decode_range(s['!ref']);
            const gabung = new Map((s['!merges'] ?? []).map((m) => [`${m.s.r},${m.s.c}`, m]));
            const tertutup = new Set((s['!merges'] ?? []).flatMap((m) => {
                const k = [];
                for (let i = m.s.r; i <= m.e.r; i++) for (let j = m.s.c; j <= m.e.c; j++) if (i !== m.s.r || j !== m.s.c) k.push(`${i},${j}`);
                return k;
            }));
            const bungkus = doc.createElement('div');
            bungkus.style.cssText = 'width:max-content;min-width:698px;padding:48px;font-size:13px;line-height:1.35';
            const judul = doc.createElement('div');
            judul.textContent = n;
            judul.style.cssText = 'font-size:18px;font-weight:bold;margin-bottom:12px';
            const t = doc.createElement('table');
            t.style.cssText = 'border-collapse:collapse;width:100%';
            for (let i = r.s.r; i <= r.e.r; i++) {
                const tr = t.insertRow();
                for (let j = r.s.c; j <= r.e.c; j++) {
                    if (tertutup.has(`${i},${j}`)) continue;
                    const sel = s[XLSX.utils.encode_cell({ r: i, c: j })];
                    const td = tr.insertCell();
                    td.textContent = sel ? XLSX.utils.format_cell(sel) : '';
                    td.style.cssText = `border:1px solid #999;padding:4px 7px;max-width:340px;height:17px;overflow-wrap:break-word;vertical-align:top;text-align:${sel?.t === 'n' ? 'right' : 'left'}`;
                    const m = gabung.get(`${i},${j}`);
                    if (m) [td.rowSpan, td.colSpan, td.style.textAlign] = [m.e.r - m.s.r + 1, m.e.c - m.s.c + 1, 'center'];
                }
            }
            bungkus.append(judul, t);
            badan.append(bungkus);
            // Tabel lebar dicetak mendatar, lalu diperkecil sampai muat
            const lebar = bungkus.getBoundingClientRect().width;
            const datar = lebar > A4.lebar * 1.25;
            const tinggi = Math.round(datar ? lebar * (210 / 297) : lebar * (297 / 210));
            const hasil = await potret(bungkus, { tinggi, atas: 48, bawah: 48, lapor: (a, b) => lapor(`Lembar ${n}, halaman ${a} dari ${b}`) });
            return hasil.map((h) => ({ ...h, maks: datar ? 841.89 : 595.28 }));
        })));
    }
    return lembarKe(lembar, ke, file.name, opsi, lapor);
}

export async function pptx(file, ke, opsi, lapor) {
    const { PptxViewer, RECOMMENDED_ZIP_LIMITS } = await import('@aiden0z/pptx-renderer');
    const lembar = await panggung(1280, async (badan, doc) => {
        const alas = doc.createElement('div');
        badan.append(alas);
        let v;
        try {
            v = await PptxViewer.open(await file.arrayBuffer(), alas, { zipLimits: RECOMMENDED_ZIP_LIMITS, renderMode: 'slide', fitMode: 'none' });
        } catch (e) {
            console.error(e);
            throw new Error('Presentasi tidak bisa dibaca. Pastikan formatnya .pptx, bukan .ppt lama.');
        }
        alas.style.display = 'none';
        const hasil = [];
        for (let i = 0; i < v.slideCount; i++) {
            lapor(`Menggambar slide ${i + 1} dari ${v.slideCount}`);
            const s = doc.createElement('div');
            s.style.cssText = `position:relative;overflow:hidden;width:${v.slideWidth}px;height:${v.slideHeight}px`;
            badan.append(s);
            const pegangan = v.renderSlideToContainer(i, s, 1);
            await pegangan?.ready;
            await Promise.all([...s.querySelectorAll('img')].map((g) => g.decode().catch(() => {})));
            hasil.push(...(await potret(s)));
            pegangan?.dispose();
            s.remove();
        }
        v.destroy();
        if (!hasil.length) throw new Error('Tidak ada slide di presentasi ini.');
        return hasil;
    });
    if (ke === 'txt') return satu(file, 'txt', teks(lembar.map((l, i) => `--- Slide ${i + 1} ---\n${barisKata(l.kata)}`).join('\n\n')));
    return lembarKe(lembar, ke, file.name, opsi, lapor);
}

/** Kata berkoordinat kembali jadi baris teks. */
function barisKata(kata) {
    let y = null;
    return kata.reduce((s, k) => {
        const baru = y === null || Math.abs(k.y - y) > k.h * 0.5;
        y = k.y;
        return s + (s && (baru ? '\n' : ' ')) + k.t;
    }, '');
}

export async function pdf(file, ke, opsi, lapor) {
    const dok = await bukaPdf(file);
    const nama = namaDasar(file.name);
    const hasil = [];
    let pindaian = 0;
    for (let i = 1; i <= dok.numPages; i++) {
        lapor(`Halaman ${i} dari ${dok.numPages}`);
        const hal = await dok.getPage(i);
        const v = hal.getViewport({ scale: 1 });
        if (ke === 'pptx') {
            hasil.push(await gambarHalaman(hal, 2));
            continue;
        }
        if (MIME[ke]) {
            const c = await gambarHalaman(hal, (+opsi.dpi || 150) / 72);
            hasil.push({ nama: dok.numPages > 1 ? `${nama}-${i}.${ke}` : `${nama}.${ke}`, blob: await simpanGambar(c, MIME[ke]) });
            continue;
        }
        const baris = await barisHalaman(hal);
        if (!baris.length) pindaian++;
        if (ke === 'docx') hasil.push(await halamanDocx(hal, baris, v));
        else hasil.push({ baris, lebar: v.width });
    }
    await dok.loadingTask.destroy();
    if (MIME[ke]) return hasil;
    if (ke === 'pptx') return satu(file, 'pptx', await canvasKePptx(hasil));
    if (pindaian === dok.numPages && ke !== 'docx') throw new Error('PDF ini hasil pindaian (gambar), jadi tidak ada teks yang bisa diambil.');
    if (ke === 'txt') return satu(file, 'txt', teks(hasil.map((h) => h.baris.map(teksBaris).join('\n')).join('\n\n')));
    if (ke === 'docx') {
        const keluar = satu(file, 'docx', await rakitDocx(hasil));
        if (pindaian) keluar.catatan = `${pindaian} halaman berupa gambar pindaian, jadi dimasukkan sebagai gambar.`;
        return keluar;
    }
    if (ke !== 'xlsx' && ke !== 'csv') return tulis(pdfKeHtml(hasil), ke, file.name, lapor);
    const XLSX = await import('@e965/xlsx');
    if (ke === 'csv') return satu(file, 'csv', new Blob(['\ufeff', XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(hasil.flatMap((h) => susunKolom(h.baris))))], { type: 'text/csv' }));
    const buku = XLSX.utils.book_new();
    hasil.forEach((h, i) => XLSX.utils.book_append_sheet(buku, XLSX.utils.aoa_to_sheet(susunKolom(h.baris)), `Halaman ${i + 1}`));
    return satu(file, 'xlsx', new Blob([XLSX.write(buku, { type: 'array', bookType: 'xlsx' })]));
}

function pdfKeHtml(halaman) {
    const a = (t) => t.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
    const semua = halaman.flatMap((h) => h.baris.map((b) => b.besar)).sort((x, y) => x - y);
    const biasa = semua[semua.length >> 1];
    return halaman.flatMap(({ baris, lebar }) => pisahTabel(baris).map((k) => {
        if (k.tabel) return `<table>${susunKolom(k.baris).map((r) => `<tr>${Array.from(r, (c) => `<td>${a(String(c ?? ''))}</td>`).join('')}</tr>`).join('')}</table>`;
        return jadiParagraf(k.baris, lebar).map((p) => {
            const besar = Math.max(...p.run.map((r) => r.besar)) / biasa;
            const tag = besar > 1.6 ? 'h1' : besar > 1.15 ? 'h2' : 'p';
            return `<${tag}>${p.run.map((r) => (r.tebal && tag === 'p' ? `<b>${a(r.t)}</b>` : r.miring ? `<i>${a(r.t)}</i>` : a(r.t))).join('')}</${tag}>`;
        }).join('');
    })).join('');
}

/** Tiap canvas jadi satu slide penuh. */
export async function canvasKePptx(canvas) {
    const { default: Pptx } = await import('pptxgenjs');
    const p = new Pptx();
    const r = canvas[0].height / canvas[0].width;
    const [w, h] = r > 1 ? [7.5, 7.5 * r] : [10, 10 * r];
    p.defineLayout({ name: 'L', width: w, height: h });
    p.layout = 'L';
    for (const c of canvas) {
        const k = Math.min(w / c.width, h / c.height);
        p.addSlide().addImage({ data: c.toDataURL('image/jpeg', 0.9), x: (w - c.width * k) / 2, y: (h - c.height * k) / 2, w: c.width * k, h: c.height * k });
    }
    return p.write({ outputType: 'blob' });
}

async function halamanDocx(hal, baris, v) {
    const { Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType } = await import('docx');
    const twip = (pt) => Math.round(pt * 20);
    const kiri = baris.length ? Math.min(...baris.map((b) => b.x)) : 0;
    const kanan = baris.length ? v.width - Math.max(...baris.map((b) => b.kanan)) : 0;
    const atas = baris.length ? Math.max(18, baris[0].y - baris[0].besar) : 0;
    const properties = { page: { size: { width: twip(v.width), height: twip(v.height) }, margin: { left: twip(Math.max(18, kiri)), right: twip(Math.min(72, Math.max(18, kanan))), top: twip(atas), bottom: baris.length ? 720 : 0 } } };
    if (!baris.length) {
        const png = await simpanGambar(await gambarHalaman(hal, 2), 'image/jpeg', 0.88);
        // Sedikit lebih kecil dari kertas supaya Word tidak menambah halaman kosong
        return { properties, children: [new Paragraph({ children: [new ImageRun({ type: 'jpg', data: await png.arrayBuffer(), transformation: { width: v.width * 1.28, height: v.height * 1.28 } })] })] };
    }
    const huruf = (r, t = r.t) => new TextRun({ text: t, bold: r.tebal, italics: r.miring, size: Math.round(r.besar * 2), font: 'Calibri' });
    const children = [];
    for (const blok of pisahTabel(baris)) {
        if (blok.tabel) {
            const isi = susunKolom(blok.baris);
            const n = Math.max(...isi.map((b) => b.length));
            children.push(new Table({ rows: isi.map((b, i) => new TableRow({
                children: Array.from({ length: n }, (_, j) => new TableCell({ margins: { left: 80, right: 80 }, children: [new Paragraph({ children: [huruf(blok.baris[i].run[0], String(b[j] ?? '').trim())] })] })),
            })) }));
            continue;
        }
        children.push(...jadiParagraf(blok.baris, v.width).map((p) => new Paragraph({
            alignment: p.tengah ? AlignmentType.CENTER : undefined,
            indent: p.masuk > 3 ? { left: twip(p.masuk) } : undefined,
            spacing: { before: twip(Math.min(48, Math.max(0, p.jarak))) },
            children: p.run.map((r, i) => huruf(r, (i && r.sel ? '\t' : '') + r.t)),
        })));
    }
    return { properties, children };
}

/** Dua baris berurutan atau lebih yang punya beberapa sel dianggap tabel. */
export function pisahTabel(baris) {
    const blok = [];
    for (const b of baris) {
        const tabel = b.run.filter((r) => r.sel).length > 1;
        if (blok.at(-1)?.tabel === tabel) blok.at(-1).baris.push(b);
        else blok.push({ tabel, baris: [b] });
    }
    return blok.map((k) => (k.baris.length < 2 ? { ...k, tabel: false } : k));
}

/** Sel dengan tepi kiri atau kanan yang sejajar dianggap satu kolom. */
export function susunKolom(baris) {
    const sel = baris.map((b) => b.run.reduce((a, r) => {
        if (r.sel || !a.length) a.push({ t: r.t, x: r.x, kanan: r.x + r.w });
        else { a.at(-1).t += r.t; a.at(-1).kanan = r.x + r.w; }
        return a;
    }, []));
    // Rentang datar yang bertumpuk disatukan; baris satu sel (judul) tidak ikut menentukan kolom
    const kolom = [];
    for (const s of sel.filter((b) => b.length > 1).flat().sort((a, b) => a.x - b.x)) {
        const k = kolom.at(-1);
        if (k && s.x < k.kanan) k.kanan = Math.max(k.kanan, s.kanan);
        else kolom.push({ x: s.x, kanan: s.kanan });
    }
    return sel.map((b) => {
        const brs = [];
        for (const s of b) {
            let i = b.length === 1 ? 0 : Math.max(0, kolom.findIndex((k) => s.x < k.kanan && s.kanan > k.x));
            while (brs[i] != null) i++;
            const t = s.t.trim();
            brs[i] = /^-?(0|[1-9]\d{0,14})$/.test(t) ? +t : t;
        }
        return brs;
    });
}