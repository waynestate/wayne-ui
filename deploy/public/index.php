<?php

declare(strict_types=1);

/*
 * index.php: the front controller for the WayneUI site (ADR-0017).
 *
 * The shared stack controller with the WayneUI differences added, because
 * this site is also the CDN every other WSU application pulls from: most of
 * the visitors of /v2/ are other computers. Same bones as the shared file:
 * boot HELMET, resolve the requested path into the site folder, serve it,
 * and let every answer, 404 included, carry HELMET's headers. The nonce solo
 * is unchanged.
 *
 * Agent-ready (ADR-0019): a page with a Markdown twin beside it (index.md
 * for index.html, written by Squire's bin/agent-ready.php) is sent as that
 * twin to a client that asks for text/markdown, and every HTML answer
 * points at its twin with a Link header. A twin can also be fetched by its
 * own name. Any other .md in the site folder (a README) stays private.
 *
 * What differs from the shared controller, and why:
 *
 * 1. The site folder defaults to ../../apps/site/citadel/public instead of
 *    ../../site: this repository keeps the committed build artefact under
 *    apps/site rather than beside deploy/. SQUIRE_STATIC_ROOT still wins
 *    when it is set and non-empty.
 * 2. Every answer under /v2/ carries Access-Control-Allow-Origin: * and
 *    Cross-Origin-Resource-Policy: cross-origin, 404s included. The old
 *    document root did this in a .htaccess; the front controller replaces
 *    the .htaccess, so the job moves into PHP.
 * 3. /v2/wayne-ui.php and /v2/releases/x.y.z/wayne-ui.php, where every part
 *    of the version is digits, are downloads: the source goes out as
 *    text/plain so a consumer saves it instead of running it. Every other
 *    .php stays a 404.
 * 4. Fingerprinted asset names (name-HASH, eight or more hash characters)
 *    under /assets/ and /docs/assets/ are cached for a year, immutable: the
 *    hash in the name is the identity. HTML stays no-cache, and everything
 *    else, /v2/ files included, keeps the shared ETag and one-hour life.
 * 5. The CSP is this page's own, set through HELMET's csp option rather than
 *    hand-written: the page loads nothing from other origins, so every
 *    directive is 'self', plus data: where the build emits data URIs.
 *    HELMET binds the nonce to script-src itself and appends strict-dynamic;
 *    the rewrite below puts the same nonce on every <script> tag it serves,
 *    and every inline script in the build is a plain <script> block this
 *    rewrite reaches, so no fallback is needed. style-src-attr is left at
 *    HELMET's default 'unsafe-inline', which is what keeps the pages' style
 *    attributes; no page in the build carries an inline <style> element, so
 *    the nonce on style-src-elem shadows nothing.
 * 6. A real directory asked for without its trailing slash (/components)
 *    gets a 301 to the slash form, the same job the old .htaccess rewrite
 *    did. The shared controller now does this too (SQUIRE, 2026-11-06), and
 *    this copy matches it: a relative Location that keeps the query string,
 *    so no client-sent X-Forwarded-Proto ever picks the scheme. Only the
 *    containment check stays extra here.
 *
 * The releases folder under /v2/ is a museum: each version keeps the exact
 * wayne-ui.php it shipped, so an application pinned to 2.0.0 keeps pulling
 * the bytes it was built against. Do not deaccession anything.
 */

require __DIR__.'/../vendor/autoload.php';

use function Waynestate\Helmet\helmet_boot;

// HELMET's citadel preset names the platform's front proxy. The csp block is
// this page's policy, merged over HELMET's default per directive: a
// directive set here replaces the default's, one left out keeps it.
$helmet = helmet_boot([
    'preset' => 'citadel',
    'csp' => [
        'default-src' => ["'self'"],
        'img-src' => ["'self'", 'data:'],
        'style-src' => ["'self'", "'unsafe-inline'"],
        'style-src-elem' => ["'self'", "'unsafe-inline'"],
        'script-src' => ["'self'"],
        'font-src' => ["'self'", 'data:'],
        'connect-src' => ["'self'"],
        'frame-ancestors' => ["'self'"],
        'base-uri' => ["'self'"],
        'form-action' => ["'self'"],
    ],
]);

$notFound = static function (): never {
    http_response_code(404);
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8">'
        .'<meta name="viewport" content="width=device-width, initial-scale=1">'
        .'<title>Not found</title></head><body>'
        .'<h1>Not found</h1><p>The page you asked for is not here.</p>'
        .'</body></html>';
    exit;
};

// The site folder comes from SQUIRE_STATIC_ROOT when that variable is set and
// non-empty: a path relative to the app directory, the parent of public/.
// Otherwise it is the committed build artefact, because this repository keeps
// the site under apps/site rather than beside deploy/.
$staticRoot = getenv('SQUIRE_STATIC_ROOT');
$siteRoot = $staticRoot === false || $staticRoot === ''
    ? realpath(__DIR__.'/../../apps/site/citadel/public')
    : realpath(__DIR__.'/'.$staticRoot);
