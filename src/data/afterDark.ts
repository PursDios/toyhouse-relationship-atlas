import { RELATIONSHIP_ORDER } from './constants.ts';
import type { GraphDataset, RelationshipEdge } from '../types/graph.ts';

export interface PrivateLayer {
  relationships: RelationshipEdge[];
  lore?: Record<string, string>;
}

// Version 1 fixes the algorithm and work factor. Never accept arbitrary KDF
// parameters from an untrusted file.
interface Envelope {
  version: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

const encoder = new TextEncoder();
const decode = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const encode = (bytes: Uint8Array) => btoa(Array.from(bytes, n => String.fromCharCode(n)).join(''));

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    'raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 },
    material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function seal(layer: PrivateLayer, password: string): Promise<Envelope> {
  if (password.trim().length < 16) throw new Error('Choose at least 16 characters.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(layer))
  );
  return { version: 1, salt: encode(salt), iv: encode(iv), ciphertext: encode(new Uint8Array(encrypted)) };
}

export async function unseal(file: Envelope, password: string): Promise<PrivateLayer> {
  if (file.version !== 1) throw new Error('Unsupported format.');
  const key = await deriveKey(password, decode(file.salt));
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode(file.iv) }, key, decode(file.ciphertext)
  );
  return JSON.parse(new TextDecoder().decode(data));
}

// Only accept text and relationship fields. Private content cannot introduce
// external resources such as avatar URLs or links.
export function validateLayer(layer: PrivateLayer, graph: GraphDataset) {
  if (!Array.isArray(layer?.relationships)) throw new Error('Expected a relationships array.');
  const characters = new Set(graph.characters.map(c => c.id));
  const ids = new Set(graph.relationships.map(r => r.id));
  const text = (value: unknown) => typeof value === 'string' && value.trim() !== '';
  for (const [index, edge] of layer.relationships.entries()) {
    const prefix = `Relationship ${index + 1}`;
    if (!text(edge?.id) || ids.has(edge.id)) throw new Error(`${prefix} needs a unique id.`);
    ids.add(edge.id);
    if (!characters.has(edge.source) || !characters.has(edge.target) || edge.source === edge.target) {
      throw new Error(`${prefix} needs two distinct, existing character IDs.`);
    }
    if (!RELATIONSHIP_ORDER.includes(edge.type) || typeof edge.directed !== 'boolean' ||
        !text(edge.label) || !text(edge.description) ||
        (edge.hearts !== undefined && (!Number.isInteger(edge.hearts) || edge.hearts < 1 || edge.hearts > 5)) ||
        (edge.inferred !== undefined && typeof edge.inferred !== 'boolean')) {
      throw new Error(`${prefix} has invalid fields. Check type, directed, label, description and optional hearts/inferred.`);
    }
  }
  if (layer.lore !== undefined && (!layer.lore || typeof layer.lore !== 'object' ||
      Array.isArray(layer.lore) || Object.entries(layer.lore).some(([id, note]) => !characters.has(id) || !text(note)))) {
    throw new Error('Lore must map existing character IDs to non-empty text.');
  }
}

export function withPrivateLayer(graph: GraphDataset, layer: PrivateLayer): GraphDataset {
  validateLayer(layer, graph);
  return {
    ...graph,
    characters: graph.characters.map(c => ({ ...c, privateLore: layer.lore?.[c.id] })),
    relationships: [...graph.relationships, ...layer.relationships.map(r => ({ ...r, private: true }))],
  };
}
