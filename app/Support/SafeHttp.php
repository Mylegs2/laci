<?php

namespace App\Support;

use GuzzleHttp\Psr7\Uri;
use GuzzleHttp\Psr7\UriResolver;
use GuzzleHttp\Psr7\Utils;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Mengambil halaman dari alamat yang diketik pengguna tanpa membuka jaringan internal server (SSRF).
 * Setiap pengalihan diperiksa ulang, dan koneksi dikunci ke IP yang sudah lolos pemeriksaan.
 */
class SafeHttp
{
    private const MAX_BYTES = 2_000_000;

    public static function get(string $url): Response
    {
        for ($hop = 0; $hop < 5; $hop++) {
            [$host, $port, $ip] = self::inspect($url);

            $head = null;
            $request = Http::timeout(10)->connectTimeout(5)
                ->withUserAgent('Mozilla/5.0 (compatible; LaciLinkChecker/1.0)')
                ->withOptions([
                    'allow_redirects' => false,
                    'curl' => [CURLOPT_RESOLVE => ["$host:$port:$ip"]],
                    'on_headers' => function ($r) use (&$head) {
                        $head = $r;
                    },
                    'progress' => function ($total, $downloaded) {
                        if ($downloaded > self::MAX_BYTES) {
                            throw new RuntimeException('Halaman terlalu besar.');
                        }
                    },
                ]);
            try {
                $response = $request->get($url);
            } catch (ConnectionException|RequestException $e) {
                // Isinya dihentikan karena terlalu besar atau lambat, tetapi situsnya sudah menjawab
                $response = $head ? new Response($head->withBody(Utils::streamFor(''))) : throw $e;
            }

            if (! $response->redirect() || ! $response->header('Location')) {
                return $response;
            }
            $url = (string) UriResolver::resolve(
                new Uri($url), new Uri($response->header('Location'))
            );
        }

        throw new RuntimeException('Terlalu banyak pengalihan.');
    }

    /** @return array{string, int, string} host, port, ip publik */
    private static function inspect(string $url): array
    {
        $parts = parse_url($url);
        $scheme = strtolower($parts['scheme'] ?? '');
        $host = $parts['host'] ?? '';
        if (! in_array($scheme, ['http', 'https']) || $host === '') {
            throw new RuntimeException('Alamat tidak didukung.');
        }

        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (gethostbynamel($host) ?: []);
        foreach ($ips as $ip) {
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4 | FILTER_FLAG_GLOBAL_RANGE)) {
                throw new RuntimeException('Alamat jaringan internal tidak boleh diakses.');
            }
        }
        if (! $ips) {
            throw new RuntimeException('Situs tidak ditemukan.');
        }

        return [$host, $parts['port'] ?? ($scheme === 'https' ? 443 : 80), $ips[0]];
    }
}
