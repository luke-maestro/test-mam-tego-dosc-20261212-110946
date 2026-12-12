# Punkt /webhook za flagą części Implementation Plan

## Overview

Worker dostaje trasy `/flaga-webhook-treningow` (ustawia ciasteczko `flaga-webhook`) i `/webhook` (GET opisuje punkt, POST potwierdza trening bez zapisu), a `/webhook` jest widoczny tylko z ciasteczkiem albo z nagłówkiem `X-Obejscie` zgodnym z niepustym `env.OBEJSCIE`; poza tym 404 jak dla nieznanego adresu. Cztery startery sprawdzenia na żywo i cztery linie w `CLAUDE.md` dają autopilotowi sprawdzenie punktu na adresie wersji i produkcji. Problem i kryteria stoją w `change.md`, mapę kodu daje `research.md`.

**Co usuwa albo zastępuje.** Nic, bo żaden istniejący kod nie obsługuje `/webhook`; flagę usunie osobna mała zmiana po sprawdzeniu na produkcji.

## Części

- Worker — `src/index.js`, `src/webhook.js`
- Testy — `test/webhook.test.js`
- Sprawdzenie na żywo — `narzedzia/na_zywo_wspolne.js`, `narzedzia/na_zywo_flaga_link.js`, `narzedzia/na_zywo_webhook_opis.js`, `narzedzia/na_zywo_webhook_trening.js`, `narzedzia/na_zywo_webhook_ukryty.js`
- Dokumentacja projektu — `CLAUDE.md` (tylko `## Sprawdzenie na żywo`)

Zmienia układ: nie

## Current State Analysis

Stan kodu opisuje `research.md` (sekcje „Worker”, „Testy”, „Sprawdzenie na żywo”). Dodatkowo, z kodu:

- `fetch(request)` w `src/index.js:16` nie przyjmuje `env`, a istniejący test woła `worker.fetch(request)` bez drugiego argumentu (`test/strona.test.js:12`): nowy kod musi znosić brak `env`.
- `instancja` w `narzedzia/lokalnie.js:9-27` przekazuje do Workera `env` i ciało POST, a nagłówki Node mają małe litery; `Headers.get` nie rozróżnia wielkości liter, więc `X-Obejscie` zadziała.
- `na_zywo.js` zostaje bez zmian (linia `strona`); nowe startery powtarzają jego wzór przez wspólny moduł.

## Desired End State

- `node --test` przechodzi z nowymi przypadkami C1–C5 i starymi bez zmian.
- Uruchomiony z `PORT` każdy z czterech starterów zapisuje plik wyniku z `"wynik": "przeszło"`.
- `CLAUDE.md` ma w `## Sprawdzenie na żywo` linie `flaga-link`, `webhook-opis`, `webhook-trening`, `webhook-ukryty`, każdą z poleceniem wskazującym istniejący plik.

### Key Discoveries:

- `src/index.js:24`: dotychczasowe 404 to `new Response("nie ma takiej strony", { status: 404 })`; ukryty punkt musi odpowiadać dokładnie tym samym.
- `narzedzia/na_zywo.js:15-17`: wzór składania nagłówków (`X-Obejscie` lokalne, `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE`, `NA_ZYWO_CIASTECZKO`) i `:30-33` wzór pliku wyniku.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Wartość i atrybuty ciasteczka (Open Question 1) | `flaga-webhook=1; Path=/; HttpOnly; Secure; SameSite=Lax`, sesyjne; flaga jest widoczna tylko, gdy ciasteczko ma dokładnie wartość `1` | Flaga chroni przed przypadkowym otwarciem (`change.md`, Model zagrożenia); `Secure` nie przeszkadza startowi lokalnemu, bo ciasteczko przekazuje on nagłówkiem `cookie` ręcznie. |
| Forma opisu i potwierdzenia (Open Question 2) | `GET /webhook` → 200 `text/plain` z jednozdaniowym opisem zawierającym słowa `POST` i `/webhook`; `POST /webhook` → 200 `application/json` `{"status":"przyjęto"}` | Kod nie narzuca formy, a testy i startery sprawdzają tylko status i prosty znacznik, więc najprostsza forma wystarcza. |
| Skąd robot bierze flagę (Open Question 3) | Starter z `PORT` wysyła lokalny `X-Obejscie`; bez `PORT` używa `NA_ZYWO_CIASTECZKO` albo pary `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE`, a gdy żadnych nie ma, sam otwiera `/flaga-webhook-treningow` i bierze z niej ciasteczko | Działa na produkcji bez dodatkowych sekretów od autopilota i odpowiada krokowi 1 scenariusza (link daje ciasteczko). |
| Metody inne niż GET i POST przy widocznym punkcie | 405 z nagłówkiem `Allow: GET, POST`; bez flagi zawsze 404 | Nie rozszerza zakresu, a ukryty punkt dla każdej metody wygląda jak nieistniejący adres (C2). |
| Czytanie ciała POST | Handler nie czyta ciała i nie dotyka `TRENINGI` | Decyzja z góry w `change.md`: dowolne ciało, bez walidacji i zapisu (C4, C5). |
| Porównanie nagłówka `X-Obejscie` | Zwykła równość, ale tylko gdy `env.OBEJSCIE` jest niepustym napisem; brak `env` to brak flagi | C2 wymaga odrzucenia pustego `env.OBEJSCIE`; model zagrożenia nie wymaga porównania odpornego na pomiar czasu. |
| Gdzie żyje kod | Nowy `src/webhook.js` z funkcją `obsluzWebhook` i `ustawFlage`; `src/index.js` tylko je woła | Trzyma `index.js` małym i nie miesza flagi tymczasowej z trasami stałymi, więc usunięcie flagi dotknie jednego modułu. |
| Wspólny kod starterów | `narzedzia/na_zywo_wspolne.js` + cztery cienkie pliki | Cztery kopie ~25 linii rozjeżdżałyby się; `na_zywo.js` zostaje nietknięty. |
| `webhook-ukryty` | Wysyła zapytanie bez `X-Obejscie` i bez ciasteczka także z `PORT`; przechodzi tylko przy HTTP 404 | Tego wymaga kryterium kroku 4; gdy warstwa ochrony przed wersją odpowie inaczej, wynik wprost pokaże rzeczywisty status. |
| Polecenie walidatora w C7 | W Automated phase 2 używam istniejącej ścieżki walidatora z katalogu skilli kroku (`.../stan/skille-krokow/b25726584e41a36a/.claude/skills/impl-review/scripts/validate_change.py`), bo ścieżka z `change.md` (`.../publikacja-flaga/skille/...`) nie istnieje | Kryteria w `change.md` zostają bez zmian (bramka 1); walidator jest ten sam skill. |
| Nowe linie `## Sprawdzenie na żywo` w `CLAUDE.md` | Dopisuję je w tej zmianie; sekcja `## Wdrożenie` zostaje bez zmian | C6 wymaga tych linii, a ograniczenie w `change.md` zabrania zmian tylko `## Wdrożenia`. |

