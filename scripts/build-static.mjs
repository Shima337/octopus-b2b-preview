import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const [sourceHtmlPath, sourceCssPath, sourcePublicDir] = process.argv.slice(2);
if (!sourceHtmlPath || !sourceCssPath || !sourcePublicDir) {
  throw new Error("Usage: node scripts/build-static.mjs HTML CSS PUBLIC_DIR");
}

const root = path.resolve(import.meta.dirname, "..");
const sourceHtml = await readFile(sourceHtmlPath, "utf8");
const sourceCss = await readFile(sourceCssPath, "utf8");
const bodyMatch = sourceHtml.match(/<body([^>]*)>([\s\S]*?)<\/body>/i);
if (!bodyMatch) throw new Error("Source page has no body");

let body = bodyMatch[2]
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  .replace(/<form\b[^>]*class="lead-form"[^>]*>[\s\S]*?<\/form>/gi, "")
  .replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi, (button) =>
    /Запросить презентацию|Обсудить подключение|Обсудить разработку/.test(button)
      ? ""
      : button,
  )
  .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, (anchor) =>
    /Запросить презентацию|Обсудить подключение|Обсудить разработку/.test(anchor)
      ? ""
      : anchor,
  )
  .replace(
    /<p>Оставьте контакт в Telegram — мы напишем и договоримся о презентации\.<\/p>/g,
    "",
  )
  .replace(
    /\b(src|href|poster|data-review-src|data-review-poster)="\/(?!\/)/g,
    '$1="./',
  )
  .replace(/<!--\$-->|<!--\/\$-->|<!-- -->/g, "");

const reviewScript = String.raw`
<script>
(function () {
  var modal = document.querySelector('.review-modal');
  var modalVideo = modal && modal.querySelector('.review-modal__video');
  var closeButton = modal && modal.querySelector('.review-modal__close');
  var backdrop = modal && modal.querySelector('.review-modal__backdrop');
  var opener = null;
  if (!modal || !modalVideo || !closeButton || !backdrop) return;

  function closeReview() {
    modalVideo.pause();
    modalVideo.removeAttribute('src');
    modalVideo.removeAttribute('poster');
    modalVideo.load();
    modal.hidden = true;
    document.body.style.overflow = '';
    if (opener) opener.focus();
  }

  document.querySelectorAll('.review-gallery__trigger').forEach(function (button) {
    button.addEventListener('click', function () {
      opener = button;
      modalVideo.src = button.dataset.reviewSrc;
      modalVideo.poster = button.dataset.reviewPoster;
      modal.setAttribute('aria-label', button.dataset.reviewLabel || 'Видеоотзыв ученика');
      modal.hidden = false;
      document.body.style.overflow = 'hidden';
      closeButton.focus();
      modalVideo.play().catch(function () { modalVideo.pause(); });
    });
  });
  closeButton.addEventListener('click', closeReview);
  backdrop.addEventListener('click', closeReview);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !modal.hidden) closeReview();
  });
})();
</script>`;

const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Осьминог для школ — игры, AI и EdTech-разработка</title>
  <meta name="description" content="Готовые игры и AI-репетитор для воронки школы. Кейс снижения CAC на 19%.">
  <meta property="og:title" content="Осьминог для школ">
  <meta property="og:description" content="Игры и AI-репетитор. Кейс −19% CAC.">
  <meta property="og:image" content="https://shima337.github.io/octopus-b2b-preview/og.png">
  <meta property="og:url" content="https://shima337.github.io/octopus-b2b-preview/">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="./favicon.svg">
  <link rel="stylesheet" href="./site.css">
</head>
<body${bodyMatch[1]}>${body}${reviewScript}</body>
</html>`;

const fontCss = `@font-face{font-family:Manrope;src:url("./fonts/manrope.woff2") format("woff2");font-style:normal;font-weight:400 800;font-display:swap}@font-face{font-family:Unbounded;src:url("./fonts/unbounded.woff2") format("woff2");font-style:normal;font-weight:400 700;font-display:swap}:root{--font-manrope:Manrope,Arial,sans-serif;--font-unbounded:Unbounded,Arial,sans-serif}`;

await writeFile(path.join(root, "index.html"), html);
await writeFile(path.join(root, "site.css"), `${fontCss}\n${sourceCss}`);

for (const name of [
  "favicon.svg",
  "og.png",
  "product-game.png",
  "product-tutor.png",
  "client-logos-happyai.png",
  "funnel-retention.png",
  "media",
]) {
  await cp(path.join(sourcePublicDir, name), path.join(root, name), {
    recursive: true,
    force: true,
  });
}
