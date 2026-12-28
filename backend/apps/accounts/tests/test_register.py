from django.test import override_settings

from apps.accounts.models import CnicDocument, User
from services import captcha, cnic

from .base import CNIC, Base, card_photo, upload


class RegisterTests(Base):
    def test_success_with_a_matching_card_is_approved(self):
        answer = self.register()
        self.assertEqual(answer.status_code, 201, answer.content)
        self.assertEqual(answer.json()["status"], "approved")
        self.assertEqual(answer.json()["cnicMasked"], "35201*****671")
        user = User.objects.get()
        self.assertTrue(user.check_password("secret123"))
        self.assertNotIn("secret123", user.password)
        self.assertEqual(CnicDocument.objects.count(), 2)
        self.assertEqual(len(list(self.folder.iterdir())), 2)

    def test_other_number_on_the_card_waits_for_review(self):
        answer = self.register(cnicFront=upload(card_photo("Name", "Ali Khan", "35201-7654321-9")))
        self.assertEqual(answer.json()["status"], "review")

    def test_other_name_on_the_card_waits_for_review(self):
        answer = self.register(cnicFront=upload(card_photo("Name", "Sana Bibi", "35201-1234567-1")))
        self.assertEqual(answer.json()["status"], "review")

    def test_email_that_was_not_verified_is_refused(self):
        answer = self.register(emailToken="ali@example.com")
        self.assertEqual(answer.json()["field"], "email")
        self.assertEqual(User.objects.count(), 0)

    def test_token_works_only_once(self):
        token = self.token()
        self.assertEqual(self.register(emailToken=token).status_code, 201)
        self.assertEqual(self.register(emailToken=token).json()["field"], "email")

    def test_field_rules(self):
        token = self.token()
        for changes, field in [
            ({"firstName": " "}, "firstName"),
            ({"password": "short1", "password2": "short1"}, "password"),
            ({"password": "onlyletters", "password2": "onlyletters"}, "password"),
            ({"password2": "different1"}, "password2"),
            ({"mobile": "12345"}, "mobile"),
            ({"cnic": "123"}, "cnic"),
            ({"cnicBack": ""}, "cnicPhotos"),
            ({"cnicFront": upload(b"%PDF-1.7 a pdf")}, "cnicPhotos"),
            ({"cnicFront": upload(card_photo("x")[:400])}, "cnicPhotos"),
            ({"cnicFront": upload(card_photo("x") + b"0" * cnic.MAX_BYTES)}, "cnicPhotos"),
        ]:
            with self.subTest(changes=list(changes), field=field):
                answer = self.register(emailToken=token, **changes)
                self.assertEqual(answer.json().get("field"), field, answer.content)
        self.assertEqual(User.objects.count(), 0)
        self.assertEqual(list(self.folder.iterdir()), [])

    def test_failed_captcha(self):
        self.assertEqual(self.register(human=False).json()["field"], "captcha")
        self.assertEqual(User.objects.count(), 0)

    def test_same_cnic_twice(self):
        User.objects.create_user("x@example.com", "secret123", first_name="X", last_name="Y", cnic=CNIC)
        self.assertEqual(self.register().json()["field"], "cnic")

    def test_cnic_files_need_a_staff_login(self):
        self.register()
        document = CnicDocument.objects.first()
        answer = self.client.get(f"/admin/cnic/{document.pk}/")
        self.assertEqual(answer.status_code, 302)
        self.client.force_login(User.objects.create_superuser("a@example.com", "secret123", first_name="A", last_name="B"))
        answer = self.client.get(f"/admin/cnic/{document.pk}/")
        self.assertIn(answer["Content-Type"], ("image/jpeg", "image/png"))
        self.assertTrue(b"".join(answer.streaming_content).startswith((b"\xff\xd8", b"\x89PNG")))
        self.assertContains(self.client.get(f"/admin/accounts/user/{document.user_id}/change/"), "Open photo")


class CaptchaTests(Base):
    @override_settings(TURNSTILE_SECRET_KEY="")
    def test_no_key_means_no(self):
        self.assertFalse(captcha.passed("token", "127.0.0.1"))

    def test_no_token_means_no(self):
        self.assertFalse(captcha.passed("", "127.0.0.1"))
