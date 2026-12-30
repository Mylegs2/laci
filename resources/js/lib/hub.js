// Semua dokumen berbasis teks lewat satu jalur: format asal -> HTML -> blok -> format tujuan.
// Menambah satu format cukup menulis satu pembaca atau satu penulis, bukan satu kode per pasangan.
import DOMPurify from 'dompurify';
import { ekstensi, namaDasar } from './util.js';

const aman = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const zipBuka = async (file) => {
    const { default: JSZip } = await import('jszip');
    return JSZip.loadAsync(file);
};
const xmlDari = (s) => new DOMParser().parseFromString(s, 'application/xml');
const MIME_GBR = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', svg: 'image/svg+xml', webp: 'image/webp' };
async function dataUrl(zip, jalur) {
    const f = zip.file(jalur);
    const mime = MIME_GBR[ekstensi(jalur)];
    return f && mime ? `data:${mime};base64,${await f.async('base64')}` : '';
}

/** Buang skrip dan apa pun yang mengambil data dari internet. */
function bersih(html) {
    const d = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'link', 'form', 'input', 'button', 'iframe', 'video', 'audio'], FORBID_ATTR: ['style', 'srcset', 'class', 'id'], RETURN_DOM: true });
    for (const g of d.querySelectorAll('[src], [background], image')) if (!/^data:image\//.test(g.getAttribute('src') ?? '')) g.remove();
    return d.innerHTML;
}

/* ---------- Pembaca ---------- */

