{{-- Tempat menaruh file. Seluruh kotak bisa diklik atau dijatuhi file. --}}
<label class="taruh" data-taruh>
    <input type="file" class="sr-only" accept="{{ $accept ?? '' }}" multiple>
    <x-ikon nama="unggah" class="size-12 mb-3" />
    <span class="block text-xl font-medium">{{ $ajakan }}</span>
    <span class="block mt-1 bantuan max-w-prose">{{ $bantuan }}</span>
</label>