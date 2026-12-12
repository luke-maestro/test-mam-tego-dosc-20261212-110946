// Punkt /webhook za tymczasową flagą części: widoczny tylko z ciasteczkiem flaga-webhook=1
// albo z nagłówkiem X-Obejscie zgodnym z niepustym env.OBEJSCIE. Flagę usuwa osobna mała zmiana.
const CIASTECZKO = "flaga-webhook";

export function ustawFlage() {
  return new Response("flaga ustawiona", {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "set-cookie": `${CIASTECZKO}=1; Path=/; HttpOnly; Secure; SameSite=Lax`,
    },
  });
}

function maCiasteczko(request) {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.split(";").some((czesc) => czesc.trim() === `${CIASTECZKO}=1`);
}

function maObejscie(request, env) {
  const sekret = env?.OBEJSCIE;
  if (typeof sekret !== "string" || sekret === "") return false;
  return request.headers.get("x-obejscie") === sekret;
}

export function obsluzWebhook(request, env) {
  if (!maCiasteczko(request) && !maObejscie(request, env)) return null;
  if (request.method === "GET") {
    return new Response("Punkt /webhook przyjmuje trening z zegarka: wyślij POST na /webhook.", {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  if (request.method === "POST") {
    return new Response(JSON.stringify({ status: "przyjęto" }), {
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  }
  return null;
}
