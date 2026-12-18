import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function decodeXmlEntities(text) {
  if (!text) return "";
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

function parseGoogleNewsRss(xmlText) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    if (!titleMatch || !linkMatch) continue;

    const source = decodeXmlEntities(sourceMatch?.[1] || "") || "News Source";
    let title = decodeXmlEntities(titleMatch[1]);
    if (source && title.endsWith(` - ${source}`)) {
      title = title.slice(0, -(` - ${source}`.length)).trim();
    }

    const url = decodeXmlEntities(linkMatch[1]);
    const pubDate = pubDateMatch ? decodeXmlEntities(pubDateMatch[1]) : null;

    if (!title || !url) continue;
    items.push({ title, url, source, pubDate });
    if (items.length >= 10) break;
  }

  return items;
}

function registerNewsMiddleware(middlewares) {
  middlewares.use("/api/news", async (req, res) => {
    try {
      const reqUrl = new URL(req.url || "", "http://localhost");
      const query = (reqUrl.searchParams.get("q") || "").trim();
      if (!query) {
        res.statusCode = 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "Missing query parameter 'q'" }));
        return;
      }

      const rssUrl =
        `https://news.google.com/rss/search?q=${encodeURIComponent(`${query} when:14d`)}` +
        "&hl=en-US&gl=US&ceid=US:en";

      const upstream = await fetch(rssUrl, {
        headers: {
          "User-Agent": "WorldAtlas/1.0",
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!upstream.ok) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: `Upstream returned HTTP ${upstream.status}` }));
        return;
      }

      const xml = await upstream.text();
      const articles = parseGoogleNewsRss(xml);

      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ provider: "Google News", articles }));
    } catch (err) {
      if (err?.name === "AbortError") {
        res.statusCode = 504;
      } else {
        res.statusCode = 500;
      }
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: err?.message || "Failed to fetch news" }));
    }
  });
}

function worldAtlasNewsPlugin() {
  return {
    name: "world-atlas-news-middleware",
    configureServer(server) {
      registerNewsMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      registerNewsMiddleware(server.middlewares);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), worldAtlasNewsPlugin()],
});
