"use client"
import React from 'react';
import { LoadingIndicator } from '@/components/ui';

const TopicPanel = ({ topics, loading, onSelect }) => (
  <div className="w-56 p-3">
    <div className="mb-3">
      <h3 className="text-white font-bold text-sm mb-1">Select Topic</h3>
      <p className="text-white/60 text-xs">Choose a topic to track</p>
    </div>
    <div className="no-scrollbar space-y-1 max-h-[200px]">
      {loading ? (
        <div className="px-3 py-2 text-center">
          <LoadingIndicator text="Loading topics" />
        </div>
      ) : topics.length === 0 ? (
        <div className="px-3 py-2 text-white/60 text-center text-sm">No topics found</div>
      ) : (
        topics.map((topic) => (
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

export default TopicPanel;