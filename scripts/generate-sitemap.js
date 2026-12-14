// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Unauthorized copying, modification, or distribution of this software,
// via any medium, is strictly prohibited without the express written
// consent of the author. See LICENSE for details.
// Source: https://github.com/ggauravky/Dev-Portfolio

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_URL } from "../src/lib/seo.js";
import { sitemapPages } from "../src/lib/seoRoutes.js";

const allPages = sitemapPages();

// Generate sitemap XML
const generateSitemap = () => {
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<!--
  Sitemap for https://ggauravky.vercel.app
  Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
  Origin fingerprint: ggauravky-4f9e-orig-portfolio-2026
  Unauthorized copying or redistribution is strictly prohibited.
-->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${allPages
  .map(
    (page) => `    <url>
        <loc>${SITE_URL}${page.path}</loc>
${page.lastmod ? `        <lastmod>${page.lastmod}</lastmod>\n` : ""}    </url>`
  )
  .join("\n")}
</urlset>`;

  return sitemap;
};

// Write sitemap to public folder
const writeSitemap = () => {
  const sitemap = generateSitemap();
  const publicDir = fileURLToPath(new URL("../public", import.meta.url));
  const sitemapPath = path.join(publicDir, "sitemap.xml");

  // Ensure public directory exists
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  fs.writeFileSync(sitemapPath, sitemap);
  console.log(`✅ Sitemap generated successfully!`);
  console.log(`📍 Location: ${sitemapPath}`);
  console.log(`📊 Total URLs: ${allPages.length}`);
};

// Run the script
try {
  writeSitemap();
} catch (error) {
  console.error("❌ Error generating sitemap:", error);
  process.exit(1);
}
