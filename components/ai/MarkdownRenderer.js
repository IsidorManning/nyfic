// components/ai/MarkdownRenderer.tsx

"use client";
import { useState, useEffect } from "react";
import { unified } from "unified";
import remarkParse from "remark-parse";
import html from "remark-html";

export default function MarkdownRenderer({ source }) {
  const [content, setContent] = useState("");

  useEffect(() => {
    unified()
      .use(remarkParse)    // parse markdown → mdast
      .use(html)           // mdast → HTML string
      .process(source)
      .then((file) => {
        setContent(String(file));  // file.toString() is your HTML
      })
      .catch((err) => {
        console.error("Markdown processing error:", err);
        setContent("<p>Error rendering content.</p>");
      });
  }, [source]);

  return (
    <div dangerouslySetInnerHTML={{ __html: content }} />
  );
}
