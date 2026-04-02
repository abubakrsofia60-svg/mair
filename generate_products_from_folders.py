#!/usr/bin/env python3
"""
generate_products_from_folders.py

Generates products_clustered.js from a strict 3-level folder hierarchy:
    Main Folder  →  Category Folder  →  Product Folder  →  Images

Rules:
  - 1 Product Folder = 1 Product Listing (no exceptions)
  - All images inside a product folder = gallery for that listing
  - Cover image = smartly selected: prefer white-bg Photoroom images, then IMG_0xxx/IMG_9xxx
  - Manual cover override: add entry to COVER_OVERRIDES dict → always wins over auto-selection
  - IMG_1xxx files excluded from cover (annotated/poster shots)
  - DSC files excluded from cover (dark studio background)
  - Only pixel-identical files are deduplicated (same md5 hash)
  - Size chart folder and any root-level non-category folders are skipped
  - Final product count MUST match folder count (safety check)
"""

import os
import sys
import json
import hashlib
import re
from urllib.parse import quote

# ─── Configuration ────────────────────────────────────────────────────────────

BASE_DIR = os.path.join(os.path.dirname(__file__), "Mair Website ABUBAKAR")
OUTPUT_FILE = os.path.join(os.path.dirname(__file__), "products_clustered.js")
IMAGE_EXTS = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.heic', '.heif'}

# Folders at the category level to skip entirely (not categories)
SKIP_CATEGORY_NAMES = {'size chart', '__macos', '.ds_store'}

# Category name → URL slug mapping
CATEGORY_SLUG_MAP = {
    'full finger flame':  'full-finger-flame',
    'full finger med':    'full-finger-med',
    'full finger small':  'full-finger-small',
    'leather bands':      'leather-bands',
    'lighter case':       'lighter-case',
    'metal earrings':     'metal-earrings',
    'necklaces':          'necklaces',
    'other rings':        'other-rings',
    'mair clothes':       'clothing',
}

# Category name → display label
CATEGORY_LABEL_MAP = {
    'full finger flame':  'Full Finger Rings',
    'full finger med':    'Full Finger Rings',
    'full finger small':  'Full Finger Rings',
    'leather bands':      'Leather Bands',
    'lighter case':       'Lighter Cases',
    'metal earrings':     'Earrings',
    'necklaces':          'Necklaces',
    'other rings':        'Rings',
    'mair clothes':       'Clothing',
}

# ─── Manual Cover Overrides ───────────────────────────────────────────────────
# To pin a specific cover image for a product, add an entry here:
#   'Product Name': 'exact_filename.jpg'
# The filename must match exactly (case-sensitive) what's in the product folder.
# This always takes priority over the auto-selection logic.
#
# Examples (uncomment and edit to use):
#   'Batman':           'DSC00073.png',
#   'Artistic Goddess': 'IMG_0063.JPG',

COVER_OVERRIDES = {
    # ── Full Finger Flame — confirmed upright + pure white bg + no text ──
    'Cyclops':          'IMG_0051.jpg',   # ✅ upright, pure white, no text
    'Barbarian Fury':   'IMG_9999.JPG',   # ✅ upright, pure white, no text
    "Reaper's Whisper": 'IMG_0097.jpg',   # ✅ upright, pure white, no text
}

# ─── Helpers ─────────────────────────────────────────────────────────────────

def slugify(text):
    """Convert text to a URL-safe slug."""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)   # remove special chars except - _
    text = re.sub(r'[\s_]+', '-', text)     # spaces/underscores → dash
    text = re.sub(r'-+', '-', text)         # collapse multiple dashes
    return text.strip('-')

def file_md5(path):
    h = hashlib.md5()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()

def cover_priority(name, category=''):
    """
    Returns a sort key (lower = higher priority) for cover image selection.
    Category-aware: DSC files get priority 1 for lighter-case (design on lighter is clearest).
    IMG_1xxx files (annotated/doodle) always deprioritised everywhere.
    """
    lower = name.lower()
    # Lighter cases: DSC files show the case design clearly on the actual lighter
    if category == 'lighter-case':
        if lower.startswith('dsc'): return 1
        if 'photoroom' in lower:    return 2
        m = re.match(r'img_(\d+)', lower)
        if m:
            num = int(m.group(1))
            if 0 <= num <= 1299: return 3
            if 9000 <= num <= 9999: return 4
            return 9
        return 5
    # All other categories
    if 'photoroom' in lower: return 1
    m = re.match(r'img_(\d+)', lower)
    if m:
        num = int(m.group(1))
        if 0 <= num <= 1299:  return 2
        if 9000 <= num <= 9999: return 3
        return 9   # IMG_1300+ = annotated/doodle — lowest priority
    if lower.startswith('dsc'): return 9
    return 9

