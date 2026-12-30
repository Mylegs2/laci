import { $ } from '../lib/util.js';
import { catatRiwayat } from '../lib/riwayat.js';

const csrf = $('meta[name=csrf-token]').content;
const baris = [...document.querySelectorAll('#daftar > li')];
const dForm = $('#form-tautan');
const form = $('form', dForm);
const saring = new Map(); // folder, pin, sehat: satu nilai; tag: boleh banyak
const tagPilihan = new Set();

function terapkan() {
    const kata = $('#cari').value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const b of baris) {
        const tag = JSON.parse(b.dataset.tag);
        b.hidden = !(kata.every((k) => b.dataset.cari.includes(k)) && [...saring].every(([k, v]) => b.dataset[k] === v) && [...tagPilihan].every((t) => tag.includes(t)));
        if (!b.hidden) n++;
    }
    $('#jumlah').textContent = n;
    $('#kosong').hidden = n > 0;
    $('#lepas').hidden = !kata.length && !saring.size && !tagPilihan.size;
}

if (baris.length) {
    $('#cari').oninput = terapkan;
    for (const c of document.querySelectorAll('[data-saring]')) {
        c.onclick = () => {
            const { saring: jenis, nilai } = c.dataset;
            const nyala = c.getAttribute('aria-pressed') !== 'true';
            if (jenis === 'tag') nyala ? tagPilihan.add(nilai) : tagPilihan.delete(nilai);
            else {
                document.querySelectorAll(`[data-saring=${jenis}]`).forEach((x) => x.setAttribute('aria-pressed', 'false'));
                nyala ? saring.set(jenis, nilai) : saring.delete(jenis);
            }
            c.setAttribute('aria-pressed', nyala);
            terapkan();
        };
    }
    $('#lepas').onclick = () => {
        $('#cari').value = '';
        saring.clear();
        tagPilihan.clear();
        document.querySelectorAll('[data-saring]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
        terapkan();
    };
    $('#cek-semua').onclick = async (e) => {
        e.target.disabled = true;
        const jumlah = { aktif: 0, rusak: 0, terbatas: 0 };
        let putus = '';
        for (const [i, b] of baris.entries()) {
            $('#kemajuan').textContent = `Memeriksa ${i + 1} dari ${baris.length}`;
            const r = await fetch(`/tautan/${b.dataset.id}/cek`, { method: 'POST', headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' } }).catch(() => null);
            if (!r?.ok) { putus = r?.status === 503 ? 'Server sedang tidak terhubung ke internet. ' : 'Pengecekan terhenti, coba lagi sebentar lagi. '; break; }
            const { health } = await r.json();
            jumlah[health]++;
            b.dataset.sehat = health;
            $('.sehat', b).textContent = health === 'rusak' ? 'Rusak' : '';
        }
        $('#kemajuan').textContent = `${putus || 'Selesai. '}${jumlah.aktif} aktif, ${jumlah.rusak} rusak, ${jumlah.terbatas} tidak bisa dipastikan karena situsnya menolak pengecekan.`;
        if (!putus) catatRiwayat({ jenis: 'tautan', aksi: 'Mengecek tautan rusak', nama: `${baris.length} tautan`, ket: `${jumlah.rusak} rusak` });
        e.target.disabled = false;
        terapkan();
    };
}

function isiForm(data, aksi, metode, judul) {
    form.reset();
    for (const n of ['url', 'title', 'note', 'description', 'image', 'folder', 'tags']) form.elements[n].value = data[n] ?? '';
    form.elements.pinned.checked = !!data.pinned;
    form.action = aksi;
    form.elements._method.value = metode;
    $('#judul-form').textContent = judul;
}
$('[data-buka=form-tautan]').addEventListener('click', () => isiForm({}, form.dataset.baru, 'post', 'Simpan tautan baru'));

$('#daftar')?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ubah], [data-intip]');
    if (!t) return;
    const b = t.closest('li');
    const d = JSON.parse(b.dataset.isi);
    if (t.matches('[data-ubah]')) {
        isiForm(d, `/tautan/${b.dataset.id}`, 'put', 'Ubah tautan');
        dForm.showModal();
        return;
    }
    const i = $('#intip');
    $('#judul-intip').textContent = d.title;
    $('[data-host]', i).textContent = d.host;
    $('a', i).href = d.url;
    const tampil = ({ description, image }) => {
        $('[data-ringkas]', i).textContent = description || 'Halaman ini tidak menyediakan ringkasan.';
        const g = $('img', i);
        g.hidden = !image;
        if (image) g.src = image;
        g.onerror = () => (g.hidden = true);
    };
    i.showModal();
    if (d.description || d.image) return tampil(d);
    $('img', i).hidden = true;
    $('[data-ringkas]', i).textContent = 'Mengambil ringkasan';
    ambil(d.url).then(tampil, (x) => { $('[data-ringkas]', i).textContent = x.message.split('.')[0] + '.'; });
});

async function ambil(url) {
    const r = await fetch(`/tautan/info?${new URLSearchParams({ url })}`, { headers: { Accept: 'application/json' } });
    const j = await r.json();
    if (!r.ok) throw new Error(r.status === 429 ? 'Terlalu sering. Tunggu satu menit.' : j.message);
    return j;
}

$('#ambil-info').onclick = async (e) => {
    const kabar = $('#kabar-info');
    if (!form.elements.url.reportValidity()) return;
    e.target.disabled = true;
    kabar.textContent = 'Membaca halaman';
    try {
        const d = await ambil(form.elements.url.value);
        if (d.title) form.elements.title.value = d.title;
        form.elements.description.value = d.description;
        form.elements.image.value = d.image;
        kabar.textContent = d.title ? 'Judul terisi. Ubah kalau perlu.' : 'Halamannya tidak punya judul. Isi manual.';
    } catch (x) { kabar.textContent = x.message; }
    e.target.disabled = false;
};

for (const a of document.querySelectorAll('a[href*="/tautan/ekspor/"]')) a.addEventListener('click', () => catatRiwayat({ jenis: 'tautan', aksi: 'Mengekspor tautan', nama: a.textContent.trim() }));