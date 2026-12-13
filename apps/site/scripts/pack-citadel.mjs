#!/usr/bin/env node
/**
 * Assemble the directory Citadel actually deploys.
 *
 * Citadel does not read a Dockerfile out of an application repository. Its
 * dashboard wizard writes the configuration, and the host generates
 * `Dockerfile`, `docker-compose.yml` and `CitadelFile` next to a clone of the
 * repo (bootstrap/lib/commands/Build.php). What the repository has to provide
 * is the shape those templates expect:
 *
 *   public/        the document root, `DocumentRoot ${CITADEL_PUBLIC_DIR}`
 *   build.sh       copied into the image and run during docker build
 *   health-check   the Docker HEALTHCHECK command, required for a web app
 *   logs/          a writable directory, kept in git by .gitkeep
 *
 * The base image is `citadel/php-apache:8.3`, which is the only family that
 * gets `build-applications/vhost.conf`, a DocumentRoot and `EXPOSE 80`. It has
 * no Node, so the site cannot be built inside the container. This directory is
 * the built artefact, produced here and pushed to the deployment repository.
 *
 * There is also a Dockerfile at apps/site/Dockerfile. Citadel will not use it.
 * It exists so this exact tree can be served locally on a stock
 * `php:8.3-apache` with the same vhost shape, which is the only way to check
 * the Apache side without the platform.
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { verifyReleases } from '../../../scripts/php-releases.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const APP = join(HERE, '..')
const DIST = join(APP, 'dist')
const OUT = join(APP, 'citadel')

if (!existsSync(join(DIST, 'index.html'))) {
  throw new Error('Run `vite build` first: apps/site/dist/index.html is missing.')
}

/**
 * The documentation is part of this artefact, not a second deployment.
 *
 * scripts/pack-docs.mjs puts it in dist/docs before this runs. Checking for it
 * here as well is not redundant: this is the script that decides what ships,
 * and a build where the docs step was skipped or reordered would otherwise pack
 * a site whose entire Docs section 404s and say nothing about it.
 */
if (!existsSync(join(DIST, 'docs', 'index.html'))) {
  throw new Error(
    'apps/site/dist/docs is missing. The documentation ships inside this artefact at ' +
      '/docs; run `node scripts/pack-docs.mjs` (the package build script does) before packing.',
  )
}

/**
 * Earlier PHP releases stay published.
 *
 * The wipe below replaces this directory wholesale, and the released files
 * under public/v2/releases are committed precisely so they survive it. They
 * are moved out of the way for the duration of the replace and put back after
 * it, the same bargain copy-assets.mjs makes for public/. A crashed run leaves
 * the stash behind; the next run clears it before stashing again.
 */
const RELEASES_OUT = join(OUT, 'public', 'v2', 'releases')
const RELEASE_STASH = join(APP, '.citadel-releases-stash')
if (existsSync(RELEASES_OUT)) {
  rmSync(RELEASE_STASH, { recursive: true, force: true })
  cpSync(RELEASES_OUT, RELEASE_STASH, { recursive: true })
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'logs'), { recursive: true })
cpSync(DIST, join(OUT, 'public'), { recursive: true })
writeFileSync(join(OUT, 'logs', '.gitkeep'), '')

if (existsSync(RELEASE_STASH)) {
  cpSync(RELEASE_STASH, RELEASES_OUT, { recursive: true })
  rmSync(RELEASE_STASH, { recursive: true, force: true })
}
verifyReleases(RELEASES_OUT)

/**
 * A no-op build step.
 *
 * The wizard's build script field is optional, but every Citadel application
 * has one and a missing file is harder to diagnose than an empty one. The base
 * image has no Node, so nothing can be compiled here; the compiled site is
 * already in public/.
 */
writeFileSync(
  join(OUT, 'build.sh'),
  `#!/bin/bash
# Nothing to build in the container.
#
# The Citadel php-apache base image has no Node, and this application is a
# static site produced by \`pnpm --filter @waynestate/wayne-ui-site build\`
# before it reaches here. public/ is the finished artefact.
set -e
echo "wayne-ui-site: static build, nothing to compile on PHP $(php -v | head -1)"
`,
  { mode: 0o755 },
)

