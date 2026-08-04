# Citadel handoff

Written for whoever picks up `/Users/ck7939/Development/citadel`. You have none
of the WayneUI context, so this carries all of it. Nothing in the citadel repo
has been changed; this side only read it. The fix belongs there.

## What is wrong

Every application citadel deploys on a PHP-Apache image can put header
directives in a `.htaccess`, and every one of those directives is silently
skipped, because the module they depend on is never enabled. The application
still builds, still deploys, and still serves 200s. It just does not carry a
Content-Security-Policy, a Cache-Control, a CORS header, or anything else that
depends on `mod_headers`, and there is nothing in the logs or the health check
to say so.

WayneUI's showcase site hit this first: `wayneui.apps.wayne.edu`, deployed
from `apps/site/citadel/` in this repository, ships a `.htaccess` with a CSP,
`X-Content-Type-Options`, `Referrer-Policy` and cache headers, all wrapped in
`<IfModule mod_headers.c>`. On the real deployment the module is not there, so
none of it applies, and the site looks completely healthy while carrying none
of its own security headers.

## Where, exactly

`build-images/citadel-php8.3-apache.dockerfile`, line 98:

```
RUN a2dismod mpm_event && a2enmod mpm_prefork && a2enmod rewrite && a2ensite vhost
```

That is the only module line in the file. It disables the event MPM, enables
prefork, enables rewrite, and enables the vhost. It never enables `headers`,
and Debian's Apache package does not enable it by default either.

The same file sets `AllowOverride All` for `<Directory /var/www/>` around line
111, inside the here-doc that writes `docker-php.conf`. That part is correct
and is why a `.htaccess` in an application's document root is read and applied
at all. The gap is only the missing module, not the override permission.

## How this was established

Measured, not inferred, for the 8.3 image specifically:

```
docker run --rm debian:bullseye-slim bash -c \
  "apt-get update -qq && apt-get install -y -qq apache2 --no-install-recommends && ls /etc/apache2/mods-enabled/"
```

The output has no `headers.load`. It has `access_compat`, `alias`,
`auth_basic`, `authn_core`, `authn_file`, `authz_core`, `authz_host`,
`authz_user`, `autoindex`, `deflate`, `dir`, `env`, `filter`, `mime`,
`mpm_event`, `negotiation`, `reqtimeout`, `setenvif`, `status`, and that is
all. `headers` is not part of Debian's default apache2 install on bullseye,
and `citadel-php8.3-apache.dockerfile` does not add it.

Also measured: building `wayne-ui-2.0/apps/site/Dockerfile` (a local harness
that reproduces this exact vhost and `.htaccess` shape, described below) with
Citadel's real module set and curling the running container shows the CSP,
`X-Content-Type-Options`, `Referrer-Policy` and `Cache-Control` headers
genuinely absent from the response, while the same request against the same
image with `mod_headers` enabled returns all of them. That converts "the
`.htaccess` should not work" into "the `.htaccess` does not work, watched over
HTTP."

Inferred, not measured: every other PHP-Apache build image in this repository
(`citadel-php7.2-apache.dockerfile` through `citadel-php8.2-apache.dockerfile`
and the `r1`/`r3` variants) has the identical
`a2dismod mpm_event && a2enmod mpm_prefork && a2enmod rewrite && a2ensite vhost`
line and never enables `headers` either. This was read, not run against a
container, for every version other than 8.3. Given Debian's apache2 packaging
has shipped the same default module set across stretch, buster and
bullseye-slim (the three bases these files use), there is no reason to expect
a different result, but it has only been measured on one of them.

## The fix

One line, in `build-images/citadel-php8.3-apache.dockerfile`, changing:

```
RUN a2dismod mpm_event && a2enmod mpm_prefork && a2enmod rewrite && a2ensite vhost
```

to:

```
RUN a2dismod mpm_event && a2enmod mpm_prefork && a2enmod rewrite && a2enmod headers && a2ensite vhost
```

