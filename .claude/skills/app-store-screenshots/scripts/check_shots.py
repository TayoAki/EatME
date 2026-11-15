#!/usr/bin/env python3
"""Check a folder of store screenshots before uploading: count, exact sizes for the slot, format, no alpha.

  python3 -I check_shots.py store/screenshots/ios-6.9 --slot 6.9
  python3 -I check_shots.py store/screenshots/ios-6.5 --slot 6.5
  python3 -I check_shots.py play/phone --slot play

Slots: 6.9 and 6.5 (iPhone), 13 (iPad), play (Google Play phone). Needs ImageMagick's `identify`. Exits 1 on any
problem, so it can gate a commit.
"""
import argparse
import os
import subprocess
import sys

SIZES = {
    '6.9': {(1320, 2868), (1290, 2796), (1260, 2736)},
    '6.5': {(1284, 2778), (1242, 2688)},
    '13': {(2064, 2752), (2048, 2732)},
}
MAX = {'6.9': 10, '6.5': 10, '13': 10, 'play': 8}
MIN = {'play': 2}


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder')
    parser.add_argument('--slot', required=True, choices=['6.9', '6.5', '13', 'play'])
    args = parser.parse_args()

    files = sorted(f for f in os.listdir(args.folder) if f.lower().endswith(('.png', '.jpg', '.jpeg')))
    problems = []
    if not MIN.get(args.slot, 1) <= len(files) <= MAX[args.slot]:
        problems.append(f'{len(files)} images; this slot takes {MIN.get(args.slot, 1)} to {MAX[args.slot]}')
    for name in files:
        path = os.path.join(args.folder, name)
        info = subprocess.run(['identify', '-format', '%w %h %[channels] %m\n', path], capture_output=True, text=True)
        if info.returncode != 0:
            problems.append(f'{name}: not an image ImageMagick can read')
            continue
        w, h, channels, fmt = info.stdout.split('\n')[0].split()
        w, h = int(w), int(h)
        issues = []
        if args.slot == 'play':
            if not (320 <= min(w, h) and max(w, h) <= 3840):
                issues.append('each side must be 320 to 3840 px')
            if max(w, h) > 2 * min(w, h):
                issues.append(f'aspect {max(w, h) / min(w, h):.2f}:1, Google Play allows at most 2:1')
        elif (w, h) not in SIZES[args.slot] and (h, w) not in SIZES[args.slot]:
            ok = ', '.join(f'{a}x{b}' for a, b in sorted(SIZES[args.slot], reverse=True))
            issues.append(f'{w}x{h} is not a {args.slot}" size ({ok})')
        if 'a' in channels.lower():
            issues.append(f'has an alpha channel ({channels}); flatten to RGB')
        if fmt not in ('PNG', 'JPEG'):
            issues.append(f'{fmt}, not PNG or JPEG')
        print(f"{'FAIL' if issues else 'ok  '} {name:<28} {w}x{h} {channels} {fmt}" + (f"  ← {'; '.join(issues)}" if issues else ''))
        problems += [f'{name}: {i}' for i in issues]
    if problems:
        print(f'\n{len(problems)} problem(s):', *problems, sep='\n  ')
        sys.exit(1)
    print(f'\nAll {len(files)} ready for the {args.slot} slot.')


if __name__ == '__main__':
    main()
