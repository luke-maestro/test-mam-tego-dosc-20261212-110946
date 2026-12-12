# Research: Punkt /webhook za flagą części

## Detailed Findings

### Worker (`src/index.js`)

- `fetch(request)` przyjmuje tylko `request`, bez `env`; obsługuje `/zdrowie` (200 `ok`) i `/` (HTML z listy `TRENINGI`), reszta to 404 `nie ma takiej strony` (`src/index.js:16-25`). Brakuje: tras `/webhook` i `/flaga-webhook-treningow` (C1–C4), drugiego argumentu `env` (potrzebny `env.OBEJSCIE`, C2/C3), odczytu ciasteczka `cookie` i nagłówka `X-Obejscie`.
- Lista `TRENINGI` jest stałą w module (`src/index.js:4-7`); nie ma żadnego zapisu, więc „bez zapisu” (C5) wynika z tego, że handler POST po prostu nie dotyka `TRENINGI`.
- `html()` w `src/odpowiedz.js:2-4` zwraca tylko HTML; dla `GET /webhook`, potwierdzenia i ciasteczka trzeba będzie złożyć `Response` ręcznie (jak dla `/zdrowie`, `src/index.js:19`) albo dodać pomocnika.

### Testy (`test/strona.test.js`)

- Dwa testy: lista (`strona(TRENINGI)`) i `/zdrowie` przez `worker.fetch(new Request(...))` bez `env` (`test/strona.test.js:5-15`). Brakuje testów C1–C5; wywołanie bez drugiego argumentu pokazuje, że handler musi znosić `env === undefined` albo nowe testy zawsze podają `env`.
- C2 wymaga przypadku pustego `env.OBEJSCIE` (`""` i brak `env`/pole undefined), w którym pusty nagłówek `X-Obejscie` nie może wpuścić.

### Sprawdzenie na żywo

- `narzedzia/na_zywo.js` sprawdza tylko `GET /` (`narzedzia/na_zywo.js:21-26`) i odpowiada za linię `strona` w `CLAUDE.md`. Brakuje czterech linii z C6: `flaga-link`, `webhook-opis`, `webhook-trening`, `webhook-ukryty`, i plików poleceń do nich.
- Wzór startera do powtórzenia: z `PORT` uruchamia `instancja(...)` z losowym `OBEJSCIE` i wysyła je w `X-Obejscie` (`narzedzia/na_zywo.js:10-15`); bez `PORT` używa `NA_ZYWO_ADRES`, opcjonalnego `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE` i `NA_ZYWO_CIASTECZKO` (`:16-17`); wynik zapisuje do `NA_ZYWO_WYNIK` w tym samym kształcie JSON (`:30-33`).
- Dla `webhook-ukryty` skrypt nie może dołączać nagłówka obejścia ani ciasteczka (inaczej niż obecny starter, który dokłada `X-Obejscie` z `lokalny`), więc wymaga własnej logiki nagłówków. Dla `flaga-link` stan końcowy to 200 z `Set-Cookie`.
- `narzedzia/lokalnie.js` przekazuje `env` (`{ OBEJSCIE }`) do `worker.fetch` i przekazuje ciało dla POST (`narzedzia/lokalnie.js:14-17`), a `instancja` już istnieje, więc nowe starty mogą ją współdzielić; nagłówki Node są małymi literami, ale `Request.headers.get` jest niewrażliwe na wielkość liter.

### Dokumentacja i flaga

- `CLAUDE.md` ma już `flaga części: /flaga-webhook-treningow` i `obejście ochrony: X-Obejscie obejscie` w `## Wdrożenie`; ta sekcja zostaje bez zmian (Ograniczenia w `change.md`). Sekcja `## Sprawdzenie na żywo` ma dziś jedną linię `strona`.
- PRD: US-03 i FR-002 (`context/foundation/prd.md:26,28`) — `POST` przyjmuje i potwierdza bez zapisu, `GET` opisuje punkt. Roadmapa S-02 (`context/foundation/roadmap.md:43-52`) powtarza to samo i wskazuje flagę.
- `context/foundation/lessons.md` nie istnieje, więc nie ma lekcji do przeczytania.

