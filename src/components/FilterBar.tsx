import React from 'react';
import { ChevronDown, Eye, EyeOff, SlidersHorizontal, Tag, Users, X } from 'lucide-react';
import { RelationshipIcon } from './Icons';
import {
  LUMINA_DISTRICTS,
  RELATIONSHIP_ORDER,
  RELATIONSHIP_TYPES,
  UNIVERSES,
  UNIVERSE_ORDER,
  filterCharactersByOwner,
} from '../data/constants';
import type {
  CharacterNode,
  OwnerFilter,
  RelationshipEdge,
  RelationshipType,
  UniverseId,
} from '../types/graph';

interface FilterBarProps {
  allCharacters: CharacterNode[];
  allRelationships: RelationshipEdge[];
  ownerFilter: OwnerFilter;
  selectedUniverse: UniverseId | 'all';
  selectedDistrict: string;
  enabledRelTypes: Set<RelationshipType>;
  showExternal: boolean;
  showSolo: boolean;
  showLabels: boolean;
  focusCharacterName: string | null;
  onSelectOwner: (owner: OwnerFilter) => void;
  onSelectUniverse: (u: UniverseId | 'all') => void;
  onSelectDistrict: (d: string) => void;
  onToggleRelType: (t: RelationshipType) => void;
  onResetRelTypes: () => void;
  onToggleExternal: () => void;
  onToggleSolo: () => void;
  onToggleLabels: () => void;
  onExitFocus: () => void;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  allCharacters,
  allRelationships,
  ownerFilter,
  selectedUniverse,
  selectedDistrict,
  enabledRelTypes,
  showExternal,
  showSolo,
  showLabels,
  focusCharacterName,
  onSelectOwner,
  onSelectUniverse,
  onSelectDistrict,
  onToggleRelType,
  onResetRelTypes,
  onToggleExternal,
  onToggleSolo,
  onToggleLabels,
  onExitFocus,
}) => {
  const { ownerCounts, universeCounts } = React.useMemo(() => {
    const allList = filterCharactersByOwner(
      allCharacters,
      allRelationships,
      'all',
      showExternal
    );
    const bamList = filterCharactersByOwner(
      allCharacters,
      allRelationships,
      'bamitzevil',
      showExternal
    );
    const rosieList = filterCharactersByOwner(
      allCharacters,
      allRelationships,
      'SleepiiRosiie',
      showExternal
    );

    const oCounts = {
      all: allList.length,
      bamitzevil: bamList.length,
      SleepiiRosiie: rosieList.length,
    };

    const activeList =
      ownerFilter === 'bamitzevil'
        ? bamList
        : ownerFilter === 'SleepiiRosiie'
          ? rosieList
          : allList;

    const uCounts: Record<string, number> = { all: activeList.length };
    for (const u of UNIVERSE_ORDER) uCounts[u] = 0;
    for (const c of activeList) {
      uCounts[c.universe] = (uCounts[c.universe] ?? 0) + 1;
    }
    return { ownerCounts: oCounts, universeCounts: uCounts };
  }, [allCharacters, allRelationships, showExternal, ownerFilter]);

  const allRelActive = enabledRelTypes.size === RELATIONSHIP_ORDER.length;
  // Phones collapse the filter rows behind one button so the graph gets the screen.
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const filtersActive = ownerFilter !== 'all' || selectedUniverse !== 'all';

  return (
    <>
      {/* Top Creator + Universe + District Filter Pills */}
      <div className="pointer-events-none fixed inset-x-0 top-[116px] z-20 flex flex-col items-center gap-1.5 px-3 sm:top-[66px]">
        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          aria-expanded={filtersOpen}
          className="pointer-events-auto glass-panel inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-[11px] font-medium text-slate-200 shadow-lg sm:hidden"
        >
          <SlidersHorizontal className="h-3 w-3" />
          Filters
          {filtersActive && <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />}
          <ChevronDown className={`h-3 w-3 transition ${filtersOpen ? 'rotate-180' : ''}`} />
        </button>

        <div className={`${filtersOpen ? 'flex' : 'hidden'} max-w-full flex-col items-center gap-1.5 sm:flex`}>
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
          {/* Creator / Owner pills */}
          <div className="pointer-events-auto glass-panel flex items-center gap-0.5 rounded-2xl p-1 shadow-lg">
            {(
              [
                { id: 'all', label: 'All Creators', count: ownerCounts.all },
                { id: 'bamitzevil', label: 'bamitzevil', count: ownerCounts.bamitzevil },
                { id: 'SleepiiRosiie', label: 'SleepiiRosiie', count: ownerCounts.SleepiiRosiie },
              ] as const
            ).map((item) => {
              const active = ownerFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectOwner(item.id)}
                  className={`shrink-0 rounded-xl px-2.5 py-1 text-[10.5px] font-medium transition ${
                    active
                      ? 'bg-rose-500/22 text-rose-100 ring-1 ring-rose-400/40'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                >
                  {item.label}{' '}
                  <span className="ml-0.5 text-[9.5px] opacity-70">{item.count}</span>
                </button>
              );
            })}
          </div>

          {/* Universe filter pills */}
          <div className="pointer-events-auto glass-panel no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl p-1 shadow-lg">
            <button
              type="button"
              onClick={() => onSelectUniverse('all')}
              className={`shrink-0 rounded-xl px-2.5 py-1 text-[10.5px] font-medium transition ${
                selectedUniverse === 'all'
                  ? 'bg-white/15 text-white'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              All <span className="ml-0.5 text-[9.5px] opacity-70">{universeCounts.all}</span>
            </button>

            {UNIVERSE_ORDER.map((uId) => {
              const u = UNIVERSES[uId];
              const active = selectedUniverse === uId;
              const count = universeCounts[uId] ?? 0;
              if (count === 0 && !active) return null;
              return (
                <button
                  key={uId}
                  type="button"
                  onClick={() => onSelectUniverse(uId)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10.5px] font-medium transition ${
                    active
                      ? 'text-white shadow-sm'
                      : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: u.badgeBg,
                          boxShadow: `inset 0 0 0 1px ${u.badgeBorder}`,
                          color: u.badgeText,
                        }
                      : undefined
                  }
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: u.color }}
                  />
                  {u.shortLabel}
                  <span className="text-[9.5px] opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-district filter bar when Lumina (Shared) is selected */}
        {selectedUniverse === 'tales-of-lumina' && (
          <div className="pointer-events-auto glass-panel no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-xl px-1.5 py-1 shadow-md">
            <button
              type="button"
              onClick={() => onSelectDistrict('all')}
              className={`shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-medium transition ${
                selectedDistrict === 'all'
                  ? 'bg-pink-500/20 text-pink-200 ring-1 ring-pink-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Districts
            </button>
            {LUMINA_DISTRICTS.map((district) => {
              const active = selectedDistrict === district;
              return (
                <button
                  key={district}
                  type="button"
                  onClick={() => onSelectDistrict(district)}
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10.5px] font-medium transition ${
                    active
                      ? 'bg-pink-500/20 text-pink-200 ring-1 ring-pink-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {district}
                </button>
              );
            })}
          </div>
        )}

        </div>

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

        {/* Compact mobile-only toggles */}
        <div className={`pointer-events-auto ${filtersOpen ? 'flex' : 'hidden'} items-center gap-1 sm:flex md:hidden`}>
          <button
            type="button"
            onClick={onToggleExternal}
            className={`glass-panel inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-medium ${
              showExternal ? 'text-emerald-200' : 'text-slate-400'
            }`}
          >
            <Users className="h-3 w-3" />
            Ext
          </button>
          <button
            type="button"
            onClick={onToggleSolo}
            className={`glass-panel inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-medium ${
              showSolo ? 'text-sky-200' : 'text-slate-400'
            }`}
          >
            {showSolo ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            Solo
          </button>
          <button
            type="button"
            onClick={onToggleLabels}
            className={`glass-panel inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10.5px] font-medium ${
              showLabels ? 'text-amber-200' : 'text-slate-400'
            }`}
          >
            <Tag className="h-3 w-3" />
            Labels
          </button>
        </div>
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
