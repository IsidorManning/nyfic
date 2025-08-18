"use client";
import { useState } from "react";
import { Select, MenuItem } from "@mui/material";
import { posts } from "./posts";

export default function NyficBlog() {
  const [sortOrder, setSortOrder] = useState("desc");
  const [tag, setTag] = useState("all");

  const tags = Array.from(new Set(posts.flatMap((p) => p.tags || [])));

  const filtered = posts
    .filter((p) => tag === "all" || (p.tags && p.tags.includes(tag)))
    .sort((a, b) =>
      sortOrder === "asc"
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date)
    );

  return (
    <div className="min-h-screen text-white flex flex-col items-center px-4 py-8">
      <h1 className="text-3xl font-bold text-pink mb-4">Nyfic Blog</h1>
      <p className="text-gray-300 max-w-2xl text-center mb-6">
        A space for sharing our study journey, tips, how to use Nyfic, and content that resonates with learners.
      </p>
      <div className="flex items-center gap-4 mb-6">
        <Select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          size="small"
          sx={{
            color: '#F8F8F8',
            '.MuiOutlinedInput-notchedOutline': { borderColor: '#F8F8F8' },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#F8F8F8' }
          }}
          MenuProps={{ disableScrollLock: true }}
        >
          <MenuItem value="desc">Newest First</MenuItem>
          <MenuItem value="asc">Oldest First</MenuItem>
        </Select>
        <Select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          size="small"
          sx={{
            color: '#F8F8F8',
            '.MuiOutlinedInput-notchedOutline': { borderColor: '#F8F8F8' },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#F8F8F8' }
          }}
          MenuProps={{ disableScrollLock: true }}
        >
          <MenuItem value="all">All Tags</MenuItem>
          {tags.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </Select>
      </div>
      <div className="space-y-8 xl:max-w-[60vw]">
        {filtered.map((post) => (
          <div key={post.id} className="border border-theme p-4 rounded-md bg-black">
            <div className="text-sm text-gray-400">{post.date}</div>
            <h2 className="text-xl font-semibold text-pink mt-1">{post.title}</h2>
            {post.tags && (
              <div className="text-xs text-gray-400 mb-2">
                {post.tags.join(', ')}
              </div>
            )}
            <div className="">
              <post.Component />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}