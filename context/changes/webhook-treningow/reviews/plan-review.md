<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Punkt /webhook za flagą części

- **Plan**: context/changes/webhook-treningow/plan.md
- **Mode**: Deep
- **Date**: 2026-12-12
- **Verdict**: REVISE
- **Findings**: 1 critical, 2 warnings, 1 observation

## Grounding

Grounding: 6/6 istniejących plików ✓ (`src/index.js`, `test/strona.test.js`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `CLAUDE.md`, `wrangler.toml`), symbole ✓ (`instancja`, `TRENINGI`, `html`, `NA_ZYWO_*` w `na_zywo.js:14-17`), ścieżka walidatora z planu 0/1 ✗ (F1). Skany reguł 10, 4, 9: exit 0. Spójność Progress↔Phase: bez uwag.

Najmniejsza zmiana (Krok 1): `fetch(request, env)` w Workerze z trasą `/flaga-webhook-treningow` (ustawia ciasteczko `flaga-webhook`) i `/webhook` widocznym tylko z ciasteczkiem albo z `X-Obejscie` równym niepustemu `env.OBEJSCIE` (GET opis, POST potwierdzenie JSON bez czytania ciała, reszta 404 jak dotąd), pięć testów C1–C5, cztery startery sprawdzenia na żywo i cztery linie w `CLAUDE.md` (C6), bez zapisu. Lean Execution: plan jest bliski tej zmiany; ponad nią są gałąź 405 i osobny wspólny moduł starterów (F2, F3).

Deep (podagent): nagłówki `cookie` i `X-Obejscie` (także pusty) przechodzą przez `lokalnie.js` bez zmian; `Set-Cookie` z jednym ciasteczkiem przechodzi przez `Object.fromEntries(wynik.headers)`; wołający `worker.fetch` to tylko `test/strona.test.js:12` i `lokalnie.js:16`; proces startera kończy się od razu po `serwer.close()`. Podagent mierzył na Node 26, nie 22 (Node 22 nie jest zainstalowany).

## Findings

### F1 — Ścieżka walidatora w kryterium 2.3 nie istnieje

- **Severity**: ❌ CRITICAL
- **Location**: Phase 2 — Success Criteria (Automated, trzeci punkt); „Decyzje planu”, wiersz „Polecenie walidatora w C7”
- **Detail**: Plan twierdzi, że używa „istniejącej ścieżki walidatora” `.../stan/skille-krokow/b25726584e41a36a/.claude/skills/impl-review/scripts/validate_change.py`. Ta ścieżka nie istnieje (`ls` → brak pliku; w `stan/skille-krokow/` jest tylko `24c93c1c573d94c7`). Ścieżka z `change.md` (`.../publikacja-flaga/skille/...`) też nie istnieje. Kryterium 2.3 nie da się więc uruchomić i C7 nie przejdzie. Ten sam skrypt istnieje w folderze Factory: `/tmp/przebieg-rozmowy-83g1o3sd/grupa-1/kopia/skills/impl-review/scripts/validate_change.py`; `--rules 6` z tej ścieżki kończy się exit 0.
- **Fix A ⭐ Recommended**: W 2.3 i w wierszu „Decyzje planu” podać ścieżkę `/tmp/przebieg-rozmowy-83g1o3sd/grupa-1/kopia/skills/impl-review/scripts/validate_change.py` zamiast ścieżki z `b25726584e41a36a`; kryteria w `change.md` zostają bez zmian.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): Kryterium 2.3 (C7) wskazuje nieistniejącą ścieżkę walidatora, więc nie da się go uruchomić. Poprawka zmienia tylko ścieżkę w planie na istniejący walidator w folderze Factory, a kryteria w `change.md` zostają bez zmian (opcja w intencji, bez bramki 1).

### F2 — Gałąź 405 z `Allow` nie jest potrzebna do żadnego kryterium

