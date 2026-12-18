// Vercel serverless function.
// POST  /api/data  (header: x-api-key)  -> ESP32 ma'lumot yuboradi
// GET   /api/data                       -> sayt oxirgi ma'lumotni oladi
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = "esp32:latest";

async function redis(cmd) {
  const r = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(cmd),
  });
  return (await r.json()).result;
}

const num = (v) => (typeof v === "number" && isFinite(v) ? Math.round(v * 10) / 10 : null);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_ || !TOKEN) return res.status(500).json({ error: "Redis ulanmagan (env o'zgaruvchilarini tekshiring)" });

  if (req.method === "POST") {
    if (!process.env.API_KEY || req.headers["x-api-key"] !== process.env.API_KEY)
      return res.status(401).json({ error: "API kalit noto'g'ri" });
    const b = req.body || {};
    const data = {
      dht1: { t: num(b.dht1?.t), h: num(b.dht1?.h) },
      dht2: { t: num(b.dht2?.t), h: num(b.dht2?.h) },
      body: { t: num(b.body?.t) },
      ts: Date.now(),
    };
    await redis(["SET", KEY, JSON.stringify(data)]);
    return res.status(200).json({ ok: true });
  }

  if (req.method === "GET") {
    const raw = await redis(["GET", KEY]);
    return res.status(200).json(raw ? JSON.parse(raw) : null);
  }
  res.status(405).json({ error: "Method not allowed" });
}
