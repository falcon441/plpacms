#!/usr/bin/env bash
# Run on your own computer: builds the screens here, copies them and the backend to the server, installs.
set -euo pipefail
IP="${1:-72.60.43.224}"
# The name people type. It needs a trusted certificate on the server, or the browser warns.
NAME_="${2:-srv2218664.hstgr.cloud}"
KEY="${KEY:-$HOME/.ssh/plpa_cms_deploy}"
cd "$(dirname "$0")/.."

export VITE_WEBSITE_URL="https://$NAME_:8090" VITE_PORTAL_URL="https://$NAME_:8091" VITE_API_URL=""
# Git Bash on Windows would turn "/api" into "C:/Program Files/Git/api". This stops that.
export MSYS2_ENV_CONV_EXCL="VITE_REGISTER_API_URL"
export VITE_REGISTER_API_URL="/api"
# Public key of the "PLPA new app" widget. Its secret half is set on the server with set-captcha-secret.sh.
export VITE_TURNSTILE_SITE_KEY="${VITE_TURNSTILE_SITE_KEY:-0x4AAAAAAHFdsn8Flp2vggQs}"
npm run build
grep -q '`/api`\|"/api"' user-portal/dist/assets/*.js || { echo "The portal build does not have the API address /api. Nothing was uploaded."; exit 1; }
! grep -q "Program Files" user-portal/dist/assets/*.js || { echo "A Windows path got into the build. Nothing was uploaded."; exit 1; }

out="$(mktemp -d)"
mkdir -p "$out/www" "$out/backend"
for app in website user-portal admin-panel; do cp -r "$app/dist" "$out/www/$app"; done
(cd backend && tar --exclude=.venv --exclude=.env --exclude=private_uploads --exclude=__pycache__ --exclude=static -cf - .) | tar -xf - -C "$out/backend"
cp -r deploy "$out/deploy"

tar -czf - -C "$out" . | ssh -i "$KEY" "root@$IP" 'rm -rf /root/plpa-newcms-upload && mkdir /root/plpa-newcms-upload && tar -xzf - -C /root/plpa-newcms-upload'
ssh -i "$KEY" "root@$IP" "bash /root/plpa-newcms-upload/deploy/server.sh $IP $NAME_"
rm -rf "$out"
echo "Website https://$NAME_:8090   Portal https://$NAME_:8091   Admin panel https://$NAME_:8092"
