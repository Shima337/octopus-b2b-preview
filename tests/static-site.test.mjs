import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("Pages publishes the current landing without lead collection", async () => {
  const html = await readFile(new URL("index.html", root), "utf8");

  assert.match(html, /class="hero-proof__video"/);
  assert.match(html, /class="funnel__metric"/);
  assert.match(html, /src="\.\/client-logos-happyai\.png"/);
  assert.match(html, /src="\.\/funnel-retention\.png"/);

  assert.doesNotMatch(html, /<form\b|\/api\/leads|telegram-contact/);
  assert.doesNotMatch(html, /Запросить презентацию|Обсудить подключение|Обсудить разработку/);
  assert.doesNotMatch(html, /\b\d{6,12}:[A-Za-z0-9_-]{30,}\b/);

  const botEntry =
    "https://web.ct-bratan.by/api/marketing/click?funnel=learning_path";
  assert.ok(html.match(new RegExp(botEntry.replace("?", "\\?"), "g"))?.length >= 4);
  assert.doesNotMatch(html, /frontend-production-93e7\.up\.railway\.app/);

  assert.doesNotMatch(html, /(?:src|href|poster|data-review-src|data-review-poster)="\/(?!\/)/);
  assert.match(html, /data-review-src="\.\/media\/reviews\/review-01\.mp4"/);
  assert.match(html, /review-gallery__trigger/);

  for (const file of [
    "site.css",
    "client-logos-happyai.png",
    "funnel-retention.png",
    "media/hero-games.mp4",
    "media/hero-ai-tutor.mp4",
    "media/games/game-01.mp4",
    "media/reviews/review-08.mp4",
  ]) {
    await access(new URL(file, root));
  }
});
