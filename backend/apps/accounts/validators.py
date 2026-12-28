import re

from django.core.exceptions import ValidationError


class LetterAndNumberValidator:
    def validate(self, password, user=None):
        if not (re.search(r"[A-Za-z]", password) and re.search(r"\d", password)):
            raise ValidationError("Use at least one letter and one number.")

    def get_help_text(self):
        return "At least one letter and one number."
