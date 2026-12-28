#!/usr/bin/env bash
# Runs on the server, as root. Installs or updates this app only. Safe to run again.
set -euo pipefail
IP="$1"
HOST="${2:-$IP}"
APP=/opt/plpa-newcms
NAME=plpa_newcms
SRC="$(cd "$(dirname "$0")/.." && pwd)"

# Refuse to take over anything that is not ours.
if [ ! -f "$APP/.installed-by-plpacms" ]; then
  [ ! -e "$APP" ] || { echo "$APP already exists. Stopping."; exit 1; }
  ! id "$NAME" >/dev/null 2>&1 || { echo "User $NAME already exists. Stopping."; exit 1; }
  [ ! -e /etc/nginx/sites-enabled/plpa-newcms ] || { echo "Nginx site already exists. Stopping."; exit 1; }
  for port in 8090 8091 8092; do
    ! ss -ltnH "sport = :$port" | grep -q . || { echo "Port $port is in use. Stopping."; exit 1; }
  done
fi

# Only add what is missing. needrestart must not restart the other apps' services.
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l NEEDRESTART_SUSPEND=1
missing=""
for p in tesseract-ocr python3-venv; do dpkg -s "$p" >/dev/null 2>&1 || missing="$missing $p"; done
if [ -n "$missing" ]; then
  apt-get update -q
  apt-get install -y -q --no-install-recommends --no-upgrade $missing
fi

id "$NAME" >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin "$NAME"
mkdir -p "$APP" /etc/plpa-newcms
touch "$APP/.installed-by-plpacms"
rm -rf "$APP/www" "$APP/backend/apps" "$APP/backend/config" "$APP/backend/services"
mkdir -p "$APP/backend/private_uploads" "$APP/www"
cp -r "$SRC/backend/." "$APP/backend/"
cp -r "$SRC/www/." "$APP/www/"

if [ ! -f "$APP/backend/.env" ]; then
  secret=$(python3 -c 'import secrets; print(secrets.token_urlsafe(50))')
  dbpass=$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')
  if sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$NAME' UNION SELECT 1 FROM pg_database WHERE datname='$NAME'" | grep -q 1; then
    echo "Database or role $NAME already exists. Stopping."; exit 1
  fi
  sudo -u postgres psql -q -v ON_ERROR_STOP=1 <<SQL
CREATE ROLE $NAME LOGIN PASSWORD '$dbpass';
CREATE DATABASE $NAME OWNER $NAME;
REVOKE CONNECT ON DATABASE $NAME FROM PUBLIC;
SQL
  umask 077
  cat > "$APP/backend/.env" <<ENV
SECRET_KEY=$secret
DEBUG=0
ALLOWED_HOSTS=$IP
CORS_ORIGINS=
DB_NAME=$NAME
DB_USER=$NAME
DB_PASSWORD=$dbpass
DB_HOST=127.0.0.1
DB_PORT=5432
EMAIL_HOST=127.0.0.1
EMAIL_PORT=25
EMAIL_FROM=no-reply@complaintplpa.tech
# Cloudflare's test key (always passes). Replace with the real secret once the widget allows this address.
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
TESSERACT_CMD=
TRUST_PROXY=1
ENV
  umask 022
fi

[ -d "$APP/venv" ] || python3 -m venv "$APP/venv"
"$APP/venv/bin/pip" install -q -r "$APP/backend/requirements.txt"

if [ ! -f /etc/plpa-newcms/cert.pem ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=$IP" -addext "subjectAltName=IP:$IP" \
    -keyout /etc/plpa-newcms/key.pem -out /etc/plpa-newcms/cert.pem 2>/dev/null
  chmod 600 /etc/plpa-newcms/key.pem
fi

sed -i "s/^ALLOWED_HOSTS=.*/ALLOWED_HOSTS=$IP,$HOST/" "$APP/backend/.env"
cd "$APP/backend"
"$APP/venv/bin/python" manage.py migrate --noinput
"$APP/venv/bin/python" manage.py collectstatic --noinput -v0
chown -R root:root "$APP"
chmod -R u=rwX,go=rX "$APP/www" "$APP/backend"
chmod 755 "$APP"
chown root:"$NAME" .env && chmod 640 .env
chown -R "$NAME":"$NAME" private_uploads && chmod 700 private_uploads

cp "$SRC/deploy/set-captcha-secret.sh" "$APP/set-captcha-secret.sh"
cp "$SRC/deploy/api.service" /etc/systemd/system/plpa-newcms.service
systemctl daemon-reload
systemctl enable -q plpa-newcms
systemctl restart plpa-newcms

cp "$SRC/deploy/nginx.conf" /etc/nginx/sites-available/plpa-newcms
# A trusted certificate for this name, if the server already has one. It is only read, never changed.
LIVE="/etc/letsencrypt/live/$HOST"
if [ -f "$LIVE/fullchain.pem" ]; then
  sed -i "s|/etc/plpa-newcms/cert.pem|$LIVE/fullchain.pem|; s|/etc/plpa-newcms/key.pem|$LIVE/privkey.pem|" /etc/nginx/sites-available/plpa-newcms
fi
ln -sfn /etc/nginx/sites-available/plpa-newcms /etc/nginx/sites-enabled/plpa-newcms
if ! nginx -t; then
  rm /etc/nginx/sites-enabled/plpa-newcms
  echo "Nginx refused the new file, so it was taken out again. Nothing was reloaded."; exit 1
fi
systemctl reload nginx   # Graceful: the other sites keep running.
# "active" alone can be said just before a crash, so ask the API itself.
sleep 5
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 --unix-socket /run/plpa-newcms/api.sock -H "Host: $IP" -H "X-Forwarded-Proto: https" http://localhost/admin/login/)
[ "$code" = 200 ] || { echo "The API does not answer (HTTP $code). See: journalctl -u plpa-newcms"; exit 1; }
echo "API answers"
