const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Relay service is running" });
});

app.get("/api/terabox", async (req, res) => {
  const targetUrl = (req.query.url || "").trim();

  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return res.status(400).json({ error: "الرابط المدخل غير صالح." });
  }

  try {
    const response = await fetch(targetUrl, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });

    const html = await response.text();

    const extractors = [
      /"dlink"\s*:\s*"([^"]+)"/,
      /"download_link"\s*:\s*"([^"]+)"/,
      /"stream_url"\s*:\s*"([^"]+)"/,
      /"url"\s*:\s*"(https?:\\\/\\\/[^"]*?(?:mp4|m3u8|dlink)[^"]*)"/i
    ];

    let streamUrl = null;
    for (const expr of extractors) {
      const found = html.match(expr);
      if (found && found[1]) {
        streamUrl = found[1]
          .replace(/\\u002F/gi, "/")
          .replace(/\\\//g, "/")
          .replace(/&amp;/g, "&");
        break;
      }
    }

    if (!streamUrl) {
      return res.status(404).json({
        error:
          "تعذر استخراج رابط مباشر تلقائيًا (قد تتطلب الصفحة تحققًا أو جلسة/كوكيز أو تغيرت بنية المصدر)."
      });
    }

    return res.json({ streamUrl });
  } catch (err) {
    return res.status(500).json({
      error: "فشل الاتصال بالمصدر من السيرفر الوسيط.",
      details: err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