if ($siteRoot === false) {
    http_response_code(500);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'The site folder is missing.';
    exit;
}

$rawUri = $_SERVER['REQUEST_URI'] ?? '/';
$rawPath = parse_url($rawUri, PHP_URL_PATH) ?: '/';
$path = rawurldecode($rawPath);

// /v2/ is the CDN half of the site: every other application on the network
// pulls its WayneUI bytes from here. The old document root answered with a
// .htaccess; the front controller replaces the .htaccess, so the CORS
// headers go out from PHP, on every response under /v2/ including the 404s.
if ($path === '/v2' || str_starts_with($path, '/v2/')) {
    header('Access-Control-Allow-Origin: *');
    header('Cross-Origin-Resource-Policy: cross-origin');
}

// Reject what must never leave the machine: a NUL byte, any dot segment
// (.htaccess, .., ./), and the extensions that are not site assets.
if (str_contains($path, "\0")) {
    $notFound();
}
foreach (explode('/', $path) as $segment) {
    if ($segment !== '' && str_starts_with($segment, '.')) {
        $notFound();
    }
}
$extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
// .php is a 404 everywhere except the two download shapes: the current
// wayne-ui.php and each released copy, whose version is three dotted
// numbers. Those are source to save, never code to run.
$isPhpDownload = $extension === 'php'
    && (preg_match('#^/v2/wayne-ui\.php$#', $path) === 1
        || preg_match('#^/v2/releases/\d+\.\d+\.\d+/wayne-ui\.php$#', $path) === 1);
if (in_array($extension, ['php', 'phar'], true) && ! $isPhpDownload) {
    $notFound();
}

// Resolve inside the site folder.
$resolved = realpath($siteRoot.$path);

// A real directory asked for without its trailing slash goes to the slash
// form with a 301, the same job the old .htaccess rewrite did. The Location
// is relative, as in the shared controller: the browser keeps the scheme and
// host it already used, so no forwarded header decides where it lands. The
// raw path keeps the client's encoding and the query string rides along.
if ($resolved !== false
    && is_dir($resolved)
    && str_starts_with($resolved, $siteRoot.DIRECTORY_SEPARATOR)
    && ! str_ends_with($rawPath, '/')
) {
    $location = '/'.ltrim($rawPath, '/').'/';
    $query = parse_url($rawUri, PHP_URL_QUERY);
    if ($query !== null && $query !== '') {
        $location .= '?'.$query;
    }
    http_response_code(301);
    header('Location: '.$location);
    header('Cache-Control: no-cache');
    exit;
}

if ($resolved !== false && is_dir($resolved)) {
    $resolved = realpath($resolved.'/index.html') ?: false;
}
if ($resolved === false
    || ! str_starts_with($resolved, $siteRoot.DIRECTORY_SEPARATOR)
    || ! is_file($resolved)
) {
    $notFound();
}

// A .md is served only when it is a page's twin: the .html of the same name sits beside it.
if (strtolower(pathinfo($resolved, PATHINFO_EXTENSION)) === 'md'
    && ! is_file(substr($resolved, 0, -3).'.html')
) {
    $notFound();
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method !== 'GET' && $method !== 'HEAD') {
    http_response_code(405);
    header('Allow: GET, HEAD');
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Method not allowed';
    exit;
}

// MIME types the front pages ship. Text types carry a charset.
$mime = [
    'html' => 'text/html; charset=utf-8',
    'css' => 'text/css; charset=utf-8',
    'js' => 'text/javascript; charset=utf-8',
    'mjs' => 'text/javascript; charset=utf-8',
    'json' => 'application/json; charset=utf-8',
    'svg' => 'image/svg+xml; charset=utf-8',
    'png' => 'image/png',
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'gif' => 'image/gif',
    'webp' => 'image/webp',
    'avif' => 'image/avif',
    'ico' => 'image/x-icon',
    'woff2' => 'font/woff2',
    'woff' => 'font/woff',
    'ttf' => 'font/ttf',
    'txt' => 'text/plain; charset=utf-8',
    'md' => 'text/markdown; charset=utf-8',
    'xml' => 'application/xml; charset=utf-8',
    'webmanifest' => 'application/manifest+json; charset=utf-8',
    'pdf' => 'application/pdf',
    'mp4' => 'video/mp4',
    'webm' => 'video/webm',
];
// The type comes from the file that is actually served: / and any directory
// resolve to their index.html, whose name the request path does not carry.
// The .php downloads are the one shape whose extension is not in the table:
// they are source to save, and the header says exactly that.
$extension = strtolower(pathinfo($resolved, PATHINFO_EXTENSION));
if ($isPhpDownload) {
    $contentType = 'text/plain; charset=utf-8';
} elseif (! isset($mime[$extension])) {
    $notFound();
} else {
    $contentType = $mime[$extension];
}

