# Backend (registration)

Django, Django REST Framework and PostgreSQL. Needs Python 3.12, Docker and Tesseract OCR.

```
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env          (then fill in SECRET_KEY and DB_PASSWORD)
docker compose up -d
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py runserver 8000
```

With `DEBUG=1` and no `EMAIL_HOST`, the email code is printed in this terminal.

The screens use this backend for registration when `user-portal/.env.local` has `VITE_REGISTER_API_URL=http://localhost:8000/api`.

| Request | Does |
| --- | --- |
| `POST /api/register/send-code` | Emails a 6 digit code |
| `POST /api/register/verify-code` | Returns a token for that email |
| `POST /api/register` | Multipart form with both CNIC photos (JPG or PNG) |

Accounts waiting for review: create a staff login with `manage.py createsuperuser`, then open http://localhost:8000/admin.
CNIC files are kept in `private_uploads/` and open only from the admin.

The CNIC reading compares typed details with the text on the card. It does not prove the card is genuine.

Tests: `.venv\Scripts\python manage.py test apps --parallel 4`

## Server

`bash deploy/deploy.sh <server-ip> <host-name>` builds the screens and installs everything under `/opt/plpa-newcms`, with its own user, database and ports 8090 (website), 8091 (portal and API) and 8092 (admin panel). It needs an SSH key (`~/.ssh/plpa_cms_deploy`, or set `KEY`).