def get_images(folder, prod_name='', category=''):
    """Return (cover_url, gallery_urls) for a product folder.

    gallery_urls = all unique images (cover first).
    cover_url    = COVER_OVERRIDES entry if set, otherwise best white-bg
                   close-up per cover_priority().
    """
    seen_hashes = set()
    entries_data = []  # list of (priority, name, url)
    try:
        raw_entries = sorted(os.listdir(folder))
    except PermissionError:
        return '', []

    # Check for a manual override (case-insensitive product name match)
    override_name = None
    for key, fname in COVER_OVERRIDES.items():
        if key.strip().lower() == prod_name.strip().lower():
            override_name = fname
            break

    for name in raw_entries:
        if name.startswith('.') or name.startswith('__'):
            continue
        path = os.path.join(folder, name)
        if not os.path.isfile(path):
            continue
        ext = os.path.splitext(name)[1].lower()
        if ext not in IMAGE_EXTS:
            continue
        h = file_md5(path)
        if h in seen_hashes:
            print(f"    [skip duplicate] {name}")
            continue
        seen_hashes.add(h)
        rel_raw = os.path.relpath(path, os.path.dirname(__file__))
        rel = '/'.join(quote(seg, safe='') for seg in rel_raw.replace('\\', '/').split('/'))
        prio = cover_priority(name, category)
        entries_data.append((prio, name, rel))

    if not entries_data:
        return '', []

    # Apply manual override if set
    if override_name:
        override_url = next((e[2] for e in entries_data if e[1] == override_name), None)
        if override_url:
            cover_url = override_url
            print(f"    [cover override] {override_name}")
        else:
            print(f"    [cover override WARNING] '{override_name}' not found in folder — using auto-selection")
            entries_data.sort(key=lambda x: (x[0], x[1]))
            cover_url = entries_data[0][2]
    else:
        # Sort by priority to pick the best cover
        entries_data.sort(key=lambda x: (x[0], x[1]))
        cover_url = entries_data[0][2]

    # Gallery = cover first, then remaining sorted so IMG_1xxx (doodle/annotated) come LAST
    def gallery_sort_key(url):
        fname = url.split('/')[-1].lower()
        m = re.match(r'img_(\d+)', fname)
        if m:
            n = int(m.group(1))
            if 1300 <= n <= 8999: return (2, fname)   # annotated/doodle → last
        return (0, fname)   # everything else → normal alpha order

    all_urls_ordered = [e[2] for e in sorted(entries_data, key=lambda x: x[1])]
    # Move cover to front
    if cover_url in all_urls_ordered:
        all_urls_ordered.remove(cover_url)
    # Sort remainder so doodle/annotated images end up last
    all_urls_ordered.sort(key=gallery_sort_key)
    gallery = [cover_url] + all_urls_ordered

    return cover_url, gallery

# ─── Product Descriptions (Indian audience) ──────────────────────────────────