- **Severity**: ⚠️ WARNING
- **Location**: Phase 1 — `src/webhook.js` (Contract); „Decyzje planu”, wiersz „Metody inne niż GET i POST”
- **Detail**: Żadne kryterium (C1–C5) ani scenariusz nie wymaga odpowiedzi 405; plan sam pisze „nie rozszerza zakresu”, ale dodaje gałąź i jej obsługę bez zdarzenia, w którym prostsza wersja zawiodła. Najmniejsza zmiana: dla metod innych niż GET i POST `obsluzWebhook` zwraca `null`, więc Worker odpowiada istniejącym 404. To też zmniejsza różnicę między ukrytym i widocznym punktem.
- **Fix A ⭐ Recommended**: Usunąć 405 z `Allow`: `obsluzWebhook` zwraca `null` dla metod innych niż GET i POST, a wiersz „Metody inne niż GET i POST” znika z „Decyzji planu”.
  - Intent: within
- **Decision**: AUTO-FIX (da się mniej): Gałąź 405 z `Allow` nie jest potrzebna do żadnego kryterium C1–C5. Zwracanie `null` dla metod innych niż GET i POST daje istniejące 404, więc kryteria dalej przechodzą, a ochrona z „Chroni przed” się nie zmienia.

### F3 — Wspólny moduł i cztery pliki starterów, gdzie wystarczy jeden plik

- **Severity**: ⚠️ WARNING
- **Location**: Phase 2 — `narzedzia/na_zywo_wspolne.js` i cztery pliki `narzedzia/na_zywo_*.js`; „Decyzje planu”, wiersz „Wspólny kod starterów”
- **Detail**: Plan dodaje pięć plików (moduł i cztery cienkie startery) z uzasadnieniem, że cztery kopie „rozjeżdżałyby się”; to przypadek hipotetyczny, bez zdarzenia, w którym prostsza wersja zawiodła. C6 wymaga tylko, żeby polecenie każdej z czterech linii wskazywało istniejący plik; może to być ten sam plik z nazwą kroku jako argumentem.
- **Fix A ⭐ Recommended**: Jeden plik `narzedzia/na_zywo_webhook.js` z czterema sprawdzeniami wybieranymi argumentem (`node narzedzia/na_zywo_webhook.js opis`), cztery linie w `CLAUDE.md` wskazują ten plik; znika `na_zywo_wspolne.js` i cztery pliki, a pole `**File**:` i kryterium 2.1 dostają jedną nazwę pliku.
  - Intent: within
- **Decision**: AUTO-FIX (da się mniej): Jeden plik `narzedzia/na_zywo_webhook.js` z czterema sprawdzeniami wybieranymi argumentem wystarcza na C6, które wymaga tylko, żeby polecenie każdej z czterech linii wskazywało istniejący plik. Usunięcie wspólnego modułu i czterech osobnych starterów nie osłabia żadnego kryterium ani zabezpieczenia.

### F4 — Ciasteczko flagi trzeba dopasować jako dokładną parę, nie jako podciąg

- **Severity**: 👁 OBSERVATION
- **Location**: Phase 1 — `src/webhook.js` (Contract), test C2
- **Detail**: Contract mówi „ciasteczko `flaga-webhook=1` w nagłówku `cookie`”, ale nie wskazuje sposobu dopasowania. Sprawdzenie przez `includes` wpuściłoby np. `xflaga-webhook=1` albo `flaga-webhook=10`; test C2 tego nie pokrywa.
- **Fix**: Dopisać w Contract, że nagłówek `cookie` dzieli się po `;` i porównuje dokładną parę `flaga-webhook=1`, a test C2 dostaje przypadek `flaga-webhook=10`.
- **Decision**: AUTO-SKIP (przypadek szczególny): Plan już ustala, że flaga działa tylko przy ciasteczku z wartością dokładnie `1`. Podrobienie ciasteczka (np. `flaga-webhook=10` albo `xflaga-webhook=1`) jest w „Nie chroni przed”, a przypadkowe otwarcie przez kogoś, kto zna tylko adres, tego nie wywoła.
