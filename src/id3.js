const encoder = new TextEncoder();

export function buildId3Tag(metadata, artwork = null) {
  const frames = [];
  const textFields = [
    ["TIT2", metadata.title],
    ["TPE1", metadata.artist],
    ["TALB", metadata.album],
    ["TRCK", metadata.trackNumber],
    ["TDRC", metadata.year]
  ];

  for (const [id, value] of textFields) {
    const clean = String(value ?? "").trim();
    if (clean) frames.push(makeFrame(id, encodeText(clean)));
  }

  if (artwork?.bytes?.byteLength && ["image/jpeg", "image/png"].includes(artwork.mime)) {
    const mime = encoder.encode(artwork.mime);
    const description = new Uint8Array([0]);
    const payload = joinBytes(
      new Uint8Array([0]),
      mime,
      new Uint8Array([0, 3]),
      description,
      new Uint8Array(artwork.bytes)
    );
    frames.push(makeFrame("APIC", payload));
  }

  const body = joinBytes(...frames);
  return joinBytes(
    encoder.encode("ID3"),
    new Uint8Array([3, 0, 0]),
    synchsafe(body.length),
    body
  );
}

export function prependId3Tag(mp3Bytes, metadata, artwork = null) {
  return joinBytes(buildId3Tag(metadata, artwork), new Uint8Array(mp3Bytes));
}

function encodeText(value) {
  const littleEndian = new Uint8Array(value.length * 2 + 5);
  littleEndian[0] = 1;
  littleEndian[1] = 0xff;
  littleEndian[2] = 0xfe;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    littleEndian[3 + i * 2] = code & 0xff;
    littleEndian[4 + i * 2] = code >>> 8;
  }
  return littleEndian;
}

function makeFrame(id, payload) {
  const header = new Uint8Array(10);
  header.set(encoder.encode(id), 0);
  new DataView(header.buffer).setUint32(4, payload.length, false);
  return joinBytes(header, payload);
}

function synchsafe(value) {
  return new Uint8Array([
    (value >> 21) & 0x7f,
    (value >> 14) & 0x7f,
    (value >> 7) & 0x7f,
    value & 0x7f
  ]);
}

function joinBytes(...parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}
