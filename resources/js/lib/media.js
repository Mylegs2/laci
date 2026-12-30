import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import { ekstensi, namaDasar } from './util.js';

let mesin;
let catatan = [];
let saatMaju = () => {};

async function siap(lapor) {
    if (mesin) return mesin;
    lapor('Menyiapkan mesin video (sekali saja, sekitar 32 MB)');
    const f = new FFmpeg();
    f.on('log', ({ message }) => catatan.push(message));
    f.on('progress', ({ progress }) => saatMaju(progress));
    await f.load({ coreURL, wasmURL });
    return (mesin = f);
}

const X264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
const AAC = ['-c:a', 'aac'];
const SUARA = {
    mp3: ['-c:a', 'libmp3lame'], m4a: AAC, aac: AAC, ogg: ['-c:a', 'libvorbis'], opus: ['-c:a', 'libopus', '-ar', '48000'], wma: ['-c:a', 'wmav2'], ac3: ['-c:a', 'ac3'],
    wav: ['-c:a', 'pcm_s16le'], flac: ['-c:a', 'flac'], aiff: ['-c:a', 'pcm_s16be'],
    m4r: [...AAC, '-t', '30', '-f', 'ipod'], // iPhone menolak nada dering di atas 30 detik
};
const UTUH = ['wav', 'flac', 'aiff'];
const VIDEO = {
    webm: ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1200k', '-c:a', 'libvorbis'],
    avi: ['-c:v', 'mpeg4', '-q:v', '5', '-c:a', 'libmp3lame'],
    wmv: ['-c:v', 'wmv2', '-b:v', '2500k', '-c:a', 'wmav2'],
    mpg: ['-c:v', 'mpeg2video', '-q:v', '5', '-r', '25', '-c:a', 'mp2'],
    ogv: ['-c:v', 'libtheora', '-q:v', '7', '-c:a', 'libvorbis'],
};
const TIPE = { mp4: 'video/mp4', webm: 'video/webm', gif: 'image/gif', webp: 'image/webp', mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav' };

/** Beberapa resep, dicoba berurutan sampai ada yang berhasil. */
function resep(ke, opsi, info) {
    if (SUARA[ke]) return [['-vn', ...SUARA[ke], ...(UTUH.includes(ke) ? [] : ['-b:a', `${opsi.bitrate || 192}k`])]];
    const potong = ['-ss', String(+opsi.mulai || 0), '-t', String(Math.min(30, +opsi.lama || 5)), '-an'];
    if (ke === 'gif') return [[...potong, '-filter_complex', `fps=12,scale=${opsi.lebar || 480}:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse`, '-loop', '0']];
    if (ke === 'webp') return [[...potong, '-vf', `fps=12,scale=${opsi.lebar || 480}:-2`, '-c:v', 'libwebp_anim', '-q:v', '70', '-loop', '0']];
    const [, j, m, d] = info.match(/Duration: (\d+):(\d+):([\d.]+)/) ?? [0, 0, 0, 3600];
    const durasi = j * 3600 + m * 60 + +d;
    if (!/Video:/.test(info)) return [['-f', 'lavfi', '-i', 'color=c=0x014fd6:s=1280x720:r=5', '-shortest', '-map', '1:v', '-map', '0:a', '-t', String(durasi), ...X264, ...AAC, '-b:a', '192k']];
    const t = opsi.tinggi;
    const kecil = ['-vf', t ? `scale=-2:'min(${t},trunc(ih/2)*2)'` : 'scale=trunc(iw/2)*2:trunc(ih/2)*2'];
    if (VIDEO[ke]) return [[...kecil, ...VIDEO[ke]]];
    const ulang = [...kecil, ...X264, '-crf', t ? '28' : '24', ...AAC, '-b:a', '128k'];
    // Video H.264 cukup dipindah wadahnya: hitungan detik dan tanpa turun mutu
    return /Video: h264.*yuv420p/.test(info) && !t ? [['-c:v', 'copy', ...AAC, '-movflags', '+faststart'], ulang] : [ulang];
}

/** Pembuka darurat untuk gambar yang tidak dikenal browser (PSD, TIFF, TGA, ...), dan penulis format langka. */
export async function gambarLewatMesin(blob, dari, ke, lapor = () => {}) {
    const f = await siap(lapor);
    try {
        await f.writeFile(`g.${dari}`, new Uint8Array(await blob.arrayBuffer()));
        if ((await f.exec(['-y', '-i', `g.${dari}`, '-frames:v', '1', ...(ke === 'gif' ? ['-filter_complex', 'split[a][b];[a]palettegen[p];[b][p]paletteuse'] : ['-update', '1']), `h.${ke}`])) !== 0) throw new Error('Gambar ini tidak bisa dibuka. Filenya mungkin rusak.');
        return new Blob([await f.readFile(`h.${ke}`)], { type: `image/${ke}` });
    } finally {
        await f.deleteFile(`g.${dari}`).catch(() => {});
        await f.deleteFile(`h.${ke}`).catch(() => {});
    }
}

export async function subtitle(file, ke, opsi, lapor) {
    const n = namaDasar(file.name);
    const f = await siap(lapor);
    const masuk = `sub.${ekstensi(file.name)}`;
    const jenis = ke === 'txt' ? 'srt' : ke;
    try {
        await f.writeFile(masuk, new TextEncoder().encode(await file.text()));
        if ((await f.exec(['-y', '-i', masuk, `k.${jenis}`])) !== 0) throw new Error('Subtitle ini tidak bisa dibaca.');
        let s = new TextDecoder().decode(await f.readFile(`k.${jenis}`));
        if (ke === 'txt') s = s.split(/\r?\n/).filter((b) => b.trim() && !/^\d+$|-->/.test(b.trim())).join('\n').replace(/<[^>]+>|\{\\[^}]*\}/g, '');
        return [{ nama: `${n}.${ke}`, blob: new Blob([s], { type: 'text/plain;charset=utf-8' }) }];
    } finally {
        await f.deleteFile(masuk).catch(() => {});
        await f.deleteFile(`k.${jenis}`).catch(() => {});
    }
}

