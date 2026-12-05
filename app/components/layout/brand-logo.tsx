import Image from "next/image";

export function BrandLogo({ className, sizes, alt = "" }: { className: string; sizes: string; alt?: string }) {
  return (
    <>
      <Image src="/main-logo.webp" width={1200} height={250} alt={alt} sizes={sizes} className={`block h-auto dark:hidden ${className}`} />
      <Image src="/main-logo-dark.webp" width={1200} height={246} alt={alt} sizes={sizes} className={`hidden h-auto dark:block ${className}`} />
    </>
  );
}
