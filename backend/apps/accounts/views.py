from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from rest_framework.parsers import JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from . import otp, registration
from .errors import Problem

MAX_REQUEST = 5 * 1024 * 1024


def client_ip(request):
    if settings.TRUST_PROXY:
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
        if forwarded:
            return forwarded.split(",")[-1].strip()
    return request.META.get("REMOTE_ADDR")


def read_email(data):
    email = str(data.get("email", "")).strip().lower()
    try:
        validate_email(email)
    except ValidationError:
        raise Problem("Write a full email address.", "email")
    return email


class Open(APIView):
    """For people who have no account yet."""
    authentication_classes = []
    permission_classes = []
    parser_classes = [JSONParser]

    def body(self, request):
        if not hasattr(request.data, "get"):
            raise Problem("That request was not understood.")
        return request.data


class SendCode(Open):
    def post(self, request):
        data = self.body(request)
        first_name = " ".join(str(data.get("firstName", "")).split())[:50]
        # A link or an address in the name would be sent to a stranger in our email.
        if any(c in first_name for c in ".:/@<>"):
            first_name = ""
        otp.send(read_email(data), first_name, client_ip(request))
        return Response({})


class VerifyCode(Open):
    def post(self, request):
        data = self.body(request)
        return Response({"emailToken": otp.verify(read_email(data), str(data.get("code", "")).strip())})


class Register(Open):
    parser_classes = [MultiPartParser]

    def post(self, request):
        if int(request.META.get("CONTENT_LENGTH") or 0) > MAX_REQUEST:
            raise Problem("Each photo must be 2 MB or smaller.", "cnicPhotos", 413)
        user = registration.register(request.data, request.FILES, client_ip(request))
        return Response({
            "firstName": user.first_name, "lastName": user.last_name, "email": user.email, "mobile": user.mobile,
            "cnicMasked": f"{user.cnic[:5]}*****{user.cnic[10:]}", "status": user.status,
        }, status=201)
