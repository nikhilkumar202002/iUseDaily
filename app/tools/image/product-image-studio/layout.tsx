import { ToolEditorial } from "@/app/components/tool-detail/tool-editorial";
import { catalogMetadata, ToolStructuredData } from "@/app/lib/seo";

const path = "/tools/image/product-image-studio";
export const metadata = catalogMetadata(path);

const examples = [
  ["Clothing stores", "Fit front, back and fabric detail shots to a square canvas. Keep the same padding for every colour."],
  ["Jewellery shops", "Use a larger canvas for rings and chains. Inspect fine edges before replacing a background."],
  ["Electronics retailers", "Use SKU-based names and add angle names in the CSV when the same item needs front, side or port views."],
  ["Cosmetics brands", "Align bottles to the bottom with the same padding and keep label details legible at the exported size."],
  ["Furniture businesses", "Fit the whole product in the frame so chair legs and tables are visible. Check translucent surfaces after AI removal."],
  ["Supermarkets", "Create matching thumbnails for packages. Use WebP where the storefront supports it and compare measured sizes."],
  ["Handmade product sellers", "Keep original listing photos alongside the edited versions and use consistent shots across variants."],
  ["Marketing agencies", "Save a branded preset, attach the logo for the current batch and process one photo to check the watermark placement."],
];

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ToolStructuredData path={path} />
      {children}
      <section aria-labelledby="studio-guide" className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 lg:px-8">
        <h2 id="studio-guide" className="mb-4 text-xl font-semibold">Prepare product photos for a consistent catalogue</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><h3 className="font-semibold">Canvas, background and padding</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Matching canvas sizes help product cards line up. Add padding around the visible subject and use Fit when important details must stay in view. White provides a consistent backdrop. Transparent PNG or WebP lets the photo blend into a different design. Without a mask or existing alpha, the original photo background remains visible.</p></div>
          <div><h3 className="font-semibold">Choose a format and check the file size</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Use JPG for opaque photos, PNG when you need lossless alpha, or WebP when your destination accepts it. Set a JPG or WebP size target and compare the bytes and quality after encoding. Detailed PNGs can be larger than the source.</p></div>
          <div><h3 className="font-semibold">Consistent filenames and branding</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Map each source filename to an SKU or a final name. Use suffixes for angle or colour. For branded material, check that your watermark stays clear and leaves labels readable. Some seller platforms limit or prohibit added text and logos.</p></div>
          <div><h3 className="font-semibold">Marketplace guidance and AI limitations</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Review the published listing rules for your category and region before uploading. A preset supplies a starting size, and the finished photograph still needs review. Local AI can miss details around glass, chains, fur and reflections.</p></div>
        </div>
        <h3 className="mb-3 mt-6 font-semibold">Examples by business</h3>
        <dl className="grid gap-4 sm:grid-cols-2">
          {examples.map(([name, description]) => <div key={name}><dt className="text-sm font-semibold">{name}</dt><dd className="mt-1 text-sm text-muted-foreground">{description}</dd></div>)}
        </dl>
      </section>
      <ToolEditorial path={path} />
    </>
  );
}
