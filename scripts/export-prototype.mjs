import { readFileSync, writeFileSync } from 'node:fs';

// Package the built Vite app for opening directly from the filesystem.
const read = path => readFileSync('dist/' + path, 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, href) =>
    '<style>' + read(href) + '</style>')
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) =>
    '<script type="module">' + read(src).replaceAll('</script', '<\\/script') + '</script>');
writeFileSync('dist/original-ui.html', html);