function rtfKeHtml(s) {
    const cp = new TextDecoder('windows-1252');
    const lewati = /^(fonttbl|colortbl|stylesheet|info|pict|object|header[lrf]?|footer[lrf]?|footnote|themedata|datastore|listtable|listoverridetable|generator|latentstyles)$/;
    let k = { lewat: false, b: false, i: false, uc: 1 };
    const tumpuk = [];
    let loncat = 0;
    let html = '<p>';
    const tulis = (t) => {
        if (k.lewat) return;
        if (loncat) { const n = Math.min(loncat, t.length); t = t.slice(n); loncat -= n; }
        if (t) html += `${k.b ? '<b>' : ''}${k.i ? '<i>' : ''}${aman(t)}${k.i ? '</i>' : ''}${k.b ? '</b>' : ''}`;
    };
    for (const m of s.matchAll(/\\([a-z]+)(-?\d+)? ?|\\'([0-9a-f]{2})|\\([^a-z])|([{}])|[\r\n]+|([^\\{}\r\n]+)/gi)) {
        const [, kata, angka, heksa, simbol, kurung, teks] = m;
        if (kurung === '{') tumpuk.push({ ...k });
        else if (kurung === '}') k = tumpuk.pop() ?? k;
        else if (teks) tulis(teks);
        else if (heksa) tulis(cp.decode(new Uint8Array([parseInt(heksa, 16)])));
        else if (simbol) { if (simbol === '*') k.lewat = true; else if ('\\{}'.includes(simbol)) tulis(simbol); else if (simbol === '~') tulis('\u00a0'); }
        else if (kata) {
            if (lewati.test(kata)) k.lewat = true;
            else if (kata === 'b' || kata === 'i') k[kata] = angka !== '0';
            else if (kata === 'plain') k.b = k.i = false;
            else if (kata === 'uc') k.uc = +angka;
            else if (kata === 'u') { tulis(String.fromCharCode(+angka < 0 ? +angka + 65536 : +angka)); loncat = k.lewat ? 0 : k.uc; }
            else if (!k.lewat && (kata === 'par' || kata === 'row')) html += '</p><p>';
            else if (!k.lewat && kata === 'line') html += '<br>';
            else if (kata === 'tab' || kata === 'cell') tulis('\t');
            else if (kata === 'bullet') tulis('•');
            else if (kata === 'emdash' || kata === 'endash') tulis('-');
            else if (kata === 'lquote' || kata === 'rquote') tulis("'");
            else if (kata === 'ldblquote' || kata === 'rdblquote') tulis('"');
        }
    }
    return `${html}</p>`;
}

async function odtKeHtml(file) {
    const zip = await zipBuka(file);
    const xml = xmlDari(await zip.file('content.xml').async('string'));
    const gaya = {};
    for (const s of xml.getElementsByTagName('style:style')) {
        const p = s.getElementsByTagName('style:text-properties')[0];
        gaya[s.getAttribute('style:name')] = [p?.getAttribute('fo:font-weight') === 'bold', p?.getAttribute('fo:font-style') === 'italic'];
    }
    const jalan = async (n) => {
        if (n.nodeType === 3) return aman(n.data);
        if (n.nodeType !== 1) return '';
        let isi = '';
        for (const a of n.childNodes) isi += await jalan(a);
        const [b, i] = gaya[n.getAttribute('text:style-name')] ?? [];
        const rias = (t) => (t ? `${b ? '<b>' : ''}${i ? '<i>' : ''}${t}${i ? '</i>' : ''}${b ? '</b>' : ''}` : '');
        switch (n.nodeName) {
            case 'text:h': { const t = Math.min(6, +n.getAttribute('text:outline-level') || 1); return `<h${t}>${isi}</h${t}>`; }
            case 'text:p': return `<p>${rias(isi)}</p>`;
            case 'text:span': return rias(isi);
            case 'text:a': return `<a href="${aman(n.getAttribute('xlink:href') ?? '')}">${isi}</a>`;
            case 'text:s': return '\u00a0'.repeat(+n.getAttribute('text:c') || 1);
            case 'text:tab': return '\t';
            case 'text:line-break': return '<br>';
            case 'text:list': return `<ul>${isi}</ul>`;
            case 'text:list-item': return `<li>${isi}</li>`;
            case 'table:table': return `<table>${isi}</table>`;
            case 'table:table-row': return `<tr>${isi}</tr>`;
            case 'table:table-cell': return `<td>${isi}</td>`;
            case 'draw:image': return `<img src="${await dataUrl(zip, n.getAttribute('xlink:href') ?? '')}">`;
            case 'text:tracked-changes': case 'office:annotation': case 'text:sequence-decls': return '';
            default: return isi;
        }
    };
    return jalan(xml.getElementsByTagName('office:text')[0]);
}

async function epubKeHtml(file) {
    const zip = await zipBuka(file);
    const baca = async (j) => zip.file(j).async('string');
    const opf = xmlDari(await baca('META-INF/container.xml')).getElementsByTagName('rootfile')[0].getAttribute('full-path');
    const x = xmlDari(await baca(opf));
    const ikut = (dasar, j) => decodeURIComponent(new URL(j, `http://x/${dasar}`).pathname.slice(1));
    const isi = Object.fromEntries([...x.getElementsByTagNameNS('*', 'item')].map((i) => [i.getAttribute('id'), i.getAttribute('href')]));
    let html = '';
    for (const r of x.getElementsByTagNameNS('*', 'itemref')) {
        const j = ikut(opf, isi[r.getAttribute('idref')]);
        const d = new DOMParser().parseFromString(await baca(j), 'text/html');
        for (const g of d.querySelectorAll('img[src]')) g.setAttribute('src', await dataUrl(zip, ikut(j, g.getAttribute('src'))));
        html += d.body.innerHTML;
    }
    return html;
}

export async function keHtml(file) {
    const e = ekstensi(file.name);
    try {
        if (['docx', 'docm', 'dotx'].includes(e)) return bersih((await (await import('mammoth')).default.convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value);
        if (e === 'odt') return bersih(await odtKeHtml(file));
        if (e === 'epub') return bersih(await epubKeHtml(file));
        const s = await file.text();
        if (e === 'rtf') return bersih(rtfKeHtml(s));
        if (e === 'html' || e === 'htm') return bersih(s);
        if (e === 'md' || e === 'markdown') return bersih((await import('marked')).marked.parse(s));
        return s.split(/\r?\n/).map((b) => `<p>${aman(b)}</p>`).join('');
    } catch (x) {
        console.error(x);
        throw new Error(`File ${e.toUpperCase()} ini tidak bisa dibaca. Mungkin rusak atau dikunci kata sandi.`);
    }
}

/* ---------- HTML menjadi blok sederhana ---------- */

/** blok: {jenis: 'h'|'p'|'li'|'pre'|'tabel'|'gambar'|'garis', tingkat, tanda, run: [{t, b, i}], baris, src} */
export function jadiBlok(html) {
    const akar = new DOMParser().parseFromString(html, 'text/html').body;
    const blok = [];
    let kini = null;
    const tutup = () => {
        if (kini) {
            const { run } = kini;
            if (kini.jenis !== 'pre' && run.length) { run[0].t = run[0].t.trimStart(); run.at(-1).t = run.at(-1).t.trimEnd(); }
            if (kini.paksa || run.some((r) => r.t)) blok.push(kini);
        }
        kini = null;
    };
    const buka = (b) => { tutup(); kini = { run: [], ...b }; };
    const jalan = (n, g) => {
        for (const a of n.childNodes) {
            if (a.nodeType === 3) {
                const t = g.pre ? a.data : a.data.replace(/[ \n\r\f]+/g, ' ');
                if (!kini && !t.trim()) continue;
                kini ??= { jenis: 'p', run: [] };
                kini.run.push({ t, b: g.b, i: g.i });
                continue;
            }
            if (a.nodeType !== 1) continue;
            const tag = a.tagName;
            if (/^H[1-6]$/.test(tag)) { buka({ jenis: 'h', tingkat: +tag[1] }); jalan(a, g); tutup(); }
            else if (tag === 'PRE') { buka({ jenis: 'pre' }); jalan(a, { ...g, pre: true }); tutup(); }
            else if (tag === 'UL' || tag === 'OL') {
                tutup();
                [...a.children].filter((l) => l.tagName === 'LI').forEach((l, i) => {
                    buka({ jenis: 'li', tingkat: g.dalam ?? 0, tanda: tag === 'OL' ? `${i + (a.start || 1)}.` : '•' });
                    jalan(l, { ...g, dalam: (g.dalam ?? 0) + 1, li: true });
                    tutup();
                });
            } else if (tag === 'TABLE') { tutup(); blok.push({ jenis: 'tabel', baris: [...a.rows].map((r) => [...r.cells].map((c) => c.textContent.trim().replace(/\s+/g, ' '))) }); }
            else if (tag === 'IMG') { tutup(); blok.push({ jenis: 'gambar', src: a.src }); }
            else if (tag === 'HR') { tutup(); blok.push({ jenis: 'garis' }); }
            else if (tag === 'BR') kini?.run.push({ t: '\n', b: false, i: false });
            else if (/^(P|DIV|SECTION|ARTICLE|BLOCKQUOTE|HEADER|FOOTER|MAIN|DT|DD|FIGURE|FIGCAPTION)$/.test(tag)) {
                // <li><p>isi</p></li>: paragraf pertama tetap menempel pada tanda daftarnya
                const menempel = g.li && kini?.jenis === 'li' && !kini.run.some((r) => r.t.trim());
                if (!menempel) buka({ jenis: 'p', paksa: tag === 'P' });
                jalan(a, { ...g, li: false });
                if (!menempel) tutup();
            } else jalan(a, { ...g, b: g.b || tag === 'B' || tag === 'STRONG' || tag === 'TH', i: g.i || tag === 'I' || tag === 'EM' });
        }
    };
    jalan(akar, { b: false, i: false });
    tutup();
    return blok;
}

/** Gambar jadi PNG/JPG mentah beserta ukurannya, lebar dibatasi selebar halaman. */
async function siapkanGambar(src) {
    const img = new Image();
    img.src = src;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || 600;
    c.height = img.naturalHeight || 400;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const k = Math.min(1, 600 / c.width);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    return { data: new Uint8Array(await blob.arrayBuffer()), w: Math.round(c.width * k), h: Math.round(c.height * k) };
}
async function isiGambar(blok) {
    for (const b of blok) if (b.jenis === 'gambar') b.gbr = await siapkanGambar(b.src).catch(() => null);
    return blok.filter((b) => b.jenis !== 'gambar' || b.gbr);
}

/* ---------- Penulis ---------- */

async function tulisDocx(blok) {
    const D = await import('docx');
    const run = (b) => b.run.flatMap((r) => r.t.split('\n').map((t, i) => new D.TextRun({ text: t, break: i ? 1 : 0, bold: r.b, italics: r.i, font: b.jenis === 'pre' ? 'Consolas' : undefined })));
    const children = blok.map((b) => {
        if (b.jenis === 'tabel') {
            const n = Math.max(1, ...b.baris.map((r) => r.length));
            return new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, rows: b.baris.map((r) => new D.TableRow({ children: Array.from({ length: n }, (_, i) => new D.TableCell({ margins: { left: 80, right: 80 }, children: [new D.Paragraph(r[i] ?? '')] })) })) });
        }
        if (b.jenis === 'gambar') return new D.Paragraph({ children: [new D.ImageRun({ type: 'png', data: b.gbr.data, transformation: { width: b.gbr.w, height: b.gbr.h } })] });
        if (b.jenis === 'garis') return new D.Paragraph({ border: { bottom: { style: 'single', size: 6, color: '999999' } } });
        if (b.jenis === 'h') return new D.Paragraph({ heading: D.HeadingLevel[`HEADING_${b.tingkat}`], children: run(b) });
        if (b.jenis === 'li') return new D.Paragraph({ indent: { left: 360 * (b.tingkat + 1), hanging: 360 }, tabStops: [{ type: 'left', position: 360 * (b.tingkat + 1) }], children: [new D.TextRun(`${b.tanda}\t`), ...run(b)] });
        return new D.Paragraph({ spacing: { after: b.run.length ? 120 : 0 }, children: run(b) });
    });
    return D.Packer.toBlob(new D.Document({ sections: [{ children }] }));
}

