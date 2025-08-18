import type { MDXComponents } from "mdx/types";
import Image from "next/image";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    img: (props) => (
      <Image
        {...props}
        className={`my-4 rounded-md ${props.className || ""}`.trim()}
        alt="Blog Image"
      />
    ),
    ...components,
  }
}