DESCRIPTIONS = {
    # Full finger flame rings
    "Artistic Goddess":         "Ek aisi ring jo tumhari taaqat ko dikhaye — a full-finger armour ring sculpted with a fierce goddess figure, cloaked in flowing flame patterns. Antique silver finish, alloy metal, one-size-fits-most (6–8 cm band). Bohot kam logon ke paas yeh hoti hai.",
    "Barbarian Fury":           "Unleash your inner warrior. This full-finger flame ring channels raw, savage energy with a battle-worn barbarian face and razor-sharp spikes running down the band. Matte antique silver finish. Jo ring pehnte hain, woh crowd mein notice hote hain.",
    "Cyclops":                  "One eye, infinite power. Inspired by mythological giants, this dramatic armour ring features a menacing Cyclops face framed in raging flames. Heavy alloy, antique finish — the kind of piece that makes people ask 'where did you get that?'",
    "Demonic Beast":            "Dark, dangerous, devastating. A full-claw armour ring forged in the image of a horned demonic creature with bared fangs. The flame-engraved band wraps your entire finger in dark energy. Goth, rock, ou festival looks ke liye perfect.",
    "Dragon's Breath":          "Breathe fire. This full-finger dragon ring captures a mid-roar dragon, its scales and wicked claws detailed in high-relief antique silver. Fits fingers 6–8 cm — a statement piece for those who don't play small.",
    "Egyptian Mythical Creature": "Timeless mystery from the land of pharaohs. An intricate full-finger armour ring inspired by ancient Egyptian guardian deities, carved with hieroglyphic flame patterns. A collector's piece and conversation starter.",
    "Feral Fang Beastmaster":   "Command every room you enter. A fearsome beast skull with massive fangs anchors this full-finger flame ring — surrounded by a wave of fire that flows to a tapered claw tip. Bold, brutal, beautiful.",
    "Gladiator":                "Born to conquer. This armour ring pays homage to ancient gladiators — a warrior face shield in high relief, flanked by battle flames. Wear it like the arena champion you are. Works great with ethnic fusion or streetwear.",
    "Heart Armor":              "Love that's built like armour. A full-finger ring where a bold anatomical heart sits at the centre, encased in flame-armour detailing. For those who wear their heart — literally — on their hand.",
    "Horned Skull":             "Skulls never go out of style — but this one has horns. A full-finger flame armour ring with a prominent horned skull at its crown, descending into talon-like tips. Heavy wear, heavy presence.",
    "Reaper's Whisper":         "When death has good taste. The Grim Reaper's cloaked face sits atop this dramatic full-finger ring, with scythe detailing etching down the flame-covered band. Perfect for Halloween, gigs, or just being you.",
    "skeletal ribcage":         "Wear your bones on the outside. This full-finger ring wraps your finger in a hyper-detailed skeletal ribcage design — eerily realistic, undeniably cool. A must for anatomy fans, dark-aesthetic lovers, and metalheads.",

    # Full finger med rings
    "Beast Armour":             "Medium-sized menace. A compact but powerful full-finger armour ring featuring a beast-face topper and armour-plated sides. Fits a slightly smaller finger size — same wild energy, more refined fit.",
    "Biker Skull":              "Classic biker. This medium full-finger ring puts a smooth, grinning skull front and centre with a clean armour band. Pairs perfectly with leather bands and dark outfits. Timeless rock 'n' roll style.",
    "Phantom Skull":            "The skull that haunts. A medium full-finger ring featuring a hollow-eyed phantom skull emerging from the band, antique silver finish. Subtle enough for everyday wear, striking enough to turn heads.",

    # Full finger small rings
    "Bullet skull":             "Small but lethal. A snug full-finger ring combining a bullet tip claw design with a bold skull face. Compact size makes it ideal for smaller fingers. Perfect for stacking or wearing solo as a statement.",
    "Fierce Skull":             "Don't let the size fool you — this one bites. A small-sized full-finger ring with an aggressively detailed skull topper and flame band. Tough, edgy, perfect for those who like their jewellery with attitude.",
    "Goblin Mask":              "Mischief on your finger. A quirky full-finger armour ring shaped like a grinning goblin mask, ideal for fantasy lovers, comic fans, and those who appreciate unusual artistry.",
    "Guardian Of Steel":        "Your personal protector. This small full-finger ring features a shield-and-warrior motif — a guardian face ready for battle. Perfect for students, young professionals, and anyone channelling warrior energy.",
    "Iron Bird":                "Wings of steel. A full-finger small ring designed around a fierce iron bird — wings spread, talons gripping the band. For the free spirits who like their jewellery wild and symbolic.",
    "Mystic Warrior":           "Mystical power, small footprint. A compact full-finger ring with intricate warrior-rune engravings and a masked warrior face. Perfect for those who love fantasy, mythology, and unique accessories.",
    "New Folder With Items":    "An exclusive one-of-a-kind piece. Limited stock, distinctive design — a rare find for collectors and enthusiasts alike.",
    "Winged Bird Skull":        "Two worlds collide — a skull with wings. This compact full-finger ring fuses avian freedom with dark skull imagery for a look that's both poetic and powerful.",

    # Leather bands
    "Armoured Leather Band":    "Genuine leather meets medieval metal. A wide black leather wristband studded with antique silver armour medallions and dome rivets. Adjustable fit, rock-solid quality. Pairs with every edgy outfit imaginable — concerts, bike rides, casual outings.",
    "Batman Leather Band":      "Gotham's guardian on your wrist. A premium leather band featuring the iconic Batman symbol in antique metal — for the superhero fan who wants understated cool. Dark, sleek, unmissable.",
    "Dragon Scale Band":        "Ancient power wrapped around your wrist. This genuine leather band is embossed with interlocking dragon scale patterns and secured with a metal dragon-head clasp. Imported quality, mythical energy.",
    "Flame Embossed Band":      "Born from fire. A rich brown leather band deeply embossed with roaring flame motifs — the kind of accessory that makes your entire look feel intentional. Great for bikers, rockers, and festival-goers.",
    "Skull Rivet Band":         "Classic don't-mess-with-me energy. A wide leather band with a row of antique silver skull rivets across the face. The forever cool accessory for those who live life on their own terms.",
    "Tribal Leather Band":      "Roots run deep. This leather band features bold tribal geometric patterns etched into smooth black leather — bridging traditional symbolism with modern street style.",
    "Wolf Leather Band":        "Run with the pack. A leather wristband with a raised wolf-face medallion and textured band — fierce, protective, and deeply symbolic. Perfect for those who value loyalty and strength.",

    # Lighter cases
    "Batman":                   "Holy lighter, Batman! This sculpted Clipper lighter case turns your everyday lighter into a collector's item — with the Dark Knight's logo in bold relief. A dhamakedaar gift for Batman fans.",
    "F#CK":                     "Say it in style. A premium sculpted lighter case with bold 3D F#CK lettering — for those who wear their attitude on their sleeve. Unapologetic, raw, statement-making.",
    "Not For Dr#gs":            "A little irony never hurt. Sculpted lighter case with bold artistic lettering — the perfect conversation piece for those with a dark sense of humour. Handcrafted in resin.",
    "Dragon Scales":            "Your lighter just got a dragon upgrade. This sculpted lighter case mimics reptilian dragon scales in fine detail — glossy or matte finish, instant collector's item.",
    "Skull":                    "A classic reimagined. A sculpted skull lighter case that makes even a simple Clipper lighter look like a piece of art. Ideal gift for rock music lovers, tattoo culture enthusiasts, and anyone with an edgy side.",
    "Floral Death":             "Flowers and darkness in perfect harmony. A sculpted lighter case with intricate floral patterns blending into skull motifs — beautiful yet haunting.",
    "Joker":                    "Why so serious? A bold Joker-themed sculpted lighter case — the most interesting lighter in any room. Make your favourite villain a daily carry.",
    "Pennywise":                "We all float down here — and we all want this lighter case. A creepy-cool sculpted Pennywise design for horror fans and pop culture collectors.",
    "Sugar Skull":              "Dia de los Muertos meets modern cool. An ornate sugar skull design sculpted onto your lighter case — colourful, detailed, and deeply artistic.",
    "Alien":                    "Out of this world. A sculpted alien face lighter case for sci-fi fans, conspiracy theorists, and anyone who likes their accessories to start conversations.",
    "Lion":                     "The king of the savannah, in your pocket. A majestic sculpted lion face lighter case — bold, proud, and full of presence.",
    "Wolf":                     "The lone wolf, always with you. A sculpted haunting wolf howl on a matte lighter case — for the wild ones who roam on their own terms.",
    "Tiger":                    "Raw power, daily carry. A hyper-detailed tiger face sculpted lighter case — fierce, electric, and impossible to ignore. India mein tiger ka matlab hota hai taaqat.",
    "Medusa":                   "Don't look directly at it — or do. A stunning sculpted Medusa lighter case with serpent hair flowing in all directions. For mythology lovers and those who aren't afraid to be mesmerising.",
    "Spiderman":                "Friendly neighbourhood lighter case. An iconic Spiderman sculpted design that turns any lighter into an instant fan gift. Mumbai ka asli hero!",
    "Venom":                    "Lethal protection. A jaw-dropping sculpted Venom symbiote lighter case — open jaws, white eyes, and serious attitude. For fans who prefer the dark side.",
    "Thor":                     "Worthy of this lighter. A sculpted Thor-inspired design with lightning bolts and divine detailing — a must-have for Marvel fans and mythology enthusiasts.",
    "Iron Man":                 "3000. A sculpted Iron Man arc reactor lighter case modelled after Tony Stark's iconic suit — the most stylish way to carry a lighter. For the genius, billionaire, playboy types.",
    "Captain America":          "I can do this all day. A sculpted Captain America shield lighter case — patriotic, bold, and beautifully crafted. A great gift for MCU fans.",
    "Deadpool":                 "Maximum effort. A wisecracking Deadpool sculpted lighter case — for those who love their heroes with a side of chaos and a lot of red.",

    # Metal earrings
    "Dagger":                   "Sharp style. A pair of sleek dagger-shaped drop earrings in antique silver — minimalist on the surface, dangerous in its edge. Pairs beautifully with both ethnic and western looks.",
    "Cross Earrings":           "Spiritual meets edgy. Bold silver-tone cross drop earrings with an antique finish — perfect for those who blend faith with fashion. Lightweight, durable, statement-making.",
    "Skull Earrings":           "Skulls that swing. Dainty skull drop earrings in antique silver — cool, wearable, and suitable for everyday styling. Layered earring look pe perfect.",
    "Dragon Earrings":          "Tiny dragons, maximum drama. Intricate dragon-motif metal drop earrings that bring mythological flair to any earring stack. For the bold woman who knows her power.",
    "Feather Earrings":         "Light as air, bold as fire. Antique silver feather drop earrings with fine engraving detail — beautiful layered with other earrings or worn solo for a boho look.",
    "Moon Earrings":            "Luna vibes. Crescent moon drop earrings in antique gold or silver — celestial, feminine, and endlessly wearable. Perfect for moon lovers and astrology fans.",
    "Star Earrings":            "Shine on. Simple yet stunning antique metal star drop earrings — the kind you reach for every single day. Works with everything from sarees to streetwear.",
    "Eye Earrings":             "All-seeing style. Statement evil eye metal drop earrings — protective, symbolic, and very on-trend. A popular choice for gifting too.",
    "Serpent Earrings":         "Slither into something sinister. Coiled serpent drop earrings in antique silver — a bold, mythological choice for those who wear their power.",
    "Bat Earrings":             "Night owl approved. Small antique silver bat drop earrings — spooky-cute and perfect for Halloween, rock concerts, or just being gloriously dark every day.",
    "Butterfly Earrings":       "Transformation in motion. Delicately detailed antique silver butterfly earrings — a beautiful fusion of nature and edge. Great for daily wear or layering.",
    "Claw Earrings":            "Sharp, savage, beautiful. Curved talon or claw-shaped drop earrings in silver — minimal yet fierce. The kind of earring that real ones notice.",

    # Necklaces
    "Golden Open Heart Pendant": "Love, open and unguarded. A delicate golden open-heart pendant necklace — perfect for everyday wear or as a heartfelt gift. Simple, beautiful, timeless.",
    "Silver Chain With Pendant": "Class never goes out of style. A sleek silver chain paired with an intricately designed pendant — versatile enough for casual outings and formal events alike.",
    "Skull Pendant":            "Romance with an edge. A beautifully detailed skull pendant on a silver chain — for those who know that darkness has its own kind of beauty. Pairs brilliantly with black outfits.",
    "Cross Pendant":            "Faith in fine metal. A bold silver cross pendant necklace with antique detailing — spiritual, stylish, and always in fashion. Ek toh zaroor khareedna chahiye.",
    "Dragon Pendant":           "Carry your dragon. A striking dragon pendant in antique silver — coiled or mid-flight, depending on the pose. A collector's piece for mythology and fantasy lovers.",
    "Snake Necklace":           "Wrap yourself in mystery. A serpentine necklace where the chain itself morphs into a coiling snake — dramatic, ancient, and deeply symbolic of transformation.",
    "Moon Pendant":             "Celestial connection. A crescent moon pendant necklace in antique gold or silver — worn by those who feel most alive under moonlight. Astrology fans ko yeh kaafi pasand aayega.",
    "Star Pendant":             "Reach for the stars — and wear one. A simple yet stunning star pendant necklace perfect for everyday wear. A safe, beautiful gifting choice for any age.",
    "Eye Of Horus Pendant":     "Ancient Egyptian protection, modern style. The Eye of Horus pendant in intricate metalwork — a powerful symbol of health, royalty, and protection.",
    "Hamsa Pendant":            "Nazar se bachao, stylishly. The Hamsa hand pendant in antique silver — a beloved protective symbol across Indian, Middle Eastern, and Mediterranean cultures. A meaningful gift.",
    "Feather Pendant":          "Born to fly. A beautifully detailed feather pendant necklace — light, elegant, and deeply symbolic of freedom and courage.",
    "Compass Pendant":          "Always find your way. An intricate vintage compass rose pendant necklace — for the dreamer, the traveller, and the one who's always seeking the next adventure.",

    # Other rings
    "Batman Ring":              "Gotham on your finger. A bold antique silver Batman symbol ring — compact, wearable, and unmistakable. A great conversation piece and an even better gift.",
    "Dragon Ring":              "Small ring, legendary energy. An intricately carved dragon ring in antique silver — perfect for stacking or wearing alone. For those who feel the fire within.",
    "Skull Ring":               "The original rebel ring. A clean, classic skull ring in antique silver — timeless attitude, everyday wearability. One of those pieces you never take off.",
    "Snake Ring":               "Coil of cool. A serpent-shaped ring that wraps around the finger, head facing forward — ancient, symbolic, and effortlessly edgy.",
    "Wolf Ring":                "Pack loyalty, wolf spirit. An antique silver wolf face ring — bold, protective, great for men and women who identify with wolf symbolism.",
    "Eagle Ring":               "Liberty and strength. A spread-eagle motif ring in antique silver — powerful, patriotic, and universally respected.",
    "Lion Ring":                "Wear your crown. A regal lion face ring in antique silver — the king of rings for the king in the room.",
    "Hug":                      "Hug it out — always. A sweet, abstract 'hug' motif ring — a perfect reminder to give and receive love freely. A heartfelt gifting option.",
    "Snake":                    "Sleek serpent energy. A smooth, minimalist snake coil ring — elegant curves, timeless symbolism. Suits both dark and delicate aesthetics.",
}


