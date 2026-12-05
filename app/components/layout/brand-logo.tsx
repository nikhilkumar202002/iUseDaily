/* eslint @next/next/no-img-element: "off" -- These responsive variants are optimized before static export. */
import lightLogo from "./brand-light.webp";
import smallLightLogo from "./brand-light-small.webp";
import darkLogo from "./brand-dark.webp";
import smallDarkLogo from "./brand-dark-small.webp";

export function BrandLogo({ className, sizes, alt = "" }: { className: string; sizes: string; alt?: string }) {
  return (
    <>
      <img
        src={lightLogo.src}
        srcSet={`${smallLightLogo.src} ${smallLightLogo.width}w, ${lightLogo.src} ${lightLogo.width}w`}
        width={lightLogo.width}
        height={lightLogo.height}
        sizes={sizes}
        alt={alt}
        className={`block h-auto dark:hidden ${className}`}
        loading="lazy"
        decoding="async"
      />
      <img
        src={darkLogo.src}
        srcSet={`${smallDarkLogo.src} ${smallDarkLogo.width}w, ${darkLogo.src} ${darkLogo.width}w`}
        width={darkLogo.width}
        height={darkLogo.height}
        sizes={sizes}
        alt={alt}
        className={`hidden h-auto dark:block ${className}`}
        loading="lazy"
        decoding="async"
      />
    </>
  );
}
