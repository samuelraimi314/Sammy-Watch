// server.js
import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();
const app = express();
app.use(cors());

const PORT = process.env.PORT || 5000;
const WATCHMODE_API_KEY = process.env.WATCHMODE_API_KEY;

app.get("/api/availability", async (req, res) => {
  const title = req.query.title;
  if (!title) return res.status(400).json({ error: "Title required" });

  try {
    // Step 1: Search the title in Watchmode
    const searchUrl = `https://api.watchmode.com/v1/search/?apiKey=${WATCHMODE_API_KEY}&search_field=name&search_value=${encodeURIComponent(
      title
    )}`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();

    if (!searchData.title_results?.length) {
      return res.json({ services: [] });
    }

    const first = searchData.title_results[0];

    // Step 2: Get detailed sources for that title
    const sourcesUrl = `https://api.watchmode.com/v1/title/${first.id}/sources/?apiKey=${WATCHMODE_API_KEY}`;
    const sourcesRes = await fetch(sourcesUrl);
    const sources = await sourcesRes.json();

    const filtered = sources
      .filter((s) => s.web_url && s.type !== "purchase")
      .map((s) => ({
        name: s.name,
        type: s.type,
        link: s.web_url, // ✅ Direct streaming link
        price: s.price || "Included",
      }));

    res.json({ services: filtered });
  } catch (err) {
    console.error("Backend error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
