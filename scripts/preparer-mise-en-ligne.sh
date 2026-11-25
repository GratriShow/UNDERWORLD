#!/bin/sh
# Prépare une copie du jeu prête à téléverser chez l'hébergeur, dans le dossier dist/.
# Usage : sh scripts/preparer-mise-en-ligne.sh https://mon-domaine.fr
# Les fichiers sources ne sont pas modifiés : seules les copies de dist/ reçoivent le domaine.
set -e
URL="${1%/}"
case "$URL" in https://*) ;; *) echo "Donnez l'adresse complète du site, ex. : sh $0 https://underworld-jeu.fr" >&2; exit 1;; esac
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist
cp -R index.html guide.html confidentialite.html mentions-legales.html favicon.ico manifest.webmanifest robots.txt sitemap.xml css js assets dist/
TODAY=$(date +%Y-%m-%d)
for f in dist/*.html dist/robots.txt dist/sitemap.xml; do
  sed -i.bak -e "s#__SITE_URL__#$URL#g" -e "s#__DATE__#$TODAY#g" "$f" && rm "$f.bak"
done
# ads.txt : obligatoire pour AdSense, généré à partir de l'identifiant éditeur
PUB=$(grep -E "^ *client: *'ca-pub-[0-9]+'" js/ads-config.js | grep -o 'pub-[0-9]*' | head -1)
if [ -n "$PUB" ]; then echo "google.com, $PUB, DIRECT, f08c47fec0942fa0" > dist/ads.txt; echo "ads.txt créé ($PUB)."; fi
echo "Copie prête dans dist/ pour $URL"
if grep -l 'class="todo"' dist/*.html >/dev/null 2>&1; then
  echo "ATTENTION : informations à compléter avant publication dans :"; grep -l 'class="todo"' dist/*.html | sed 's#^#  - #'
fi