## Code References

- `src/index.js:16-25` — `fetch(request)`: trasy `/zdrowie`, `/`, reszta 404; tu dochodzą trasy i `env`
- `src/index.js:4-7` — stała lista `TRENINGI`, brak zapisu
- `src/odpowiedz.js:2-4` — pomocnik `html()` tylko dla HTML
- `test/strona.test.js:11-15` — wzór testu przez `worker.fetch(new Request(...))`
- `narzedzia/na_zywo.js:10-33` — wzór startera sprawdzenia na żywo (PORT/instancja, nagłówki, wynik JSON)
- `narzedzia/lokalnie.js:9-27` — `instancja(port, host, env)` przekazuje `env` i ciało POST
- `context/foundation/prd.md:26,28` — US-03, FR-002
- `context/foundation/roadmap.md:43-52` — S-02 i ryzyko flagi

## Architecture Insights

- Jeden Worker bez frameworka i bez zależności: dopisać trasy w `fetch(request, env)` w `src/index.js`, ewentualnie mały helper w osobnym module; bez zmian `wrangler.toml` i workflow.
- Flaga jest widoczna, gdy: ciasteczko `flaga-webhook` obecne (parsowanie z nagłówka `cookie`) LUB `X-Obejscie` równy niepustemu `env.OBEJSCIE`. Porównanie musi odrzucać pusty `env.OBEJSCIE` i brak `env`.
- `GET /flaga-webhook-treningow` zawsze 200 z `Set-Cookie: flaga-webhook=...` (C1), bez wymogu flagi; sama flaga to link-sekret na poziomie modelu zagrożenia z `change.md` (chroni przed przypadkowym otwarciem).
- Ukryty punkt odpowiada tym samym 404 co nieznany adres (`nie ma takiej strony`), dla GET i POST (C2); dla innych metod z flagą wystarczy zachować 404/405 bez rozszerzania zakresu.
- `POST` nie czyta ani nie waliduje ciała (decyzja z góry), nie zmienia `TRENINGI`; potwierdzenie to krótka odpowiedź 200 (tekst lub JSON, forma do planu).
- Sprawdzenie na żywo: każdy z czterech starterów to osobny plik w `narzedzia/` w kształcie `na_zywo.js`; linie w `## Sprawdzenie na żywo` wskazują je poleceniem `node narzedzia/<plik>.js`. Wspólny kod startera można wydzielić, ale plan musi to uzasadnić (zmiana dotyka tylko plików z planu, C7).

## Wcześniejsze zmiany tego problemu

- brak

## Open Questions

- Atrybuty ciasteczka (`Path=/`, `HttpOnly`, `Secure`, `Max-Age`/sesyjne) i wartość ciasteczka nie wynikają z kodu; propozycja dla planu: `flaga-webhook=1; Path=/; HttpOnly; Secure; SameSite=Lax`. `Secure` utrudnia klientom bez HTTPS (lokalny `127.0.0.1` w sprawdzeniu na żywo); plan musi rozstrzygnąć, jak starter lokalny przekazuje ciasteczko (`cookie` ręcznie, jak `NA_ZYWO_CIASTECZKO`).
- Forma potwierdzenia `POST` i opisu `GET` (tekst czy JSON) — kod jej nie narzuca; testy i startery muszą sprawdzać tylko status i prosty znacznik.
- Jak robot sprawdzający na produkcji dostaje ciasteczko dla `webhook-opis`/`webhook-trening` (przez `NA_ZYWO_CIASTECZKO` od autopilota, jak zakłada komentarz w `na_zywo.js:4-5`) — startery mają go używać, a gdy go brak, a `PORT` jest ustawiony, użyć `X-Obejscie`.
