import json
import logging
from urllib.parse import urlencode
from urllib.request import urlopen

from django.conf import settings

VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"
log = logging.getLogger(__name__)


def passed(token, ip):
    """True only when Cloudflare says so. No key, no token or no answer all mean False."""
    if not (settings.TURNSTILE_SECRET_KEY and token):
        return False
    data = {"secret": settings.TURNSTILE_SECRET_KEY, "response": token}
    if ip:
        data["remoteip"] = ip
    try:
        with urlopen(VERIFY_URL, urlencode(data).encode(), timeout=10) as answer:
            return json.load(answer).get("success") is True
    except (OSError, ValueError):
        log.exception("Turnstile could not be reached")
        return False
