"use client";
import React from 'react';

const formatSeconds = (sec = 0) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

const SessionHistoryTable = ({ sessions, loading }) => {
    if (loading) {
        return <div className="text-white">Loading history...</div>;
    }

    if (!sessions || sessions.length === 0) {
        return <div className="text-white">No sessions found.</div>;
    }

    return (
        <div className="overflow-x-auto border border-theme rounded-md">
            <table className="min-w-full text-white">
                <thead className="bg-black-2">
                    <tr>
                        <th className="p-2 text-left border-b border-theme">Date</th>
                        <th className="p-2 text-left border-b border-theme">Duration</th>
                        <th className="p-2 text-left border-b border-theme">Topic</th>
                        <th className="p-2 text-left border-b border-theme">Break</th>
                        <th className="p-2 text-left border-b border-theme">Pomodoro</th>
                    </tr>
                </thead>
                <tbody>
                    {sessions.map((s) => (
                        <tr key={s.id} className="border-b border-theme hover:bg-black-2">
                            <td className="p-2">{new Date(s.start_time).toLocaleString()}</td>
                            <td className="p-2">{formatSeconds(s.total_seconds)}</td>
                            <td className="p-2">{s.topic_name || 'None'}</td>
                            <td className="p-2">{formatSeconds(s.break_time)}</td>
                            <td className="p-2">{s.pomodoro ? 'Yes' : 'No'}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default SessionHistoryTable;