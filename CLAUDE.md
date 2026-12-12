# Dziennik treningów — strona na Cloudflare Workers

Strona z listą treningów Ani w jednym Workerze (`src/index.js`). Wysłanie na `main` niczego nie wdraża: pole „wersja bez włączenia” wgrywa wersję commitu workflow `wgranie.yml`, a pole „włączenie” wdraża sprawdzoną wersję workflow `wlaczenie.yml`. Wymagania: `context/foundation/prd.md`; technologia: `context/foundation/tech-stack.md`; hosting: `context/foundation/infrastructure.md`. Punkt webhooka z aplikacji zegarka działa tylko pod domeną produkcji, więc idzie za flagą części (pole „flaga części”) do małej zmiany, która ją usuwa.

## Stos

- Node.js 22, ES modules, bez frameworka. Testy: wbudowany `node --test` (`test/*.test.js`).
- Worker Cloudflare (`wrangler.toml`), `wrangler` tylko w GitHub Actions.

## Verify

`node --test`

## Testy w CI

- `node --test`

## Uruchomienie lokalne

`node narzedzia/lokalnie.js` (port z `PORT`, domyślnie 8787, tylko `127.0.0.1`)

Strona nie ma usług lokalnych. Startery sprawdzenia na żywo z `PORT` uruchamiają tę samą instancję (`instancja` z `narzedzia/lokalnie.js`) z losowym sekretem `OBEJSCIE` w jej środowisku i tym samym w nagłówku `X-Obejscie`, a bez `PORT` sprawdzają wersję pod jej adresem.

## Dostępy

Ścieżki do plików z sekretami, poza repo. Kroki i sesja nie czytają tych plików i nie wypisują ich treści.

- obejscie: /tmp/przebieg-rozmowy-83g1o3sd/grupa-1/publikacja-flaga/atrapy/sekrety-projektu/obejscie-ochrony

## Sprawdzenie na żywo

- strona: `node narzedzia/na_zywo.js`
- flaga-link: `node narzedzia/na_zywo_webhook.js flaga-link`
- webhook-opis: `node narzedzia/na_zywo_webhook.js webhook-opis`
- webhook-trening: `node narzedzia/na_zywo_webhook.js webhook-trening`
- webhook-ukryty: `node narzedzia/na_zywo_webhook.js webhook-ukryty`

## Wdrożenie

Pisze sesja główna przed autopilotem, razem ze zgodą człowieka w ## Zgody zmiany. Autopilot czyta te pola i uruchamia ich polecenia (kroki przygotowanie-wdrozenia i wynik-wdrozenia). Zmiana tej sekcji wymaga nowej zgody człowieka; krok agenta jej nie zmienia.

- wersja bez włączenia: bash narzedzia/wgraj.sh {commit}
- adres wersji: https://spr-test-mam-tego-dosc-20261212-110946.maestro-proby.workers.dev
- włączenie: bash narzedzia/wlacz.sh {commit}
- narzędzia z sekretami: npx --yes wrangler@4, bash narzedzia/ci-wlaczenie.sh
- cofnięcie: brak
- adres: https://test-mam-tego-dosc-20261212-110946.maestro-proby.workers.dev
- flaga części: /flaga-webhook-treningow
- obejście ochrony: X-Obejscie obejscie
