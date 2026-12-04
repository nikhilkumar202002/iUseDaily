import Image from "next/image";
import lightLogo from "@/public/main-logo.png";
import darkLogo from "@/public/main-logo-dark.png";

export function BrandLogo({ className, sizes, alt = "" }: { className: string; sizes: string; alt?: string }) {
  return (
    <>
      <Image src={lightLogo} alt={alt} sizes={sizes} className={`block h-auto dark:hidden ${className}`} />
      <Image src={darkLogo} alt={alt} sizes={sizes} className={`hidden h-auto dark:block ${className}`} />
    </>
  );
}
