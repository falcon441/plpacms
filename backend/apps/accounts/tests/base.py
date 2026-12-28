import io
import re
import shutil
import tempfile
from datetime import timedelta
from pathlib import Path
from unittest.mock import patch

from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFont

from apps.accounts.models import EmailOtp

EMAIL = "ali@example.com"
CNIC = "3520112345671"


def card_photo(*lines, kind="JPEG"):
    """A made-up "card" as a photo. No real person's details are used."""
    image = Image.new("L", (1000, 630), 255)
    draw = ImageDraw.Draw(image)
    for i, line in enumerate(lines):
        draw.text((60, 60 + i * 90), line, fill=0, font=ImageFont.load_default(size=48))
    out = io.BytesIO()
    image.save(out, kind)
    return out.getvalue()


def upload(data, name="card.jpg"):
    return SimpleUploadedFile(name, data, content_type="image/jpeg")


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class Base(TestCase):
    def setUp(self):
        folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, folder, ignore_errors=True)
        override = override_settings(PRIVATE_UPLOADS=folder)
        override.enable()
        self.addCleanup(override.disable)
        self.folder = folder

    def send(self, email=EMAIL, **extra):
        return self.client.post("/api/register/send-code", {"email": email, **extra}, content_type="application/json")

    def verify(self, code, email=EMAIL):
        return self.client.post("/api/register/verify-code", {"email": email, "code": code}, content_type="application/json")

    def sent_code(self):
        return re.search(r"\b\d{6}\b", mail.outbox[-1].body).group()

    def wrong_code(self):
        return f"{(int(self.sent_code()) + 1) % 1_000_000:06d}"

    def age(self, **delta):
        """Moves every stored code into the past, instead of waiting."""
        for row in EmailOtp.objects.all():
            row.created_at -= timedelta(**delta)
            row.expires_at -= timedelta(**delta)
            row.save()

    def token(self, email=EMAIL):
        self.send(email)
        return self.verify(self.sent_code(), email).json()["emailToken"]

    def form(self, **changes):
        data = {
            "firstName": "Ali", "lastName": "Khan", "password": "secret123", "password2": "secret123",
            "mobile": "03001234567", "cnic": CNIC, "captcha": "token",
            "cnicFront": upload(card_photo("Name", "Ali Khan", "Identity Number", "35201-1234567-1")),
            "cnicBack": upload(card_photo("35201-1234567-1", kind="PNG")),
        }
        data.update(changes)
        data.setdefault("emailToken", None)
        if data["emailToken"] is None:
            data["emailToken"] = self.token()
        return {k: v for k, v in data.items() if v != ""}

    def register(self, human=True, **changes):
        data = self.form(**changes)
        with patch("services.captcha.passed", return_value=human):
            return self.client.post("/api/register", data)

    def now(self):
        return timezone.now()
