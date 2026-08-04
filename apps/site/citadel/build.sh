#!/bin/bash
# Nothing to build in the container.
#
# The Citadel php-apache base image has no Node, and this application is a
# static site produced by `pnpm --filter @waynestate/wayne-ui-site build`
# before it reaches here. public/ is the finished artefact.
set -e
echo "wayne-ui-site: static build, nothing to compile on PHP $(php -v | head -1)"
