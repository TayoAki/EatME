#!/usr/bin/env python3
"""Find CC0 and public-domain photos for screenshots (Openverse: Wikimedia Commons, Flickr, rawpixel, StockSnap…).

  python3 -I find_photos.py --query "poke bowl" --query "salmon bowl" --orientation portrait --out /tmp/photos
  python3 -I find_photos.py --out /tmp/photos --get 3 --get 11       # the chosen ones, at up to 1920 px

Search writes <out>/candidates.json, <out>/credits.tsv, thumbnails in <out>/thumbs/ and <out>/sheet.jpg (labeled
with each candidate's index; needs ImageMagick). --get downloads candidates to <out>/full/<index>.jpg. Only CC0
and public-domain marks are searched; still open each chosen photo's page and check its license and content.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

UA = {'User-Agent': 'photo-search/1.0 (generic client)'}
WIKI_WIDTHS = (960, 1280, 1920)  # Wikimedia serves thumbnails only at standard widths


def get(url, tries=5):
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90) as res:
                return res.read()
        except urllib.error.HTTPError as error:
            # 429: rate limited (Wikimedia does this a lot); 5xx: try again. Anything else is final.
            if error.code not in (429, 500, 502, 503, 504) or attempt == tries - 1:
                raise
            wait = 10 * (attempt + 1) if error.code == 429 else 3
            print(f'  {error.code}, waiting {wait}s: {url[:90]}', file=sys.stderr)
            time.sleep(wait)


def wiki_thumb(url, width):
    """https://upload.wikimedia.org/wikipedia/commons/a/ab/Name.jpg → …/commons/thumb/a/ab/Name.jpg/960px-Name.jpg"""
    match = re.match(r'(https://upload\.wikimedia\.org/wikipedia/commons)/(\w/\w\w)/([^/]+)$', url)
    if not match:
        return None
    base, hashed, name = match.groups()
    return f'{base}/thumb/{hashed}/{name}/{width}px-{name}'


def search(args):
    found, seen = [], set()
    for query in args.query:
        params = {'q': query, 'license': 'cc0,pdm', 'page_size': args.per_query, 'mature': 'false'}
        if args.orientation:
            params['aspect_ratio'] = {'portrait': 'tall', 'landscape': 'wide', 'square': 'square'}[args.orientation]
        data = json.loads(get('https://api.openverse.org/v1/images/?' + urllib.parse.urlencode(params)))
        for item in data.get('results', []):
            if item['id'] in seen or (item.get('width') or 0) < args.min_width:
                continue
            seen.add(item['id'])
            found.append({
                'index': len(found), 'query': query, 'id': item['id'], 'title': item.get('title') or '',
                'creator': item.get('creator') or '', 'license': f"{item.get('license', '')} {item.get('license_version') or ''}".strip(),
                'width': item.get('width'), 'height': item.get('height'), 'source': item.get('source'),
                'page': item.get('foreign_landing_url'), 'url': item.get('url'), 'thumb': item.get('thumbnail'),
            })
    return found


def save_thumb(item, folder):
    path = os.path.join(folder, f"{item['index']:02d}.jpg")
    for url in filter(None, [item['thumb'], wiki_thumb(item['url'] or '', 960), item['url']]):
        try:
            data = get(url, tries=2)
        except Exception:  # noqa: BLE001 - try the next source
            continue
        with open(path, 'wb') as f:
            f.write(data)
        # Small and JPEG, whatever came back.
        subprocess.run(['convert', path, '-resize', '480x480>', '-quality', '85', path], check=False)
        return path
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--query', action='append', default=[], help='what to look for (repeatable)')
    parser.add_argument('--orientation', choices=['portrait', 'landscape', 'square'])
    parser.add_argument('--min-width', type=int, default=1200)
    parser.add_argument('--per-query', type=int, default=20)
    parser.add_argument('--get', type=int, action='append', default=[], help='download candidate <index> at full size')
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    os.makedirs(args.out, exist_ok=True)
    candidates_file = os.path.join(args.out, 'candidates.json')

    if args.get:
        candidates = json.load(open(candidates_file))
        os.makedirs(os.path.join(args.out, 'full'), exist_ok=True)
        for index in args.get:
            item = candidates[index]
            width = item.get('width') or 0
            urls = [wiki_thumb(item['url'], w) for w in WIKI_WIDTHS if w <= width][::-1] + [item['url']]
            for url in filter(None, urls):
                try:
                    data = get(url)
                except Exception as error:  # noqa: BLE001
                    print(f'  {index}: {error} ({url[:80]})', file=sys.stderr)
                    continue
                path = os.path.join(args.out, 'full', f'{index:02d}.jpg')
                with open(path, 'wb') as f:
                    f.write(data)
                size = subprocess.run(['identify', '-format', '%wx%h', path], capture_output=True, text=True).stdout
                print(f"{index}: {size} {item['license']} — {item['title'][:60]} — {item['page']}")
                break
        return

    if not args.query:
        parser.error('give --query (or --get after a search)')
    candidates = search(args)
    json.dump(candidates, open(candidates_file, 'w'), indent=1)
    with open(os.path.join(args.out, 'credits.tsv'), 'w') as f:
        f.write('index\ttitle\tcreator\tlicense\tsize\tpage\tfile\n')
        for c in candidates:
            f.write(f"{c['index']}\t{c['title']}\t{c['creator']}\t{c['license']}\t{c['width']}x{c['height']}\t{c['page']}\t{c['url']}\n")
    thumbs = os.path.join(args.out, 'thumbs')
    os.makedirs(thumbs, exist_ok=True)
    tiles = []
    for c in candidates:
        path = save_thumb(c, thumbs)
        if path:
            tiles += ['-label', f"{c['index']} · {c['width']}x{c['height']} · {c['license']}", path]
        print(f"{c['index']:>3} {c['width']}x{c['height']:<5} {c['license']:<8} {c['source']:<16} {c['title'][:50]}")
    if tiles:
        sheet = os.path.join(args.out, 'sheet.jpg')
        subprocess.run(['montage', *tiles, '-tile', '5x', '-geometry', '300x300+6+6', '-pointsize', '16',
                        '-background', '#eeeeee', sheet], check=True)
        print('sheet', sheet)


if __name__ == '__main__':
    main()
