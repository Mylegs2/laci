import Pekerja from './arsip.worker.js?worker';
import { namaDasar } from './util.js';

/** Satu pekerja per arsip, lalu dimatikan supaya memorinya kembali. */
function suruh(pesan) {
    return new Promise((ok, gagal) => {
        const p = new Pekerja();
        const selesai = (f, v) => { p.terminate(); f(v); };
        p.onmessage = ({ data }) => (data.galat ? selesai(gagal, new Error(data.galat)) : selesai(ok, data));
        p.onerror = () => selesai(gagal, new Error('Mesin arsip gagal dijalankan di browser ini.'));
        p.postMessage({ sandi: '', ...pesan });
    });
}

export async function arsip(file, ke, opsi, lapor) {
    lapor('Membongkar dan mengemas ulang');
    const nama = `${namaDasar(file.name)}.${ke}`;
    if (ke === 'pdf') {
        const { gambar } = await suruh({ files: [file], ke: 'gambar', sandi: opsi.sandi });
        if (!gambar.length) throw new Error('Tidak ada gambar di dalam arsip ini untuk dijadikan PDF.');
        lapor(`Menyusun ${gambar.length} gambar`);
        const [g, p] = await Promise.all([import('./gambar.js'), import('./pdf.js')]);
        return [{ nama, blob: await p.gambarKePdf(gambar, g.bukaGambar, g.simpanGambar) }];
    }
    return [{ nama, blob: new Blob([(await suruh({ files: [file], ke, sandi: opsi.sandi })).hasil]) }];
}

export async function bungkus(files, ke) {
    // Nama kembar diberi nomor supaya tidak saling menimpa di dalam arsip
    const pakai = new Map();
    const unik = files.map((f) => {
        const n = pakai.get(f.name) ?? 0;
        pakai.set(f.name, n + 1);
        return n ? new File([f], f.name.replace(/(\.[^.]+)?$/, ` (${n + 1})$1`)) : f;
    });
    return new Blob([(await suruh({ files: unik, bungkus: true, ke })).hasil]);
}