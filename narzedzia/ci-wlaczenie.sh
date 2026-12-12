#!/usr/bin/env bash
# Krok „Włączenie wersji” workflow wlaczenie.yml: COMMIT, CLOUDFLARE_API_TOKEN i CLOUDFLARE_ACCOUNT_ID z env kroku.
set -euo pipefail
# Lista wersji z API Cloudflare (pole annotations["workers/tag"] sprawdzone na żywo 2026-12-11); wynik
# `wrangler versions list --json` nie dał w rundzie 3 wersji z tym znacznikiem, a krok kończył się bez śladu.
# Wejście idzie przez env, nie wprost do skryptu (GitHub Docs, Security hardening, script injections).
worker=$(sed -n 's/^name = "\(.*\)"$/\1/p' wrangler.toml)
lista=$(curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/$worker/versions")
wersja=$(printf '%s' "$lista" | jq -r --arg c "$COMMIT" \
  '[.result.items[]? | select(.annotations["workers/tag"] == $c)] | first | .id // empty') || wersja=""
if [ -z "$wersja" ]; then
  echo "Brak wersji Workera $worker ze znacznikiem $COMMIT. Odpowiedź Cloudflare:"
  printf '%s\n' "$lista" | jq -c '{success, errors, wersje: [.result.items[]? | {id, number, tag: .annotations["workers/tag"]}]}' \
    || printf '%s\n' "$lista"
  exit 1
fi
npx --yes wrangler@4 versions deploy "$wersja@100%" --yes
