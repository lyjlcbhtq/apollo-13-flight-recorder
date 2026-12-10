// Read the v1 Relate single-file container produced by a native JSON clone.
// Format: relatedb/relate v1.6.0, relate-storage/src/vfs/bundle/{catalog.rs,..}.
// The released WASM library cannot yet open native bundle bytes directly.
export const maxBundleBytes = 32 * 1024 * 1024;
const page = 4096;
const decoder = new TextDecoder('utf-8', { fatal: true });
const cloneHint = 'Use relate clone --to-snapshot-format json SOURCE new-file.rl and open the new file.';
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ ((i & 1) ? 0xedb88320 : 0);
  return i >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

function invalid(message) {
  throw new Error('Invalid Relate archive. ' + message);
}

function header(bytes, view, offset) {
  const data = bytes.subarray(offset, offset + 48);
  if (!data.subarray(0, 8).every((v, i) => v === 'MDBCLB01'.charCodeAt(i))) return null;
  if (view.getUint32(offset + 48, true) !== crc32(data)) return null;
  if (view.getUint32(offset + 8, true) !== 1 || view.getUint32(offset + 12, true) !== page) {
    invalid('Unsupported bundle version or page size.');
  }
  return {
    generation: view.getBigUint64(offset + 16, true),
    catalogPage: view.getUint32(offset + 24, true), catalogBytes: view.getUint32(offset + 28, true),
    pages: view.getUint32(offset + 32, true), walId: view.getUint32(offset + 36, true),
    walLength: Number(view.getBigUint64(offset + 40, true)),
  };
}

export function readCheckpoint(bytes) {
  if (bytes.byteLength > maxBundleBytes) throw new Error('This viewer accepts mission bundles up to 32 MiB.');
  if (bytes.byteLength < 2 * page) invalid('No complete .rl superblock pair.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const a = header(bytes, view, 0), b = header(bytes, view, page);
  if (!a && !b) invalid('No checksum-valid .rl superblock.');
  const chosen = !b || (a && a.generation >= b.generation) ? a : b;
  if (chosen.pages < 2 || chosen.pages * page > bytes.length) invalid('Truncated committed pages.');
  const ranges = [[0, 2]];
  function own(start, count) {
    if (start < 2 || count < 1 || start + count > chosen.pages) invalid('A page extent is out of bounds.');
    ranges.push([start, start + count]);
  }
  if (chosen.catalogBytes < 16 || chosen.catalogBytes > 16 * 1024 * 1024) invalid('Missing or invalid inode catalog.');
  own(chosen.catalogPage, Math.ceil(chosen.catalogBytes / page));
  let cursor = chosen.catalogPage * page;
  const end = cursor + chosen.catalogBytes;
  function take(n) {
    if (n > end - cursor) invalid('Truncated inode catalog.');
    const begin = cursor;
    cursor += n;
    return begin;
  }
  const u32 = () => view.getUint32(take(4), true);
  const u64 = () => Number(view.getBigUint64(take(8), true));
  const files = new Map(), ids = new Set();
  const entries = u32();
  for (let i = 0; i < entries; i++) {
    const nameBytes = u32(), start = take(nameBytes);
    const name = decoder.decode(bytes.subarray(start, start + nameBytes));
    const id = u32(), length = u64(), count = u32();
    if (!id || files.has(name) || ids.has(id)) invalid('Duplicate inode or path.');
    ids.add(id);
    const extents = [];
    let capacity = 0;
    for (let j = 0; j < count; j++) {
      const first = u32(), size = u32();
      own(first, size);
      extents.push([first, size]);
      capacity += size * page;
    }
    if (length > capacity) invalid('Inode size exceeds its extents.');
    files.set(name, { id, length, extents });
  }
  const holes = u32();
  for (let i = 0; i < holes; i++) own(u32(), u32());
  const nextId = u32(), nextPage = u32();
  if (cursor !== end || !nextId || nextPage > chosen.pages) invalid('Invalid catalog trailer.');
  ranges.sort((left, right) => left[0] - right[0]);
  for (let i = 1; i < ranges.length; i++) if (ranges[i - 1][1] > ranges[i][0]) invalid('Overlapping page ownership.');

  function contents(name) {
    const file = files.get(name);
    if (!file) throw new Error('This file requires a native JSON checkpoint. ' + cloneHint);
    const buffer = new Uint8Array(file.length);
    let used = 0;
    for (const [first, size] of file.extents) {
      const amount = Math.min(buffer.length - used, size * page);
      buffer.set(bytes.subarray(first * page, first * page + amount), used);
      used += amount;
    }
    return buffer;
  }
  const walFiles = [...files.entries()].filter(([name]) => name === 'wal' || name.startsWith('wal/'));
  if (chosen.walId && !walFiles.some(([, f]) => f.id === chosen.walId)) invalid('Unknown WAL inode.');
  if ((chosen.walId === 0 && chosen.walLength !== 0) || chosen.walLength > 8 || nextPage !== chosen.pages ||
      walFiles.some(([, f]) => f.length > 8)) {
    throw new Error('This store contains a write-ahead log that needs native replay. ' + cloneHint);
  }
  for (const [name, wal] of walFiles) {
    if (wal.length && decoder.decode(contents(name)) !== 'MDBWAL03') invalid('Unexpected WAL header.');
  }
  const manifest = JSON.parse(decoder.decode(contents('manifest.json')));
  if (manifest.codec !== 'json') throw new Error('This viewer needs a JSON checkpoint. ' + cloneHint);
  const snapshot = JSON.parse(decoder.decode(contents('graph.json')));
  if (!Array.isArray(snapshot.nodes) || !Array.isArray(snapshot.relationships)) invalid('Missing graph rows.');
  return snapshot;
}
