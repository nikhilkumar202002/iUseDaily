export const imagePdfLimits = {
  maxFiles: 30,
  maxFileMB: 25,
  maxTotalMB: 60,
  maxImagePixels: 20_000_000,
  maxTotalPixels: 72_000_000,
  maxEdge: 12_000,
};

export const imagePdfAccept = ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

const mb = 1024 * 1024;

type ImageHeader = {
  format: "jpeg" | "png" | "webp";
  width: number;
  height: number;
  normalize: boolean;
};

export type InspectedImage = ImageHeader & {
  file: File;
  fingerprint: string;
  previewUrl: string;
};

function isTag(view: DataView, offset: number, tag: string) {
  return Array.from(tag).every((char, index) => view.getUint8(offset + index) === char.charCodeAt(0));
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
  let normalize = view.getUint8(24) > 8;
  let hasImageData = false;

  for (let offset = 33; offset + 12 <= view.byteLength;) {
    const length = view.getUint32(offset);
    const end = offset + length + 12;
    if (end > view.byteLength) break;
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
    width = (view.getUint32(23, true) & 0xffffff) + 1;
    height = (view.getUint32(26, true) & 0xffffff) + 1;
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

export function checkImageDimensions(width: number, height: number, remainingPixels: number) {
  const { maxImagePixels, maxEdge, maxTotalPixels } = imagePdfLimits;
  if (width * height > maxImagePixels || Math.max(width, height) > maxEdge) {
    throw new Error(`Images can be up to ${maxImagePixels / 1_000_000} MP and ${maxEdge.toLocaleString("en-US")} pixels per side.`);
  }
  if (width * height > remainingPixels) {
    throw new Error(`The collection can contain up to ${maxTotalPixels / 1_000_000} MP total.`);
  }
}

export async function withDecodedImage<T>(
  file: File,
  format: ImageHeader["format"],
  useImage: (image: HTMLImageElement) => Promise<T>,
) {
  const mime = `image/${format}`;
  const url = URL.createObjectURL(file.type === mime ? file : file.slice(0, file.size, mime));
  const image = new Image();
  try {
    image.src = url;
    await image.decode().catch(() => {
      throw new Error("The browser could not decode this image.");
    });
    return await useImage(image);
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

export async function inspectImageFile(
  file: File,
  selection: { remainingBytes: number; remainingPixels: number; fingerprints: ReadonlySet<string> },
): Promise<InspectedImage> {
  const { maxFileMB, maxTotalMB } = imagePdfLimits;
  if (!file.size) throw new Error("The file is empty.");
  if (file.size > maxFileMB * mb) throw new Error(`Each image can be up to ${maxFileMB} MB.`);

  const bytes = await file.arrayBuffer();
  const header = readImageHeader(bytes);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (selection.fingerprints.has(fingerprint)) throw new Error("This image has already been added.");
  if (file.size > selection.remainingBytes) throw new Error(`The collection can be up to ${maxTotalMB} MB total.`);
  checkImageDimensions(header.width, header.height, selection.remainingPixels);

  return withDecodedImage(file, header.format, async (image) => {
    const { naturalWidth: width, naturalHeight: height } = image;
    checkImageDimensions(width, height, selection.remainingPixels);
    const scale = Math.min(1, 320 / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    try {
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("The browser could not create an image preview.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const thumbnail = await encodeCanvas(canvas, "image/jpeg", 0.8);
      return {
        ...header,
        file,
        width,
        height,
        normalize: header.normalize || header.width !== width || header.height !== height,
        fingerprint,
        previewUrl: URL.createObjectURL(thumbnail),
      };
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}
