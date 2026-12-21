import { useEffect, useRef, useState } from 'react';
import { LockKeyhole, Maximize2, Moon, Search, SlidersHorizontal, X } from 'lucide-react';
import { PrivateIndex, UnlockForm } from './AfterDark';
import './after-dark.css';
import { CharacterName } from './Icons';
import {
  LUMINA_DISTRICTS, UNIVERSES, UNIVERSE_ORDER, filterCharactersByOwner, getInitials,
} from '../data/constants';
import type { CharacterNode, GraphDataset, LayoutMode, OwnerFilter, RelationshipEdge, UniverseId } from '../types/graph';

export interface MapFilters {
  owner: OwnerFilter;
  universe: UniverseId | 'all';
  district: string;
  external: boolean;
  solo: boolean;
  labels: boolean;
  layout: LayoutMode;
}

export const defaultFilters: MapFilters = {
  owner: 'all', universe: 'all', district: 'all', external: true,
  solo: true, labels: false, layout: 'clustered',
};

interface TopBarProps {
  publicAtlas: GraphDataset;
  unlocked: boolean;
  onChangeLayer: (graph: GraphDataset | null) => void;
  onInspect: (id: string) => void;
  characters: CharacterNode[];
  relationships: RelationshipEdge[];
  sources: { label: string; url: string }[];
  filters: MapFilters;
  onApply: (filters: MapFilters, resetRelationships?: boolean) => void;
  onFit: () => void;
  onJumpToCharacter: (id: string) => void;
}

function FilterForm({ filters, characters, relationships, onApply }:
  Pick<TopBarProps, 'filters' | 'characters' | 'relationships' | 'onApply'>) {
  const [draft, setDraft] = useState(filters);
  const matches = (owner: OwnerFilter) =>
    filterCharactersByOwner(characters, relationships, owner, draft.external);
  const cast = matches(draft.owner);
  return (
    <form className="grid gap-4 px-4 pb-4 text-[13px]" onSubmit={e => {
      e.preventDefault();
      onApply(draft);
    }}>
      <label className="filter-field">Universe
        <select value={draft.universe} onChange={e => setDraft({
          ...draft, universe: e.target.value as MapFilters['universe'], district: 'all',
        })}>
          <option value="all">All universes ({cast.length})</option>
          {UNIVERSE_ORDER.map(id => {
            const count = cast.filter(c => c.universe === id).length;
            return <option key={id} value={id} disabled={!count}>{UNIVERSES[id].label} ({count})</option>;
          })}
        </select>
      </label>
      {draft.universe === 'tales-of-lumina' && (
        <label className="filter-field">District
          <select value={draft.district} onChange={e => setDraft({ ...draft, district: e.target.value })}>
            <option value="all">All districts</option>
            {LUMINA_DISTRICTS.map(d => <option key={d}>{d}</option>)}
          </select>
        </label>
      )}
      <label className="filter-field">Creator
        <select value={draft.owner} onChange={e => {
          const owner = e.target.value as OwnerFilter;
          const valid = matches(owner).some(c => c.universe === draft.universe);
          setDraft({ ...draft, owner, universe: valid ? draft.universe : 'all', district: 'all' });
        }}>
          {(['all', 'bamitzevil', 'SleepiiRosiie'] as const).map(id =>
            <option key={id} value={id}>{id === 'all' ? 'Both creators' : id} ({matches(id).length})</option>
          )}
        </select>
      </label>
      <label className="filter-field">Layout
        <select value={draft.layout} onChange={e => setDraft({ ...draft, layout: e.target.value as LayoutMode })}>
          <option value="clustered">Clustered</option>
          <option value="force">Force</option>
        </select>
      </label>
      {([['solo', 'Unconnected characters'], ['external', 'Mentioned characters'], ['labels', 'Relationship labels']] as const)
        .map(([key, label]) => (
          <label key={key} className="flex cursor-pointer items-center gap-2.5">
            <input type="checkbox" className="size-4 accent-rose-300" checked={draft[key]}
              onChange={e => setDraft({ ...draft, [key]: e.target.checked })} />
            {label}
          </label>
        ))}
      <button className="nav-btn active">Apply filters</button>
      <button type="button" className="nav-btn" onClick={() => onApply(defaultFilters, true)}>Clear filters</button>
    </form>
  );
}

