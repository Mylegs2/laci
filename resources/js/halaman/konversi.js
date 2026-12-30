import D from '../konversi.json' with { type: 'json' };
import { pasangCari, namaFormat } from '../lib/cari.js';
import { pasangRiwayat, catatRiwayat } from '../lib/riwayat.js';
import { $, el, ukuran, lencana, ekstensi, namaDasar, unduh, unduhZip, pasangTaruh, pesan } from '../lib/util.js';

const dokumen = (jenis) => async (...a) => (await import('../lib/dokumen.js'))[jenis](...a);
const media = async (...a) => (await import('../lib/media.js')).media(...a);

/** Satu gambar ke satu format gambar. */
async function gambar(file, ke, opsi, lapor) {
    if (ke === 'mp4') return media(file, ke, opsi, lapor); // GIF bergerak
    const g = await import('../lib/gambar.js');
    return [{ nama: `${namaDasar(file.name)}.${ke}`, blob: await g.tulisGambar(await g.bukaGambar(file), ke, lapor) }];
}

/** Beberapa gambar jadi satu dokumen atau film. */
async function gabungGambar(files, ke, opsi, lapor) {
    const g = await import('../lib/gambar.js');
    if (ke === 'pdf') return (await import('../lib/pdf.js')).gambarKePdf(files, g.bukaGambar, g.simpanGambar);
    const canvas = [];
    for (const [i, f] of files.entries()) {
        lapor(`Membuka gambar ${i + 1} dari ${files.length}`);
        canvas.push(g.ukurUlang(await g.bukaGambar(f), 2000, 2000));
    }
    if (ke === 'pptx') return (await import('../lib/dokumen.js')).canvasKePptx(canvas);
    if (ke === 'docx') return (await (await import('../lib/hub.js')).tulis(canvas.map((c) => `<img src="${c.toDataURL('image/png')}">`).join(''), 'docx', 'gambar', lapor))[0].blob;
    return (await import('../lib/media.js')).gambarKeFilm(canvas, +opsi.detik || 2, ke, lapor);
}

const KERJA = {
    docx: dokumen('docx'), pdf: dokumen('pdf'), sheet: dokumen('sheet'), pptx: dokumen('pptx'), teks: dokumen('teksBiasa'), gambar, video: media, audio: media,
    subtitle: async (...a) => (await import('../lib/media.js')).subtitle(...a),
    arsip: async (...a) => (await import('../lib/arsip.js')).arsip(...a),
};
// Format tujuan yang bisa menampung banyak file sekaligus
const GABUNG = { gambar: ['pdf', 'docx', 'pptx', 'gif', 'mp4'], lain: D.jenis.lain.ke.Arsip };
const gabung = async (jenis, ...a) => (jenis === 'lain' ? (await import('../lib/arsip.js')).bungkus(...a) : gabungGambar(...a));

const pilih = (name, label, isi) => el('label', {}, label, el('select', { name, class: 'isian' }, ...isi.map(([v, t]) => el('option', { value: v }, t))));
const angka = (name, label, value, min, max) => el('label', {}, label, el('input', { name, type: 'number', value, min, max, step: 'any', class: 'isian' }));

/** Pilihan tambahan, hanya muncul untuk konversi yang memang butuh. */
function opsiUntuk(jenis, ke) {
    const grup = (j, g) => D.jenis[j].ke[g].includes(ke);
    const o = [];
    if (jenis === 'gambar' && GABUNG.gambar.includes(ke)) {
        if (['gif', 'mp4'].includes(ke)) o.push(angka('detik', 'Lama tiap gambar (detik)', 2, 0.1, 60));
        o.push(el('label', { class: 'flex items-center gap-2 sm:col-span-3' }, el('input', { type: 'checkbox', name: 'satukan', checked: true, class: 'size-5 accent-biru' }), `Satukan semua gambar jadi satu ${namaFormat(ke)}`));
    }
    if (jenis === 'pdf' && ['jpg', 'png', 'webp'].includes(ke)) o.push(pilih('dpi', 'Ketajaman', [['150', 'Biasa (150 dpi)'], ['96', 'Ringan (96 dpi)'], ['300', 'Cetak (300 dpi)']]));
    if (jenis === 'sheet' && ke === 'csv') o.push(pilih('pemisah', 'Pemisah kolom', [[',', 'Koma (umum)'], [';', 'Titik koma (Excel Indonesia)']]));
    if (jenis === 'pptx' && ['mp4', 'gif'].includes(ke)) o.push(angka('detik', 'Lama tiap slide (detik)', 5, 1, 120));
    if (jenis === 'video') {
        if (grup('video', 'Video')) o.push(pilih('tinggi', 'Ukuran video', [['', 'Seperti aslinya'], ['1080', 'Maks. 1080p'], ['720', 'Maks. 720p'], ['480', 'Maks. 480p, untuk WhatsApp'], ['360', 'Maks. 360p, paling ringan']]));
        if (['gif', 'webp'].includes(ke)) o.push(angka('mulai', 'Mulai dari detik', 0, 0, 36000), angka('lama', 'Lama (detik, maks. 30)', 5, 1, 30), pilih('lebar', 'Lebar', [['480', '480 px'], ['320', '320 px'], ['640', '640 px']]));
        if (['jpg', 'png'].includes(ke)) o.push(angka('jeda', 'Ambil satu gambar tiap (detik)', 1, 0.1, 3600));
    }
    if (['video', 'audio'].includes(jenis) && grup('video', 'Suara saja') && !['wav', 'flac', 'aiff'].includes(ke)) o.push(pilih('bitrate', 'Mutu suara', [['192', 'Bagus (192 kbps)'], ['320', 'Terbaik (320 kbps)'], ['128', 'Standar (128 kbps)'], ['64', 'Hemat, untuk rekaman bicara (64 kbps)']]));
    if (jenis === 'arsip') o.push(el('label', {}, 'Kata sandi arsip (kalau ada)', el('input', { name: 'sandi', type: 'password', autocomplete: 'off', class: 'isian' })));
    return o;
}

