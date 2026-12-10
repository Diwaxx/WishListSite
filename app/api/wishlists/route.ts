import { env } from "cloudflare:workers";

const cors = {
  "Access-Control-Allow-Origin": "https://diwaxx.github.io",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}

type InputWish = { title?: unknown; details?: unknown; url?: unknown };
function clean(value: unknown, max: number) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function validUrl(value: string) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; }
  catch { return false; }
}

export async function GET() {
  try {
    const db = env.DB;
    if (!db) throw new Error("Database unavailable");
    const lists = await db.prepare("SELECT id, name, note, created_at AS createdAt FROM wishlists ORDER BY created_at DESC LIMIT 200").all();
    const wishes = await db.prepare("SELECT id, wishlist_id AS wishlistId, title, details, url, position FROM wishes ORDER BY position ASC").all();
    return Response.json({ lists: (lists.results ?? []).map((list) => ({
      ...list,
      wishes: (wishes.results ?? []).filter((wish) => wish.wishlistId === list.id),
    })) }, { headers: { ...cors, "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load wishlists", error);
    return Response.json({ error: "Не удалось загрузить вишлисты." }, { status: 500, headers: cors });
  }
}

export async function POST(request: Request) {
  try {
    const db = env.DB;
    if (!db) throw new Error("Database unavailable");
    const body = await request.json() as { name?: unknown; note?: unknown; wishes?: unknown };
    const name = clean(body.name, 60);
    const note = clean(body.note, 240);
    const incoming = Array.isArray(body.wishes) ? body.wishes.slice(0, 20) as InputWish[] : [];
    const items = incoming.map((wish) => ({ title: clean(wish?.title, 120), details: clean(wish?.details, 350), url: clean(wish?.url, 500) })).filter((wish) => wish.title);
    if (!name || items.length === 0 || items.some((wish) => !validUrl(wish.url))) {
      return Response.json({ error: "Укажите имя и хотя бы одно желание. Ссылки должны начинаться с http:// или https://." }, { status: 400, headers: cors });
    }
    const id = crypto.randomUUID();
    const createdAt = Date.now();
    await db.batch([
      db.prepare("INSERT INTO wishlists (id, name, note, created_at) VALUES (?, ?, ?, ?)").bind(id, name, note || null, createdAt),
      ...items.map((wish, position) => db.prepare("INSERT INTO wishes (id, wishlist_id, title, details, url, position) VALUES (?, ?, ?, ?, ?, ?)").bind(crypto.randomUUID(), id, wish.title, wish.details || null, wish.url || null, position)),
    ]);
    return Response.json({ id }, { status: 201, headers: cors });
  } catch (error) {
    console.error("Could not save wishlist", error);
    return Response.json({ error: "Не удалось сохранить вишлист. Попробуйте ещё раз." }, { status: 500, headers: cors });
  }
}

export async function DELETE(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Некорректный вишлист." }, { status: 400, headers: cors });
    const db = env.DB;
    if (!db) throw new Error("Database unavailable");
    const results = await db.batch([
      db.prepare("DELETE FROM wishes WHERE wishlist_id = ?").bind(id),
      db.prepare("DELETE FROM wishlists WHERE id = ?").bind(id),
    ]);
    if (!results[1].meta.changes) return Response.json({ error: "Вишлист уже удалён." }, { status: 404, headers: cors });
    return Response.json({ deleted: true }, { headers: cors });
  } catch (error) {
    console.error("Could not delete wishlist", error);
    return Response.json({ error: "Не удалось удалить вишлист. Попробуйте ещё раз." }, { status: 500, headers: cors });
  }
}
