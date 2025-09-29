"use client";
import React, { useMemo, useState } from "react";
import { CustomButton } from "@/components/ui";
import ConfirmDialog from "@/components/ConfirmDialog";
import { formatHumanDuration, formatHMS, formatSmartDate } from "@/lib/format";

export type SessionRow = {
  id: string;
  startedAt: string; // ISO
  endedAt: string | null; // ISO
  durationSec: number; // computed or from DB
  topic: string | null;
  breakSec: number;
  pausedSec: number;
  isPomodoro: boolean;
  notes: string | null;
};

type SortKey = 'date' | 'duration' | 'topic' | 'break';

type Props = {
  rows: SessionRow[];
  sort: { key: SortKey; dir: 'asc' | 'desc' };
  onSortChange: (next: { key: SortKey; dir: 'asc' | 'desc' }) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  hasNextPage: boolean;
  totalCount?: number;
};

export default function SessionHistoryTable({ rows, sort, onSortChange, onEdit, onDelete, page, pageSize, onPageChange, hasNextPage, totalCount }: Props) {
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string | null; title: string } | null>(null);

  const sorted = useMemo(() => rows, [rows]); // sorting preferably done server-side

  const headerCell = (label: string, sortable?: { key: SortKey }) => {
    const active = sortable && sort.key === sortable.key;
    const dir = active ? sort.dir : 'desc';
    return (
      <button
        type="button"
        onClick={() => sortable && onSortChange({ key: sortable.key, dir: dir === 'asc' ? 'desc' : 'asc' })}
        className={`text-left py-2 transition ${sortable ? 'hover:text-white hover:cursor-pointer' : ''}`}
        aria-label={sortable ? `Sort by ${label}` : undefined}
      >
        <span className="inline-flex items-center gap-1">
          <span>{label}</span>
          {active ? (
            <span className="text-lg leading-none opacity-80">{dir === 'asc' ? '▵' : '▿'}</span>
          ) : null}
        </span>
      </button>
    );
  };

  return (
    <div className="rounded-2xl border border-[#2a2a2a] bg-neutral-900/40 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="text-neutral-300">
          <tr>
            <th scope="col" className="text-left py-2 px-3">{headerCell('Date', { key: 'date' })}</th>
            <th scope="col" className="text-right py-2 px-3">{headerCell('Duration', { key: 'duration' })}</th>
            <th scope="col" className="text-left py-2 px-3">{headerCell('Topic', { key: 'topic' })}</th>
            <th scope="col" className="text-right py-2 px-3">{headerCell('Break / Paused', { key: 'break' })}</th>
            <th scope="col" className="text-center py-2 px-3">Pomodoro</th>
            <th scope="col" className="text-left py-2 px-3">Notes</th>
            <th scope="col" className="w-10 py-2 px-2"></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => {
            const start = new Date(r.startedAt);
            const dateLabel = formatSmartDate(start);
            const durationLabel = formatHumanDuration(r.durationSec);
            const breakLabel = formatHumanDuration(r.breakSec);
            const breakOnly = Math.max(0, r.breakSec - r.pausedSec);
            const breakTitle = r.isPomodoro
              ? `Break: ${formatHMS(breakOnly)} | Paused: ${formatHMS(r.pausedSec)}`
              : `Paused: ${formatHMS(r.pausedSec)}`;
            const notes = (r.notes && r.notes.trim()) || '';
            const notesDisplay = notes ? notes : '—';
            const truncated = notes && notes.length > 24 ? `${notes.slice(0, 24)}…` : notesDisplay;
            return (
              <tr key={r.id} className="h-12 hover:bg-neutral-800/40">
                <td className="text-left py-2 px-3" title={start.toISOString()}>{dateLabel}</td>
                <td className="text-right py-2 px-3" title={formatHMS(r.durationSec)}>{durationLabel}</td>
                <td className="text-left py-2 px-3">{r.topic || '—'}</td>
                <td className="text-right py-2 px-3" title={breakTitle}>{breakLabel}</td>
                <td className="text-center py-2 px-3" aria-label={r.isPomodoro ? 'Pomodoro' : 'Not Pomodoro'}>{r.isPomodoro ? '✓' : '—'}</td>
                <td className="text-left py-2 px-3" title={notes || undefined}>
                  <span className="inline-block max-w-[14ch] truncate align-bottom">{truncated}</span>
                </td>
                <td className="py-2 px-2">
                  <div className="relative">
                    <CustomButton
                      aria-haspopup="menu"
                      aria-expanded={menuOpenId === r.id}
                      aria-label="Row actions"
                      onClick={() => setMenuOpenId(menuOpenId === r.id ? null : r.id)}
                      sx={{ height: 28, minWidth: 0, px: 1 }}
                    >
                      ⋯
                    </CustomButton>
                    {menuOpenId === r.id && (
                      <div role="menu" className="absolute right-0 mt-1 min-w-[120px] rounded-md border border-[#2a2a2a] bg-black text-white text-sm shadow-lg z-10">
                        <button role="menuitem" className="block w-full text-left px-3 py-2 hover:bg-neutral-800" onClick={() => { setMenuOpenId(null); onEdit(r.id); }}>Edit</button>
                        <button role="menuitem" className="block w-full text-left px-3 py-2 hover:bg-neutral-800 text-red-300" onClick={() => {
                          setMenuOpenId(null);
                          const title = `${formatSmartDate(start)} (duration ${durationLabel})`;
                          setConfirmDelete({ id: r.id, title });
                        }}>Delete</button>
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="flex items-center justify-between p-3">
        <div className="text-xs text-neutral-400">{typeof totalCount === 'number' ? `${totalCount} results` : `Page ${page + 1}`}</div>
        <div className="flex items-center gap-2">
          {page > 0 && (
            <CustomButton onClick={() => onPageChange(Math.max(0, page - 1))} sx={{ height: 32 }}>Prev</CustomButton>
          )}
          {hasNextPage && (
            <CustomButton onClick={() => onPageChange(page + 1)} sx={{ height: 32 }}>Next</CustomButton>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete?.id)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => { if (confirmDelete?.id) onDelete(confirmDelete.id); setConfirmDelete(null); }}
        title="Delete session?"
        message={confirmDelete ? `This will permanently delete the session from ${confirmDelete.title}.` : ''}
        confirmText="Delete"
      />
    </div>
  );
}
