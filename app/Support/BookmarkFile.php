<?php

namespace App\Support;

use Illuminate\Support\Collection;

/** Baca dan tulis file bookmark HTML (format Netscape) yang dipakai Chrome, Edge, Firefox, dan Safari. */
class BookmarkFile
{
    /** @return list<array{title: string, url: string, folder: ?string, tags: string, note: ?string}> */
    public static function parse(string $html): array
    {
        $items = [];
        $stack = [];
        $pending = null;
        $text = fn ($s) => trim(html_entity_decode(strip_tags($s), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

        preg_match_all('/<H3\b[^>]*>(?<folder>.*?)<\/H3>|<A\s(?<attr>[^>]*)>(?<title>.*?)<\/A>|<DD>(?<note>[^<]*)|(?<open><DL\b)|(?<close><\/DL>)/is', $html, $tokens, PREG_SET_ORDER | PREG_UNMATCHED_AS_NULL);

        foreach ($tokens as $t) {
            if ($t['open'] !== null) {
                $stack[] = $pending;
                $pending = null;
            } elseif ($t['close'] !== null) {
                array_pop($stack);
            } elseif ($t['folder'] !== null) {
                $pending = $text($t['folder']);
            } elseif ($t['attr'] !== null) {
                $attr = fn ($name) => preg_match('/\b'.$name.'="([^"]*)"/i', $t['attr'], $m) ? $text($m[1]) : '';
                $items[] = ['title' => $text($t['title']), 'url' => $attr('HREF'), 'folder' => end($stack) ?: null, 'tags' => $attr('TAGS'), 'note' => null];
            } elseif ($t['note'] !== null && $items) {
                $items[array_key_last($items)]['note'] = $text($t['note']) ?: null;
            }
        }

        return $items;
    }

    public static function render(Collection $links): string
    {
        $out = "<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV=\"Content-Type\" CONTENT=\"text/html; charset=UTF-8\">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n";
        foreach ($links->groupBy(fn ($l) => $l->folder?->name ?? '') as $folder => $group) {
            $out .= $folder === '' ? '' : '<DT><H3>'.e($folder)."</H3>\n<DL><p>\n";
            foreach ($group as $link) {
                $out .= sprintf("<DT><A HREF=\"%s\" ADD_DATE=\"%d\" TAGS=\"%s\">%s</A>\n", e($link->url), $link->created_at->timestamp, e($link->tags->pluck('name')->join(',')), e($link->title));
                $out .= $link->note ? '<DD>'.e($link->note)."\n" : '';
            }
            $out .= $folder === '' ? '' : "</DL><p>\n";
        }

        return $out."</DL><p>\n";
    }
}
