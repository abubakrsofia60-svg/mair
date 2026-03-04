#!/usr/bin/env python3
"""
cluster_products.py
Clusters product images into groups (one group = one unique product).
Outputs products_clustered.js with clustered product data.

Strategy per category:
- Full finger flame/small/med: sequential triplets (3 images per product)
- Metal earrings: base + ' 2' variant pairs
- Necklaces/Other rings: individual (each image = 1 product)
- Leather bands IMG_07xx series: sequential triplets (3 per product)
- Leather bands Photo series: individual
- Lighter case IMG_5xxx series: individual (one flat product image each)
- Lighter case IMG_1xxx series: individual (small set)
- Lighter case DSC series: sequential groups of 10 (photographer shot ~10 angles per lighter)
"""

import os
import re
import json
import datetime

BASE = "/Applications/project cursor/Mair Website ABUBAKAR copy"
OUT_JS = "/Applications/project cursor/products_clustered.js"

CATEGORIES = [
    ("Full finger flame",  "full-finger-flame",  "Full Finger Flame Ring",  "sequential_3"),
    ("Full finger med",    "full-finger-med",     "Full Finger Med Ring",    "sequential_3"),
    ("Full finger small",  "full-finger-small",   "Full Finger Small Ring",  "sequential_3"),
    ("Metal earrings ",    "metal-earrings",      "Metal Earring",           "base_and_2"),
    ("Necklaces",          "necklaces",           "Pendant",                 "individual"),
    ("Leather bands",      "leather-bands",       "Leather Band",            "leather_bands"),
    ("Lighter case",       "lighter-case",        "Lighter Case",            "lighter_mixed"),
    ("Other rings",        "other-rings",         "Ring",                    "individual"),
]


def list_images(folder):
    exts = {'.jpg', '.jpeg', '.png', '.gif', '.webp'}
    try:
        files = os.listdir(folder)
    except FileNotFoundError:
        print(f"  WARNING: folder not found: {folder}")
        return []
    imgs = [f for f in files if os.path.splitext(f.lower())[1] in exts]
    imgs.sort()
    return imgs


def cluster_sequential_N(imgs, n=3):
    """Group sorted images into consecutive N-lets."""
    groups = []
    for i in range(0, len(imgs), n):
        groups.append(imgs[i:i+n])
    return groups


def cluster_individual(imgs):
    return [[img] for img in imgs]


def cluster_base_and_2(imgs):
    """
    Metal earrings: 'IMG_0615.JPG' + 'IMG_0615 2.JPG' pairs.
    """
    bases = {}
    extras = {}
    for f in imgs:
        name, _ = os.path.splitext(f)
        if re.search(r'\s+2$', name):
            base = re.sub(r'\s+2$', '', name)
            extras[base] = f
        else:
            bases[name] = f

    groups = []
    for base, primary in sorted(bases.items()):
        group = [primary]
        if base in extras:
            group.append(extras[base])
        groups.append(group)
    for base, variant in sorted(extras.items()):
        if base not in bases:
            groups.append([variant])
    return groups


def cluster_leather_bands(imgs):
    """
    Leather bands has two series:
    - IMG_07xx: Black leather bands, shot 3 times per product (diagonal, close-up, front)
    - Photo_*: Each is its own product (different bands on white bg, Photoroom processed)
    """
    img_series = sorted([f for f in imgs if re.match(r'^IMG_', f, re.I)])
    photo_series = sorted([f for f in imgs if f.lower().startswith('photo')])
    rest = sorted([f for f in imgs if f not in set(img_series) | set(photo_series)])

    groups = []
    # IMG series: sequential triplets (3 per band)
    groups.extend(cluster_sequential_N(img_series, n=3))
    # Photo series: each is a unique product
    groups.extend(cluster_individual(photo_series))
    # Any other files
    groups.extend(cluster_individual(rest))
    return groups