# ─── Prices (₹) ──────────────────────────────────────────────────────────────

PRICES = {
    # Full finger flame (large)
    "Artistic Goddess":          1899,
    "Barbarian Fury":            1899,
    "Cyclops":                   1899,
    "Demonic Beast":             1899,
    "Dragon's Breath":           1899,
    "Egyptian Mythical Creature": 1899,
    "Feral Fang Beastmaster":    1899,
    "Gladiator":                 1899,
    "Heart Armor":               1899,
    "Horned Skull":              1899,
    "Reaper's Whisper":          1899,
    "skeletal ribcage":          1899,
    # Full finger med
    "Beast Armour":              1899,
    "Biker Skull":               1899,
    "Phantom Skull":             1899,
    # Full finger small
    "Bullet skull":              1499,
    "Fierce Skull":              1499,
    "Goblin Mask":               1499,
    "Guardian Of Steel":         1499,
    "Iron Bird":                 1499,
    "Mystic Warrior":            1499,
    "New Folder With Items":     1499,
    "Winged Bird Skull":         1499,
    # Leather bands
    "Armoured Leather Band":     1199,
    "Greenz Leaf Leather Band":  1199,
    # Lighter cases
    "Batman":                    2800,
    "Binduji":                   1999,
    "Boom!":                     2400,
    "ChaarsoBees 420":           2420,
    "Clenched Teeth":            2400,
    "Dragon Scales":             1999,
    "Energy Shroom":             2800,
    "Eyes all around":           2400,
    "F#CK":                      2400,
    "Ghost Cig":                 1799,
    "H!gh Cig":                  1999,
    "H!gh Lipshtickk":           1799,
    "Half a heart":              1999,
    "Hand smoky":                3200,
    "Hum do humare do":          3899,
    "I'm Just A Girl":           1999,
    "It'll Pass":                1999,
    "Judgy Cig":                 1999,
    "KhoonKhaar":                2800,
    "Lippy Peircing":            2400,
    "Makeup Lips":               2400,
    "Mojojojo":                  2899,
    "Nice Tie H!!gh Boy":        1999,
    "nOne":                      2200,
    "Nosy Aunty":                1999,
    "Not For Dr#gs":             1999,
    "P!ff P!ff Pass":            1999,
    "Pikachu":                   1799,
    "Pink hearts all around":    1799,
    "Purple heart all over":     1799,
    "Red Hearts All Around":     1799,
    "Red Snake Around":          2400,
    "Shroom Bummer":             2999,
    "Shroom Trippy":             2800,
    "Skinned Eyes":              2200,
    "Smoke":                     2400,
    "The Other Half":            1999,
    "Trippy Eye":                2800,
    "Trippy Rounds Black":       1999,
    "Trippy rounds Green":       1999,
    "Uncle with a Septum":       1999,
    "Vamp H!gh Eyes":            2200,
    "You Can't Sit With Us":     1999,
    # Metal earrings
    "Anchored":                  499,
    "Blade":                     499,
    "Blade Witth Chain":         499,
    "Dagger":                    499,
    "Ladybugs":                  599,
    "Leaf":                      499,
    "Leafy":                     499,
    "Saw":                       499,
    "wisdom tree":               599,
    # Necklaces
    "Golden Open Heart Pendant": 850,
    "Silver Open Heart Pendants": 899,
    # Other rings
    "Claw Wrap":                 899,
    "Fidget Chain":              599,
    "Hug":                       250,
    "Snake":                     666,
}