async function tulisOdt(blok) {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });
    const spasi = (t) => aman(t).replace(/ {2,}/g, (s) => ` <text:s text:c="${s.length - 1}"/>`).replace(/\t/g, '<text:tab/>').replace(/\n/g, '<text:line-break/>');
    const run = (b) => b.run.map((r) => (r.b || r.i ? `<text:span text:style-name="${r.b ? 'B' : ''}${r.i ? 'I' : ''}">${spasi(r.t)}</text:span>` : spasi(r.t))).join('');
    let manifes = '';
    const isi = blok.map((b, i) => {
        if (b.jenis === 'h') return `<text:h text:style-name="H${b.tingkat}" text:outline-level="${b.tingkat}">${run(b)}</text:h>`;
        if (b.jenis === 'tabel') {
            const n = Math.max(1, ...b.baris.map((r) => r.length));
            return `<table:table><table:table-column table:number-columns-repeated="${n}"/>${b.baris.map((r) => `<table:table-row>${Array.from({ length: n }, (_, j) => `<table:table-cell table:style-name="Sel"><text:p>${spasi(r[j] ?? '')}</text:p></table:table-cell>`).join('')}</table:table-row>`).join('')}</table:table>`;
        }
        if (b.jenis === 'gambar') {
            const j = `Pictures/${i}.png`;
            zip.file(j, b.gbr.data);
            manifes += `<manifest:file-entry manifest:full-path="${j}" manifest:media-type="image/png"/>`;
            return `<text:p><draw:frame text:anchor-type="as-char" svg:width="${b.gbr.w * 0.75}pt" svg:height="${b.gbr.h * 0.75}pt"><draw:image xlink:href="${j}" xlink:type="simple"/></draw:frame></text:p>`;
        }
        if (b.jenis === 'garis') return '<text:p text:style-name="Garis"/>';
        if (b.jenis === 'li') return `<text:p text:style-name="L${Math.min(3, b.tingkat)}">${aman(b.tanda)} ${run(b)}</text:p>`;
        return `<text:p text:style-name="${b.jenis === 'pre' ? 'Kode' : 'Isi'}">${run(b)}</text:p>`;
    }).join('');
    const gp = (n, p, t = '') => `<style:style style:name="${n}" style:family="paragraph"><style:paragraph-properties ${p}/>${t && `<style:text-properties ${t}/>`}</style:style>`;
    const gt = (n, t) => `<style:style style:name="${n}" style:family="text"><style:text-properties ${t}/></style:style>`;
    const gaya = gp('Isi', 'fo:margin-bottom="6pt"') + gp('Kode', 'fo:margin-bottom="6pt"', 'fo:font-family="Consolas"') + gp('Garis', 'fo:border-bottom="1pt solid #999999"')
        + [1, 2, 3, 4, 5, 6].map((t) => gp(`H${t}`, 'fo:margin-top="12pt" fo:margin-bottom="6pt" fo:keep-with-next="always"', `fo:font-weight="bold" fo:font-size="${[22, 17, 14, 12, 11, 11][t - 1]}pt"`)).join('')
        + [0, 1, 2, 3].map((t) => gp(`L${t}`, `fo:margin-left="${18 * (t + 1)}pt" fo:text-indent="-12pt"`)).join('')
        + gt('B', 'fo:font-weight="bold"') + gt('I', 'fo:font-style="italic"') + gt('BI', 'fo:font-weight="bold" fo:font-style="italic"')
        + '<style:style style:name="Sel" style:family="table-cell"><style:table-cell-properties fo:border="0.5pt solid #888888" fo:padding="3pt"/></style:style>';
    const ns = ['office', 'text', 'table', 'style', 'drawing:draw', 'xsl-fo-compatible:fo', 'svg-compatible:svg'].map((n) => { const [a, b] = n.split(':'); return `xmlns:${b ?? a}="urn:oasis:names:tc:opendocument:xmlns:${a}:1.0"`; }).join(' ');
    zip.file('content.xml', `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ns} xmlns:xlink="http://www.w3.org/1999/xlink" office:version="1.2"><office:automatic-styles>${gaya}</office:automatic-styles><office:body><office:text>${isi}</office:text></office:body></office:document-content>`);
    zip.file('META-INF/manifest.xml', `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>${manifes}</manifest:manifest>`);
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

