<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate(['email' => 'required|email', 'password' => 'required|string']);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            return back()->withInput($request->only('email'))
                ->withErrors(['email' => 'Email atau kata sandi tidak cocok. Periksa lagi, lalu coba sekali lagi.']);
        }
        $request->session()->regenerate();

        return redirect()->intended(route('dasbor'))->with('riwayat', $this->riwayat('akun', 'Masuk ke akun', $request->user()->name));
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:255|unique:users',
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        Auth::login(User::create($data));
        $request->session()->regenerate();

        return redirect()->route('dasbor')->with('ok', 'Akun jadi. Selamat datang, '.$data['name'].'.')
            ->with('riwayat', $this->riwayat('akun', 'Membuat akun', $data['name']));
    }

    public function logout(Request $request)
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('beranda');
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user)],
            'current_password' => 'required|current_password',
            'password' => ['nullable', 'confirmed', Password::min(8)],
        ]);
        $user->update(array_filter(['name' => $data['name'], 'email' => $data['email'], 'password' => $data['password'] ?? null]));

        return back()->with('ok', 'Profil tersimpan.')->with('riwayat', $this->riwayat('akun', 'Mengubah profil', $user->name));
    }
}