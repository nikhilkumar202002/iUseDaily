import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/image/background-remover";
export const metadata = catalogMetadata(path);

export default function ToolLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolStructuredData path={path} />
      {children}
      <section aria-labelledby="background-remover-guide" className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <h2 id="background-remover-guide" className="mb-4 text-xl font-semibold">Using transparent images</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold">What a transparent PNG stores</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              A PNG can store an alpha value at every pixel, from fully transparent to fully opaque. That lets edge pixels blend into the next background. JPEG stores color without alpha. The checkerboard in the preview shows where the PNG is transparent.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Product, profile and marketing assets</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              E-commerce sellers and small businesses can prepare product listings with consistent backgrounds. Photographers, digital marketers and social media creators can use cutouts in profile photos, posters, campaigns and digital ads.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Websites, design and class projects</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Graphic designers, UI and UX designers and developers can place a subject over a page or interface. Students and teachers can layer a cutout over slides or use it in a college project without a colored rectangle around it.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Check fine details before exporting</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Busy scenes, shadows, similar colors, hair, fur and clear objects can confuse the model. Zoom in on edges and compare with the original. Use a smaller image if the browser cannot finish within available memory.
            </p>
          </div>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          Foreground segmentation uses IS-Net (DIS) by Qin et al. under Apache 2.0. Browser inference uses ONNX Runtime Web.
          {" "}<a className="font-medium underline underline-offset-4" href="/background-remover/THIRD-PARTY.txt">Model attribution and runtime licenses</a>
        </p>
      </section>
      <ToolEditorial path={path} />
    </>
  );
}
