const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return value;
});

export type ImageHeader = {
  format: "jpeg" | "png" | "webp";
  width: number;
  height: number;
  normalize: boolean;
};

function isTag(view: DataView, offset: number, tag: string) {
  for (let index = 0; index < tag.length; index++) {
    if (view.getUint8(offset + index) !== tag.charCodeAt(index)) return false;
  }
  return true;
}

function hasValidPngChecksum(view: DataView, start: number, end: number) {
  let crc = 0xffffffff;
  for (let offset = start; offset < end; offset++) {
    crc = (crc >>> 8) ^ crcTable[(crc ^ view.getUint8(offset)) & 255];
  }
  return ((crc ^ 0xffffffff) >>> 0) === view.getUint32(end);
}

function hasExifTransform(data: DataView) {
  if (data.byteLength < 8) return false;
  const order = data.getUint16(0);
  const little = order === 0x4949;
  if ((!little && order !== 0x4d4d) || data.getUint16(2, little) !== 42) return false;
  const directory = data.getUint32(4, little);
  if (directory + 2 > data.byteLength) return false;

  const entries = data.getUint16(directory, little);
  for (let i = 0; i < entries; i++) {
    const offset = directory + 2 + i * 12;
    if (offset + 12 > data.byteLength) break;
    if (data.getUint16(offset, little) === 0x0112) {
      const orientation = data.getUint16(offset + 8, little);
      return orientation >= 2 && orientation <= 8;
    }
  }
  return false;
}

function readJpeg(view: DataView): ImageHeader | undefined {
  let width = 0;
  let height = 0;
  let normalize = false;
  let offset = 2;

  while (offset + 4 <= view.byteLength && view.getUint8(offset++) === 0xff) {
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 3 > view.byteLength) break;
    const marker = view.getUint8(offset++);
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength) break;

    if (marker === 0xda && width && height) {
      // Browsers can render partial JPEGs. Require an end-of-image marker as well.
      for (let end = view.byteLength - 2; end >= offset + length; end--) {
        if (view.getUint16(end) === 0xffd9) return { format: "jpeg", width, height, normalize };
      }
      break;
    }
    if (marker === 0xe1 && length >= 8 && isTag(view, offset + 2, "Exif\0\0")) {
      normalize ||= hasExifTransform(new DataView(view.buffer, offset + 8, length - 8));
    }
    if ((marker >= 0xc0 && marker <= 0xcf) && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
      height = view.getUint16(offset + 3);
      width = view.getUint16(offset + 5);
      // Let the browser interpret unusual JPEG variants and CMYK colors.
      normalize ||= ![0xc0, 0xc1, 0xc2].includes(marker) || ![1, 3].includes(view.getUint8(offset + 7));
    }
    offset += length;
  }
}

function readPng(view: DataView): ImageHeader | undefined {
  if (view.byteLength < 33 || view.getUint32(8) !== 13 || !isTag(view, 12, "IHDR")) return;
  // PNG decoders can display incomplete data. Check the chunk boundaries and CRCs first.
  if (!hasValidPngChecksum(view, 12, 29)) return;
  let normalize = view.getUint8(24) > 8;
  let hasImageData = false;

  for (let offset = 33; offset + 12 <= view.byteLength;) {
    const length = view.getUint32(offset);
    const end = offset + length + 12;
    if (end > view.byteLength || !hasValidPngChecksum(view, offset + 4, end - 4)) break;
    if (isTag(view, offset + 4, "eXIf")) {
      normalize ||= hasExifTransform(new DataView(view.buffer, offset + 8, length));
    }
    normalize ||= isTag(view, offset + 4, "acTL");
    hasImageData ||= isTag(view, offset + 4, "IDAT");
    if (hasImageData && length === 0 && isTag(view, offset + 4, "IEND")) {
      return { format: "png", width: view.getUint32(16), height: view.getUint32(20), normalize };
    }
    offset = end;
  }
}

function readWebp(view: DataView): ImageHeader | undefined {
  const end = view.getUint32(4, true) + 8;
  if (end > view.byteLength || end < 20) return;
  const length = view.getUint32(16, true);
  if (20 + length > end) return;

  let width = 0;
  let height = 0;
  if (length >= 10 && isTag(view, 12, "VP8X")) {
    const readDimension = (offset: number) => view.getUint16(offset, true) + (view.getUint8(offset + 2) << 16) + 1;
    width = readDimension(24);
    height = readDimension(27);
  } else if (length >= 5 && isTag(view, 12, "VP8L") && view.getUint8(20) === 0x2f) {
    const size = view.getUint32(21, true);
    width = (size & 0x3fff) + 1;
    height = ((size >>> 14) & 0x3fff) + 1;
  } else if (length >= 10 && isTag(view, 12, "VP8 ") && view.getUint16(23) === 0x9d01 && view.getUint8(25) === 0x2a) {
    width = view.getUint16(26, true) & 0x3fff;
    height = view.getUint16(28, true) & 0x3fff;
  }
  if (width && height) return { format: "webp", width, height, normalize: true };
}

export function readImageHeader(bytes: ArrayBuffer): ImageHeader {
  const view = new DataView(bytes);
  let header: ImageHeader | undefined;
  if (bytes.byteLength >= 2 && view.getUint16(0) === 0xffd8) {
    header = readJpeg(view);
  } else if (bytes.byteLength >= 8 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    header = readPng(view);
  } else if (bytes.byteLength >= 20 && isTag(view, 0, "RIFF") && isTag(view, 8, "WEBP")) {
    header = readWebp(view);
  } else {
    throw new Error("Choose a JPG, PNG or WebP image.");
  }

  if (!header?.width || !header.height) throw new Error("The image is incomplete or corrupted.");
  return header;
}

export async function withDecodedImage<T>(
  file: File,
  format: ImageHeader["format"],
  processImage: (image: HTMLImageElement) => Promise<T>,
) {
  const mime = `image/${format}`;
  const url = URL.createObjectURL(file.type === mime ? file : file.slice(0, file.size, mime));
  const image = new Image();
  try {
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("The browser could not decode this image.");
    });
    return await processImage(image);
  } finally {
    image.removeAttribute("src");
    URL.revokeObjectURL(url);
  }
}

export function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob?.type === type) resolve(blob);
      else reject(new Error("The browser could not encode this image."));
    }, type, quality);
  });
}

