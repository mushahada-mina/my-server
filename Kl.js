const express = require("express");
const app = express();
const PORT = process.env.PORT || 3000;

// السماح لموقعك على GitHub Pages بالاتصال بالسيرفر
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "TeraBox Proxy Server is running" });
});

app.get("/api/terabox", async (req, res) => {
  const shareUrl = (req.query.url || "").trim();

  if (!shareUrl || !/terabox|1024tera|freeterabox|4funbox/i.test(shareUrl)) {
    return res.status(400).json({ error: "رابط TeraBox غير صالح." });
  }

  try {
    // جلب صفحة المشاركة لمحاولة استخراج رابط البث/التحميل المباشر
    const response = await fetch(shareUrl, {
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9"
      }
    });

    const html = await response.text();

    // البحث عن أنماط الروابط المباشرة الشائعة في بيانات الصفحة
    const patterns = [
      /"dlink"\s*:\s*"([^"]+)"/,
      /"download_link"\s*:\s*"([^"]+)"/,
      /"stream_url"\s*:\s*"([^"]+)"/,
      /"url"\s*:\s*"(https?:\\\/\\\/[^"]*?(?:mp4|m3u8|dlink)[^"]*)"/i
    ];

    let streamUrl = null;
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match && match[1]) {
        streamUrl = match[1]
          .replace(/\\u002F/gi, "/")
          .replace(/\\\//g, "/")
          .replace(/&amp;/g, "&");
        break;
      }
    }

    if (!streamUrl) {
      return res.status(404).json({
        error:
          "تعذر استخراج رابط مباشر تلقائيًا (قد تتطلب الصفحة تحققًا أو جلسة/كوكيز أو تغيرت بنية TeraBox)."
      });
    }

    return res.json({ streamUrl });
  } catch (err) {
    return res.status(500).json({
      error: "فشل الاتصال بـ TeraBox من السيرفر الوسيط.",
      details: err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
