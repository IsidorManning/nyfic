// components/ai/MarkdownRenderer.tsx

"use client"; // This file runs in the browser – required for DOMPurify and React hooks

import { useState, useEffect } from "react";
import { unified } from "unified";
import remarkParse from "remark-parse";
import html from "remark-html";
import DOMPurify from "dompurify";

/**
 * MarkdownRenderer
 *
 * This component takes a raw Markdown string (`source`) as input,
 * converts it into sanitized HTML, and renders it safely using `dangerouslySetInnerHTML`.
 *
 * Security:
 * - `DOMPurify` is used to sanitize the generated HTML and strip out all potentially
 *   malicious content (e.g., <script>, onerror attributes, etc.).
 * - This makes it safe to use `dangerouslySetInnerHTML`, as the content is cleaned before rendering.
 *
 * Libraries used:
 * - `unified`, `remark-parse`, and `remark-html` handle Markdown parsing and transformation.
 * - `DOMPurify` sanitizes the final HTML string for XSS protection.
 */

export default function MarkdownRenderer({ source }) {
  const [content, setContent] = useState("");

  useEffect(() => {
    // Build the processing pipeline:
    // Markdown → AST → HTML → Sanitized HTML string
    unified()
      .use(remarkParse)  // Step 1: Parse raw Markdown into Markdown AST (mdast)
      .use(html)         // Step 2: Convert mdast into raw HTML
      .process(source)   // Step 3: Run the pipeline on the input
      .then((file) => {
        // Step 4: Sanitize the generated HTML to prevent XSS attacks
        const sanitized = DOMPurify.sanitize(String(file));
        setContent(sanitized); // Step 5: Store sanitized HTML in state
      })
      .catch((err) => {
        console.error("Markdown processing error:", err);
        setContent("<p>Error rendering content.</p>");
      });
  }, [source]);

  return (
    // Safely render the sanitized HTML
    // ⚠️ Normally this is dangerous, but in this case the content is cleaned by DOMPurify
    <div dangerouslySetInnerHTML={{ __html: content }} />
  );
}
