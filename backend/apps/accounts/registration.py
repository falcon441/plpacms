import re
import uuid

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from services import captcha, cnic

from . import otp
from .errors import Problem
from .models import CnicDocument, EmailOtp, User


def _name(value, field, label):
    value = " ".join(value.split())
    if not value or len(value) > 50 or not any(c.isalpha() for c in value):
        raise Problem(f"Write your {label}.", field)
    return value


def _photo(upload, side):
    if not upload:
        raise Problem("Add both photos, front and back.", "cnicPhotos")
    if upload.size > cnic.MAX_BYTES:
        raise Problem(f"The {side} photo is larger than 2 MB.", "cnicPhotos")
    data = upload.read()
    kind = cnic.image_type(data)
    if not kind:
        raise Problem(f"The {side} file must be a JPG or PNG photo.", "cnicPhotos")
    return data, kind


def register(fields, files, ip):
    """Checks everything, reads the card, and saves the person and both files, or nothing at all."""
    def text(key):
        return str(fields.get(key, "")).strip()

    first = _name(text("firstName"), "firstName", "first name")
    last = _name(text("lastName"), "lastName", "last name")
    token = otp.read_token(text("emailToken"))
    email = token["email"]
    password = str(fields.get("password", ""))
    if len(password) > 128:
        raise Problem("Use a shorter password.", "password")
    try:
        validate_password(password)
    except ValidationError as e:
        raise Problem(" ".join(e.messages), "password")
    if password != str(fields.get("password2", "")):
        raise Problem("The two passwords are not the same.", "password2")
    mobile, number = text("mobile"), text("cnic")
    if not re.fullmatch(r"03[0-9]{9}", mobile):
        raise Problem("Write the 11 digit mobile number, like 03001234567.", "mobile")
    if not re.fullmatch(r"[0-9]{13}", number):
        raise Problem("A CNIC has 13 digits.", "cnic")
    sides = {side: _photo(files.get(name), side) for side, name in (("front", "cnicFront"), ("back", "cnicBack"))}
    if User.objects.filter(email=email).exists():
        raise Problem("This email is already registered. Log in instead.", "email", 409)
    if not captcha.passed(text("captcha"), ip):
        raise Problem("The robot check did not pass. Try it again.", "captcha")
    # Asked only after the captcha, so it cannot be used to test numbers in bulk.
    if User.objects.filter(cnic=number).exists():
        raise Problem("This CNIC is already registered.", "cnic", 409)

    texts = {side: cnic.read_text(data) for side, (data, _) in sides.items()}
    number_matched = cnic.number_in(texts["front"], number)
    name_matched = cnic.name_in(texts["front"], first, last)

    saved = []
    try:
        with transaction.atomic():
            row = EmailOtp.objects.select_for_update().get(pk=token["otp"])
            if row.used_at:
                raise Problem("Verify your email again.", "email")
            row.used_at = timezone.now()
            row.save(update_fields=["used_at"])
            status = User.Status.APPROVED if number_matched and name_matched else User.Status.REVIEW
            user = User.objects.create_user(
                email, password, first_name=first, last_name=last, mobile=mobile, cnic=number, status=status
            )
            settings.PRIVATE_UPLOADS.mkdir(parents=True, exist_ok=True)
            for side, (data, kind) in sides.items():
                path = settings.PRIVATE_UPLOADS / f"{uuid.uuid4().hex}.{kind}"
                saved.append(path)
                path.write_bytes(data)
                CnicDocument.objects.create(
                    user=user, side=side, file_name=path.name, size=len(data),
                    number_matched=side == "front" and number_matched,
                    name_matched=side == "front" and name_matched,
                )
    except IntegrityError:
        for path in saved:
            path.unlink(missing_ok=True)
        raise Problem("This email or CNIC is already registered.", "cnic", 409)
    except Exception:
        for path in saved:
            path.unlink(missing_ok=True)
        raise
    return user