/** Batas yang perlu diketahui sebelum menekan tombol. Kunci: asal>tujuan, atau >tujuan untuk semua asal. */
const CATATAN = {
    'pdf>docx': 'Teks, ukuran huruf, cetak tebal, dan tabel sederhana ikut terbawa. Gambar di sela teks dan tata letak rumit tidak, jadi rapikan lagi di Word.',
    'pdf>xlsx': 'Kolom ditebak dari posisi teks. Periksa lagi sebelum dipakai menghitung.',
    'pdf>csv': 'Kolom ditebak dari posisi teks. Periksa lagi sebelum dipakai menghitung.',
    'pdf>pptx': 'Tiap halaman jadi satu slide berupa gambar, jadi teksnya tidak bisa diedit.',
    'docx>pdf': 'Kalau font dokumenmu tidak terpasang di perangkat ini, browser memakai font terdekat dan pergantian halaman bisa bergeser sedikit.',
    'pptx>pdf': 'Animasi dan transisi tidak ikut. Bentuk yang sangat khusus bisa sedikit berbeda.',
    'pptx>mp4': 'Tiap slide jadi gambar diam tanpa suara dan animasi.',
    'sheet>pdf': 'Isi dan sel gabungan terbawa. Warna sel dan grafik belum.',
    'video>mp4': 'Video yang perlu dikodekan ulang bisa makan waktu beberapa kali durasinya. Biarkan tab ini terbuka.',
    'audio>mp4': 'Suaranya diberi latar polos supaya bisa diunggah ke situs video.',
    'gambar>ico': 'Hasilnya ikon 256 x 256 piksel.',
    'gambar>svg': 'Gambar dijiplak jadi bentuk berwarna. Bagus untuk logo dan ikon, kurang cocok untuk foto.',
    'gambar>docx': 'Gambar ditempel ke dokumen. Tulisan di dalam foto tidak berubah jadi teks.',
    'gambar>gif': 'Gambar bergerak hanya kalau filenya lebih dari satu.',
    'arsip>pdf': 'Untuk komik CBR/CBZ atau kumpulan foto: semua gambar di dalamnya disusun jadi satu PDF.',
    'lain>': 'Semua file di daftar ini dikemas jadi satu arsip.',
    '>m4r': 'Nada dering iPhone dibatasi 30 detik pertama.',
    'video>jpg': 'Paling banyak 200 gambar.',
    'video>png': 'Paling banyak 200 gambar.',
    'docx>': 'Isi, judul, daftar, tabel, dan gambar terbawa. Header, footer, dan hiasan halaman tidak.',
    'pdf>': 'Diambil dari teks PDF. Gambar dan tata letak rumit tidak ikut.',
    'video>': 'Pengodean ulang bisa makan waktu beberapa kali durasi videonya. Biarkan tab ini terbuka.',
};
const catatanUntuk = (j, ke) => CATATAN[`${j}>${ke}`] ?? CATATAN[`>${ke}`] ?? (D.jenis[j].ke['Suara saja']?.includes(ke) || ['jpg', 'png', 'webp', 'gif'].includes(ke) ? '' : CATATAN[`${j}>`] ?? '');

pasangRiwayat();

const kelompok = new Map();
let mau = null; // {jenis, ke, ext} hasil pencarian atau tautan

