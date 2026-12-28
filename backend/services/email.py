from django.core.mail import send_mail


def send_code(email, first_name, code):
    hello = f"Hello {first_name}," if first_name else "Hello,"
    send_mail(
        "Your verification code",
        f"{hello}\n\nYour code is {code}\n\nIt works for 10 minutes. If you did not ask for it, ignore this email. "
        "We never ask for this code by phone.\n\nPakistan Land Port Authority",
        None,
        [email],
    )
