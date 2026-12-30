<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\LinkController;
use App\Http\Controllers\ShortLinkController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::view('/', 'beranda')->name('beranda');

// Alat file dan QR berjalan penuh di browser, jadi server cukup mengirim halamannya.
Route::view('/alat', 'alat.index')->name('alat');
Route::view('/alat/konversi', 'alat.konversi')->name('alat.konversi');
Route::view('/alat/kompres-gambar', 'alat.kompres')->name('alat.kompres');
Route::view('/alat/pdf', 'alat.pdf')->name('alat.pdf');
Route::view('/qr', 'alat.qr')->name('qr');

Route::middleware('guest')->group(function () {
    Route::view('/masuk', 'auth.masuk')->name('login');
    Route::post('/masuk', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::view('/daftar', 'auth.daftar')->name('daftar');
    Route::post('/daftar', [AuthController::class, 'register'])->middleware('throttle:10,1');
});

Route::middleware('auth')->group(function () {
    Route::post('/keluar', [AuthController::class, 'logout'])->name('keluar');
    Route::view('/profil', 'auth.profil')->name('profil');
    Route::put('/profil', [AuthController::class, 'updateProfile']);

    Route::get('/dasbor', function (Request $request) {
        $user = $request->user();

        return view('dasbor', [
            'linkCount' => $user->links()->count(),
            'brokenCount' => $user->links()->get()->filter(fn ($l) => $l->health() === 'rusak')->count(),
            'shortCount' => $user->shortLinks()->count(),
            'clickCount' => App\Models\Click::whereIn('short_link_id', $user->shortLinks()->select('id'))->count(),
            'links' => $user->links()->orderByDesc('pinned')->latest()->latest('id')->limit(5)->get(),
            'shortLinks' => $user->shortLinks()->withCount('clicks')->orderByDesc('clicks_count')->limit(5)->get(),
        ]);
    })->name('dasbor');

    Route::controller(LinkController::class)->prefix('tautan')->name('tautan.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::get('/info', 'info')->middleware('throttle:30,1')->name('info');
        Route::post('/impor', 'import')->name('import');
        Route::get('/ekspor/{format}', 'export')->whereIn('format', ['json', 'html'])->name('export');
        Route::put('/{id}', 'update')->whereNumber('id')->name('update');
        Route::delete('/{id}', 'destroy')->whereNumber('id')->name('destroy');
        Route::post('/{id}/sematkan', 'pin')->whereNumber('id')->name('pin');
        Route::post('/{id}/cek', 'check')->whereNumber('id')->middleware('throttle:120,1')->name('check');
    });

    Route::controller(ShortLinkController::class)->prefix('shortlink')->name('shortlink.')->group(function () {
        Route::get('/', 'index')->name('index');
        Route::post('/', 'store')->name('store');
        Route::get('/{id}', 'show')->whereNumber('id')->name('show');
        Route::put('/{id}', 'update')->whereNumber('id')->name('update');
        Route::delete('/{id}', 'destroy')->whereNumber('id')->name('destroy');
    });
});

// Harus paling bawah: semua alamat yang tidak cocok di atas dianggap shortlink.
Route::get('/{slug}', [ShortLinkController::class, 'open'])->where('slug', '[A-Za-z0-9_-]+')->name('buka');
Route::post('/{slug}', [ShortLinkController::class, 'open'])->where('slug', '[A-Za-z0-9_-]+')->middleware('throttle:6,1');
