<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

#[Fillable(['device', 'browser', 'referrer', 'created_at'])]
class Click extends Model
{
    const UPDATED_AT = null;

    /** Ringkasan kunjungan dari header browser. Urutan pola penting: Edge dan Opera juga menyebut "Chrome". */
    public static function describe(Request $request): array
    {
        $ua = (string) $request->userAgent();
        $first = function (array $patterns, string $default) use ($ua) {
            foreach ($patterns as $name => $pattern) {
                if (preg_match($pattern, $ua)) {
                    return $name;
                }
            }

            return $default;
        };

        return [
            'device' => $first([
                'Bot' => '/bot|crawl|spider|preview|facebookexternalhit|WhatsApp\/|curl/i',
                'Tablet' => '/iPad|Tablet|Android(?!.*Mobile)/i',
                'HP' => '/Mobile|iPhone|Android/i',
            ], 'Komputer'),
            'browser' => $first([
                'Edge' => '/Edg/', 'Opera' => '/OPR|Opera/', 'Samsung Internet' => '/SamsungBrowser/',
                'Firefox' => '/Firefox|FxiOS/', 'Chrome' => '/Chrome|CriOS/', 'Safari' => '/Safari/',
            ], 'Lainnya'),
            'referrer' => mb_substr((string) parse_url((string) $request->headers->get('referer'), PHP_URL_HOST), 0, 255) ?: null,
        ];
    }
}
