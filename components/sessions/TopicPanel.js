"use client"
import React, { useState, useMemo } from 'react';
import { LoadingIndicator } from '@/components/ui';

const TopicPanel = ({ topics, loading, onSelect }) => {
  // Default to most recent studied (descending)
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState('desc');

  const sortedTopics = useMemo(() => {
    const sorted = [...topics];
    sorted.sort((a, b) => {
      let aValue;
      let bValue;
      switch (sortBy) {
        case 'updated_at':
          aValue = new Date(a.updated_at || a.created_at || 0);
          bValue = new Date(b.updated_at || b.created_at || 0);
          break;
        case 'total_study_time':
          aValue = a.total_study_time || 0;
          bValue = b.total_study_time || 0;
          break;
        case 'name':
        default:
          aValue = a.name || '';
          bValue = b.name || '';
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [topics, sortBy, sortOrder]);

  return (
    <div className="w-56 p-3">
      <div className="mb-3">
        <h3 className="text-white font-bold text-sm mb-1">Select Topic</h3>
        <p className="text-white/60 text-xs">Choose a topic to track</p>
      </div>

      <div className="mb-3">
        <label className="block text-white/60 text-xs mb-1">Sort by</label>
        <div className="flex gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-black text-white text-xs border border-white/20 rounded px-2 py-1 flex-1"
          >
            <option value="updated_at">Most Recent Studied</option>
            <option value="total_study_time">Most Studied</option>
            <option value="name">Alphabetical</option>
          </select>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="bg-black text-white text-xs border border-white/20 rounded px-2 py-1"
          >
            <option value="asc">Asc</option>
            <option value="desc">Desc</option>
          </select>
        </div>
      </div>

      <div className="no-scrollbar space-y-1 max-h-[200px]">
        {loading ? (
          <div className="px-3 py-2 text-center">
            <LoadingIndicator text="Loading topics" />
          </div>
        ) : sortedTopics.length === 0 ? (
          <div className="px-3 py-2 text-white/60 text-center text-sm">No topics found</div>
        ) : (
          sortedTopics.map((topic) => (
            <button
              key={topic.id}
              onClick={() => onSelect(topic)}
              className="w-full px-3 py-2 text-left text-white hover:bg-white/5 rounded-lg transition-all duration-200 ease-in-out hover:scale-[1.02] cursor-pointer"
            >
              <div className="font-medium text-sm">{topic.name}</div>
              <div className="text-xs text-white/60">{topic.field}</div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

export default TopicPanel;
