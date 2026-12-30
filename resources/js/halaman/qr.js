import QRCodeStyling from 'qr-code-styling';
import jsQR from 'jsqr';
import { $, unduh } from '../lib/util.js';
import { catatRiwayat } from '../lib/riwayat.js';

const akar = $('#studio-qr');
const form = $('form', akar);
const f = form.elements;
let logo;

const lolos = (s) => s.replace(/([\\;,:"])/g, '\\$1'); // aturan teks QR WiFi
function isiQr() {
    const jenis = f.jenis.value;
    if (jenis === 'url') return f.url.value.trim();
    if (jenis === 'teks') return f.teks.value;
    if (jenis === 'wifi') return f.ssid.value && `WIFI:T:${f.aman.value};S:${lolos(f.ssid.value)};${f.aman.value === 'nopass' ? '' : `P:${lolos(f.sandi.value)};`};`;
    if (jenis === 'wa') {
        const n = f.nomor.value.replace(/\D/g, '').replace(/^0/, '62');
        return n && `https://wa.me/${n}${f.pesan.value ? `?text=${encodeURIComponent(f.pesan.value)}` : ''}`;
    }
    return f.email.value && `mailto:${f.email.value}${f.subjek.value ? `?subject=${encodeURIComponent(f.subjek.value)}` : ''}`;
}

// Pustaka QR membaca satu huruf sebagai satu byte, jadi teks diubah ke byte UTF-8 dulu (é, emoji)
const utf8 = (s) => String.fromCharCode(...new TextEncoder().encode(s));
const rakit = (sisi, type = 'canvas') => new QRCodeStyling({
    type, width: sisi, height: sisi, data: utf8(isiQr()), margin: Math.round(sisi * 0.06), image: logo,
    qrOptions: { errorCorrectionLevel: f.ecl.value },
    dotsOptions: { color: f.depan.value, type: f.titik.value },
    backgroundOptions: { color: f.latar.value },
    cornersSquareOptions: { type: f.titik.value === 'square' ? 'square' : 'extra-rounded' },
    imageOptions: { margin: Math.round(sisi * 0.012), imageSize: 0.4, hideBackgroundDots: true },
});

let putaran = 0;
async function gambar() {
    const ini = ++putaran;
    const kabar = $('#keterbacaan');
    const tombol = akar.querySelectorAll('[data-unduh]');
    for (const d of akar.querySelectorAll('[data-jenis]')) d.hidden = d.dataset.jenis !== f.jenis.value;
    const data = isiQr();
    tombol.forEach((b) => (b.disabled = !data));
    if (!data) {
        $('#qr').replaceChildren();
        kabar.textContent = 'Isi dulu datanya, kodenya muncul di sini.';
        return;
    }
    try {
        const bmp = await createImageBitmap(await rakit(512).getRawData('png'));
        if (ini !== putaran) return;
        const c = document.createElement('canvas');
        c.width = c.height = 512;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(bmp, 0, 0);
        $('#qr').replaceChildren(c);
        // Benar-benar dipindai, bukan ditebak dari warnanya
        const baca = jsQR(x.getImageData(0, 0, 512, 512).data, 512, 512, { inversionAttempts: 'dontInvert' });
        const bagus = baca && new TextDecoder().decode(new Uint8Array(baca.binaryData)) === data;
        kabar.textContent = bagus ? 'Sudah dicoba pindai: terbaca.' : 'Sulit dipindai. Gelapkan warna kode, terangkan latarnya, atau kecilkan logonya.';
        kabar.classList.toggle('text-awas', !bagus);
    } catch (e) {
        console.error(e);
        if (ini !== putaran) return;
        tombol.forEach((b) => (b.disabled = true));
        kabar.textContent = 'Isinya terlalu panjang untuk satu kode QR. Pendekkan, atau turunkan ketahanan rusaknya.';
        kabar.classList.add('text-awas');
    }
}

let jeda;
form.addEventListener('input', () => { clearTimeout(jeda); jeda = setTimeout(gambar, 150); });
f.logo.onchange = () => {
    const file = f.logo.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
        logo = r.result;
        f.ecl.value = 'H'; // logo menutupi sebagian kode, jadi ketahanannya dinaikkan
        $('#hapus-logo').hidden = false;
        gambar();
    };
    r.readAsDataURL(file);
};
$('#hapus-logo').onclick = (e) => {
    logo = undefined;
    f.logo.value = '';
    e.target.hidden = true;
    gambar();
};
for (const b of akar.querySelectorAll('[data-unduh]')) {
    b.onclick = async () => {
        const t = b.dataset.unduh;
        const sisi = +$('#ukuran').value;
        unduh(await rakit(sisi, t === 'svg' ? 'svg' : 'canvas').getRawData(t), `${akar.dataset.nama}.${t === 'jpeg' ? 'jpg' : t}`);
        // Sandi WiFi ada di dalam isi QR, jadi yang dicatat hanya nama jaringannya
        catatRiwayat({ jenis: 'qr', aksi: `Mengunduh QR ${t === 'jpeg' ? 'JPG' : t.toUpperCase()}`, nama: f.jenis.value === 'wifi' ? `WiFi ${f.ssid.value}` : isiQr().slice(0, 120) });
    };
}
gambar();