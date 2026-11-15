#!/usr/bin/env python3
"""Download competitors' current App Store screenshots and put them side by side.

Uses Apple's public iTunes Search and Lookup APIs (no key). Writes <out>/apps.json, <out>/img/<app>-<n>.<ext> and
<out>/sheet-<n>.jpg contact sheets (one row of up to 4 screenshots per app, 4 apps per sheet; needs ImageMagick).

  python3 -I competitor_shots.py --term "calorie counter" --term "macro tracker" --limit 6 --out /tmp/research
  python3 -I competitor_shots.py --id 6480417616 --id 341232718 --out /tmp/research
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request

UA = {'User-Agent': 'store-research/1.0'}


def get(url, tries=4):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as res:
                return res.read()
        except Exception as error:  # noqa: BLE001 - retry anything, then give up
            if attempt == tries - 1:
                raise
            print(f'  retry {url[:80]}… ({error})', file=sys.stderr)
            time.sleep(2 ** (attempt + 1))


def search(term, country, limit):
    query = urllib.parse.urlencode({'term': term, 'entity': 'software', 'country': country, 'limit': limit})
    return json.loads(get(f'https://itunes.apple.com/search?{query}'))['results']


def lookup(app_id, country):
    query = urllib.parse.urlencode({'id': app_id, 'country': country})
    return json.loads(get(f'https://itunes.apple.com/lookup?{query}'))['results']


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')[:24] or 'app'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--term', action='append', default=[], help='search words, e.g. "calorie counter" (repeatable)')
    parser.add_argument('--id', action='append', default=[], help='App Store id (repeatable)')
    parser.add_argument('--limit', type=int, default=5, help='apps per search term (default 5)')
    parser.add_argument('--shots', type=int, default=4, help='screenshots per app (default 4)')
    parser.add_argument('--size', default='460x996', help='screenshot size to download, WxH (default 460x996)')
    parser.add_argument('--country', default='us')
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    if not args.term and not args.id:
        parser.error('give --term or --id')

    apps, seen = [], set()
    for term in args.term:
        for app in search(term, args.country, args.limit):
            if app['trackId'] not in seen:
                seen.add(app['trackId'])
                apps.append(app)
    for app_id in args.id:
        for app in lookup(app_id, args.country):
            if app.get('trackId') and app['trackId'] not in seen:
                seen.add(app['trackId'])
                apps.append(app)
    # The listings Apple shows most first.
    apps.sort(key=lambda a: a.get('userRatingCount', 0), reverse=True)

    os.makedirs(os.path.join(args.out, 'img'), exist_ok=True)
    summary = []
    for app in apps:
        name = slug(app['trackName'])
        files = []
        for n, url in enumerate(app.get('screenshotUrls', [])[: args.shots], start=1):
            sized = re.sub(r'/\d+x\d+bb\.(png|jpg|jpeg|webp)$', lambda m: f'/{args.size}bb.{m.group(1)}', url)
            ext = sized.rsplit('.', 1)[-1]
            path = os.path.join(args.out, 'img', f'{name}-{n}.{ext}')
            with open(path, 'wb') as f:
                f.write(get(sized))
            files.append(path)
        summary.append({
            'name': app['trackName'], 'id': app['trackId'], 'seller': app.get('sellerName'),
            'ratings': app.get('userRatingCount'), 'rating': round(app.get('averageUserRating') or 0, 2),
            'version': app.get('version'), 'updated': app.get('currentVersionReleaseDate'),
            'url': app.get('trackViewUrl'), 'screenshots': app.get('screenshotUrls', []), 'files': files,
        })
        print(f"{app.get('userRatingCount', 0):>9} ratings  {app['trackName'][:48]:<48} {len(files)} screenshots")

    with open(os.path.join(args.out, 'apps.json'), 'w') as f:
        json.dump(summary, f, indent=1)

    # One row per app, four apps per sheet: the side-by-side view a shopper sees.
    with_files = [a for a in summary if a['files']]
    for sheet, start in enumerate(range(0, len(with_files), 4), start=1):
        rows = with_files[start:start + 4]
        tiles = []
        for app in rows:
            tiles += app['files'] + ['null:'] * (args.shots - len(app['files']))
        out = os.path.join(args.out, f'sheet-{sheet}.jpg')
        subprocess.run(['montage', *tiles, '-tile', f'{args.shots}x{len(rows)}', '-geometry', '300x650+8+8',
                        '-background', '#ffffff', out], check=True)
        print('sheet', out, '←', ', '.join(a['name'][:20] for a in rows))


if __name__ == '__main__':
    main()