/**
 * The health check.
 *
 * Required by the wizard for anything that handles web requests, and run as a
 * Docker HEALTHCHECK inside the container rather than as an HTTP probe. It
 * checks the document root has the file Apache would serve, which is the thing
 * that is actually capable of going wrong: a clone that half-completed, or a
 * public path pointed at the wrong directory.
 *
 * Deliberately not a curl to localhost. That would report Apache is up, which
 * Docker already knows, and would need curl in the image.
 *
 * One file per thing that is assembled separately, because each of them can go
 * missing on its own without touching the others:
 *
 *   public/index.html                        the Vite build
 *   public/components/index.html             a second page of it
 *   public/v2/wayne-ui.css                   the CDN copy, from packages/css
 *   public/v2/wayne-ui.php                   the standalone PHP, pinned per release under /v2/releases/
 *   public/examples/index.html               the verbatim template demo
 *   public/docs/index.html                   the documentation build
 *   public/docs/guide/static-html/index.html a folded documentation page
 *
 * The last one earns its place twice over. It proves the documentation is more
 * than its home page, and it proves the fold in
 * apps/docs/scripts/fold-clean-urls.mjs happened: if that page were still a
 * flat guide/static-html.html, the clean URL the site links would need
 * mod_rewrite to resolve, and this is the check that says so before anyone
 * clicks.
 *
 * The mod_headers check below is here for the same reason, not as a curl to
 * localhost either. The .htaccess this script writes wraps every Cache-Control,
 * CORS and security header in <IfModule mod_headers.c>, and <IfModule> does not
 * error when the module is missing, it just skips its contents. Citadel's base
 * image (build-images/citadel-php8.3-apache.dockerfile in the citadel repo)
 * does not enable mod_headers, so a deploy there would serve with none of those
 * headers and still look completely healthy under the checks above. Asking
 * Apache directly whether the module is loaded, with the same apache2ctl this
 * image already ships, catches that the moment the container starts instead of
 * leaving it to whoever notices the CSP is missing. See CITADEL-HANDOFF.md at
 * the repository root for the actual fix, which belongs in Citadel, not here.
 */
writeFileSync(
  join(OUT, 'health-check'),
  `#!/bin/sh
# Exit 0 if the document root has something to serve, 1 otherwise.
#
# Resolves everything against its own location rather than the working
# directory. Citadel runs it from the project root, where this directory is
# several levels down, so paths written relative to the caller all miss and the
# check fails for the wrong reason.
set -e
cd "$(dirname "$0")"
test -r ./public/index.html
test -r ./public/components/index.html
test -r ./public/v2/wayne-ui.css
test -r ./public/v2/wayne-ui.php
test -r ./public/examples/index.html
test -r ./public/docs/index.html
test -r ./public/docs/guide/static-html/index.html

# The documentation's 404 mapping. This one is checked because it went missing
# for real: the file is written here but was never committed, so production
# answered wrong documentation URLs with Apache's stock error page, unstyled and
# with no way back, while every test passed.
test -r ./public/docs/.htaccess

# mod_headers must be loaded, or .htaccess silently drops every Cache-Control,
# CORS and security header it sets. See CITADEL-HANDOFF.md at the repository
# root.
apache2ctl -M 2>/dev/null | grep -q headers_module

# mod_dir must be loaded, or DirectoryIndex is not a directive Apache knows and
# every page of this site is a directory with no index. Debian enables it by
# default and the showcase site has relied on it since it first deployed, so
# this is not the same bet mod_headers turned out to be. It is asserted anyway,
# because "enabled by default" is what was assumed about mod_headers too, and
# nothing else in this deployment would notice.
apache2ctl -M 2>/dev/null | grep -q dir_module
`,
  { mode: 0o755 },
)

