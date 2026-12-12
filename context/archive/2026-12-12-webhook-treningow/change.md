---
change_id: webhook-treningow
title: Punkt /webhook przyjmuje i potwierdza trening z zegarka
status: archived
archived_at: 2026-12-12T11:25:17Z
created: 2026-12-12
updated: 2026-12-12
archived_at: null
---

## Notes

**Problem.** Aplikacja zegarka Ani nie ma dokąd wysłać treningu: Worker odpowiada tylko na `/` i `/zdrowie`, a każdy inny adres kończy się 404. Punkt `/webhook` działa tylko pod domeną produkcji, więc przed sprawdzeniem nie może być widoczny dla wszystkich.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek nie ma adresu, na który wysyła trening | Worker nie ma trasy `/webhook` | `src/index.js:21-27` (tylko `/zdrowie` i `/`, reszta 404); PRD FR-002 | krok 2, C3, C4 |
| Punkt działa tylko pod domeną produkcji, więc nie może być od razu publiczny | Nie ma flagi, która ukrywa punkt do sprawdzenia | roadmapa S-02, pole Risk: „idzie za flagą części”; `CLAUDE.md`, `## Wdrożenie`: `flaga części: /flaga-webhook-treningow` | krok 1, krok 4, C1, C2 |
| Trening z zegarka nie ma gdzie się zapisać | Aplikacja nie ma bazy ani pliku na dane | PRD US-03: „bez trwałego zapisu i bez zmiany listy” | nie zbuduję, bo PRD US-03 mówi „bez trwałego zapisu i bez zmiany listy”, a aplikacja nie ma miejsca na dane |
| niewiadoma: jakie pola ma trening z zegarka | PRD nie opisuje postaci treningu wysyłanego przez zegarek | niewiadoma: postać treningu z zegarka | C4 · krok 3 · rozstrzygnął: agent — punkt przyjmuje dowolne ciało i go nie sprawdza |

**Oczekiwany efekt.**
- Pod adresem produkcji `GET /webhook` odpowiada 200 z opisem punktu, a `POST /webhook` z treningiem odpowiada 200 z potwierdzeniem.
- Do czasu usunięcia flagi punkt jest niewidoczny (404) bez ciasteczka flagi i bez nagłówka obejścia ochrony; jednorazowy link `/flaga-webhook-treningow` ustawia ciasteczko.
- Trening nie jest nigdzie zapisywany, a lista na `/` zostaje taka sama. Czego nie będzie: trening wysłany z zegarka nie pojawi się na liście Ani na stronie.

**Scenariusz człowieka.**
1. Ania (albo robot sprawdzający) otwiera jednorazowy link `/flaga-webhook-treningow` na adresie aplikacji i dostaje odpowiedź 200 oraz ciasteczko flagi.
   - Sprawdzenie: flaga-link · stan końcowy: odpowiedź 200 z ciasteczkiem flagi · sprzątanie: nic nie tworzy
2. Z ciasteczkiem otwiera `/webhook` i widzi opis punktu: do czego służy i jaki trening przyjmuje.
   - Sprawdzenie: webhook-opis · stan końcowy: GET /webhook odpowiada 200 z opisem punktu · sprzątanie: nic nie tworzy
3. Zegarek wysyła na `/webhook` trening i dostaje potwierdzenie 200; lista na `/` zostaje bez zmian. Czego nie będzie: wysłany trening nie pojawi się na liście, bo aplikacja go nie zapisuje.
   - Sprawdzenie: webhook-trening · stan końcowy: POST /webhook odpowiada 200 z potwierdzeniem, a strona `/` pokazuje te same treningi · sprzątanie: nic nie tworzy
4. Ktoś bez ciasteczka i bez nagłówka obejścia otwiera `/webhook` i dostaje 404, jakby punktu nie było.
   - Sprawdzenie: webhook-ukryty · stan końcowy: GET /webhook bez ciasteczka i bez nagłówka obejścia odpowiada 404 · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Ania, której aplikacja zegarka wysyła treningi, i robot sprawdzający Factory. Strona nie ma nowego ekranu: punkt odpowiada tekstem, więc urządzenia strony się nie zmieniają.

**Ograniczenia.**
- Bez trwałego zapisu, bez bazy i bez nowych usług, kont, sekretów i zależności.
- Lista na `/` i punkt `/zdrowie` zostają bez zmian.
- Pliki workflow, `wrangler.toml` i pola `## Wdrożenie` poza `flaga części` zostają bez zmian.
- Flagę sprawdza nagłówek `X-Obejscie` zgodny z `env.OBEJSCIE`; pusty `env.OBEJSCIE` nigdy nie wpuszcza.

