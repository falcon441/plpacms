from unittest.mock import patch

from django.core import mail

from apps.accounts.models import EmailOtp

from .base import EMAIL, Base


class OtpTests(Base):
    def test_code_is_six_digits_and_stored_only_as_a_hash(self):
        self.assertEqual(self.send(firstName="Ali").status_code, 200)
        row = EmailOtp.objects.get()
        self.assertNotIn(self.sent_code(), row.code_hash)
        self.assertEqual(len(row.code_hash), 64)
        self.assertEqual(mail.outbox[0].to, [EMAIL])

    def test_right_code_gives_a_token_once(self):
        self.send()
        code = self.sent_code()
        self.assertIn("emailToken", self.verify(code).json())
        self.assertEqual(self.verify(code).status_code, 400)

    def test_bad_email(self):
        self.assertEqual(self.send("nope").json()["field"], "email")

    def test_wrong_code_and_five_tries(self):
        self.send()
        for _ in range(5):
            self.assertEqual(self.verify(self.wrong_code()).json()["field"], "code")
        self.assertIn("Too many", self.verify(self.sent_code()).json()["message"])

    def test_expired(self):
        self.send()
        self.age(minutes=11)
        self.assertIn("expired", self.verify(self.sent_code()).json()["message"])

    def test_new_code_only_after_sixty_seconds_and_old_one_stops(self):
        self.send()
        first = self.sent_code()
        self.assertEqual(self.send().status_code, 429)
        self.age(seconds=61)
        self.assertEqual(self.send().status_code, 200)
        if first != self.sent_code():
            self.assertEqual(self.verify(first).status_code, 400)

    def test_five_codes_per_email_per_hour(self):
        for _ in range(5):
            self.assertEqual(self.send().status_code, 200)
            self.age(seconds=61)
        self.assertEqual(self.send().status_code, 429)

    def test_sixty_codes_per_ip_per_hour(self):
        for i in range(60):
            self.assertEqual(self.send(f"p{i}@example.com").status_code, 200)
        self.assertEqual(self.send("last@example.com").status_code, 429)

    def test_email_failure_says_so_and_does_not_count(self):
        with patch("services.email.send_code", side_effect=OSError), self.assertLogs("apps.accounts.otp"):
            answer = self.send()
        self.assertEqual(answer.status_code, 503)
        self.assertEqual(EmailOtp.objects.count(), 0)

    def test_link_in_the_name_is_not_emailed(self):
        self.send(firstName="visit http://bad.example")
        self.assertNotIn("bad.example", mail.outbox[0].body)


class CorsTests(Base):
    def test_the_portal_may_call_with_cookies_and_others_may_not(self):
        for origin, allowed in [("http://localhost:5174", "true"), ("http://bad.example", None)]:
            answer = self.client.options(
                "/api/register/send-code", HTTP_ORIGIN=origin, HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST"
            )
            self.assertEqual(answer.headers.get("Access-Control-Allow-Credentials"), allowed)
