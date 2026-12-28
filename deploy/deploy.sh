#!/usr/bin/env bash
# Run on your own computer: builds the screens here, copies them and the backend to the server, installs.
set -euo pipefail
IP="${1:-72.60.43.224}"
KEY="${KEY:-$HOME/.ssh/plpa_cms_deploy}"
cd "$(dirname "$0")/.."

export VITE_WEBSITE_URL="https://$IP:8090" VITE_PORTAL_URL="https://$IP:8091" VITE_API_URL=""
export VITE_REGISTER_API_URL="/api"
export VITE_TURNSTILE_SITE_KEY="${VITE_TURNSTILE_SITE_KEY:-1x00000000000000000000AA}"
npm run build

out="$(mktemp -d)"
mkdir -p "$out/www" "$out/backend"
for app in website user-portal admin-panel; do cp -r "$app/dist" "$out/www/$app"; done
(cd backend && tar --exclude=.venv --exclude=.env --exclude=private_uploads --exclude=__pycache__ --exclude=static -cf - .) | tar -xf - -C "$out/backend"
cp -r deploy "$out/deploy"

tar -czf - -C "$out" . | ssh -i "$KEY" "root@$IP" 'rm -rf /root/plpa-newcms-upload && mkdir /root/plpa-newcms-upload && tar -xzf - -C /root/plpa-newcms-upload'
ssh -i "$KEY" "root@$IP" "bash /root/plpa-newcms-upload/deploy/server.sh $IP"
rm -rf "$out"
echo "Website https://$IP:8090   Portal https://$IP:8091   Admin panel https://$IP:8092"