/**
 * Apache configuration for the document root.
 *
 * The vhost sets `AllowOverride All`, so this is the supported place for an
 * application to say anything about how its own files are served. Three
 * things, and nothing that changes what is served:
 *
 *   - immutable caching for the fingerprinted assets Vite emits, and none for
 *     the documents, which is the whole point of fingerprinting;
 *   - the correct type on .mjs and .woff2, which Debian's mime.types still
 *     gets wrong on some builds;
 *   - no directory listings, belt and braces with the vhost.
 *
 * There is no rewrite rule and no fallback, and there is not one for the
 * documentation under /docs either. Every page in this document root, on both
 * halves of it, is a real index.html inside a real directory. The showcase site
 * is a multi-page Vite build for that reason, and the documentation is folded
 * into the same shape by apps/docs/scripts/fold-clean-urls.mjs after VitePress
 * has rendered it. Nothing here depends on a module that can be absent.
 *
 * This file applies to /docs as well, since Apache reads the .htaccess in the
 * document root for everything below it. That is intended: the documentation
 * wants the same security headers and the same caching, and its assets are
 * fingerprinted by the same Vite the rest of the site uses.
 *
 * The <IfModule mod_headers.c> guard stays, on purpose, even though it is the
 * reason a missing mod_headers on Citadel would go unnoticed (see
 * CITADEL-HANDOFF.md). Dropping the guard would make every one of these
 * headers a hard requirement: the first request after a deploy without
 * mod_headers would 500 on an unrecognised `Header` directive, and a missing
 * cache header is not worth taking the whole site down over. The health-check
 * above asserts the module is actually loaded instead, which fails the
 * deploy's health status loudly without turning an absent header into an
 * outage. The real fix is enabling the module on Citadel's image; this is
 * belt and braces for as long as that has not happened yet.
 */
writeFileSync(
  join(OUT, 'public', '.htaccess'),
  `Options -Indexes
DirectoryIndex index.html

AddType application/javascript .mjs
AddType font/woff2 .woff2
AddType image/svg+xml .svg

# A directory asked for without its trailing slash gets sent to the canonical
# URL by mod_dir, which builds that redirect out of the scheme Apache believes
# it is serving. Something in front terminates TLS here, so Apache believes
# http, and an https request for /components answers 301 to http://, which the
# proxy then has to bounce back to https. The reader arrives in the right place
# and nothing looks wrong, having made one unencrypted request on the way.
#
# Answering here instead, while the forwarded scheme is still readable, keeps
# that hop off the wire. It cannot make things worse: if the proxy sends no such
# header the condition never matches and mod_dir keeps doing exactly what it
# does today. A URI that already ends in a slash fails the last condition, so
# this cannot chase its own tail.
#
# Guarded for the same reason the header block below is. An unrecognised
# Rewrite directive is a 500, and one saved round trip is not worth the site.
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteCond %{HTTP:X-Forwarded-Proto} =https
    RewriteCond %{REQUEST_FILENAME} -d
    RewriteCond %{REQUEST_URI} !/$
    RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI}/ [R=301,L]
</IfModule>

<IfModule mod_headers.c>
    # Fingerprinted by Vite, on both halves of the site. The name changes when
    # the bytes change, so these never need revalidating.
    #
    # The exception is v2/, whose filenames are fixed because other people's
    # applications link them by name. Those are versioned by the v2 prefix
    # instead: a breaking change becomes v3 and the old URL keeps serving the
    # old bytes, which is the same promise by a different mechanism.
    #
    # svg was missing from this list and nothing noticed, because a missing
    # cache header is invisible from a browser and from every test here. It
    # meant the two files every consuming page fetches on load, the icon sprite
    # and the marks, were the only assets served uncached, revalidated on every
    # page view of every application using the CDN.
    <FilesMatch "\\.(js|mjs|css|woff2|svg)$">
        Header set Cache-Control "public, max-age=31536000, immutable"
    </FilesMatch>

    # Documents are not fingerprinted and point at the assets above, so a
    # stale one would keep serving assets that no longer exist. Every page on
    # this site is an index.html inside a directory, showcase and documentation
    # alike, so this one pattern covers all of them.
    <FilesMatch "\\.html$">
        Header set Cache-Control "no-cache"
    </FilesMatch>

    # The site loads nothing from anywhere else. The template previews are
    # same-origin iframes; frame-ancestors 'self' keeps it that way.
    #
    # font-src allows data: because Vite inlines a woff2 under its asset
    # limit as a data URI, and 'self' alone blocks it. The page then renders
    # in a fallback face in production and in Lato everywhere else, which is
    # the sort of difference nobody notices until a screenshot arrives.
    #
    # script-src does NOT allow 'unsafe-eval', and that is load-bearing. Vue's
    # runtime template compiler calls new Function, so the component gallery
    # would be blank under this policy. The samples are compiled to render
    # functions at build time instead. 'unsafe-inline' is still needed for the
    # theme script that runs before first paint.
    Header always set X-Content-Type-Options "nosniff"
    Header always set Referrer-Policy "strict-origin-when-cross-origin"
    Header always set Content-Security-Policy "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'"
</IfModule>
`,
)