function tulisRtf(blok) {
    const t = (s) => [...s].map((c) => {
        if ('\\{}'.includes(c)) return `\\${c}`;
        if (c === '\n') return '\\line ';
        if (c === '\t') return '\\tab ';
        return c.charCodeAt(0) < 128 ? c : [...Array(c.length)].map((_, i) => `\\u${(c.charCodeAt(i) << 16) >> 16}?`).join('');
    }).join('');
    const run = (b) => b.run.map((r) => `{${r.b ? '\\b' : ''}${r.i ? '\\i' : ''} ${t(r.t)}}`).join('');
    const isi = blok.map((b) => {
        if (b.jenis === 'h') return `{\\pard\\sb240\\sa120\\keepn\\b\\fs${[44, 34, 28, 24, 22, 22][b.tingkat - 1]} ${run(b)}\\par}`;
        if (b.jenis === 'li') return `{\\pard\\li${360 * (b.tingkat + 1)}\\fi-360\\tx${360 * (b.tingkat + 1)} ${t(b.tanda)}\\tab ${run(b)}\\par}`;
        if (b.jenis === 'garis') return '{\\pard\\brdrb\\brdrs\\brdrw10 \\par}';
        if (b.jenis === 'gambar') return `{\\pard{\\pict\\pngblip\\picwgoal${b.gbr.w * 15}\\pichgoal${b.gbr.h * 15} ${Array.from(b.gbr.data, (x) => x.toString(16).padStart(2, '0')).join('')}}\\par}`;
        if (b.jenis === 'tabel') {
            const n = Math.max(1, ...b.baris.map((r) => r.length));
            const tepi = ['t', 'l', 'b', 'r'].map((s) => `\\clbrdr${s}\\brdrs\\brdrw10`).join('');
            const kolom = Array.from({ length: n }, (_, i) => `${tepi}\\cellx${Math.round((9000 / n) * (i + 1))}`).join('');
            return `${b.baris.map((r) => `{\\trowd\\trgaph80${kolom}${Array.from({ length: n }, (_, i) => `\\pard\\intbl ${t(r[i] ?? '')}\\cell`).join('')}\\row}`).join('\n')}\\pard`;
        }
        return `{\\pard\\sa120${b.jenis === 'pre' ? '\\f1' : ''} ${run(b)}\\par}`;
    }).join('\n');
    return new Blob([`{\\rtf1\\ansi\\ansicpg1252\\deff0\\uc1{\\fonttbl{\\f0 Calibri;}{\\f1 Consolas;}}\\fs22\n${isi}\n}`], { type: 'application/rtf' });
}

