export const $ = (s, akar = document) => akar.querySelector(s);

/** el('li', {class: 'x', onclick}, 'teks', anak) */
export function el(tag, props = {}, ...anak) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
        if (k.startsWith('on')) n[k] = v;
        else if (v === true) n.setAttribute(k, '');
        else if (v !== false && v != null) n.setAttribute(k, v);
    }
    n.append(...anak.filter((a) => a != null));
    return n;
}

export const lencana = (jenis, ext) => el('span', { class: 'lencana', 'data-jenis': jenis, 'aria-hidden': 'true' }, ext.slice(0, 4));

export const ukuran = (b) => {
    const f = (n, s) => `${n.toLocaleString('id-ID', { maximumFractionDigits: n < 10 ? 1 : 0 })} ${s}`;
    return b < 1024 ? f(b, 'B') : b < 1024 ** 2 ? f(b / 1024, 'KB') : f(b / 1024 ** 2, 'MB');
};
export const ekstensi = (nama) => (nama.match(/\.([a-z0-9]+)$/i)?.[1] ?? '').toLowerCase();
export const namaDasar = (nama) => nama.replace(/\.(tar\.)?[a-z0-9]+$/i, '') || 'file';

export function unduh(blob, nama) {
    const a = el('a', { href: URL.createObjectURL(blob), download: nama });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

/** files: [{nama, blob}] . Nama kembar diberi nomor supaya tidak saling menimpa. */
export async function unduhZip(files, nama) {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    const dipakai = new Set();
    for (const f of files) {
        let n = f.nama;
        for (let i = 2; dipakai.has(n); i++) n = f.nama.replace(/(\.[^.]+)?$/, ` (${i})$1`);
        dipakai.add(n);
        zip.file(n, f.blob);
    }
    unduh(await zip.generateAsync({ type: 'blob' }), nama);
}

export function pasangTaruh(saatFile) {
    const kotak = $('[data-taruh]');
    const input = $('input', kotak);
    input.onchange = () => {
        saatFile([...input.files]);
        input.value = '';
    };
    for (const ev of ['dragover', 'dragleave', 'drop']) {
        document.addEventListener(ev, (e) => {
            if (!e.dataTransfer?.types.includes('Files')) return;
            e.preventDefault();
            kotak.classList.toggle('siap', ev === 'dragover');
            if (ev === 'drop') saatFile([...e.dataTransfer.files]);
        });
    }
}

export function pesan(teks) {
    const p = $('#pesan');
    p.textContent = teks ?? '';
    p.hidden = !teks;
}

/** "1-3, 5" menjadi [0,1,2,4]; null kalau tulisannya keliru atau di luar jumlah halaman. */
export function bacaRentang(teks, jumlah) {
    const hasil = new Set();
    for (const bagian of teks.split(',').map((s) => s.trim()).filter(Boolean)) {
        const m = bagian.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!m) return null;
        const a = +m[1];
        const b = +(m[2] ?? m[1]);
        if (a < 1 || b > jumlah || a > b) return null;
        for (let i = a; i <= b; i++) hasil.add(i - 1);
    }
    return [...hasil];
}