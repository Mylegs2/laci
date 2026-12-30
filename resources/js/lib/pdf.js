import * as pdfjs from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';
import { PDFDocument } from 'pdf-lib';

// workerPort, bukan workerSrc: sebagian server PHP mengirim .mjs dengan tipe yang ditolak browser
pdfjs.GlobalWorkerOptions.workerPort = new PdfWorker();

export async function bukaPdf(data) {
    try {
        return await pdfjs.getDocument({
            data: data instanceof Blob ? await data.arrayBuffer() : data,
            standardFontDataUrl: '/pdfjs/standard_fonts/', cMapUrl: '/pdfjs/cmaps/', cMapPacked: true, wasmUrl: '/pdfjs/wasm/',
        }).promise;
    } catch (e) {
        throw new Error(e.name === 'PasswordException' ? 'PDF ini dikunci kata sandi. Buka kuncinya dulu, lalu coba lagi.' : 'PDF tidak bisa dibaca. Filenya mungkin rusak.');
    }
}

export async function gambarHalaman(hal, skala) {
    const v = hal.getViewport({ scale: skala });
    const c = document.createElement('canvas');
    c.width = Math.ceil(v.width);
    c.height = Math.ceil(v.height);
    await hal.render({ canvas: c, viewport: v }).promise;
    return c;
}

/** Baris teks satu halaman, dari atas ke bawah. Potongan yang berjauhan dipisah jadi sel. */
export async function barisHalaman(hal) {
    await hal.getOperatorList(); // memuat data font, dipakai untuk mengenali tebal dan miring
    const v = hal.getViewport({ scale: 1 });
    const { items } = await hal.getTextContent();
    const potongan = items.filter((i) => i.str.trim()).map((i) => {
        const [a, b, , , x0, y0] = pdfjs.Util.transform(v.transform, i.transform);
        const font = hal.commonObjs.has(i.fontName) ? hal.commonObjs.get(i.fontName) : {};
        const besar = Math.hypot(a, b) || i.height;
        return { t: i.str, x: x0, y: y0, w: i.width, besar, tebal: !!(font.bold || font.black), miring: !!font.italic };
    }).sort((p, q) => p.y - q.y || p.x - q.x);

    const baris = [];
    for (const p of potongan) {
        const b = baris.at(-1);
        if (b && Math.abs(b.y - p.y) < Math.max(2, p.besar * 0.4)) b.isi.push(p);
        else baris.push({ y: p.y, isi: [p] });
    }
    return baris.map(({ y, isi }) => {
        isi.sort((p, q) => p.x - q.x);
        const run = [];
        for (const p of isi) {
            const s = run.at(-1);
            const celah = s ? p.x - (s.x + s.w) : 0;
            const sela = celah > p.besar * 0.15 && !/\s$/.test(s?.t ?? '') && !/^\s/.test(p.t) ? ' ' : '';
            if (s && celah < p.besar * 1.0 && s.tebal === p.tebal && s.miring === p.miring) {
                s.t += sela + p.t;
                s.w = p.x + p.w - s.x;
            } else run.push({ ...p, t: (celah < p.besar * 1.0 ? sela : '') + p.t, sel: !s || celah >= p.besar * 1.0 });
        }
        const akhir = run.at(-1);
        return { y, x: run[0].x, kanan: akhir.x + akhir.w, besar: Math.max(...run.map((r) => r.besar)), run };
    });
}

export const teksBaris = (b) => b.run.map((r, i) => (i && r.sel ? '\t' : '') + r.t).join('');

/** Gabungkan baris yang tampak sebagai satu paragraf. */
export function jadiParagraf(baris, lebarHal) {
    const kanan = Math.max(0, ...baris.map((b) => b.kanan));
    const kiri = Math.min(lebarHal, ...baris.map((b) => b.x));
    const hasil = [];
    let lalu = null;
    for (const b of baris) {
        const tengah = Math.abs((b.x + b.kanan) / 2 - lebarHal / 2) < 6 && b.x > kiri + 20;
        const sambung = lalu && !tengah && !lalu.tengah && b.y - lalu.y < lalu.besar * 2.4 && Math.abs(b.besar - lalu.besar) < 1
            && lalu.kanan > kanan - lebarHal * 0.09 && b.x <= lalu.x + 4 && !b.run.some((r, i) => i && r.sel) && !/^\s*([•\-–▪]|\d+[.)]|[a-z][.)])\s/.test(teksBaris(b));
        if (sambung) {
            const akhir = hasil.at(-1).run;
            akhir.push(...b.run.map((r, i) => (i ? r : { ...r, sel: false, t: ' ' + r.t })));
        } else hasil.push({ tengah, run: [...b.run], jarak: lalu ? b.y - lalu.y - lalu.besar * 1.3 : 0, masuk: tengah ? 0 : b.x - kiri });
        lalu = { ...b, tengah };
    }
    return hasil;
}

export async function gambarKePdf(files, buka, simpan) {
    const pdf = await PDFDocument.create();
    for (const f of files) {
        const c = await buka(f);
        const jpg = await simpan(c, 'image/jpeg', 0.9);
        const img = await pdf.embedJpg(await jpg.arrayBuffer());
        // A4 mengikuti arah gambar, sisi 24 pt
        const [lw, lh] = c.width > c.height ? [841.89, 595.28] : [595.28, 841.89];
        const k = Math.min((lw - 48) / c.width, (lh - 48) / c.height, 1);
        pdf.addPage([lw, lh]).drawImage(img, { x: (lw - c.width * k) / 2, y: (lh - c.height * k) / 2, width: c.width * k, height: c.height * k });
    }
    return new Blob([await pdf.save()], { type: 'application/pdf' });
}
