/* eslint-disable @next/next/no-img-element */
import { assetUrl } from "@/lib/config";

interface Props extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src"> {
  src: string | null | undefined;
  alt: string;
  priority?: boolean;
}

/** Plain <img> (static export) with base-path handling and lazy loading. */
export function Img({ src, alt, priority, ...rest }: Props) {
  if (!src) return <span aria-hidden className={rest.className} data-empty-image="" />;
  return <img src={assetUrl(src)} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} {...rest} />;
}