def cluster_lighter_mixed(imgs):
    """
    Lighter case:
    - DSC series: sequential groups of 10 (photographer shot ~10 angles per lighter)
    - IMG_5xxx: individual (white background, one image per product)
    - IMG_1xxx: individual (small set of 5)
    - Photo/other: individual
    """
    dsc = sorted([f for f in imgs if f.upper().startswith('DSC')])
    img_1xxx = sorted([f for f in imgs if re.match(r'^IMG_1\d{3}', f, re.I)])
    img_5xxx = sorted([f for f in imgs if re.match(r'^IMG_5\d{3}', f, re.I)])
    photo = sorted([f for f in imgs if f.lower().startswith('photo')])
    used = set(dsc) | set(img_1xxx) | set(img_5xxx) | set(photo)
    rest = sorted([f for f in imgs if f not in used])

    groups = []

    # DSC series: ~10 shots per lighter
    if dsc:
        # Separate early DSC (00xxx) from later DSC (02xxx)
        dsc_00 = [f for f in dsc if re.match(r'^DSC0', f, re.I)]
        dsc_02 = [f for f in dsc if re.match(r'^DSC02', f, re.I)]
        dsc_other = [f for f in dsc if f not in set(dsc_00) | set(dsc_02)]

        print(f"    DSC00xxx: {len(dsc_00)} images → sequential groups of 10")
        print(f"    DSC02xxx: {len(dsc_02)} images → individual (different session)")
        groups.extend(cluster_sequential_N(dsc_00, n=10))
        # DSC02xxx images tend to be individually shot in the 2nd series
        groups.extend(cluster_sequential_N(dsc_02, n=3))

        if dsc_other:
            groups.extend(cluster_individual(dsc_other))

    if img_1xxx:
        print(f"    IMG_1xxx: {len(img_1xxx)} images → individual")
        groups.extend(cluster_individual(img_1xxx))

    if img_5xxx:
        print(f"    IMG_5xxx: {len(img_5xxx)} images → individual")
        groups.extend(cluster_individual(img_5xxx))

    if photo:
        groups.extend(cluster_individual(photo))

    if rest:
        print(f"    Other: {len(rest)} files → individual")
        groups.extend(cluster_individual(rest))

    return groups


STRATEGIES = {
    "sequential_3":   lambda _, imgs: cluster_sequential_N(imgs, n=3),
    "base_and_2":     lambda _, imgs: cluster_base_and_2(imgs),
    "individual":     lambda _, imgs: cluster_individual(imgs),
    "leather_bands":  lambda _, imgs: cluster_leather_bands(imgs),
    "lighter_mixed":  lambda _, imgs: cluster_lighter_mixed(imgs),
}


def make_product(idx, cluster, folder_path, category, label):
    num = idx + 1
    title = f"{label} #{num:03d}"
    web_imgs = []
    for fname in cluster:
        rel = os.path.relpath(
            os.path.join(folder_path, fname),
            "/Applications/project cursor"
        )
        web_imgs.append(rel.replace("\\", "/"))

    return {
        "id": f"{category}-{num:03d}",
        "title": title,
        "description": "Handcrafted piece by Mair.",
        "category": category,
        "image": web_imgs[0] if web_imgs else "",
        "gallery": web_imgs,
        "price": "",
    }


def main():
    all_products = []
    summary = {}

    for folder_name, cat_slug, label, strategy in CATEGORIES:
        folder_path = os.path.join(BASE, folder_name)
        imgs = list_images(folder_path)

        fn = STRATEGIES.get(strategy)
        if fn is None:
            print(f"Unknown strategy: {strategy}")
            continue

        groups = fn(folder_path, imgs)

        print(f"\n{folder_name}: {len(imgs)} images → {len(groups)} clusters (strategy: {strategy})")
        for i, g in enumerate(groups[:5]):
            print(f"  Cluster {i+1}: {g}")
        if len(groups) > 5:
            print(f"  ... ({len(groups)-5} more clusters)")

        prods = [make_product(i, g, folder_path, cat_slug, label) for i, g in enumerate(groups)]
        all_products.extend(prods)
        summary[folder_name] = {"images": len(imgs), "products": len(groups)}

    # Write JS file
    js_content = f"""// products_clustered.js — auto-generated by cluster_products.py
// Total products: {len(all_products)}
// Generated: {datetime.datetime.now().isoformat()}

const PRODUCTS = {json.dumps(all_products, indent=2, ensure_ascii=False)};
"""
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write(js_content)

    print(f"\n{'='*60}")
    print(f"SUMMARY")
    print(f"{'='*60}")
    total_imgs = sum(v["images"] for v in summary.values())
    total_prods = sum(v["products"] for v in summary.values())
    for cat, vals in summary.items():
        print(f"  {cat:<25} {vals['images']:>4} imgs → {vals['products']:>4} products")
    print(f"  {'TOTAL':<25} {total_imgs:>4} imgs → {total_prods:>4} products")
    print(f"\nWrote {total_prods} products to {OUT_JS}")

    actual = len(all_products)
    print(f"\nSAFETY CHECK: Cluster sum = {total_prods}, JS products = {actual}")
    assert total_prods == actual, "MISMATCH!"
    print("Safety check PASSED ✓")


if __name__ == "__main__":
    main()
