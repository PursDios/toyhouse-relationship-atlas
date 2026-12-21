import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { seal, unseal, validateLayer } from '../src/data/afterDark.ts';

// Plaintext belongs outside both the checkout and Vite's serving root.
const folder = join(homedir(), '.toyhouse-relationship-atlas');
const draft = join(folder, 'after-dark.json');
const encrypted = new URL('../src/data/afterDark.json', import.meta.url);
const graph = JSON.parse(await readFile(new URL('../src/data/graphData.json', import.meta.url), 'utf8'));

async function ask(prompt) {
  if (!process.stdin.isTTY) throw new Error('Run this command in an interactive terminal.');
  const silent = new Writable({ write(_data, _encoding, done) { done(); } });
  const reader = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  try {
    process.stdout.write(prompt);
    return await reader.question('');
  } finally {
    reader.close();
    console.log();
  }
}

async function run() {
  const action = process.argv[2];
  if (!['open', 'seal'].includes(action)) throw new Error('Choose open or seal.');
  const file = JSON.parse(await readFile(encrypted, 'utf8'));
  let password = await ask('Current passphrase (hidden): ');
  const current = await unseal(file, password).catch(() => {
    throw new Error('Could not unlock. Check the passphrase and encrypted file.');
  });
  if (action === 'open') {
    await mkdir(folder, { recursive: true, mode: 0o700 });
    await writeFile(draft, JSON.stringify(current, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    console.log(`Edit the private draft at ${draft} then run npm run private:seal.`);
    return;
  }

  const layer = JSON.parse((await readFile(draft, 'utf8')).replace(/^\uFEFF/, ''));
  validateLayer(layer, graph);
  if (process.argv.includes('--rotate')) {
    password = await ask('New passphrase (at least 16 characters): ');
    if (password !== await ask('Confirm new passphrase: ')) throw new Error('Passphrases did not match.');
  }
  const result = await seal(layer, password);
  const temp = new URL('./afterDark.json.tmp', encrypted);
  await writeFile(temp, JSON.stringify(result) + '\n');
  await rename(temp, encrypted);
  console.log(`Encrypted src/data/afterDark.json. The readable draft remains at ${draft}. Keep it private.`);
}

run().catch(error => {
  if (error instanceof SyntaxError) console.error('Invalid JSON. Check the file in your editor.');
  else if (error.code === 'EEXIST') console.error(`A draft already exists at ${draft}. It was not overwritten.`);
  else if (error.code === 'ENOENT') console.error('Missing file. Run npm run private:open to create a draft.');
  else console.error(error.message);
  process.exitCode = 1;
});
