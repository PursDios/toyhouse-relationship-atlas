import { readFileSync, writeFileSync } from 'node:fs';

// Package the built Vite app for opening directly from the filesystem.
const night = process.argv.includes('--night');
const read = path => readFileSync((night ? 'dist/night/' : 'dist/') + path, 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, href) =>
    '<style>' + read(href) + '</style>')
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) =>
    '<script type="module">' + read(src).replaceAll('</script', '<\\/script') + '</script>');
writeFileSync(night ? 'dist/after-dark.html' : 'dist/original-ui.html', html);
