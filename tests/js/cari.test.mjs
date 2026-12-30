import test from 'node:test';
import assert from 'node:assert/strict';
import { cariPasangan, PASANGAN } from '../../resources/js/lib/cari.js';

const teratas = (q) => { const [p] = cariPasangan(q); return p && `${p.ext}>${p.ke}`; };

test('kalimat sehari-hari menemukan konversi yang dimaksud', () => {
    for (const [q, harap] of Object.entries({
        'pdf ke word': 'pdf>docx', 'word ke pdf': 'docx>pdf', 'PDF to Word': 'pdf>docx', 'ubah excel jadi json': 'xlsx>json', 'pdf word': 'pdf>docx',
        'foto ke pdf': 'jpg>pdf', 'heic jpg': 'heic>jpg', 'video ke mp3': 'mp4>mp3', 'rar -> zip': 'rar>zip', 'ppt ke pdf': 'pptx>pdf', '.mov ke .mp4': 'mov>mp4',
        'pdf ke wo': 'pdf>docx', 'zip ke tar.gz': 'zip>tar.gz', 'subtitle ke vtt': 'srt>vtt', 'psd ke png': 'psd>png', 'dari foto iphone ke jpg': 'heic>jpg',
    })) assert.equal(teratas(q), harap, q);
});

test('satu kata, kata kosong, dan kata asing', () => {
    assert.ok(cariPasangan('pdf').every((p) => p.ext === 'pdf' || p.ke === 'pdf'));
    for (const q of ['', '   ', 'ke', 'xyzabc', '((']) assert.equal(cariPasangan(q).length, 0, q);
});

test('tidak ada pasangan yang mengubah format ke dirinya sendiri', () => {
    assert.ok(PASANGAN.length > 1000);
    assert.ok(PASANGAN.every((p) => p.ext !== p.ke));
});