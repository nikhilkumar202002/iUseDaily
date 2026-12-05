export async function createImageArchive(
  entries: Iterable<readonly [string, Blob]>,
  compression: "STORE" | "DEFLATE" = "STORE",
) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const [name, blob] of entries) zip.file(name, blob);
  return zip.generateAsync({ type: "blob", compression, compressionOptions: { level: 6 } });
}
