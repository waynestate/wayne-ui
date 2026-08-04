# The WayneUI showcase site, served the way Citadel serves it.
#
# READ THIS BEFORE ASSUMING CITADEL USES THIS FILE. IT DOES NOT.
#
# Citadel generates its own Dockerfile, docker-compose.yml and CitadelFile on
# the deployment host from the dashboard wizard's saved configuration, next to
# a clone of the application repository
# (citadel/bootstrap/lib/commands/Build.php). An application repository
# contributes source, a build script, a health check and a document root, and
# nothing else. See README.md in this directory for the wizard settings.
#
# This file exists for one reason: to run the exact tree that
# scripts/pack-citadel.mjs produces, under Apache, with the same document root
# and the same .htaccess, on a machine that is not Citadel. Without it the only
# way to find out whether the vhost, the MIME types, the cache headers or the
# Content-Security-Policy are right is to deploy and see.
#
# Two deliberate differences from the generated one:
#
#   1. `php:8.3-apache` rather than `citadel/php-apache:8.3`. The Citadel image
#      is built locally on the deployment hosts from
#      citadel/build-images/citadel-php8.3-apache.dockerfile and is not on any
#      registry. Both are Debian with Apache and mod_php, and nothing this site
#      serves is PHP, so for checking Apache behaviour they are equivalent.
#
#   2. The site is copied in rather than bind-mounted. Citadel mounts
#      ./src/ at /citadel/src/ so a redeploy is a git pull. Copying keeps this
#      image self-contained.
#
# Build and run:
#   pnpm --filter @waynestate/wayne-ui-site build
#   docker build -t wayne-ui-site apps/site
#   docker run --rm -p 8080:80 wayne-ui-site

FROM php:8.3-apache

# The generated Dockerfile passes these as build args and re-exports them as
# ENV. vhost.conf reads both, so they are named identically here.
ARG CITADEL_PUBLIC_DIR=/citadel/src/public/
ARG CITADEL_SERVER_NAME=wayne-ui.localhost

ENV CITADEL_PUBLIC_DIR=${CITADEL_PUBLIC_DIR} \
    CITADEL_SERVER_NAME=${CITADEL_SERVER_NAME} \
    APACHE_LOG_DIR=/citadel/logs/apache

# Citadel's own image (citadel/build-images/citadel-php8.3-apache.dockerfile)
# only enables mpm_prefork and rewrite. It does not enable headers, and this
# used to enable headers anyway, which meant this harness certified the
# Cache-Control, CORS and Content-Security-Policy in .htaccess as working when
# the real deployment target silently drops all of them: <IfModule> skips its
# contents rather than erroring when a module is missing, so the site looks
# healthy either way. Matching Citadel's module set here means this harness
# fails the same way Citadel does, which is the only way it is honest about
# what it checks. See CITADEL-HANDOFF.md at the repository root.
RUN a2enmod rewrite

# The same vhost Citadel copies out of build-applications/, reproduced here so
# this image and the deployed one resolve the document root the same way.
COPY <<'VHOST' /etc/apache2/sites-available/vhost.conf
ServerName ${CITADEL_SERVER_NAME}
<VirtualHost *:80>
        ServerAdmin webmaster@localhost
        DocumentRoot ${CITADEL_PUBLIC_DIR}
        <Directory ${CITADEL_PUBLIC_DIR}>
            Options FollowSymLinks
            AllowOverride All
            Require all granted
        </Directory>

        LogLevel info

        ErrorLog "|/usr/bin/rotatelogs -n 2 ${APACHE_LOG_DIR}/error.log 5M"
        CustomLog "|/usr/bin/rotatelogs -n 2 ${APACHE_LOG_DIR}/access.log 5M" combined
</VirtualHost>
VHOST

RUN a2dissite 000-default && a2ensite vhost

WORKDIR /citadel/src

# citadel/ is what scripts/pack-citadel.mjs produced: public/, build.sh,
# health-check and logs/. It is the deployment repository's entire contents.
COPY citadel/ /citadel/src/

RUN mkdir -p /citadel/logs/apache \
    && chmod +x /citadel/src/build.sh /citadel/src/health-check \
    && /bin/sh /citadel/src/build.sh

EXPOSE 80

# The generated Dockerfile emits this from the wizard's health check field.
HEALTHCHECK --interval=5m --timeout=15s CMD ./health-check
