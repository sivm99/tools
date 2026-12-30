const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const byte of bytes) c = TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function uniqueNames(files: File[]) {
  const seen = new Map<string, number>();
  return files.map(({ name }) => {
    const n = seen.get(name) ?? 0;
    seen.set(name, n + 1);
    return n ? name.replace(/(\.[^.]+)?$/, `-${n + 1}$1`) : name;
  });
}

/** Stored, not deflated: what goes in (images, PDFs) is already compressed. */
export async function zip(files: File[], name: string) {
  const names = uniqueNames(files);
  const parts: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directorySize = 0;
  for (const [i, file] of files.entries()) {
    const label = new TextEncoder().encode(names[i]);
    const crc = crc32(new Uint8Array(await file.arrayBuffer()));
    // Shared by the local and the central header: version, UTF-8 flag, stored, 1980-01-01, crc, sizes, name length.
    const common = new DataView(new ArrayBuffer(26));
    common.setUint16(0, 20, true);
    common.setUint16(2, 0x0800, true);
    common.setUint16(8, 0x21, true);
    common.setUint32(10, crc, true);
    common.setUint32(14, file.size, true);
    common.setUint32(18, file.size, true);
    common.setUint16(22, label.length, true);

    parts.push(new Uint8Array([0x50, 0x4b, 3, 4]), common, label, file);

    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, offset, true);
    directory.push(
      new Uint8Array([0x50, 0x4b, 1, 2, 20, 0]),
      common,
      tail,
      label,
    );
    offset += 30 + label.length + file.size;
    directorySize += 46 + label.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new File([...parts, ...directory, end], name, {
    type: "application/zip",
  });
}