# ─── Sizes ───────────────────────────────────────────────────────────────────

SIZES = {
    # Full finger large & med
    "Artistic Goddess":          "6-8cm",
    "Barbarian Fury":            "6-8cm",
    "Cyclops":                   "6-8cm",
    "Demonic Beast":             "6-8cm",
    "Dragon's Breath":           "6-8cm",
    "Egyptian Mythical Creature": "6-8cm",
    "Feral Fang Beastmaster":    "6-8cm",
    "Gladiator":                 "6-8cm",
    "Heart Armor":               "6-8cm",
    "Horned Skull":              "6-8cm",
    "Reaper's Whisper":          "6-8cm",
    "skeletal ribcage":          "6-8cm",
    "Beast Armour":              "6-8cm",
    "Biker Skull":               "6-8cm",
    "Phantom Skull":             "6-8cm",
    # Full finger small
    "Bullet skull":              "4-6cm",
    "Fierce Skull":              "4-6cm",
    "Goblin Mask":               "4-6cm",
    "Guardian Of Steel":         "4-6cm",
    "Iron Bird":                 "4-6cm",
    "Mystic Warrior":            "4-6cm",
    "New Folder With Items":     "4-6cm",
    "Winged Bird Skull":         "4-6cm",
    # Leather bands
    "Armoured Leather Band":     "Adjustable",
    "Greenz Leaf Leather Band":  "Adjustable",
    # Other rings
    "Claw Wrap":                 "Adjustable",
    "Fidget Chain":              "18, 19, 20, 21",
    "Hug":                       "One size",
    "Snake":                     "Adjustable",
}