The same one-word change applies to every other `citadel-php*-apache.dockerfile`
that carries the identical line, if the intent is to fix this for every
application rather than only the one that happened to notice.

## What else this affects

This is not a WayneUI-only defect. Any application citadel has ever deployed
on one of these images that ships a `.htaccess` with a `Header` directive,
inside or outside an `<IfModule>` guard, is affected the same way:

- Wrapped in `<IfModule mod_headers.c>`, same as WayneUI: the directive is
  silently skipped, and the application looks healthy with the header simply
  absent.
- Not wrapped in an `<IfModule>` guard: Apache refuses the directive as
  unrecognised, and that application has been serving a 500 on every request
  under that `.htaccess` since the day it was deployed, which is a much louder
  and probably already-noticed failure, but is worth a search across
  applications regardless, since a 500 under one path of a larger site can go
  unnoticed if the rest of the site still resolves.

Anything relying on `mod_headers` for a security header, a cache directive, or
a CORS header on any citadel-hosted application should be treated as suspect
until this is fixed and until each application is reverified.

## How to verify the fix

After adding `a2enmod headers` to the image:

1. Rebuild the image and redeploy an application with a `.htaccess` that sets
   a header, WayneUI or otherwise.
2. `curl -I` a path under that document root and confirm the header is
   present. For WayneUI specifically, `curl -I https://wayneui.apps.wayne.edu/`
   should show `Content-Security-Policy`, `X-Content-Type-Options` and
   `Referrer-Policy`, and `curl -I https://wayneui.apps.wayne.edu/v2/wayne-ui.css`
   should additionally show `Cache-Control: public, max-age=31536000, immutable`
   and `Access-Control-Allow-Origin: *`. The versioned assets live under `/v2/`,
   not at the root of that host, and it is the `/v2/` directory that carries the
   CORS header.
3. On the WayneUI side, `apps/site/citadel/health-check` now asserts
   `apache2ctl -M | grep -q headers_module` as part of its Docker
   `HEALTHCHECK`. A citadel deployment with the fix in place reports healthy;
   one without it reports unhealthy instead of looking fine, which is the
   detection this defect did not have before. That check runs inside the
   application's own container and needs nothing from citadel beyond the
   module actually being enabled.

## What WayneUI needs from citadel for the CDN work

Separately from the bug: `https://wayneui.apps.wayne.edu/v2/` is being used as a
CDN by WayneUI's other consumers. `wayne-ui-theme.js` is moving to `fetch`-ing
the icon sprite from that URL at run time rather than requiring every consumer
to download a copy into their own asset folder, because an SVG `<use>` cannot
resolve a fragment on another origin but `fetch` can. Two things follow from
that, and both are now handled or documented on the WayneUI side:

- The `fetch` needs `Access-Control-Allow-Origin` on that response, which
  needs `mod_headers`, which is this defect. `apps/site/citadel/public/v2/.htaccess`
  now sets `Access-Control-Allow-Origin: "*"` on that directory, but it is
  wrapped in the same `<IfModule mod_headers.c>` guard and will not take
  effect until the module is enabled.
- The CSP on `wayneui.apps.wayne.edu` itself is `default-src 'self'` with no
  `img-src`, `script-src` or `style-src` pointed anywhere else, because that
  site loads nothing external and its own policy should stay exactly that
  strict. Nothing about that changes for citadel. What changes is on every
  *consumer* of the CDN: their own CSP needs `connect-src` to include
  `https://wayneui.apps.wayne.edu` for the `fetch` to be permitted at all, on top of
  whatever already allows the stylesheet and the theme script tag. That is a
  line for WayneUI's own consumer documentation to carry, not a citadel
  change, and every consumer guide under `apps/docs/guide/` now carries it.
  The reasoning is recorded in `ADR/ADR-0011-icon-sprite-fetched-and-injected-at-runtime.md`.

Nothing above needs a citadel-side change beyond the one `a2enmod headers`
line. The `AllowOverride All` and `.htaccess` mechanism already work exactly as
they should once the module is present.
