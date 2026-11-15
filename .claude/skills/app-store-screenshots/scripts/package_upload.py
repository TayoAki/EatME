#!/usr/bin/env python3
"""Zip screenshot sets for the owner to upload: one folder per size, files kept in upload order.

  python3 -I package_upload.py --set "iPhone 6.9-inch=store/screenshots/ios-6.9" \
      --set "iPhone 6.5-inch=store/screenshots/ios-6.5" --name "Weight Class 1.2 screenshots" --out /tmp/shots.zip

Tell the owner to use the folder whose size matches the label on the App Store Connect slot (6.9" or 6.5"):
each slot accepts only its own sizes ("File dimensions are invalid" otherwise).
"""
import argparse
import os
import zipfile


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--set', action='append', required=True, help='"<folder name in the zip>=<source folder>"')
    parser.add_argument('--name', required=True, help='top folder name in the zip')
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    with zipfile.ZipFile(args.out, 'w', zipfile.ZIP_STORED) as z:  # PNGs are already compressed
        for item in args.set:
            label, source = item.split('=', 1)
            files = sorted(f for f in os.listdir(source) if f.lower().endswith(('.png', '.jpg', '.jpeg')))
            for f in files:
                z.write(os.path.join(source, f), os.path.join(args.name, label, f))
            print(f'{label}: {len(files)} files')
    print(args.out, f'{os.path.getsize(args.out) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
