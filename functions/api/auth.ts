export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { password } = await context.request.json<{ password: string }>();

  if (password !== context.env.AUTH_PASSWORD) {
    return new Response(JSON.stringify({ error: "Senha incorreta" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(context.env.AUTH_PASSWORD),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode("viagem-auth-ok"));
  const token = btoa(String.fromCharCode(...new Uint8Array(sig)));

  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": `viagem_auth=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800`,
    },
  });
};