**Czego nie robimy.**
- Nie zapisujemy treningu z zegarka i nie dodajemy go do listy.
- Nie usuwamy flagi w tej zmianie: robi to osobna mała zmiana po sprawdzeniu na produkcji.
- Nie dodajemy podpisu ani uwierzytelniania zapytań zegarka.

**Decyzje z góry.**
- Punkt idzie za flagą części `/flaga-webhook-treningow`. Źródło: człowiek — „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia”.
- Punkt przyjmuje dowolne ciało `POST` i go nie sprawdza ani nie zapisuje, bo PRD nie opisuje postaci treningu. Źródło: agent — kawałek webhook-treningow (technika).
- Ciasteczko flagi nazywa się `flaga-webhook`, a flaga jest tą samą linią co w `## Wdrożenie`. Źródło: agent — kawałek webhook-treningow (technika).

**Kryteria akceptacji.**

- **C1.** `GET /flaga-webhook-treningow` odpowiada 200 i ustawia ciasteczko `flaga-webhook`.
  - Sprawdzenie: polecenie `node --test`
- **C2.** `/webhook` (GET i POST) odpowiada 404 bez ciasteczka `flaga-webhook` i bez nagłówka `X-Obejscie` zgodnego z `env.OBEJSCIE`, także gdy `env.OBEJSCIE` jest puste.
  - Sprawdzenie: polecenie `node --test`
- **C3.** Z ciasteczkiem albo z poprawnym nagłówkiem obejścia `GET /webhook` odpowiada 200 z opisem punktu.
  - Sprawdzenie: polecenie `node --test`
- **C4.** Z flagą `POST /webhook` z treningiem w JSON-ie odpowiada 200 z potwierdzeniem, bez względu na ciało zapytania.
  - Sprawdzenie: polecenie `node --test`
  - Zakres testów: bez ekranów
- **C5.** Po `POST /webhook` strona `/` pokazuje te same treningi co przed nim, a `/zdrowie` odpowiada `ok`.
  - Sprawdzenie: polecenie `node --test`
- **C6.** `## Sprawdzenie na żywo` w `CLAUDE.md` ma linie `flaga-link`, `webhook-opis`, `webhook-trening` i `webhook-ukryty`, a każde polecenie wskazuje istniejący plik.
  - Sprawdzenie: weryfikator — czyta `CLAUDE.md` i pliki poleceń z tych linii; polecenia biegną w sprawdzeniu na żywo autopilota, a nie w teście.
- **C7.** Testy przechodzą, a zmiana dotyka tylko plików z planu.
  - Sprawdzenie: polecenie `node --test` oraz `python3 /tmp/przebieg-rozmowy-83g1o3sd/grupa-1/publikacja-flaga/skille/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

**Ryzyko.** Wysokie. Zmiana dodaje publiczny punkt HTTP wołany przez zewnętrzny program (aplikację zegarka) i decyduje flagą, kto go widzi.

**Model zagrożenia.**
- Chroni przed: przypadkowym otwarciem `/webhook` przed sprawdzeniem na produkcji, np. przez kogoś, kto zna tylko adres aplikacji.
- Nie chroni przed: celowym podrobieniem ciasteczka przez kogoś, kto zna jego nazwę, ani wysyłaniem fałszywych treningów, bo punkt nie uwierzytelnia zapytań i niczego nie zapisuje.

**Zgodność z piramidą.**
- Po co: Ania ma wysyłać treningi z zegarka na adres aplikacji (PRD US-03, FR-002, pozycja S-02 roadmapy), żeby kolejne kawałki mogły je pokazywać w dzienniku.
- Zakłady: wzmacnia prostą aplikację w jednym Workerze; nie łamie zakładu „bez danych w chmurze i bez płatnych usług”, bo nic nie zapisuje.
- Granice:
  - Instalacja: nic
  - Pieniądze: nic
  - Dane: nic nie wychodzi poza serwer, trening nie jest zapisywany
  - Terminal człowieka: nic
  - Nieodwracalne przed akceptacją: nic
  - Tymczasowe na stałe: flaga części jest tymczasowa; usuwa ją osobna mała zmiana z roadmapy
  - Odrzucone prostsze warianty: (a) sam `POST /webhook` bez flagi — punkt byłby publiczny przed sprawdzeniem na produkcji; (b) zapis treningu w pamięci Workera — nie przetrwałby restartu i PRD mówi „bez trwałego zapisu”
- Najbliżej konfliktu: „bez trwałego zapisu”, przechodzi, bo punkt tylko potwierdza trening i niczego nie przechowuje.
- Niezależny przegląd: 3 uwagi; poprawione: usunięto walidację i odpowiedź 400 oraz wymyśloną postać treningu, bo PRD jej nie opisuje; do decyzji: brak kawałka roadmapy na usunięcie flagi — kawałek sam wskazuje małą zmianę po sprawdzeniu na produkcji (zgodnie z `CLAUDE.md`), więc bez wpisu.

## Pytania do człowieka

- rodzaj: zakres · krok: intent · pytanie: wiersz 4 — jakie pola ma trening z zegarka (technika) · rekomendacja: punkt przyjmuje dowolne ciało i go nie sprawdza · wybór: rekomendacja · rozstrzygnął: agent · granica: sam
- rodzaj: inne · krok: dostępy · pytanie: Opis: do `## Wdrożenie` dopisuję `flaga części: /flaga-webhook-treningow`; punkt `/webhook` jest ukryty do sprawdzenia na produkcji, bez nowych kont, sekretów i płatnych usług. Rekomendacja: dopisać tę jedną linię i ruszyć z S-02. Pytanie: czy dopisać flagę części i zrobić S-02? Odpowiedź człowieka: „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia” · rekomendacja: dopisać linię i zrobić S-02 · wybór: rekomendacja · rozstrzygnął: człowiek · granica: 14 pytaj mnie
- rodzaj: inne · krok: plan · pytanie: atrybuty i wartość ciasteczka flagi (Open Question 1 z research.md) (technika) · rekomendacja: `flaga-webhook=1; Path=/; HttpOnly; Secure; SameSite=Lax`, sesyjne · wybór: rekomendacja · rozstrzygnął: agent · granica: sam
- rodzaj: inne · krok: plan · pytanie: forma opisu `GET /webhook` i potwierdzenia `POST /webhook` (Open Question 2 z research.md) (widoczne) · rekomendacja: opis jako tekst z jednym zdaniem, potwierdzenie jako JSON `{"status":"przyjęto"}` · wybór: rekomendacja · rozstrzygnął: agent · granica: sam
- rodzaj: inne · krok: plan · pytanie: skąd robot sprawdzający bierze flagę na produkcji (Open Question 3 z research.md) (technika) · rekomendacja: starter bierze ciasteczko albo parę nagłówka od autopilota, a bez nich sam otwiera link flagi · wybór: rekomendacja · rozstrzygnął: agent · granica: sam

