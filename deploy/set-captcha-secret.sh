#!/usr/bin/env bash
# Run on the server, as root. Asks for the Turnstile secret key without showing it,
# checks it with Cloudflare, saves it and restarts this app only.
set -euo pipefail
ENV=/opt/plpa-newcms/backend/.env
read -rsp "Paste the Turnstile secret key, then press Enter (nothing will show): " secret; echo
[[ "$secret" =~ ^0x[A-Za-z0-9_-]{20,}$ ]] || { echo "That does not look like a secret key. Nothing was changed."; exit 1; }
# Passed on standard input, so it does not show in the list of running programs.
answer=$(printf 'secret=%s&response=check' "$secret" | curl -s --max-time 15 --data @- https://challenges.cloudflare.com/turnstile/v0/siteverify)
case "$answer" in
  *invalid-input-secret*) echo "Cloudflare does not accept this key. Nothing was changed."; exit 1 ;;
  *invalid-input-response*) ;;
  *) echo "Cloudflare could not be asked. Nothing was changed."; exit 1 ;;
esac
sed -i "s|^TURNSTILE_SECRET_KEY=.*|TURNSTILE_SECRET_KEY=$secret|" "$ENV"
systemctl restart plpa-newcms
sleep 3
systemctl is-active --quiet plpa-newcms && echo "Saved. The real robot check is on."