function buatKelompok(jenis) {
    const J = D.jenis[jenis];
    const k = { files: [], sibuk: false };
    const judul = el('h2');
    const daftar = el('ul', { class: 'mt-4 space-y-3' });
    const opsi = el('div', { class: 'grid sm:grid-cols-3 gap-3' });
    const catatan = el('p', { class: 'bantuan' });
    const tombol = el('button', { class: 'tombol' });
    const semua = el('button', { type: 'button', class: 'tombol-garis', hidden: true }, 'Unduh semua (ZIP)');
    const awal = mau?.jenis === jenis ? mau.ke : Object.values(J.ke)[0][0];
    const form = el('form', { class: 'mt-5 border-t border-garis pt-5 space-y-4' },
        el('fieldset', { class: 'space-y-3' }, el('legend', { class: 'nama-isian' }, 'Ubah menjadi'),
            ...Object.entries(J.ke).map(([grup, isi]) => el('div', { class: 'sm:flex gap-3' }, el('p', { class: 'bantuan w-32 shrink-0 sm:pt-1.5 max-sm:mb-1' }, grup), el('div', { class: 'flex flex-wrap gap-2' },
                ...isi.map((v) => el('label', { class: 'cip' }, el('input', { type: 'radio', name: 'ke', value: v, checked: v === awal }), namaFormat(v))))))),
        opsi, catatan, el('div', { class: 'flex flex-wrap gap-2' }, tombol, semua));
    const kartu = el('section', { class: 'lembar' }, judul, daftar, form);

    const segarkan = () => {
        const ke = form.elements.ke.value;
        judul.textContent = `${J.nama}, ${k.files.length} file`;
        tombol.textContent = k.sibuk ? 'Sedang diubah' : jenis === 'lain' ? `Kemas ${k.files.length} file jadi ${namaFormat(ke)}` : `Ubah ${k.files.length} file ke ${namaFormat(ke)}`;
        tombol.disabled = k.sibuk;
        semua.hidden = k.sibuk || k.files.flatMap((f) => f.hasil ?? []).length < 2;
        catatan.textContent = catatanUntuk(jenis, ke);
    };
    const gantiTujuan = () => {
        opsi.replaceChildren(...opsiUntuk(jenis, form.elements.ke.value));
        segarkan();
    };
    for (const r of form.querySelectorAll('[name=ke]')) r.onchange = gantiTujuan;
    k.pilih = (ke) => {
        if (k.sibuk) return;
        form.elements.ke.value = ke;
        gantiTujuan();
    };

    k.tambah = (file) => {
        const f = { file, status: el('span', { class: 'status', 'aria-live': 'polite' }), aksi: el('span', { class: 'flex flex-wrap gap-2' }) };
        f.baris = el('li', { class: 'baris-file' }, lencana(jenis, ekstensi(file.name)),
            el('span', { class: 'min-w-0 break-all grow' }, file.name, ' ', el('span', { class: 'bantuan' }, ukuran(file.size))), f.status, f.aksi,
            el('button', { type: 'button', class: 'tombol-kecil', 'aria-label': `Keluarkan ${file.name}`, onclick: () => {
                if (k.sibuk) return;
                k.files.splice(k.files.indexOf(f), 1);
                f.baris.remove();
                if (!k.files.length) { kartu.remove(); kelompok.delete(jenis); } else segarkan();
            } }, 'Keluarkan'));
        k.files.push(f);
        daftar.append(f.baris);
        segarkan();
    };

    const tampil = (f, hasil) => {
        f.hasil = hasil;
        f.status.dataset.tahap = 'jadi';
        catatRiwayat({ jenis, aksi: `${jenis === 'lain' ? 'Mengemas' : 'Mengubah'} ke ${namaFormat(form.elements.ke.value)}`, nama: f.file.name });
        f.status.textContent = `Jadi, ${ukuran(hasil.reduce((a, h) => a + h.blob.size, 0))}${hasil.catatan ? `. ${hasil.catatan}` : ''}`;
        f.aksi.replaceChildren(el('button', { type: 'button', class: 'tombol', onclick: () => hasil.length === 1 ? unduh(hasil[0].blob, hasil[0].nama) : unduhZip(hasil, `${namaDasar(f.file.name)}.zip`) }, hasil.length > 1 ? `Unduh ${hasil.length} file` : 'Unduh'));
    };
    const gagal = (f, e) => {
        console.error(e);
        f.status.textContent = e instanceof Error && e.message ? e.message : 'Gagal diubah. Coba file lain.';
        f.status.dataset.tahap = 'gagal';
    };

    form.onsubmit = async (e) => {
        e.preventDefault();
        const { ke, ...o } = Object.fromEntries(new FormData(form));
        k.sibuk = true;
        for (const f of k.files) {
            f.hasil = null;
            f.aksi.replaceChildren();
            f.status.dataset.tahap = 'kerja';
            f.status.textContent = 'Menunggu';
        }
        segarkan();
        const antre = [...k.files];
        // GIF bergerak ke MP4 harus lewat mesin video, kalau digabung gerakannya hilang
        const gifBergerak = jenis === 'gambar' && ke === 'mp4' && antre.length === 1 && ekstensi(antre[0].file.name) === 'gif';
        if (GABUNG[jenis]?.includes(ke) && !gifBergerak) {
            const kumpulan = o.satukan || jenis === 'lain' ? [antre] : antre.map((f) => [f]);
            for (const grup of kumpulan) {
                const lapor = (t) => grup.forEach((f) => (f.status.textContent = t));
                try {
                    lapor('Menyusun');
                    const blob = await gabung(jenis, grup.map((f) => f.file), ke, o, lapor);
                    grup.slice(1).forEach((f) => { f.status.textContent = 'Masuk ke file gabungan'; f.status.dataset.tahap = 'jadi'; });
                    tampil(grup[0], [{ nama: `${namaDasar(grup[0].file.name)}${grup.length > 1 ? '-gabungan' : ''}.${ke}`, blob }]);
                } catch (x) { grup.forEach((f) => gagal(f, x)); }
            }
        } else {
            // Satu per satu supaya memori tidak menumpuk
            for (const f of antre) {
                f.status.textContent = 'Memproses';
                try { tampil(f, await KERJA[jenis](f.file, ke, o, (t) => (f.status.textContent = t))); } catch (x) { gagal(f, x); }
            }
        }
        k.sibuk = false;
        segarkan();
    };
    semua.onclick = () => unduhZip(k.files.flatMap((f) => f.hasil ?? []), 'hasil-konversi.zip');

    gantiTujuan();
    $('#kelompok').append(kartu);
    return k;
}