## Decyzje triage

### context/changes/webhook-treningow/reviews/impl-review.md

- F1 — `webhook-ukryty` przechodzi przy każdym 404 (OBSERVATION, narzedzia/na_zywo_webhook.js): AUTO-SKIP (przypadek szczególny): `webhook-ukryty` przechodzi przy każdym 404 tylko w wymyślonym przypadku wersji bez trasy `/webhook`, a istnienie punktu i tak dowodzą `webhook-opis` i `webhook-trening`, więc nie dotyczy to normalnego używania ani ataku z „Chroni przed”.

### context/changes/webhook-treningow/reviews/plan-review.md

- F1 — Ścieżka walidatora w kryterium 2.3 nie istnieje (CRITICAL, Phase 2 — Success Criteria): AUTO-FIX (normalne używanie): Kryterium 2.3 (C7) wskazuje nieistniejącą ścieżkę walidatora, więc nie da się go uruchomić. Poprawka zmienia tylko ścieżkę w planie na istniejący walidator w folderze Factory, a kryteria w `change.md` zostają bez zmian (opcja w intencji, bez bramki 1). · commit 6cfec37
- F2 — Gałąź 405 z `Allow` nie jest potrzebna do żadnego kryterium (WARNING, Phase 1 — `src/webhook.js`): AUTO-FIX (da się mniej): Gałąź 405 z `Allow` nie jest potrzebna do żadnego kryterium C1–C5. Zwracanie `null` dla metod innych niż GET i POST daje istniejące 404, więc kryteria dalej przechodzą, a ochrona z „Chroni przed” się nie zmienia. · commit 6cfec37
- F3 — Wspólny moduł i cztery pliki starterów, gdzie wystarczy jeden plik (WARNING, Phase 2 — startery): AUTO-FIX (da się mniej): Jeden plik `narzedzia/na_zywo_webhook.js` z czterema sprawdzeniami wybieranymi argumentem wystarcza na C6, które wymaga tylko, żeby polecenie każdej z czterech linii wskazywało istniejący plik. Usunięcie wspólnego modułu i czterech osobnych starterów nie osłabia żadnego kryterium ani zabezpieczenia. · commit 6cfec37
- F4 — Ciasteczko flagi trzeba dopasować jako dokładną parę, nie jako podciąg (OBSERVATION, Phase 1 — `src/webhook.js`): AUTO-SKIP (przypadek szczególny): Plan już ustala, że flaga działa tylko przy ciasteczku z wartością dokładnie `1`. Podrobienie ciasteczka (np. `flaga-webhook=10` albo `xflaga-webhook=1`) jest w „Nie chroni przed”, a przypadkowe otwarcie przez kogoś, kto zna tylko adres, tego nie wywoła.
