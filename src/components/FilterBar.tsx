import React from 'react';
import { Moon, X } from 'lucide-react';
import { LINE_STYLE, LEGEND_ORDER } from './Icons';
import { RELATIONSHIP_TYPES } from '../data/constants';
import type { RelationshipFilter } from '../types/graph';

interface FilterBarProps {
  unlocked: boolean;
  enabledRelTypes: Set<RelationshipFilter>;
  focusCharacterName: string | null;
  onToggleRelType: (t: RelationshipFilter) => void;
  onResetRelTypes: () => void;
  onExitFocus: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  unlocked,
  enabledRelTypes,
  focusCharacterName,
  onToggleRelType,
  onResetRelTypes,
  onExitFocus,
}) => {
  const allRelActive = enabledRelTypes.size === LEGEND_ORDER.length + (unlocked ? 1 : 0);
  return (
    <>
      <div className="pointer-events-none fixed top-20 left-3 z-20">
        {/* Active 1-Hop Focus Banner */}
        {focusCharacterName && (
          <div data-focus-banner className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3.5 py-1 text-[11px] font-medium text-amber-100 ring-1 ring-amber-400/40 backdrop-blur-md shadow-lg">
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

      <footer className="relationship-footer" aria-label="Relationship filters">
        <div className="relationship-key">
          {LEGEND_ORDER.map(type => {
            const { color, label, legendPath } = LINE_STYLE[type];
            const active = enabledRelTypes.has(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => onToggleRelType(type)}
                aria-pressed={active}
                title={`${RELATIONSHIP_TYPES[type].description} (click to ${active ? 'hide' : 'show'})`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color}
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={legendPath} />
                </svg>
                {label}
              </button>
            );
          })}
          {unlocked && (
            <button type="button" className="private-filter"
              aria-pressed={enabledRelTypes.has('private')}
              title="Show or hide private relationships on the map"
              onClick={() => onToggleRelType('private')}>
              <Moon size={16} aria-hidden="true" /> Private
            </button>
          )}
        </div>
        {!allRelActive && (
          <button type="button" className="restore-relationships" onClick={onResetRelTypes}>
            Show all
          </button>
        )}
      </footer>
    </>
  );
};