## What We're NOT Doing

- Nie zapisujemy treningu, nie sprawdzamy jego pól i nie zmieniamy `TRENINGI`.
- Nie usuwamy flagi; nie dodajemy podpisu ani uwierzytelniania zapytań zegarka.
- Nie zmieniamy `wrangler.toml`, workflow, `package.json`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js` ani `## Wdrożenie` w `CLAUDE.md`.
- Nie dodajemy zależności, usług, sekretów ani testów przeglądarkowych (punkt odpowiada tekstem, `Zakres testów: bez ekranów`).

## Implementation Approach

Najpierw Worker z testami (C1–C5), bo startery sprawdzają jego zachowanie. Potem startery i linie w `CLAUDE.md` (C6), a pełny zestaw testów i sprawdzenie zakresu plików (C7) w ostatniej fazie.

## Critical Implementation Details

Kolejność w `src/index.js`: trasa `/flaga-webhook-treningow` i `/webhook` obsługuje `src/webhook.js` przed końcowym 404, a ukryty `/webhook` zwraca dokładnie tę samą odpowiedź co ostatnie 404, żeby nie dało się go odróżnić od nieistniejącego adresu. `fetch(request, env)` musi znosić `env === undefined` (`test/strona.test.js:12`).

## Phase 1: Worker z punktem /webhook za flagą

**Criteria**: C1, C2, C3, C4, C5

### Overview

Trasy, flaga i testy kryteriów C1–C5.

### Changes Required:

#### 1. Moduł flagi i punktu

**File**: `src/webhook.js`

**Intent**: Zbiera całą tymczasową logikę flagi i punktu w jednym miejscu, żeby osobna mała zmiana mogła ją usunąć.

**Contract**: Eksport `ustawFlage()` zwraca 200 `text/plain` z nagłówkiem `Set-Cookie: flaga-webhook=1; Path=/; HttpOnly; Secure; SameSite=Lax`. Eksport `obsluzWebhook(request, env)` zwraca `null`, gdy flaga niewidoczna (ciasteczko `flaga-webhook=1` w nagłówku `cookie` albo `X-Obejscie` równy niepustemu `env.OBEJSCIE`; brak `env` i puste `OBEJSCIE` nigdy nie wpuszczają); przy widocznej fladze GET → opis, POST → potwierdzenie JSON bez czytania ciała, inna metoda → 405 z `Allow`. Formy odpowiedzi: „Decyzje planu”.

#### 2. Trasy w Workerze

**File**: `src/index.js`

**Intent**: Podłącza dwie trasy i drugi argument `env` bez zmiany `/` i `/zdrowie`.

**Contract**: `fetch(request, env)`; `GET /flaga-webhook-treningow` → `ustawFlage()`; `/webhook` → `obsluzWebhook`, a gdy zwróci `null`, spada do istniejącego 404 `nie ma takiej strony`.

#### 3. Testy C1–C5

**File**: `test/webhook.test.js`

**Intent**: Jeden test na kryterium, przez `worker.fetch(new Request(...), env)`, w stylu `test/strona.test.js`; nazwy z prefiksem `flaga:` albo `webhook:`, żeby filtr przypadków je wybierał.

