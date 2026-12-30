import { ekstensi } from './util.js';

export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** Buka gambar apa pun yang dikenal browser, plus HEIC, menjadi canvas. */
const LANGKA = ['tif', 'tiff', 'psd', 'tga', 'jp2', 'dds', 'qoi', 'pcx', 'ppm', 'pgm', 'pbm'];

export async function bukaGambar(file) {
    let sumber = file;
    if (LANGKA.includes(ekstensi(file.name ?? ''))) {
        const { gambarLewatMesin } = await import('./media.js');
        sumber = await gambarLewatMesin(file, ekstensi(file.name), 'png');
    }
    if (['heic', 'heif'].includes(ekstensi(file.name ?? '')) || /hei[cf]/.test(file.type)) {
        const { heicTo } = await import('heic-to');
        sumber = await heicTo({ blob: file, type: 'image/png' });
    } else if (ekstensi(file.name ?? '') === 'svg' && !file.type) {
        sumber = new Blob([file], { type: 'image/svg+xml' });
    }
    const url = URL.createObjectURL(sumber);
    try {
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => {
            throw new Error('Gambar tidak bisa dibuka. Filenya mungkin rusak atau formatnya belum didukung browser ini.');
        });
        const c = document.createElement('canvas');
        c.width = img.naturalWidth || 1024;
        c.height = img.naturalHeight || 1024;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return c;
    } finally {
        URL.revokeObjectURL(url);
    }
}

export function ukurUlang(c, lebar, tinggi, jagaRasio = true) {
    let w = lebar || c.width;
    let h = tinggi || c.height;
    if (jagaRasio) {
        const k = Math.min(w / c.width, h / c.height, 1);
        w = c.width * k;
        h = c.height * k;
    }
    const hasil = document.createElement('canvas');
    hasil.width = Math.max(1, Math.round(w));
    hasil.height = Math.max(1, Math.round(h));
    const x = hasil.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(c, 0, 0, hasil.width, hasil.height);
    return hasil;
}

export async function simpanGambar(c, mime, kualitas = 0.92) {
    if (mime === 'image/jpeg') {
        // JPG tidak mengenal transparan, tanpa alas putih bagian itu jadi hitam
        const alas = document.createElement('canvas');
        alas.width = c.width;
        alas.height = c.height;
        const x = alas.getContext('2d');
        x.fillStyle = '#fff';
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(c, 0, 0);
        c = alas;
    }
    const blob = await new Promise((r) => c.toBlob(r, mime, kualitas));
    if (!blob) throw new Error('Gambar terlalu besar untuk diolah browser ini.');
    if (blob.type !== mime) throw new Error('Browser ini belum bisa membuat WebP. Coba JPG, atau pakai Chrome, Edge, atau Firefox.');
    return blob;
}

/** ICO 256x256 dengan isi PNG: header 22 byte lalu data PNG. */
export async function simpanIco(c) {
    const k = document.createElement('canvas');
    k.width = k.height = 256;
    const s = Math.min(256 / c.width, 256 / c.height);
    k.getContext('2d').drawImage(c, (256 - c.width * s) / 2, (256 - c.height * s) / 2, c.width * s, c.height * s);
    const png = await simpanGambar(k, 'image/png');
    const h = new DataView(new ArrayBuffer(22));
    h.setUint16(2, 1, true);
    h.setUint16(4, 1, true);
    h.setUint16(10, 1, true);
    h.setUint16(12, 32, true);
    h.setUint32(14, png.size, true);
    h.setUint32(18, 22, true);
    return new Blob([h.buffer, png], { type: 'image/x-icon' });
}

/** Canvas ke format gambar mana pun. */
export async function tulisGambar(c, ke, lapor) {
    if (MIME[ke]) return simpanGambar(c, MIME[ke]);
    if (ke === 'ico') return simpanIco(c);
    if (ke === 'avif') {
        lapor('Membuat AVIF, agak lama');
        const { default: encode } = await import('@jsquash/avif/encode.js');
        return new Blob([await encode(c.getContext('2d').getImageData(0, 0, c.width, c.height), { quality: 60, speed: 8 })], { type: 'image/avif' });
    }
    if (ke === 'svg') {
        lapor('Menjiplak bentuk');
        const { default: Jiplak } = await import('imagetracerjs');
        const k = ukurUlang(c, 1000, 1000);
        const svg = Jiplak.imagedataToSVG(k.getContext('2d').getImageData(0, 0, k.width, k.height), { numberofcolors: 24, pathomit: 8, viewbox: true });
        return new Blob([svg], { type: 'image/svg+xml' });
    }
    const { gambarLewatMesin } = await import('./media.js');
    return gambarLewatMesin(await simpanGambar(c, 'image/png'), 'png', ke, lapor);
}