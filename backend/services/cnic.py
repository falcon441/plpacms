"""Reads the two CNIC photos and compares them with what was typed. It cannot tell whether a card is genuine."""
import io
import logging
import re
from difflib import SequenceMatcher

import pytesseract
from django.conf import settings
from PIL import Image, ImageOps

MAX_BYTES = 2 * 1024 * 1024
MAX_PIXELS = 40_000_000  # More than any phone camera needs; a small file can claim a huge picture.
TYPES = {"JPEG": "jpg", "PNG": "png"}
log = logging.getLogger(__name__)


def image_type(data):
    """"jpg" or "png" for a whole, readable photo, otherwise None."""
    try:
        with Image.open(io.BytesIO(data), formats=list(TYPES)) as image:
            if image.width * image.height > MAX_PIXELS:
                return None
            kind = TYPES[image.format]
            image.load()  # Fails on a cut-off or broken file.
        return kind
    except Exception:
        return None


def read_text(data):
    """Text in the photo, or "" when it cannot be read (the account then waits for a person to look)."""
    if settings.TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
    try:
        with Image.open(io.BytesIO(data), formats=list(TYPES)) as image:
            # Phones often store a photo sideways and only note which way is up.
            upright = ImageOps.exif_transpose(image).convert("L")
        # Stretching a picture that is already a good size only blurs the letters.
        longest = max(upright.size)
        target = min(max(longest, 1000), 2000)
        if target != longest:
            upright = upright.resize((round(upright.width * target / longest), round(upright.height * target / longest)))
        return pytesseract.image_to_string(upright, lang="eng", timeout=20)
    except Exception:  # A missing program or a timeout must not stop a registration.
        log.exception("Could not read a CNIC photo")
        return ""


def number_in(text, cnic):
    found = re.findall(r"(?<!\d)\d{5}[ \t]*[-–—.]?[ \t]*\d{7}[ \t]*[-–—.]?[ \t]*\d(?!\d)", text)
    return any(re.sub(r"\D", "", f) == cnic for f in found)


def name_in(text, first_name, last_name):
    """Each part of the name must be on the card. One wrong letter in a longer word is let through."""
    words = re.findall(r"[a-z]+", text.lower())
    parts = re.findall(r"[a-z]+", f"{first_name} {last_name}".lower())

    def close(part, word):
        return part == word or (len(part) >= 4 and SequenceMatcher(None, part, word).ratio() >= 0.8)

    return bool(parts) and all(any(close(p, w) for w in words) for p in parts)
