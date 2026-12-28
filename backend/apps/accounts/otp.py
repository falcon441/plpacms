"""Email codes: 6 digits, 10 minutes, stored only as a keyed hash."""
import hashlib
import hmac
import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.core import signing
from django.db import connection, transaction
from django.utils import timezone

from services import email as mail

from .errors import Problem
from .models import EmailOtp

LIFETIME = timedelta(minutes=10)
RESEND_AFTER = timedelta(seconds=60)
PER_EMAIL_HOUR = 5
PER_IP_HOUR = 60
MAX_ATTEMPTS = 5
TOKEN_SECONDS = 60 * 60
TOKEN_SALT = "plpa.email-verified"
log = logging.getLogger(__name__)


def _hash(email, code):
    return hmac.new(settings.SECRET_KEY.encode(), f"{email}:{code}".encode(), hashlib.sha256).hexdigest()


def _lock(*keys):
    """Held until the transaction ends, so two requests at once cannot both slip under a limit."""
    with connection.cursor() as cursor:
        for key in sorted(keys):
            cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", [key])


def send(email, first_name, ip):
    with transaction.atomic():
        _lock(f"otp-email:{email}", f"otp-ip:{ip}")
        now = timezone.now()
        hour = EmailOtp.objects.filter(created_at__gt=now - timedelta(hours=1))
        latest = EmailOtp.objects.filter(email=email).order_by("-created_at").first()
        if latest and now - latest.created_at < RESEND_AFTER:
            wait = int((RESEND_AFTER - (now - latest.created_at)).total_seconds()) + 1
            raise Problem(f"Wait {wait} seconds before asking for a new code.", "email", 429)
        if hour.filter(email=email).count() >= PER_EMAIL_HOUR:
            raise Problem("Too many codes for this email. Try again in an hour.", "email", 429)
        if ip and hour.filter(ip=ip).count() >= PER_IP_HOUR:
            raise Problem("Too many codes from this network. Try again in an hour.", "email", 429)
        code = f"{secrets.randbelow(1_000_000):06d}"
        row = EmailOtp.objects.create(
            email=email, code_hash=_hash(email, code), ip=ip, created_at=now, expires_at=now + LIFETIME
        )
    try:
        mail.send_code(email, first_name, code)
    except Exception:
        log.exception("The code email could not be sent")
        row.delete()
        raise Problem("We could not send the email just now. Try again in a few minutes.", "email", 503)


def verify(email, code):
    """Returns a signed token that proves this exact email was verified."""
    problem = None
    with transaction.atomic():
        row = EmailOtp.objects.select_for_update().filter(email=email).order_by("-created_at").first()
        if not row or row.used_at or row.verified_at:
            problem = "Ask for a new code."
        elif row.expires_at <= timezone.now():
            problem = "That code has expired. Ask for a new one."
        elif row.attempts >= MAX_ATTEMPTS:
            problem = "Too many wrong tries. Ask for a new code."
        elif not hmac.compare_digest(row.code_hash, _hash(email, code)):
            row.attempts += 1
            row.save(update_fields=["attempts"])
            problem = "That code is not right. Check the email and try again."
        else:
            row.verified_at = timezone.now()
            row.save(update_fields=["verified_at"])
    # Raised outside the transaction, so a wrong try stays counted.
    if problem:
        raise Problem(problem, "code")
    return signing.dumps({"otp": row.pk, "email": email}, salt=TOKEN_SALT)


def read_token(token):
    again = Problem("Verify your email again.", "email")
    try:
        data = signing.loads(token, salt=TOKEN_SALT, max_age=TOKEN_SECONDS)
    except signing.BadSignature:
        raise again
    if not EmailOtp.objects.filter(pk=data["otp"], email=data["email"], verified_at__isnull=False, used_at__isnull=True).exists():
        raise again
    return data
