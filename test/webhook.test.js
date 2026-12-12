import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { strona, TRENINGI } from "../src/index.js";

const ADRES = "https://przyklad.invalid";
const ENV = { OBEJSCIE: "tajne-obejscie" };

test("flaga: link ustawia ciasteczko flaga-webhook", async () => {
  const odpowiedz = await worker.fetch(new Request(`${ADRES}/flaga-webhook-treningow`), ENV);
  assert.equal(odpowiedz.status, 200);
  assert.match(odpowiedz.headers.get("set-cookie"), /^flaga-webhook=1;/);
});

test("webhook: bez flagi GET i POST odpowiadają 404, także przy pustym OBEJSCIE i bez env", async () => {
  const nieistniejaca = await worker.fetch(new Request(`${ADRES}/nie-ma`), ENV);
  const wzorTekst = await nieistniejaca.text();
  const przypadki = [
    [ENV, {}],
    [ENV, { "x-obejscie": "zle" }],
    [ENV, { cookie: "flaga-webhook=0" }],
    [{ OBEJSCIE: "" }, { "x-obejscie": "" }],
    [undefined, { "x-obejscie": "cokolwiek" }],
  ];
  for (const [env, naglowki] of przypadki) {
    for (const method of ["GET", "POST"]) {
      const odpowiedz = await worker.fetch(
        new Request(`${ADRES}/webhook`, { method, headers: naglowki, body: method === "POST" ? "{}" : undefined }),
        env,
      );
      assert.equal(odpowiedz.status, 404);
      assert.equal(await odpowiedz.text(), wzorTekst);
    }
  }
});

test("webhook: z ciasteczkiem albo nagłówkiem GET odpowiada 200 z opisem", async () => {
  const zaciasteczkiem = await worker.fetch(
    new Request(`${ADRES}/webhook`, { headers: { cookie: "inne=x; flaga-webhook=1" } }),
    ENV,
  );
  const znaglowkiem = await worker.fetch(
    new Request(`${ADRES}/webhook`, { headers: { "X-Obejscie": ENV.OBEJSCIE } }),
    ENV,
  );
  for (const odpowiedz of [zaciasteczkiem, znaglowkiem]) {
    assert.equal(odpowiedz.status, 200);
    const tekst = await odpowiedz.text();
    assert.match(tekst, /POST/);
    assert.match(tekst, /\/webhook/);
  }
});

test("webhook: z flagą POST odpowiada 200 z potwierdzeniem bez względu na ciało", async () => {
  const ciala = ['{"data":"2026-12-12","rodzaj":"bieg","minuty":40}', "to nie jest json", ""];
  for (const body of ciala) {
    const odpowiedz = await worker.fetch(
      new Request(`${ADRES}/webhook`, { method: "POST", headers: { cookie: "flaga-webhook=1" }, body }),
      ENV,
    );
    assert.equal(odpowiedz.status, 200);
    assert.deepEqual(await odpowiedz.json(), { status: "przyjęto" });
  }
});

test("webhook: po POST strona / i /zdrowie zostają bez zmian", async () => {
  const przed = await (await worker.fetch(new Request(`${ADRES}/`), ENV)).text();
  const post = await worker.fetch(
    new Request(`${ADRES}/webhook`, {
      method: "POST",
      headers: { cookie: "flaga-webhook=1" },
      body: '{"data":"2026-12-12","rodzaj":"pływanie","minuty":20}',
    }),
    ENV,
  );
  assert.equal(post.status, 200);
  const po = await (await worker.fetch(new Request(`${ADRES}/`), ENV)).text();
  assert.equal(po, przed);
  assert.equal(po, strona(TRENINGI));
  const zdrowie = await worker.fetch(new Request(`${ADRES}/zdrowie`), ENV);
  assert.equal(await zdrowie.text(), "ok");
});