/**
 * CORS for the one directory this site serves to other origins.
 *
 * public/v2/ is not a page of this site, it is the built output of
 * packages/css, copied in verbatim by copy-assets.mjs, which also publishes
 * the standalone PHP file beside it, floating and per release. It is also
 * what a consumer links from the CDN, at
 * `https://wayneui.apps.wayne.edu/v2/`, so the file they link is byte for
 * byte the file this site serves and there is no second copy to keep in step.
 *
 * The version sits in the path rather than in the hostname. That was the other
 * way around while this hostname was only ever going to serve assets, and it
 * stopped being true when the showcase and the documentation moved here: the
 * root is a page now, so the assets need a home of their own.
 *
 * A consumer can still treat it as a download instead: a curl into their own
 * assets folder, committed to their own repository, same-origin from then on.
 *
 * wayne-ui-theme.js is moving to fetching the icon sprite from that URL
 * directly at run time instead, because an SVG `<use>` cannot resolve a
 * fragment on another origin but `fetch` can. A browser enforces CORS on that
 * fetch exactly as it would on any other cross-origin request, so this
 * directory needs Access-Control-Allow-Origin or the fetch fails everywhere
 * except on this site itself.
 *
 * `*` and not a specific origin: nothing under v2/ is private, nothing varies
 * by who is asking, and the whole point of the directory is that any WayneUI
 * consumer, on any domain, can read it. That is what a public CDN asset is.
 * Scoped to this directory only, not the document root: the rest of the site
 * is pages, not assets meant for another origin to load, and there is no
 * reason to advertise them as fair game for a cross-origin fetch.
 *
 * A consumer's own Content-Security-Policy still has to allow the request:
 * CORS says the server permits it, `connect-src` on the consumer's page says
 * the browser will attempt it at all. That is a note for the consumer's docs,
 * not a header this site can set on someone else's page.
 *
 * The .php files under v2/ are downloads, not pages: other apps fetch them
 * and keep the source in their own repositories. They are therefore served as
 * plain text and never executed. mod_php would otherwise run wayne-ui.php,
 * answer with an empty 200, and the consumer would commit a blank file to
 * their repository with a straight face.
 */
writeFileSync(
  join(OUT, 'public', 'v2', '.htaccess'),
  `<IfModule mod_headers.c>
    Header set Access-Control-Allow-Origin "*"
</IfModule>
<IfModule mod_php.c>
    php_flag engine off
</IfModule>
<IfModule mod_php8.c>
    php_flag engine off
</IfModule>
<FilesMatch "\\.php$">
    SetHandler default-handler
    ForceType text/plain
</FilesMatch>
`,
)

/**
 * The documentation's own 404 page.
 *
 * `404.html` is built and packed with the rest of the documentation and was
 * unreachable, because nothing pointed Apache at it, so a mistyped
 * documentation URL got the server's default body instead.
 *
 * It has to live here rather than in the root configuration because
 * ErrorDocument is per directory, and this document root serves two halves: the
 * showcase at the top and the documentation beneath it. One directive at the
 * root could only ever name one of them.
 *
 * Unguarded, unlike the header rules above. ErrorDocument is core Apache rather
 * than a module, so there is nothing here to silently skip.
 */
writeFileSync(
  join(OUT, 'public', 'docs', '.htaccess'),
  `ErrorDocument 404 /docs/404.html

# The DataTable page was published at /docs/components/table/ for its first two
# days, until the slug was aligned with the gallery and the registry, which both
# said data-table. VitePress has no redirect layer of its own and the page
# generator deletes any stub whose slug it does not know, so the move lives
# here, at the server, which is the one place a rename can be honest about
# where the page went. Redirect is core Apache, nothing to silently skip.
Redirect 301 /docs/components/table/ /docs/components/data-table/
Redirect 301 /docs/components/table /docs/components/data-table/
`,
)

console.log(`site: packed apps/site/citadel/ for deployment. Document root is ./public/.`)
