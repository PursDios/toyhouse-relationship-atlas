import React from 'react';
import { X } from 'lucide-react';
import { RelationshipIcon } from './Icons';
import { RELATIONSHIP_ORDER, RELATIONSHIP_TYPES } from '../data/constants';
import type { RelationshipType } from '../types/graph';

interface FilterBarProps {
  enabledRelTypes: Set<RelationshipType>;
  focusCharacterName: string | null;
  onToggleRelType: (t: RelationshipType) => void;
  onResetRelTypes: () => void;
  onExitFocus: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  enabledRelTypes,
  focusCharacterName,
  onToggleRelType,
  onResetRelTypes,
  onExitFocus,
}) => {
  const allRelActive = enabledRelTypes.size === RELATIONSHIP_ORDER.length;
  return (
    <>
      <div className="pointer-events-none fixed top-20 left-3 z-20">
        {/* Active 1-Hop Focus Banner */}
        {focusCharacterName && (
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3.5 py-1 text-[11px] font-medium text-amber-100 ring-1 ring-amber-400/40 backdrop-blur-md shadow-lg">
            <span>
              Focus: <strong className="text-white">{focusCharacterName}</strong> (1-hop circle)
            </span>
            <button
              type="button"
              onClick={onExitFocus}
              className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-100 transition hover:bg-amber-400/35"
            >
              <X className="h-3 w-3" />
              Exit
            </button>
          </div>
        )}

      </div>

      {/* Bottom Relationship Legend & Filter Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex justify-center px-3">
        <div className="pointer-events-auto glass-panel no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl px-2 py-1.5 shadow-xl">
          <span className="shrink-0 pl-1 pr-0.5 text-[9.5px] font-semibold uppercase tracking-widest text-slate-500">
            Show
          </span>
          {RELATIONSHIP_ORDER.map((type) => {
            const meta = RELATIONSHIP_TYPES[type];
            const active = enabledRelTypes.has(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => onToggleRelType(type)}
                aria-pressed={active}
                title={`${meta.description} (click to ${active ? 'hide' : 'show'})`}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10.5px] font-medium transition ${
                  active
                    ? 'bg-white/5 text-slate-100 hover:bg-white/10'
                    : 'text-slate-500 line-through opacity-50 hover:opacity-80'
                }`}
              >
                <RelationshipIcon
                  type={type}
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: meta.color }}
                />
                <span
                  className="inline-block w-3 shrink-0 border-t-2"
                  style={{
                    borderColor: meta.color,
                    borderTopStyle:
                      type === 'shared_group'
                        ? 'dotted'
                        : type === 'complicated' || type === 'antagonistic'
                          ? 'dashed'
                          : 'solid',
                  }}
                  aria-hidden="true"
                />
                {meta.label}
              </button>
            );
          })}
          {!allRelActive && (
            <button
              type="button"
              onClick={onResetRelTypes}
              className="ml-1 shrink-0 rounded-xl bg-white/10 px-2.5 py-1 text-[10.5px] font-semibold text-white transition hover:bg-white/20"
            >
              Show All
            </button>
          )}
        </div>
      </div>
    </>
  );
};