export async function media(file, ke, opsi, lapor) {
    if (file.size > 1.5 * 1024 ** 3) throw new Error('File di atas 1,5 GB terlalu besar untuk diolah di browser.');
    const f = await siap(lapor);
    const masuk = `masuk.${ekstensi(file.name) || 'bin'}`;
    const keluar = `keluar.${ke}`;
    try {
        lapor('Membaca file');
        await f.writeFile(masuk, new Uint8Array(await file.arrayBuffer()));
        catatan = [];
        await f.exec(['-hide_banner', '-i', masuk]);
        const info = catatan.join('\n');
        if (SUARA[ke] && !/Audio:/.test(info)) throw new Error('Tidak ada suara di file ini.');
        if (!SUARA[ke] && !/Video:/.test(info) && !(ke === 'mp4' && /Audio:/.test(info))) throw new Error('Tidak ada gambar video di file ini.');
        saatMaju = (p) => lapor(p > 0 && p <= 1 ? `Mengubah, ${Math.round(p * 100)}%` : 'Mengubah');
        if (ke === 'jpg' || ke === 'png') {
            lapor('Mengambil gambar');
            // Selalu lewat PNG: penulis JPG di ffmpeg.wasm membuat tab browser mati
            const { bukaGambar, tulisGambar } = await import('./gambar.js');
            const foto = [];
            await f.exec(['-y', '-i', masuk, '-vf', `fps=1/${+opsi.jeda || 1}`, '-frames:v', '200', 'foto%03d.png']);
            const ada = (await f.listDir('/')).filter((x) => /^foto\d+\./.test(x.name)).map((x) => x.name).sort();
            for (const [i, nf] of ada.entries()) {
                const png = new Blob([await f.readFile(nf)], { type: 'image/png' });
                foto.push({ nama: `${namaDasar(file.name)}-${i + 1}.${ke}`, blob: ke === 'png' ? png : await tulisGambar(await bukaGambar(png), ke) });
                await f.deleteFile(nf);
            }
            if (foto.length) return foto;
            throw new Error('Tidak ada gambar yang bisa diambil. Coba perkecil jedanya.');
        }
        for (const r of resep(ke, opsi, info)) {
            if ((await f.exec(['-y', '-i', masuk, ...r, keluar])) !== 0) continue;
            const isi = await f.readFile(keluar);
            if (isi.length) return [{ nama: `${namaDasar(file.name)}.${ke}`, blob: new Blob([isi], { type: TIPE[ke] ?? '' }) }];
        }
        throw new Error('File ini gagal diubah. Formatnya mungkin rusak atau tidak didukung.');
    } catch (e) {
        if (e instanceof Error && !/memory|abort|RuntimeError/i.test(e.message)) throw e;
        // Memori habis membuat mesin tidak bisa dipakai lagi, jadi mulai dari yang baru
        mesin.terminate();
        mesin = null;
        throw new Error('Memori browser tidak cukup untuk file ini. Coba potong videonya atau pakai komputer.');
    } finally {
        saatMaju = () => {};
        await mesin?.deleteFile(masuk).catch(() => {});
        await mesin?.deleteFile(keluar).catch(() => {});
    }
}

/** Kumpulan canvas jadi video atau GIF. Ukuran mengikuti gambar pertama, sisanya diberi bingkai. */
export async function gambarKeFilm(canvas, detik, ke, lapor) {
    const f = await siap(lapor);
    const k = Math.min(1, (ke === 'gif' ? 800 : 1920) / Math.max(canvas[0].width, canvas[0].height));
    const w = Math.max(2, Math.round((canvas[0].width * k) / 2) * 2);
    const h = Math.max(2, Math.round((canvas[0].height * k) / 2) * 2);
    const nama = canvas.map((_, i) => `s${String(i).padStart(4, '0')}.png`);
    const keluar = `film.${ke}`;
    try {
        for (const [i, c] of canvas.entries()) {
            const s = document.createElement('canvas');
            s.width = w;
            s.height = h;
            const x = s.getContext('2d');
            x.fillStyle = '#fff';
            x.fillRect(0, 0, w, h);
            const r = Math.min(w / c.width, h / c.height);
            x.drawImage(c, (w - c.width * r) / 2, (h - c.height * r) / 2, c.width * r, c.height * r);
            const b = await new Promise((ok) => s.toBlob(ok, 'image/png'));
            await f.writeFile(nama[i], new Uint8Array(await b.arrayBuffer()));
        }
        saatMaju = (p) => lapor(`Membuat ${ke.toUpperCase()}, ${Math.round(Math.min(1, Math.max(0, p)) * 100)}%`);
        const cara = ke === 'gif' ? ['-filter_complex', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', '-loop', '0'] : ['-vf', 'fps=10', ...X264, '-crf', '23'];
        if ((await f.exec(['-y', '-framerate', `1/${detik}`, '-i', 's%04d.png', ...cara, keluar])) !== 0) throw new Error(`${ke.toUpperCase()} gagal dibuat.`);
        return new Blob([await f.readFile(keluar)], { type: TIPE[ke] });
    } finally {
        saatMaju = () => {};
        for (const n of [...nama, keluar]) await f.deleteFile(n).catch(() => {});
    }
}