pasangTaruh((files) => {
    const tunda = [];
    for (const file of files) {
        const e = ekstensi(file.name);
        // "Kemas file apa saja" menerima semuanya, termasuk yang punya kelompok sendiri
        const jenis = mau?.jenis === 'lain' ? 'lain' : Object.keys(D.jenis).find((j) => D.jenis[j].ext.includes(e)) ?? 'lain';
        if (!kelompok.has(jenis)) kelompok.set(jenis, buatKelompok(jenis));
        if (kelompok.get(jenis).sibuk) tunda.push(file.name);
        else kelompok.get(jenis).tambah(file);
    }
    const lama = files.some((f) => /\.(doc|ppt)$/i.test(f.name)) ? 'File .doc dan .ppt lama hanya bisa dikemas jadi arsip. Untuk mengubah formatnya, simpan ulang dulu sebagai .docx atau .pptx.' : '';
    pesan([tunda.length ? `Tunggu proses yang berjalan, lalu masukkan lagi: ${tunda.join(', ')}.` : '', lama].filter(Boolean).join(' '));
});

function terapkan(p) {
    mau = p;
    const J = p && D.jenis[p.jenis];
    $('#judul-konversi').textContent = !p ? 'Ubah format file' : p.jenis === 'lain' ? `Kemas file jadi ${namaFormat(p.ke)}` : `Ubah ${p.ext?.toUpperCase() || J.nama} ke ${namaFormat(p.ke)}`;
    $('#lepas-pilihan').hidden = !p;
    $('[data-taruh] input').accept = J?.ext.length ? J.ext.map((e) => `.${e}`).join() : '';
    $('[data-taruh] .bantuan').textContent = J?.ext.length ? `Menerima ${J.ext.map((e) => e.toUpperCase()).join(', ')}` : BANTUAN;
    if (p) kelompok.get(p.jenis)?.pilih(p.ke);
}
const BANTUAN = $('[data-taruh] .bantuan').textContent;
pasangCari((p) => {
    terapkan(p);
    history.replaceState(null, '', `?${new URLSearchParams({ dari: p.jenis, ke: p.ke, ext: p.ext })}`);
    $('[data-taruh]').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('[data-taruh] input').focus({ preventScroll: true });
});
$('#lepas-pilihan').onclick = () => {
    terapkan(null);
    history.replaceState(null, '', location.pathname);
};
const q = new URLSearchParams(location.search);
const J0 = D.jenis[q.get('dari')];
if (J0 && Object.values(J0.ke).flat().includes(q.get('ke'))) terapkan({ jenis: q.get('dari'), ke: q.get('ke'), ext: J0.ext.includes(q.get('ext')) ? q.get('ext') : null });

window.addEventListener('beforeunload', (e) => { if ([...kelompok.values()].some((k) => k.sibuk)) e.preventDefault(); });