def _lookup(table, product_name, default=None):
    """Case-insensitive lookup with exact-match priority."""
    name = product_name.strip()
    val = table.get(name)
    if val is not None:
        return val
    lower = name.lower()
    for key, v in table.items():
        if key.lower() == lower:
            return v
    return default


def get_description(product_name):
    """Look up a hand-written description, or fall back to a generic one."""
    desc = _lookup(DESCRIPTIONS, product_name)
    if desc:
        return desc
    return f"Handcrafted {product_name.strip()} by Mair — a one-of-a-kind artisan piece for those who dare to be different."


# ─── Main ─────────────────────────────────────────────────────────────────────

def generate():
    products = []
    product_folder_count = 0

    # Walk category folders (depth 1)
    try:
        category_names = sorted(os.listdir(BASE_DIR))
    except FileNotFoundError:
        print(f"ERROR: Base directory not found: {BASE_DIR}")
        sys.exit(1)

    for cat_name in category_names:
        if cat_name.startswith('.') or cat_name.startswith('__'):
            continue
        cat_path = os.path.join(BASE_DIR, cat_name)
        if not os.path.isdir(cat_path):
            continue

        # Skip non-category folders
        if cat_name.strip().lower() in SKIP_CATEGORY_NAMES:
            print(f"[skip] {cat_name}")
            continue

        cat_key = cat_name.strip().lower()
        cat_slug = CATEGORY_SLUG_MAP.get(cat_key)
        if not cat_slug:
            print(f"[warning] Unknown category '{cat_name}' — using slugified name")
            cat_slug = slugify(cat_name)

        print(f"\n📁 Category: {cat_name}")

        # Walk product folders (depth 2)
        try:
            product_names = sorted(os.listdir(cat_path))
        except PermissionError:
            continue

        for prod_name in product_names:
            if prod_name.startswith('.') or prod_name.startswith('__'):
                continue
            prod_path = os.path.join(cat_path, prod_name)
            if not os.path.isdir(prod_path):
                continue

            # Check if this folder has images directly inside
            has_images = any(
                os.path.splitext(f)[1].lower() in IMAGE_EXTS
                for f in os.listdir(prod_path)
                if os.path.isfile(os.path.join(prod_path, f))
            )
            has_subdirs = any(
                os.path.isdir(os.path.join(prod_path, f))
                for f in os.listdir(prod_path)
                if not f.startswith('.')
            )

            # 4-level: this folder is a subcategory (no images, has subfolders)
            if not has_images and has_subdirs:
                subcat_slug = slugify(prod_name)
                print(f"  📂 Subcategory: {prod_name}")
                try:
                    sub_product_names = sorted(os.listdir(prod_path))
                except PermissionError:
                    continue
                for sub_prod_name in sub_product_names:
                    if sub_prod_name.startswith('.') or sub_prod_name.startswith('__'):
                        continue
                    sub_prod_path = os.path.join(prod_path, sub_prod_name)
                    if not os.path.isdir(sub_prod_path):
                        continue

                    product_folder_count += 1
                    cover, gallery = get_images(sub_prod_path, sub_prod_name, cat_slug)
                    if not gallery:
                        print(f"    ⚠️  [{sub_prod_name}] — NO IMAGES FOUND")

                    product_id = f"{cat_slug}-{subcat_slug}-{slugify(sub_prod_name)}"
                    price = _lookup(PRICES, sub_prod_name)
                    size  = _lookup(SIZES,  sub_prod_name)
                    product = {
                        "id":          product_id,
                        "title":       sub_prod_name.strip(),
                        "category":    cat_slug,
                        "subcategory": subcat_slug,
                        "description": get_description(sub_prod_name),
                        "price":       str(price) if price is not None else "",
                        "size":        size if size else "",
                        "image":       cover,
                        "gallery":     gallery,
                    }
                    products.append(product)
                    print(f"    ✅ {sub_prod_name} ({len(gallery)} images, cover: {os.path.basename(cover) if cover else 'none'})")
                continue  # don't process the subcategory folder itself as a product

            # 3-level: standard product folder
            product_folder_count += 1
            cover, gallery = get_images(prod_path, prod_name, cat_slug)

            if not gallery:
                print(f"  ⚠️  [{prod_name}] — NO IMAGES FOUND (folder will still be listed)")

            # Build a stable, unique id from category + product name
            product_id = f"{cat_slug}-{slugify(prod_name)}"

            price = _lookup(PRICES, prod_name)
            size  = _lookup(SIZES,  prod_name)

            product = {
                "id":          product_id,
                "title":       prod_name.strip(),
                "category":    cat_slug,
                "description": get_description(prod_name),
                "price":       str(price) if price is not None else "",
                "size":        size if size else "",
                "image":       cover,
                "gallery":     gallery,
            }
            products.append(product)
            print(f"  ✅ {prod_name} ({len(gallery)} images, cover: {os.path.basename(cover) if cover else 'none'})")

    # ─── Safety check ─────────────────────────────────────────────────────────
    print(f"\n{'─'*60}")
    print(f"Product folders found : {product_folder_count}")
    print(f"Listings created      : {len(products)}")

    if len(products) != product_folder_count:
        print("❌ MISMATCH — listings count does not equal folder count. Aborting.")
        sys.exit(1)
    else:
        print(f"✅ MATCH — {len(products)} listings = {product_folder_count} folders")

    # ─── Write output JS ──────────────────────────────────────────────────────
    js_lines = [
        "// Auto-generated by generate_products_from_folders.py",
        "// Source: folder hierarchy under 'Mair Website ABUBAKAR'",
        f"// Total products: {len(products)}",
        "",
        "const PRODUCTS = " + json.dumps(products, indent=2, ensure_ascii=False) + ";",
        "",
    ]
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        f.write('\n'.join(js_lines))

    print(f"\n✅ Written to: {OUTPUT_FILE}")

if __name__ == '__main__':
    generate()
