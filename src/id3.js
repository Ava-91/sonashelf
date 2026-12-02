const encoder = new TextEncoder();

export function buildId3Tag(metadata, artwork = null) {
  const frames = [];
  const textFields = [
    ["TIT2", metadata.title],
    ["TPE1", metadata.artist],
    ["TALB", metadata.album],
    ["TRCK", metadata.trackNumber],
    ["TDRC", metadata.year],
    ["TCOP", metadata.copyright]
  ];

  for (const [id, value] of textFields) {
    const clean = String(value ?? "").trim();
    if (clean) frames.push(makeFrame(id, encodeText(clean)));
  }

  if (metadata.licenseLabel) {
    frames.push(makeFrame("TXXX", encodeUserText("LICENSE", metadata.licenseLabel + (metadata.licenseUrl ? " — " + metadata.licenseUrl : ""))));
  }
  if (metadata.sourceUrl) {
    frames.push(makeFrame("TXXX", encodeUserText("SOURCE", metadata.sourceUrl)));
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

function encodeUserText(description, value) {
  const cleanDescription = String(description).replace(/\\0/g, "");
  const cleanValue = String(value).replace(/\\0/g, "");
  const descriptionBytes = encoder.encode(cleanDescription);
  const valueBytes = encoder.encode(cleanValue);
  const utf16Description = new Uint8Array(cleanDescription.length * 2);
  const utf16Value = new Uint8Array(cleanValue.length * 2);
  for (let i = 0; i < cleanDescription.length; i++) {
    const code = cleanDescription.charCodeAt(i);
    utf16Description[i * 2] = code & 0xff;
    utf16Description[i * 2 + 1] = code >>> 8;
  }
  for (let i = 0; i < cleanValue.length; i++) {
    const code = cleanValue.charCodeAt(i);
    utf16Value[i * 2] = code & 0xff;
    utf16Value[i * 2 + 1] = code >>> 8;
  }
  return joinBytes(
    new Uint8Array([1, 0xff, 0xfe]),
    utf16Description,
    new Uint8Array([0, 0]),
    utf16Value
  );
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
