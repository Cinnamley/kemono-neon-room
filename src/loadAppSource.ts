import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads index.html and resolves its local <link rel="stylesheet"> and classic
 * <script src="..."> files in exact browser / Wallpaper Engine load order.
 */
export function loadAppSource(rootDir = process.cwd()): string {
  const htmlPath = path.resolve(rootDir, 'index.html');
  let html = fs.readFileSync(htmlPath, 'utf8');

  html = html.replace(
    /<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g,
    (full, href: string) => {
      if (/^https?:\/\//i.test(href)) return full;
      const css = fs.readFileSync(path.resolve(rootDir, href), 'utf8');
      return `<style>\n${css}\n</style>`;
    },
  );

  // Combine consecutive local classic <script src="..."></script> tags into one
  // contiguous script block in exact load order for section-slice unit tests.
  html = html.replace(
    /(?:^[ \t]*<script\s+src="([^"]+)"><\/script>[ \t]*\r?\n?)+/gm,
    (block) => {
      const chunks: string[] = [];
      const re = /<script\s+src="([^"]+)"><\/script>/g;
      let match: RegExpExecArray | null;
      while ((match = re.exec(block)) !== null) {
        const src = match[1];
        if (/^https?:\/\//i.test(src)) continue;
        chunks.push(fs.readFileSync(path.resolve(rootDir, src), 'utf8'));
      }
      if (chunks.length === 0) return block;
      return `<script>\n${chunks.join('\n')}\n</script>\n`;
    },
  );

  return html;
}
