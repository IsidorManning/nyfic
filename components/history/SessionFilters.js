"use client";
import React from 'react';

const SessionFilters = ({ filters, onChange, topics = [] }) => {
    return (
        <div className="flex flex-wrap gap-4 mb-4">
            <div>
                <label className="block text-sm text-white mb-1">Start Date</label>
                <input
                    type="date"
                    className="bg-black-2 text-white border border-theme rounded px-2 py-1"
                    value={filters.startDate || ''}
                    onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
                />
            </div>
            <div>
                <label className="block text-sm text-white mb-1">End Date</label>
                <input
                    type="date"
                    className="bg-black-2 text-white border border-theme rounded px-2 py-1"
                    value={filters.endDate || ''}
                    onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
                />
            </div>
            <div>
                <label className="block text-sm text-white mb-1">Topic</label>
                <select
                    className="bg-black-2 text-white border border-theme rounded px-2 py-1"
                    value={filters.topicId || ''}
                    onChange={(e) => onChange({ ...filters, topicId: e.target.value })}
                >
                    <option value="">All</option>
                    {topics.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                </select>
            </div>
        </div>
    );
};

export default SessionFilters;