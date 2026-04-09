function parseCookie(header: string, name: string): string | null {
  const match = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? match[1] : null;
}

async function verifyToken(token: string, password: string): Promise<boolean> {
  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sig = Uint8Array.from(atob(token), (c) => c.charCodeAt(0));
    return crypto.subtle.verify("HMAC", key, sig, encoder.encode("viagem-auth-ok"));
  } catch {
    return false;
  }
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);

  if (!url.pathname.startsWith("/api/")) {
    return context.next();
  }

  if (url.pathname === "/api/auth" && context.request.method === "POST") {
    return context.next();
  }

  const cookie = context.request.headers.get("Cookie") || "";
  const token = parseCookie(cookie, "viagem_auth");
  if (!token || !(await verifyToken(token, context.env.AUTH_PASSWORD))) {
    return new Response(JSON.stringify({ error: "Nao autorizado" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  return context.next();
};
