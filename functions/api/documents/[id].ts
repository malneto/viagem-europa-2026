export const onRequestPut: PagesFunction<Env> = async (context) => {
  const id = context.params.id as string;
  const formData = await context.request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return new Response(JSON.stringify({ error: "Nenhum arquivo enviado" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const r2Key = `uploads/${id}/${file.name}`;
  await context.env.DOCS_BUCKET.put(r2Key, file.stream(), {
    httpMetadata: { contentType: file.type },
  });

  const meta = {
    filename: file.name,
    contentType: file.type,
    size: file.size,
    r2Key,
    uploadedAt: new Date().toISOString(),
  };
  await context.env.DOCS_META.put(`doc:${id}`, JSON.stringify(meta));

  return new Response(JSON.stringify({ ok: true, ...meta }), {
    headers: { "Content-Type": "application/json" },
  });
};

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const id = context.params.id as string;
  const metaStr = await context.env.DOCS_META.get(`doc:${id}`);
  if (!metaStr) {
    return new Response("Documento nao encontrado", { status: 404 });
  }

  const meta = JSON.parse(metaStr);
  const obj = await context.env.DOCS_BUCKET.get(meta.r2Key);
  if (!obj) {
    return new Response("Arquivo nao encontrado no storage", { status: 404 });
  }

  return new Response(obj.body, {
    headers: {
      "Content-Type": meta.contentType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${meta.filename}"`,
    },
  });
};

export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const id = context.params.id as string;
  const metaStr = await context.env.DOCS_META.get(`doc:${id}`);

  if (metaStr) {
    const meta = JSON.parse(metaStr);
    await context.env.DOCS_BUCKET.delete(meta.r2Key);
    await context.env.DOCS_META.delete(`doc:${id}`);
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  });
};
