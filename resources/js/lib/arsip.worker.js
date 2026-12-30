import SevenZip from '7z-wasm';
import wasmURL from '7z-wasm/7zz.wasm?url';

// tar.gz, tar.bz2, tar.xz dibuat dua tahap: kumpulkan jadi tar, lalu padatkan
const PADAT = { 'tar.gz': '-tgzip', 'tar.bz2': '-tbzip2', 'tar.xz': '-txz' };

/** files: satu arsip untuk dibongkar, atau (bungkus = true) file apa saja untuk dikemas. ke = 'gambar' mengembalikan isi gambarnya. */
self.onmessage = async ({ data: { files, bungkus, ke, sandi } }) => {
    const log = [];
    let kode = 0;
    try {
        const m = await SevenZip({ locateFile: () => wasmURL, print: (s) => log.push(s), printErr: (s) => log.push(s), quit: (k) => { kode = k; } });
        const jalan = (...args) => {
            kode = 0;
            return m.callMain(args) || kode;
        };
        const buka = (isi, n, tujuan) => {
            m.FS.mkdir(tujuan);
            m.FS.writeFile(`/${n}`, isi);
            const r = jalan('x', `/${n}`, `-o${tujuan}`, '-y', `-p${sandi}`);
            m.FS.unlink(`/${n}`);
            if (r > 1) throw new Error(/password/i.test(log.join(' ')) ? (sandi ? 'Kata sandi arsip belum tepat.' : 'Arsip ini dikunci. Isi kata sandinya di pilihan, lalu ulangi.') : 'Arsip tidak bisa dibuka. Filenya mungkin rusak atau terpotong.');
        };
        let akar = '/a';
        if (bungkus) {
            m.FS.mkdir(akar);
            for (const f of files) m.FS.writeFile(`${akar}/${f.name}`, new Uint8Array(await f.arrayBuffer()));
        } else {
            buka(new Uint8Array(await files[0].arrayBuffer()), files[0].name, akar);
            // .tar.gz dan .tgz: lapis pertama cuma berisi satu .tar
            const isi = m.FS.readdir(akar).filter((n) => n !== '.' && n !== '..');
            if (isi.length === 1 && /\.tar$/i.test(isi[0]) && !/\.tar$/i.test(files[0].name)) {
                buka(m.FS.readFile(`${akar}/${isi[0]}`), 'dalam.tar', '/b');
                akar = '/b';
            }
        }
        if (ke === 'gambar') {
            const gambar = [];
            const jelajah = (d) => {
                for (const n of m.FS.readdir(d)) {
                    if (n === '.' || n === '..' || n === '__MACOSX') continue;
                    const j = `${d}/${n}`;
                    if (m.FS.isDir(m.FS.stat(j).mode)) jelajah(j);
                    else if (/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(n)) gambar.push({ jalur: j, file: new File([m.FS.readFile(j)], n) });
                }
            };
            jelajah(akar);
            gambar.sort((a, b) => a.jalur.localeCompare(b.jalur, undefined, { numeric: true }));
            self.postMessage({ gambar: gambar.map((g) => g.file) });
            return;
        }
        m.FS.chdir(akar);
        const dasar = PADAT[ke] ? 'tar' : ke;
        let r = jalan('a', `-t${dasar}`, ...(ke === 'zip' ? ['-mcu=on'] : []), `/keluar.${dasar}`, '*');
        if (r <= 1 && PADAT[ke]) r = jalan('a', PADAT[ke], '/keluar', '/keluar.tar');
        if (r > 1) throw new Error('Arsip baru gagal dibuat.');
        const hasil = m.FS.readFile(PADAT[ke] ? (m.FS.analyzePath('/keluar').exists ? '/keluar' : `/keluar.${ke.slice(4)}`) : `/keluar.${ke}`);
        self.postMessage({ hasil }, [hasil.buffer]);
    } catch (e) {
        self.postMessage({ galat: e instanceof Error && !/Aborted|memory/i.test(e.message) ? e.message : 'Memori browser tidak cukup untuk arsip ini.' });
    }
};