function CharacterSearch({ characters, onJumpToCharacter }:
  Pick<TopBarProps, 'characters' | 'onJumpToCharacter'>) {
  const [query, setQuery] = useState('');
  const matches = characters.filter(c =>
    [c.name, c.fullName, c.nickname, c.shortName, c.group, c.role, c.owner, UNIVERSES[c.universe].label, ...c.tags]
      .join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );
  return (
    <>
      <input autoFocus type="search" aria-label="Find a character" placeholder="Name, creator or district…"
        value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && matches.length) onJumpToCharacter(matches[0].id); }}
        className="mx-4 mb-2 rounded-lg border border-white/10 bg-[#090c16] p-2.5 text-sm" />
      <div className="atlas-scroll overflow-y-auto p-2">
        {!matches.length && <p className="p-3 text-sm text-slate-400">No matching characters</p>}
        {matches.map(c => (
          <button key={c.id} onClick={() => onJumpToCharacter(c.id)}
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left text-[13px] hover:bg-white/10">
            {c.avatar
              ? <img className="size-10 shrink-0 rounded-full object-cover" alt="" referrerPolicy="no-referrer" src={c.avatar} />
              : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10">{getInitials(c.name)}</span>}
            <span><CharacterName name={c.name} />
              <small className="block text-xs text-slate-400">{c.group} · {c.owner || 'Mentioned'}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export function TopBar({ sources, filters, characters, relationships, onApply, onFit, onJumpToCharacter,
  publicAtlas, unlocked, onChangeLayer, onInspect }: TopBarProps) {
  const [menu, setMenu] = useState<'find' | 'filters' | 'night' | null>(unlocked ? 'night' : null);
  const header = useRef<HTMLElement>(null);
  const lockLabel = unlocked ? 'After dark' : 'Unlock';
  const active = (Object.keys(filters) as (keyof MapFilters)[]).some(key => filters[key] !== defaultFilters[key]);

  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setMenu(null);
    }
    function shortcut(e: KeyboardEvent) {
      if (menu && e.key === 'Escape') {
        e.preventDefault();
        setMenu(null);
        header.current?.querySelector<HTMLButtonElement>(`[aria-controls="${menu}"]`)?.focus();
      } else if (e.key === '/' && !(e.target as HTMLElement)?.matches('input, textarea, select')) {
        e.preventDefault();
        setMenu('find');
      }
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', shortcut);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', shortcut);
    };
  }, [menu]);

  return (
    <header ref={header} className="atlas-nav">
      <div className="flex items-center gap-2">
        <svg className="w-8 sm:w-11" viewBox="0 0 48 48" fill="none" strokeWidth="2" aria-hidden="true">
          <path d="M24 39C15 32 4 26 4 15C4 4 17 3 24 13C31 3 44 4 44 15C44 26 33 32 24 39Z"
            fill={unlocked ? '#b60e28' : 'none'} stroke={unlocked ? '#e62c42' : '#f5a1bc'}/>
          {!unlocked && <>
            <path d="M10 24L24 13L38 24L24 39ZM24 13V39" stroke="#ebca98" strokeWidth="1.6"/>
            <g fill="#111622" stroke="#f5ce94"><circle cx="10" cy="24" r="3.5"/><circle cx="38" cy="24" r="3.5"/><circle cx="24" cy="39" r="3.5"/></g>
            <circle cx="24" cy="13" r="4" stroke="#111622" fill="#f9a3bf"/>
          </>}
        </svg>
        <div>
          <h1 className="text-lg leading-tight sm:text-[22px]" style={{fontFamily: 'Georgia, serif'}}>Relationship Atlas</h1>
          <div className="text-[10px] tracking-wide text-slate-300 sm:text-[11px]">
            {sources.map((source, i) => <span key={source.url}>
              {i > 0 && <span className="mx-1.5 text-rose-300">×</span>}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className="hover:underline">{source.label}</a>
            </span>)}
          </div>
        </div>
      </div>
      <button className="nav-btn find" aria-label="Find a character" aria-controls="find" aria-expanded={menu === 'find'}
        onClick={() => setMenu(menu === 'find' ? null : 'find')}>
        <Search /><span>Find a character…</span><kbd>/</kbd>
      </button>
      <button className="nav-btn" aria-label="Fit all" title="Fit all" onClick={() => { setMenu(null); onFit(); }}>
        <Maximize2 /><span>Fit all</span>
      </button>
      <button className={`nav-btn ${active ? 'active' : ''}`} aria-label="Filters" title="Filters"
        aria-controls="filters" aria-expanded={menu === 'filters'}
        onClick={() => setMenu(menu === 'filters' ? null : 'filters')}>
        <SlidersHorizontal /><span>Filters</span>
      </button>
      <button className={unlocked ? 'nav-btn night-toggle' : 'nav-btn lock-toggle'} aria-label={lockLabel} title={lockLabel}
        aria-controls="night" aria-expanded={menu === 'night'}
        onClick={() => setMenu(menu === 'night' ? null : 'night')}>
        {unlocked ? <><Moon /><span>After dark</span></> : <LockKeyhole />}
      </button>
      {menu && (
        <section className={`nav-drop atlas-scroll ${menu}`} id={menu}>
          <div className="flex items-center justify-between py-2 pr-2 pl-4 text-[11px] tracking-widest text-slate-300 uppercase">
            {menu === 'find' ? 'Find a character' : menu === 'filters' ? 'Map filters'
              : unlocked ? 'After dark' : <label htmlFor="passphrase">Password</label>}
            <button className="rounded-lg p-2 hover:bg-white/10" aria-label="Close menu" onClick={() => setMenu(null)}><X size={16} /></button>
          </div>
          {menu === 'night' ? (unlocked
            ? <PrivateIndex characters={characters} relationships={relationships}
                onInspect={id => { setMenu(null); onInspect(id); }}
                onJump={id => { setMenu(null); onJumpToCharacter(id); }}
                onLock={() => onChangeLayer(null)} />
            : <UnlockForm graph={publicAtlas} onUnlock={onChangeLayer} />)
          : menu === 'find'
            ? <CharacterSearch characters={characters} onJumpToCharacter={id => { onJumpToCharacter(id); setMenu(null); }} />
            : <FilterForm filters={filters} characters={characters} relationships={relationships}
                onApply={(next, reset) => { onApply(next, reset); setMenu(null); }} />}
        </section>
      )}
    </header>
  );
}
