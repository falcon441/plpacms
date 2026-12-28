from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password, **fields):
        user = self.model(email=email.lower(), **fields)
        user.set_password(password)
        user.save()
        return user

    def create_superuser(self, email, password, **fields):
        return self.create_user(email, password, is_staff=True, is_superuser=True, status="approved", **fields)


class User(AbstractBaseUser, PermissionsMixin):
    class Status(models.TextChoices):
        APPROVED = "approved", "Approved"
        REVIEW = "review", "Waiting for review"

    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField(unique=True)
    mobile = models.CharField(max_length=11, blank=True)
    # Null, not "", for staff without one: unique allows many nulls.
    cnic = models.CharField("CNIC", max_length=13, unique=True, null=True, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.REVIEW)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name"]

    class Meta:
        db_table = "users"

    def __str__(self):
        return self.email


class EmailOtp(models.Model):
    email = models.EmailField(db_index=True)
    code_hash = models.CharField(max_length=64)
    ip = models.GenericIPAddressField(null=True, db_index=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(db_index=True)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True)
    used_at = models.DateTimeField(null=True)

    class Meta:
        db_table = "email_otps"


class CnicDocument(models.Model):
    class Side(models.TextChoices):
        FRONT = "front", "Front"
        BACK = "back", "Back"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="cnic_documents")
    side = models.CharField(max_length=5, choices=Side.choices)
    file_name = models.CharField(max_length=60)
    size = models.PositiveIntegerField()
    number_matched = models.BooleanField(default=False)
    name_matched = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "cnic_documents"
        constraints = [models.UniqueConstraint(fields=["user", "side"], name="one_file_per_side")]

    def __str__(self):
        return f"{self.user.email} {self.side}"
