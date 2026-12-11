// Accessibility scan: node scripts/axe.mjs DIR. Serves the built DIR, runs axe-core (WCAG 2.x A/AA) on every page in
// the light and dark theme with the installed Google Chrome (playwright-core); exits 1 on any violation.
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';

const root = process.argv[2] || 'public';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.txt': 'text/plain' };
const server = createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); res.end(await readFile(join(root, p))); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const pages = [];
for (const e of await readdir(root, { recursive: true })) if (e.endsWith('index.html')) pages.push('/' + e.slice(0, -'index.html'.length));

const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ colorScheme: theme, viewport: { width: 1280, height: 900 } });
  for (const p of pages) {
    const page = await ctx.newPage();
    await page.goto(base + p, { waitUntil: 'load' });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    for (const v of violations) { bad++; console.error(`${theme} ${p}: ${v.id}: ${v.help} (${v.nodes.length} nodes) e.g. ${v.nodes[0].target}`); }
    await page.close();
  }
  await ctx.close();
}
await browser.close(); server.close();
if (bad) { console.error(`${bad} accessibility violation(s)`); process.exit(1); }
console.log(`axe ok: ${pages.length} pages x 2 themes`);
