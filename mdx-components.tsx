import type { MDXComponents } from "mdx/types";
import Image, { type ImageProps } from "next/image";
import type React from "react";

type MdxImgProps = React.ImgHTMLAttributes<HTMLImageElement>;

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    img: (props: MdxImgProps) => {
      const { src, alt, className, ...rest } = props;

      // If MDX somehow renders an <img> without src, fall back to a normal img
      if (!src) {
        return (
          <img
            {...props}
            alt={alt}
            className={`my-4 rounded-md ${className ?? ""}`.trim()}
          />
        );
      }

      return (
        <Image
          src={src} // now guaranteed non-undefined
          alt={alt ?? "Blog image"}
          className={`my-4 rounded-md ${className ?? ""}`.trim()}
          // cast the remaining props to what <Image> understands
          {...(rest as Omit<ImageProps, "src" | "alt" | "className">)}
        />
      );
    },
    ...components,
  };
}
