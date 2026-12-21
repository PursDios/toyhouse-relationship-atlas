import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  GitFork,
  House,
  LayoutGrid,
  Search,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { CharacterName } from './Icons';
import { UNIVERSES, getInitials } from '../data/constants';
import type { CharacterNode, LayoutMode } from '../types/graph';

interface TopBarProps {
  characters: CharacterNode[];
  sources: { label: string; url: string }[];
  layoutMode: LayoutMode;
  showExternal: boolean;
  showSolo: boolean;
  showLabels: boolean;
  onChangeLayout: (mode: LayoutMode) => void;
  onToggleExternal: () => void;
  onToggleSolo: () => void;
  onToggleLabels: () => void;
  onJumpToCharacter: (id: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export const TopBar: React.FC<TopBarProps> = ({
  characters,
  sources,
  layoutMode,
  showExternal,
  showSolo,
  showLabels,
  onChangeLayout,
  onToggleExternal,
  onToggleSolo,
  onToggleLabels,
  onJumpToCharacter,
  searchInputRef,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return characters
      .filter((c) => {
        const hay = [
          c.name,
          c.fullName,
          c.nickname,
          c.group,
          c.role,
          c.owner,
          UNIVERSES[c.universe].label,
          ...c.tags,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 10);
  }, [characters, query]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-4">
      {/* Brand mark */}
      <div className="pointer-events-auto glass-panel flex items-center gap-3 rounded-2xl px-3.5 py-2 shadow-xl">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/30 via-fuchsia-500/20 to-emerald-400/25 ring-1 ring-white/15">
          <House className="h-4 w-4 text-rose-200" />
        </div>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-xs font-semibold tracking-wider text-white sm:text-sm">
              bamitzevil <span className="text-rose-300">×</span> SleepiiRosiie
            </span>
            <span className="hidden text-slate-500 xl:inline">•</span>
            <span className="hidden text-xs font-medium text-slate-300 xl:inline">
              Character Relationship Atlas
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 text-[10.5px] text-slate-400">
            {sources.map((src, i) => (
              <React.Fragment key={src.url}>
                {i > 0 && <span className="text-slate-600">/</span>}
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 transition hover:text-rose-300"
                >
                  {src.label}
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Live Search */}
      <div
        ref={wrapRef}
        className="pointer-events-auto relative order-3 w-full max-w-md sm:order-2 sm:w-64 md:w-72 lg:w-80"
      >
        <div className="glass-panel flex items-center gap-2 rounded-2xl px-3 py-2 shadow-xl transition focus-within:border-rose-400/50 focus-within:ring-1 focus-within:ring-rose-400/30">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search characters, creators, tags... (/)"
            className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              className="text-slate-400 transition hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {open && query.trim().length > 0 && (
          <div className="glass-panel-strong atlas-scroll absolute left-0 right-0 top-full mt-2 max-h-80 overflow-y-auto rounded-2xl p-1.5 shadow-2xl">
            {matches.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-slate-400">
                No characters match &ldquo;{query}&rdquo;
              </div>
            ) : (
              matches.map((c) => {
                const u = UNIVERSES[c.universe];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onJumpToCharacter(c.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/10"
                  >
                    {c.avatar ? (
                      <img
                        src={c.avatar}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1"
                        style={{ borderColor: u.color }}
                      />
                    ) : (
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[10px] font-bold text-white"
                        style={{
                          background: `${u.color}33`,
                          border: `1px solid ${u.color}66`,
                        }}
                      >
                        {getInitials(c.name)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-white">
                          <CharacterName name={c.name} iconClassName="h-3 w-3" />
                        </span>
                        {c.owner && (
                          <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[9px] font-medium text-slate-300">
                            {c.external ? 'External' : c.owner}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: u.color }}
                        />
                        <span className="truncate">
                          {u.shortLabel} · {c.group}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Mode & View Toggles */}
      <div className="pointer-events-auto order-2 flex items-center gap-1.5 sm:order-3">
        <div className="glass-panel flex items-center rounded-2xl p-1 shadow-xl">
          <button
            type="button"
            onClick={() => onChangeLayout('force')}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition ${
              layoutMode === 'force'
                ? 'bg-white/15 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Organic force-directed layout"
          >
            <GitFork className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Force</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeLayout('clustered')}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition ${
              layoutMode === 'clustered'
                ? 'bg-white/15 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Clean grouped constellation layout"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Clustered</span>
          </button>
        </div>

        <div className="glass-panel hidden items-center rounded-2xl p-1 shadow-xl md:flex">
          <button
            type="button"
            onClick={onToggleExternal}
            className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition ${
              showExternal
                ? 'bg-emerald-500/18 text-emerald-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Show or hide external & lore-mentioned characters"
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">External</span>
          </button>
          <button
            type="button"
            onClick={onToggleSolo}
            className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition ${
              showSolo
                ? 'bg-sky-500/18 text-sky-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Show or hide characters without connections"
          >
            {showSolo ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden xl:inline">Solo Cast</span>
          </button>
          <button
            type="button"
            onClick={onToggleLabels}
            className={`inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium transition ${
              showLabels
                ? 'bg-amber-500/18 text-amber-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Always show relationship labels on edges"
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Labels</span>
          </button>
        </div>
      </div>
    </header>
  );
};
