import { encodeCanvas, readImageHeader, withDecodedImage } from "../raster-input";
import { backgroundImageLimits, previewEdge } from "./settings";

export type BackgroundInput = {
  file: File;
  source: Blob;
  thumbnail: Blob;
  width: number;
  height: number;
};

function checkDimensions(width: number, height: number) {
  if (width * height > backgroundImageLimits.pixels || Math.max(width, height) > backgroundImageLimits.edge) {
    throw new Error(`Use an image up to ${backgroundImageLimits.pixels / 1e6} megapixels and ${backgroundImageLimits.edge.toLocaleString("en-US")} pixels per side.`);
  }
}

export async function prepareBackgroundImage(file: File): Promise<BackgroundInput> {
  if (!file.size) throw new Error("The file is empty.");
  if (file.size > backgroundImageLimits.fileMB * 1024 * 1024) {
    throw new Error(`Use an image up to ${backgroundImageLimits.fileMB} MB.`);
  }

  const header = readImageHeader(await file.arrayBuffer());
  checkDimensions(header.width, header.height);
  return withDecodedImage(file, header.format, async (image) => {
    const { naturalWidth: width, naturalHeight: height } = image;
    checkDimensions(width, height);
    const scale = Math.min(1, previewEdge / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    try {
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not create a preview. Try a smaller image.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return {
        file,
        source: file.slice(0, file.size, `image/${header.format}`),
        thumbnail: await encodeCanvas(canvas, "image/png"),
        width,
        height,
      };
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}
