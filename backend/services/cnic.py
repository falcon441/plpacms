"""Reads the two CNIC PDFs and compares them with what was typed. It cannot tell whether a card is genuine."""
import logging
import re
from difflib import SequenceMatcher

import pypdfium2 as pdfium
import pytesseract
from django.conf import settings

MAX_BYTES = 2 * 1024 * 1024
MAX_PAGES = 2
log = logging.getLogger(__name__)


def is_pdf(data):
    if not data.startswith(b"%PDF-"):
        return False
    try:
        document = pdfium.PdfDocument(data)
        try:
            return 1 <= len(document) <= MAX_PAGES
        finally:
            document.close()
    except pdfium.PdfiumError:
        return False


def read_text(data):
    """Text on the first page, or "" when it cannot be read (the account then waits for a person to look)."""
    if settings.TESSERACT_CMD:
        pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
    try:
        document = pdfium.PdfDocument(data)
        try:
            page = document[0]
            # About 2000 pixels on the long side, whatever size the page claims to be.
            image = page.render(scale=2000 / max(page.get_size()), grayscale=True).to_pil()
        finally:
            document.close()
        return pytesseract.image_to_string(image, lang="eng", timeout=20)
    except Exception:  # A missing program, a timeout or a broken page must not stop a registration.
        log.exception("Could not read a CNIC file")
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
