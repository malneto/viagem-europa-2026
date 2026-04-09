export const onRequestGet: PagesFunction<Env> = async (context) => {
  const list = await context.env.DOCS_META.list({ prefix: "doc:" });
  const docs: Record<string, unknown> = {};

  for (const key of list.keys) {
    const val = await context.env.DOCS_META.get(key.name, "json");
    if (val) {
      docs[key.name.replace("doc:", "")] = val;
    }
  }

  return new Response(JSON.stringify({ documents: docs }), {
    headers: { "Content-Type": "application/json" },
  });
};
