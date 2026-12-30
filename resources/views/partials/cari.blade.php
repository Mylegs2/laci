{{-- Pencarian konversi. Data formatnya dari resources/js/konversi.json --}}
<div class="mb-5" role="search">
    <label class="nama-isian" for="cari-format">Cari konversi</label>
    <input id="cari-format" type="search" class="isian !min-h-13 text-lg" placeholder="Misalnya: pdf ke word" autocomplete="off" spellcheck="false">
    <p id="kabar-cari" class="bantuan mt-1.5" aria-live="polite">Boleh pakai bahasa sehari-hari: "foto ke pdf", "video ke mp3", "excel ke json".</p>
    <ul id="hasil-cari" class="mt-3 grid gap-2 sm:grid-cols-2 empty:hidden"></ul>
</div>