**Contract**: Pięć przypadków o nazwach `flaga: link ustawia ciasteczko flaga-webhook` (C1), `webhook: bez flagi GET i POST odpowiadają 404, także przy pustym OBEJSCIE i bez env` (C2), `webhook: z ciasteczkiem albo nagłówkiem GET odpowiada 200 z opisem` (C3), `webhook: z flagą POST odpowiada 200 z potwierdzeniem bez względu na ciało` (C4), `webhook: po POST strona / i /zdrowie zostają bez zmian` (C5).

### Success Criteria:

#### Automated Verification:

- Pięć przypadków fazy przechodzi (w wyniku widać wszystkie pięć nazw z prefiksami `flaga:` i `webhook:`): `node --test --test-name-pattern='^(flaga|webhook): '`

#### Manual Verification:

- Brak.

---

## Phase 2: Sprawdzenie na żywo i zamknięcie

**Criteria**: C6, C7

### Overview

Cztery startery z `PORT`/bez `PORT`, linie w `CLAUDE.md`, pełne testy i zakres plików.

### Changes Required:

#### 1. Wspólny moduł starterów

**File**: `narzedzia/na_zywo_wspolne.js`

**Intent**: Wydziela z wzoru `narzedzia/na_zywo.js` to, co wspólne: start instancji z losowym `OBEJSCIE` przy `PORT`, składanie nagłówków flagi, zapis pliku wyniku w tym samym kształcie JSON i zamknięcie serwera.

**Contract**: Eksportuje funkcję `uruchom(nazwa, sprawdz, { bezFlagi })`; `sprawdz({ adres, naglowkiFlagi })` zwraca `{ wynik, powod, dowod }`. Nagłówki flagi: z `PORT` lokalny `X-Obejscie`; bez `PORT` `NA_ZYWO_CIASTECZKO` lub para `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE`, a gdy brak, ciasteczko z odpowiedzi `/flaga-webhook-treningow`. Z `bezFlagi` starter nie wysyła żadnej flagi ani obejścia. Plik wyniku pod `NA_ZYWO_WYNIK` jak w `na_zywo.js:30-33` (`sprzatanie` „nic nie tworzy”); wyjątek sieci to `nie przeszło` z powodem, nie awaria procesu.

#### 2. Cztery startery

**File**: `narzedzia/na_zywo_flaga_link.js`, `narzedzia/na_zywo_webhook_opis.js`, `narzedzia/na_zywo_webhook_trening.js`, `narzedzia/na_zywo_webhook_ukryty.js`

**Intent**: Każdy sprawdza jeden krok scenariusza z `change.md`.

**Contract**: `flaga-link` — `GET /flaga-webhook-treningow`, przechodzi przy 200 z `Set-Cookie` zawierającym `flaga-webhook`. `webhook-opis` — `GET /webhook` z flagą, przechodzi przy 200 i opisie zawierającym `/webhook`. `webhook-trening` — pobiera `/`, wysyła `POST /webhook` z flagą i JSON-em treningu, przechodzi przy 200 z `przyjęto` i gdy ponowne `/` jest identyczne. `webhook-ukryty` — `GET /webhook` bez flagi, przechodzi tylko przy 404.

#### 3. Linie sprawdzenia na żywo

**File**: `CLAUDE.md`

**Intent**: Dopisuje cztery linie w `## Sprawdzenie na żywo` obok `strona`, w tym samym formacie `- <nazwa>: \`node narzedzia/<plik>.js\``; reszta pliku, w tym `## Wdrożenie`, bez zmian.

**Contract**: Linie `flaga-link`, `webhook-opis`, `webhook-trening`, `webhook-ukryty` wskazują odpowiednio cztery pliki z punktu 2.

### Success Criteria:

#### Automated Verification:

- Każdy starter z `PORT` zapisuje wynik `przeszło`: `for p in flaga_link webhook_opis webhook_trening webhook_ukryty; do PORT=8791 NA_ZYWO_ADRES=http://127.0.0.1:8791 NA_ZYWO_WYNIK=/tmp/wynik-$p.json node narzedzia/na_zywo_$p.js && grep -q '"wynik":"przeszło"' /tmp/wynik-$p.json || exit 1; done`
- Wszystkie testy przechodzą: `node --test`
- Zmiana dotyka tylko plików z planu: `python3 /tmp/przebieg-rozmowy-83g1o3sd/grupa-1/publikacja-flaga/stan/skille-krokow/b25726584e41a36a/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

#### Manual Verification:

- Brak (C6 ocenia weryfikator kodu).

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Worker z punktem /webhook za flagą

#### Automated

- [ ] 1.1 Pięć przypadków fazy przechodzi (w wyniku widać wszystkie pięć nazw z prefiksami `flaga:` i `webhook:`): `node --test --test-name-pattern='^(flaga|webhook): '`

### Phase 2: Sprawdzenie na żywo i zamknięcie

#### Automated

- [ ] 2.1 Każdy starter z `PORT` zapisuje wynik `przeszło`
- [ ] 2.2 Wszystkie testy przechodzą: `node --test`
- [ ] 2.3 Zmiana dotyka tylko plików z planu: `validate_change.py webhook-treningow --rules 6`