// The twin of an HTML page, and whether the client would rather have it.
// Only an explicit text/markdown counts: a browser's */* never turns a page
// into Markdown. Asked for at least as strongly as text/html, it wins.
$twin = null;
$twinUrl = null;
if ($extension === 'html') {
    $candidate = substr($resolved, 0, -5).'.md';
    if (is_file($candidate)) {
        $twin = $candidate;
        $relative = str_replace(DIRECTORY_SEPARATOR, '/', substr($candidate, strlen($siteRoot)));
        $twinUrl = implode('/', array_map('rawurlencode', explode('/', $relative)));
    }
}
$prefersMarkdown = static function (string $accept): bool {
    $quality = ['text/markdown' => null, 'text/html' => null];
    foreach (explode(',', $accept) as $range) {
        $parts = array_map('trim', explode(';', $range));
        $type = strtolower(array_shift($parts));
        if (! array_key_exists($type, $quality)) {
            continue;
        }
        $q = 1.0;
        foreach ($parts as $parameter) {
            if (preg_match('/^q\s*=\s*([01](?:\.\d{0,3})?)$/i', $parameter, $match)) {
                $q = (float) $match[1];
            }
        }
        $quality[$type] = $q;
    }

    return $quality['text/markdown'] !== null
        && $quality['text/markdown'] > 0
        && $quality['text/markdown'] >= ($quality['text/html'] ?? 0.0);
};

if ($twin !== null && $prefersMarkdown($_SERVER['HTTP_ACCEPT'] ?? '')) {
    $body = file_get_contents($twin);
    if ($body === false) {
        http_response_code(500);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'The page could not be read.';
        exit;
    }
    header('Content-Type: '.$mime['md']);
    header('Content-Location: '.$twinUrl);
    header('Vary: Accept');
    header('Cache-Control: no-cache');
    header('Content-Length: '.strlen($body));
    if ($method === 'GET') {
        echo $body;
    }
    exit;
}

// HTML: the CSP nonce changes per request, so the page is rewritten on the
// fly and never cached. Every <script start tag without a nonce gets one.
if ($extension === 'html') {
    $body = file_get_contents($resolved);
    if ($body === false) {
        http_response_code(500);
        header('Content-Type: text/plain; charset=utf-8');
        echo 'The page could not be read.';
        exit;
    }
    $nonce = $helmet['nonce'];
    $body = preg_replace_callback(
        '/<script(?=[\s>])([^>]*)>/i',
        static function (array $match) use ($nonce): string {
            if (preg_match('/\bnonce\s*=/i', $match[1])) {
                return $match[0];
            }

            return '<script nonce="'.$nonce.'"'.$match[1].'>';
        },
        $body,
    );
    header('Content-Type: '.$mime['html']);
    if ($twinUrl !== null) {
        header('Link: <'.$twinUrl.'>; rel="alternate"; type="text/markdown"');
        header('Vary: Accept');
    }
    header('Cache-Control: no-cache');
    header('Content-Length: '.strlen($body));
    if ($method === 'GET') {
        echo $body;
    }
    exit;
}

// Everything else: a stable identity, and a 304 when the client already
// holds this copy. Fingerprinted asset names are their own cache key: the
// hash changes when the bytes change, so the browser may keep the copy for a
// year and never ask again. Every other asset, /v2/ files included, keeps
// the shared one-hour life.
$stat = stat($resolved);
$etag = '"'.sha1($stat['mtime'].'-'.$stat['size']).'"';
$lastModified = gmdate('D, d M Y H:i:s', $stat['mtime']).' GMT';

$ifNoneMatch = $_SERVER['HTTP_IF_NONE_MATCH'] ?? '';
$matches = $ifNoneMatch !== ''
    && ($ifNoneMatch === '*' || in_array($etag, array_map('trim', explode(',', $ifNoneMatch)), true));
if ($matches) {
    http_response_code(304);
    header('ETag: '.$etag);
    header('Last-Modified: '.$lastModified);
    exit;
}

// name-HASH with an eight-or-more-character hash, under /assets/ or
// /docs/assets/, in one of the fingerprinted types.
$assetName = pathinfo($resolved, PATHINFO_FILENAME);
$isFingerprinted = in_array($extension, ['js', 'css', 'mjs', 'woff2', 'svg'], true)
    && (str_starts_with($path, '/assets/') || str_starts_with($path, '/docs/assets/'))
    && preg_match('/[-.][A-Za-z0-9_-]{8,}$/', $assetName) === 1;

header('Content-Type: '.$contentType);
header('ETag: '.$etag);
header('Last-Modified: '.$lastModified);
header('Cache-Control: '.($isFingerprinted
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=3600'));
header('Content-Length: '.$stat['size']);
if ($method === 'GET') {
    readfile($resolved);
}
