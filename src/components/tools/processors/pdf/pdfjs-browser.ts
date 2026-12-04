export async function loadBrowserPdf(file: File, action: string) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc ||= "/pdf.worker.min.mjs";
  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer(), useSystemFonts: true });

  try {
    return { document: await loadingTask.promise, loadingTask };
  } catch (error) {
    await loadingTask.destroy().catch(() => {});
    if (error instanceof pdfjs.PasswordException) {
      throw new Error(`"${file.name}" is password-protected. Please decrypt it before ${action}.`);
    }
    if (error instanceof pdfjs.InvalidPDFException) {
      throw new Error(`"${file.name}" is corrupted or unreadable.`);
    }
    throw new Error("The PDF could not be opened. Try again or refresh the page.", { cause: error });
  }
}