async function tulisEpub(html, judul) {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/buku.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
    const badan = new DOMParser().parseFromString(html, 'text/html').body;
    let item = '';
    [...badan.querySelectorAll('img')].forEach((g, i) => {
        const m = g.getAttribute('src').match(/^data:(image\/([a-z+]+));base64,(.*)$/);
        if (!m) return g.remove();
        const n = `gambar${i}.${m[2].replace('jpeg', 'jpg').replace('svg+xml', 'svg')}`;
        zip.file(`OEBPS/${n}`, m[3], { base64: true });
        item += `<item id="g${i}" href="${n}" media-type="${m[1]}"/>`;
        g.setAttribute('src', n);
        g.setAttribute('alt', g.getAttribute('alt') ?? '');
    });
    // Satu bab per judul besar supaya daftar isinya berguna
    const besar = badan.querySelector('h1') ? 'H1' : 'H2';
    const bab = [];
    for (const n of [...badan.childNodes]) {
        if (!bab.length || n.tagName === besar) bab.push({ judul: n.tagName === besar ? n.textContent.trim() : judul, isi: '' });
        bab.at(-1).isi += new XMLSerializer().serializeToString(n);
    }
    const hal = (t, b) => `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="id"><head><title>${aman(t)}</title></head><body>${b}</body></html>`;
    bab.forEach((b, i) => zip.file(`OEBPS/bab${i}.xhtml`, hal(b.judul, b.isi)));
    zip.file('OEBPS/nav.xhtml', hal('Daftar isi', `<nav epub:type="toc"><h1>Daftar isi</h1><ol>${bab.map((b, i) => `<li><a href="bab${i}.xhtml">${aman(b.judul || judul)}</a></li>`).join('')}</ol></nav>`));
    zip.file('OEBPS/buku.opf', `<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16))}</dc:identifier><dc:title>${aman(judul)}</dc:title><dc:language>id</dc:language><meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${bab.map((_, i) => `<item id="b${i}" href="bab${i}.xhtml" media-type="application/xhtml+xml"/>`).join('')}${item}</manifest><spine>${bab.map((_, i) => `<itemref idref="b${i}"/>`).join('')}</spine></package>`);
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

async function tulisMd(html) {
    const [{ default: Turndown }, gfm] = await Promise.all([import('turndown'), import('turndown-plugin-gfm')]);
    const t = new Turndown({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
    t.use(gfm.gfm ?? gfm.default.gfm);
    // Tabel Markdown wajib punya baris kepala dan sel satu baris
    const d = new DOMParser().parseFromString(html, 'text/html');
    for (const tb of d.querySelectorAll('table')) {
        const baris = [...tb.rows].map((r) => [...r.cells].map((c) => c.textContent.trim().replace(/\s+/g, ' ')));
        const baru = d.createElement('table');
        baris.forEach((r) => { const tr = baru.insertRow(); r.forEach((s) => { const c = d.createElement(tr.rowIndex ? 'td' : 'th'); c.textContent = s; tr.append(c); }); });
        tb.replaceWith(baru);
    }
    return t.turndown(d.body.innerHTML);
}

const CSS = 'font:15px/1.55 Calibri,Carlito,Arial,sans-serif;color:#111';
const halamanHtml = (judul, html) => `<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${aman(judul)}</title>\n<style>body{max-width:48rem;margin:2rem auto;padding:0 1rem;${CSS}}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}img{max-width:100%}pre{overflow:auto;background:#f4f4f4;padding:12px}</style>\n</head>\n<body>\n${html}\n</body>\n</html>\n`;

/** Satu-satunya pintu keluar untuk semua dokumen teks. */
export async function tulis(html, ke, namaFile, lapor) {
    const judul = namaDasar(namaFile);
    const jadi = (blob, n = `${judul}.${ke}`) => [{ nama: n, blob }];
    const teks = (s, type = 'text/plain') => jadi(new Blob([s], { type: `${type};charset=utf-8` }));
    lapor('Menyusun dokumen');
    if (ke === 'html') return teks(halamanHtml(judul, html), 'text/html');
    if (ke === 'md') return teks(await tulisMd(html), 'text/markdown');
    if (ke === 'epub') return jadi(await tulisEpub(html, judul));
    if (ke === 'txt') return teks(jadiBlok(html).filter((b) => b.jenis !== 'gambar').map((b) => b.jenis === 'tabel' ? b.baris.map((r) => r.join('\t')).join('\n') : b.jenis === 'garis' ? '----------' : `${b.jenis === 'li' ? `${'  '.repeat(b.tingkat)}${b.tanda} ` : ''}${b.run.map((r) => r.t).join('')}`).join('\n'));
    if (ke === 'docx') return jadi(await tulisDocx(await isiGambar(jadiBlok(html))));
    if (ke === 'odt') return jadi(await tulisOdt(await isiGambar(jadiBlok(html))));
    if (ke === 'rtf') return jadi(tulisRtf(await isiGambar(jadiBlok(html))));
    const { panggung, potret, lembarKe } = await import('./cetak.js');
    const lembar = await panggung(794, async (badan, doc) => {
        const s = doc.createElement('style');
        s.textContent = `main{box-sizing:border-box;width:794px;min-height:1123px;padding:76px;overflow-wrap:anywhere;${CSS}}p{margin:0 0 .5em;min-height:1.2em;white-space:pre-wrap}h1,h2,h3,h4{line-height:1.25;margin:.8em 0 .4em}table{border-collapse:collapse;margin:.6em 0}td,th{border:1px solid #888;padding:4px 7px;text-align:left;vertical-align:top}td p{margin:0}img{max-width:100%;max-height:900px}pre{white-space:pre-wrap;font-family:Consolas,monospace;font-size:13px;background:#f4f4f4;padding:10px}blockquote{margin:0 0 .5em 1.5em;color:#444}`;
        doc.head.append(s);
        const m = doc.createElement('main');
        m.innerHTML = html;
        badan.append(m);
        await Promise.all([...doc.images].map((i) => i.decode().catch(() => i.remove())));
        return potret(m, { tinggi: 1123, atas: 76, bawah: 76, lapor: (i, n) => lapor(`Menyusun halaman ${i} dari ${n}`) });
    });
    return lembarKe(lembar, ke, namaFile, {}, lapor);
}