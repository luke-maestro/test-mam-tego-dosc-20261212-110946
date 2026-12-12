// Sprawdzenia na żywo punktu /webhook za flagą części, według wzoru narzedzia/na_zywo.js. Pierwszy argument wybiera
// sprawdzenie: flaga-link, webhook-opis, webhook-trening, webhook-ukryty. Z PORT starter uruchamia instancję testową
// z losowym sekretem OBEJSCIE i wysyła go w X-Obejscie; bez PORT bierze NA_ZYWO_CIASTECZKO albo parę
// NA_ZYWO_OBEJSCIE_NAGLOWEK/NA_ZYWO_OBEJSCIE, a gdy żadnych nie ma, bierze ciasteczko z /flaga-webhook-treningow.
// Wynik trafia do pliku pod NA_ZYWO_WYNIK.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { instancja } from "./lokalnie.js";

const nazwa = process.argv[2];
const SPRAWDZENIA = ["flaga-link", "webhook-opis", "webhook-trening", "webhook-ukryty"];
if (!SPRAWDZENIA.includes(nazwa)) {
  console.error(`nieznane sprawdzenie: ${nazwa ?? "(brak)"}; dostępne: ${SPRAWDZENIA.join(", ")}`);
  process.exit(2);
}

const lokalny = process.env.PORT ? randomUUID() : "";
const serwer = lokalny
  ? await instancja(process.env.PORT, process.env.HOST || "127.0.0.1", { OBEJSCIE: lokalny })
  : null;
const adres = process.env.NA_ZYWO_ADRES;

async function naglowkiFlagi() {
  const naglowki = lokalny ? { "X-Obejscie": lokalny } : {};
  if (process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK) naglowki[process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK] = process.env.NA_ZYWO_OBEJSCIE;
  if (process.env.NA_ZYWO_CIASTECZKO) naglowki.cookie = process.env.NA_ZYWO_CIASTECZKO;
  if (Object.keys(naglowki).length === 0) {
    const odpowiedz = await fetch(new URL("/flaga-webhook-treningow", adres));
    const ciasteczko = (odpowiedz.headers.get("set-cookie") ?? "").split(";")[0].trim();
    if (ciasteczko) naglowki.cookie = ciasteczko;
  }
  return naglowki;
}

const przeszlo = (powod) => ({ wynik: "przeszło", powod });
const nieprzeszlo = (powod) => ({ wynik: "nie przeszło", powod });

const kroki = {
  async "flaga-link"() {
    const odpowiedz = await fetch(new URL("/flaga-webhook-treningow", adres));
    const ciasteczko = odpowiedz.headers.get("set-cookie") ?? "";
    dowod = `flaga-link: HTTP ${odpowiedz.status}`;
    return odpowiedz.status === 200 && ciasteczko.includes("flaga-webhook")
      ? przeszlo("link flagi odpowiada 200 i ustawia ciasteczko flaga-webhook")
      : nieprzeszlo(`link flagi odpowiada HTTP ${odpowiedz.status} bez ciasteczka flaga-webhook`);
  },
  async "webhook-opis"() {
    const odpowiedz = await fetch(new URL("/webhook", adres), { headers: await naglowkiFlagi() });
    const tekst = await odpowiedz.text();
    dowod = `webhook-opis: HTTP ${odpowiedz.status}`;
    return odpowiedz.status === 200 && tekst.includes("/webhook")
      ? przeszlo("GET /webhook z flagą odpowiada 200 z opisem punktu")
      : nieprzeszlo(`GET /webhook z flagą odpowiada HTTP ${odpowiedz.status}`);
  },
  async "webhook-trening"() {
    const naglowki = await naglowkiFlagi();
    const przed = await (await fetch(new URL("/", adres), { headers: naglowki })).text();
    const odpowiedz = await fetch(new URL("/webhook", adres), {
      method: "POST",
      headers: { ...naglowki, "content-type": "application/json" },
      body: JSON.stringify({ data: "2026-12-12", rodzaj: "bieg", czas_min: 30 }),
    });
    const tekst = await odpowiedz.text();
    const po = await (await fetch(new URL("/", adres), { headers: naglowki })).text();
    dowod = `webhook-trening: HTTP ${odpowiedz.status}`;
    if (odpowiedz.status !== 200 || !tekst.includes("przyjęto")) {
      return nieprzeszlo(`POST /webhook z flagą odpowiada HTTP ${odpowiedz.status} bez potwierdzenia`);
    }
    return po === przed
      ? przeszlo("POST /webhook potwierdza trening, a lista treningów zostaje bez zmian")
      : nieprzeszlo("po POST /webhook strona / się zmieniła");
  },
  async "webhook-ukryty"() {
    const odpowiedz = await fetch(new URL("/webhook", adres));
    dowod = `webhook-ukryty: HTTP ${odpowiedz.status}`;
    return odpowiedz.status === 404
      ? przeszlo("GET /webhook bez flagi odpowiada 404")
      : nieprzeszlo(`GET /webhook bez flagi odpowiada HTTP ${odpowiedz.status}, a powinien 404`);
  },
};

let dowod = `${nazwa}: brak odpowiedzi`;
let wynik;
try {
  wynik = await kroki[nazwa]();
} catch (blad) {
  wynik = nieprzeszlo(`brak odpowiedzi: ${blad.message}`);
}
writeFileSync(process.env.NA_ZYWO_WYNIK, JSON.stringify({
  ...wynik, ustawienia: "docelowe", atrapy: [], uslugi: [], dowod,
  sprzatanie: { usuniete: [], wynik: "nic nie tworzy" },
}));
if (serwer) serwer.close();
