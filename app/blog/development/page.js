"use client";
import { useState } from "react";
import { Checkbox, FormControlLabel, Select, MenuItem } from "@mui/material";
import { posts } from "./posts";

export default function Blog() {
  const [sortOrder, setSortOrder] = useState("desc");
  const [majorOnly, setMajorOnly] = useState(false);

  const filtered = posts
    .filter((p) => !majorOnly || p.major_update)
    .sort((a, b) =>
      sortOrder === "asc"
        ? new Date(a.date) - new Date(b.date)
        : new Date(b.date) - new Date(a.date)
    );

  return (
    <div className="min-h-screen text-white justify-center flex flex-col items-center px-4 py-8">
      <h1 className="text-3xl font-bold text-pink mb-4">Development Blog</h1>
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
        >
          <MenuItem value="desc">Newest First</MenuItem>
          <MenuItem value="asc">Oldest First</MenuItem>
        </Select>
        <FormControlLabel
          control={
            <Checkbox
              checked={majorOnly}
              onChange={(e) => setMajorOnly(e.target.checked)}
              sx={{ color: '#CEABB1', '&.Mui-checked': { color: '#CEABB1' } }}
            />
          }
          label="Major updates"
          sx={{ color: '#CEABB1' }}
        />
      </div>
      <div className="space-y-8 xl:max-w-[60vw]">
        {filtered.map((post) => {
          const anchor = post.slug ?? `post-${post.id}`;
          return (
            <div key={post.id} id={anchor} className="border border-theme p-4 rounded-md bg-black">
              <div className="text-sm text-gray-400">{post.date}</div>
              <h2 className="text-xl font-semibold text-pink mt-1">{post.title}</h2>
              <div className="">
                <post.Component />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
