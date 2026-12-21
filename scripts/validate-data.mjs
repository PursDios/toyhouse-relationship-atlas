import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataPath = path.resolve(__dirname, '../src/data/graphData.json');

const VALID_UNIVERSES = new Set([
  'tales-of-lumina',
  'birdcage',
  'comba-corporation',
  'minecraft',
  'fantasy-world',
  'dnd',
  'plushii-pile',
  'unsorted',
]);

const VALID_REL_TYPES = new Set([
  'romantic',
  'family',
  'found_family',
  'friendship',
  'complicated',
  'antagonistic',
  'work_loyalty',
  'shared_group',
]);

let raw;
try {
  raw = fs.readFileSync(dataPath, 'utf8');
} catch (err) {
  console.error(`ERROR: Could not read ${dataPath}:`, err.message);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(raw);
} catch (err) {
  console.error(`ERROR: Invalid JSON in ${dataPath}:`, err.message);
  process.exit(1);
}

const errors = [];

// Catch accidental plaintext or extra fields before producing a Pages artifact.
try {
  const file = JSON.parse(fs.readFileSync(new URL('../src/data/afterDark.json', import.meta.url), 'utf8'));
  if (file.version !== 1 || Object.keys(file).length !== 4 ||
      ![file.salt, file.iv, file.ciphertext].every(value =>
        typeof value === 'string' && Buffer.from(value, 'base64').toString('base64') === value) ||
      Buffer.from(file.salt, 'base64').length !== 16 || Buffer.from(file.iv, 'base64').length !== 12 ||
      Buffer.from(file.ciphertext, 'base64').length < 16) throw new Error();
} catch {
  errors.push('Expected an encrypted After dark file. Run npm run private:seal with a valid draft.');
}
if (data.lore || data.characters?.some?.(c => 'privateLore' in c) || data.relationships?.some?.(r => 'private' in r)) {
  errors.push('Private fields found in the public graph. Keep them in the separate encrypted layer.');
}

if (!Array.isArray(data.characters)) {
  errors.push('data.characters must be an array.');
}
if (!Array.isArray(data.relationships)) {
  errors.push('data.relationships must be an array.');
}

const charIds = new Set();
const universeCounts = new Map();
const ownerCounts = new Map();
let ownedCount = 0;
let externalCount = 0;

for (const c of data.characters ?? []) {
  if (!c.id || typeof c.id !== 'string') {
    errors.push(`Character missing valid string id: ${JSON.stringify(c)}`);
    continue;
  }
  if (charIds.has(c.id)) {
    errors.push(`Duplicate character id: "${c.id}"`);
  }
  charIds.add(c.id);

  if (!c.name || typeof c.name !== 'string') {
    errors.push(`Character "${c.id}" missing valid name.`);
  }
  if (!VALID_UNIVERSES.has(c.universe)) {
    errors.push(`Character "${c.id}" has invalid universe: "${c.universe}"`);
  }
  if (!Array.isArray(c.tags)) {
    errors.push(`Character "${c.id}" tags must be an array.`);
  }

  if (c.external) {
    externalCount += 1;
  } else {
    ownedCount += 1;
    const ownerKey = c.owner || 'unknown';
    ownerCounts.set(ownerKey, (ownerCounts.get(ownerKey) ?? 0) + 1);
  }
  universeCounts.set(c.universe, (universeCounts.get(c.universe) ?? 0) + 1);
}

const relIds = new Set();
for (const r of data.relationships ?? []) {
  if (!r.id || typeof r.id !== 'string') {
    errors.push(`Relationship missing valid string id: ${JSON.stringify(r)}`);
    continue;
  }
  if (relIds.has(r.id)) {
    errors.push(`Duplicate relationship id: "${r.id}"`);
  }
  relIds.add(r.id);

  if (!charIds.has(r.source)) {
    errors.push(`Relationship "${r.id}" references unknown source: "${r.source}"`);
  }
  if (!charIds.has(r.target)) {
    errors.push(`Relationship "${r.id}" references unknown target: "${r.target}"`);
  }
  if (r.source === r.target) {
    errors.push(`Relationship "${r.id}" is a self-loop on "${r.source}"`);
  }
  if (!VALID_REL_TYPES.has(r.type)) {
    errors.push(`Relationship "${r.id}" has invalid type: "${r.type}"`);
  }
  if (r.hearts !== undefined && (typeof r.hearts !== 'number' || r.hearts < 1 || r.hearts > 5)) {
    errors.push(`Relationship "${r.id}" has invalid hearts value: ${r.hearts}`);
  }
}

if (errors.length > 0) {
  console.error('Validation FAILED:');
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log('Dataset validation PASSED (0 errors)');
console.log(
  `  Characters: ${charIds.size} total (${ownedCount} owned, ${externalCount} external/mentioned)`
);
console.log('  Owned by creator:');
for (const [owner, count] of ownerCounts.entries()) {
  console.log(`    - ${owner}: ${count}`);
}
console.log(`  Relationships: ${relIds.size} total`);
console.log('  By universe:');
for (const [universe, count] of universeCounts.entries()) {
  console.log(`    - ${universe}: ${count}`);
}
