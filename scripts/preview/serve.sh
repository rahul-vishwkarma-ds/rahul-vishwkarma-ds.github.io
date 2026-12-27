#!/usr/bin/env bash
# Local preview of the site at http://localhost:4000, built like the published one. Also writes _site/.
# Theme JavaScript and _config.yml changes need a restart; other edits rebuild on their own.
set -euo pipefail
cd "$(dirname "$0")/../.."
npx --yes uglify-js assets/js/plugins/jquery.greedy-navigation.js assets/js/_main.js assets/js/theme.js -c -m -o assets/js/main.min.js
exec docker run --rm --init -p 127.0.0.1:4000:4000 --user "$(id -u):$(id -g)" \
  -e HOME=/tmp -e BUNDLE_PATH=/srv/vendor/bundle -e JEKYLL_ENV=production \
  -v "$PWD":/srv -w /srv ruby:3.3 sh -c \
  'bundle install && bundle exec jekyll serve -H 0.0.0.0 -P 4000 --config _config.yml,scripts/preview/_config_preview.yml'
