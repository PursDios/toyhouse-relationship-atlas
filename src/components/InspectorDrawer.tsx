import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ExternalLink,
  Focus,
  Heart,
  Music,
  BookOpen, Cake, ContactRound, Drama, PawPrint, Ruler, Users, VenusAndMars,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { CharacterName, RelationshipIcon, stripHeartEmojis } from './Icons';
import { RELATIONSHIP_TYPES, UNIVERSES, getInitials } from '../data/constants';
import type { CharacterNode, RelationshipEdge } from '../types/graph';

interface InspectorDrawerProps {
  selectedCharacter: CharacterNode | null;
  selectedEdge: RelationshipEdge | null;
  allCharacters: CharacterNode[];
  allRelationships: RelationshipEdge[];
  focusCharacterId: string | null;
  onClose: () => void;
  onJumpToCharacter: (id: string) => void;
  onSelectEdge: (id: string) => void;
  onToggleFocus: (id: string) => void;
}

const AvatarCircle: React.FC<{
  char: CharacterNode;
  size?: 'sm' | 'md' | 'lg';
}> = ({ char, size = 'md' }) => {
  const [imgErr, setImgErr] = useState(false);
  const u = UNIVERSES[char.universe];
  const dims =
    size === 'lg'
      ? 'profile-avatar text-lg'
      : size === 'sm'
        ? 'h-8 w-8 text-[10px]'
        : 'h-11 w-11 text-xs';

  if (char.avatar && !imgErr) {
    return (
      <img
        src={char.avatar}
        alt={char.name}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`${dims} shrink-0 rounded-full object-cover ring-2`}
        style={{
          borderColor: u.color,
          boxShadow: `0 0 18px ${u.glow}`,
        }}
      />
    );
  }
  return (
    <div
      className={`${dims} flex shrink-0 items-center justify-center rounded-full font-display font-bold text-white ring-2`}
      style={{
        background: `${u.color}2e`,
        borderColor: u.color,
        boxShadow: `0 0 18px ${u.glow}`,
      }}
    >
      {getInitials(char.name)}
    </div>
  );
};

const HeartMeter: React.FC<{ hearts?: number; color: string }> = ({
  hearts,
  color,
}) => {
  if (!hearts) return null;
  return (
    <div className="flex items-center gap-0.5" title={`Bond strength: ${hearts}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Heart
          key={i}
          className="h-3 w-3"
          style={{
            color: i <= hearts ? color : 'rgba(148,163,184,0.28)',
            fill: i <= hearts ? color : 'transparent',
          }}
        />
      ))}
    </div>
  );
};

const dossierTabs = [
  ['Overview', ContactRound], ['Connections', Users], ['Lore', BookOpen],
] as const;
type DossierTab = typeof dossierTabs[number][0];

function CharacterDossier({ character: c, allCharacters, allRelationships, focusCharacterId,
  onJumpToCharacter, onToggleFocus, onSelectEdge }: Omit<InspectorDrawerProps,
    'selectedCharacter' | 'selectedEdge' | 'onClose'> & { character: CharacterNode }) {
  const [tab, setTab] = useState<DossierTab>('Overview');
  const connections = new Map<string, RelationshipEdge[]>();
  for (const edge of allRelationships) {
    if (edge.source !== c.id && edge.target !== c.id) continue;
    const id = edge.source === c.id ? edge.target : edge.source;
    const list = connections.get(id) ?? [];
    list.push(edge);
    connections.set(id, list);
  }
  const facts = [
    ['Age', c.age, Cake, '#f6a6bf'], ['Gender', c.gender, VenusAndMars, '#c5acff'],
    ['Species / race', c.race, PawPrint, '#8adbc9'], ['Height', c.height, Ruler, '#8abaff'],
    ['Role', c.role, Drama, '#efb4d6'], ['Theme song', c.theme?.title, Music, '#f6cc79'],
  ] as const;
  const aliases = [c.fullName !== c.name && c.fullName, c.nickname && `Also known as ${c.nickname}`].filter(Boolean);

  return (
    <>
      <div className="profile-intro">
        <AvatarCircle char={c} size="lg" />
        <h2><CharacterName name={c.name} iconClassName="size-4" /></h2>
        <p>{c.group} &middot; {c.external ? 'Mentioned' : c.owner}</p>
        {c.quote && <blockquote>&ldquo;{c.quote}&rdquo;</blockquote>}
      </div>
      <div className="flex gap-2 px-4 pt-3 pb-2">
        <button className="nav-btn flex-1" onClick={() => onToggleFocus(c.id)}>
          <Focus />{focusCharacterId === c.id ? 'Exit focus' : 'Focus circle'}
        </button>
        {c.url && (
          <a href={c.url} target="_blank" rel="noopener noreferrer" className="nav-btn active flex-1">
            Toyhou.se <ExternalLink />
          </a>
        )}
      </div>
      <div className="profile-tabs">
        {dossierTabs.map(([name, Icon]) => (
          <button key={name} aria-pressed={tab === name} onClick={e => {
            setTab(name);
            const panel = e.currentTarget.closest('.atlas-scroll');
            if (panel && panel.clientHeight < 520) {
              e.currentTarget.parentElement?.scrollIntoView({ block: 'start' });
            }
          }}>
            <Icon size={14} />{name}{name === 'Connections' && ` (${connections.size})`}
          </button>
        ))}
      </div>
      <div className="p-4 text-[13px] leading-relaxed text-slate-200">
        {tab === 'Overview' && (
          <>
            {!!c.traits?.length && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {c.traits.map(t => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] text-indigo-200 ring-1 ring-indigo-400/25">
                    <Sparkles size={12} />{t}
                  </span>
                ))}
              </div>
            )}
            <dl className="grid grid-cols-2 gap-2">
              {facts.map(([label, value, Icon, color]) => value && (
                <div key={label} className={`rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5 ${label === 'Role' || label === 'Theme song' ? 'col-span-2' : ''}`}>
                  <dt className="mb-1 flex items-center gap-1.5 text-[10px] tracking-wider text-slate-300 uppercase">
                    <Icon size={15} color={color} />{label}
                  </dt>
                  <dd>{label === 'Theme song' && c.theme?.url
                    ? <a href={c.theme.url} target="_blank" rel="noopener noreferrer" className="text-amber-200 hover:underline">{value} <ExternalLink className="inline size-3" /></a>
                    : value}</dd>
                </div>
              ))}
            </dl>
            {!!aliases.length && <p className="mt-3 text-xs text-slate-400">{aliases.join(' \u00b7 ')}</p>}
            {!facts.some(([, value]) => value) && !aliases.length && !c.traits?.length && (
              <p>{c.summary || `No further profile details for ${c.name}.`}</p>
            )}
          </>
        )}
        {tab === 'Connections' && (
          <div className="divide-y divide-white/10">
            {!connections.size && <p>No relationships mapped yet.</p>}
            {Array.from(connections, ([id, edges]) => {
              const other = allCharacters.find(person => person.id === id);
              if (!other) return null;
              return (
                <div key={id} className="flex items-start gap-3 py-3 first:pt-0">
                  <button onClick={() => onJumpToCharacter(id)} aria-label={`Go to ${other.name}`}>
                    <AvatarCircle char={other} size="sm" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <button className="font-semibold hover:text-rose-200" onClick={() => onJumpToCharacter(id)}>
                      <CharacterName name={other.name} />
                    </button>
                    {edges.map(edge => {
                      const meta = RELATIONSHIP_TYPES[edge.type];
                      const Direction = !edge.directed ? ArrowLeftRight : edge.source === c.id ? ArrowRight : ArrowLeft;
                      return (
                        <button key={edge.id} onClick={() => onSelectEdge(edge.id)}
                          className="flex w-full items-center gap-1.5 py-1 text-left text-xs text-slate-300 hover:text-white"
                          title={`Inspect ${meta.label} relationship`}>
                          <RelationshipIcon type={edge.type} style={{ color: meta.color }} />
                          <Direction className="size-3 shrink-0" />
                          <span className="flex-1">{edge.label}{edge.inferred && ' (inferred)'}</span>
                          <HeartMeter hearts={edge.hearts} color={meta.color} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {tab === 'Lore' && (
          <>
            <p>{c.summary || 'No lore recorded yet.'}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.tags.map(t => <span key={t} className="rounded-md bg-indigo-500/15 px-2 py-1 text-xs text-indigo-200">#{t}</span>)}
            </div>
          </>
        )}
      </div>
    </>
  );
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  selectedCharacter,
  selectedEdge,
  allCharacters,
  allRelationships,
  focusCharacterId,
  onClose,
  onJumpToCharacter,
  onSelectEdge,
  onToggleFocus,
}) => {
  if (selectedCharacter) {
    return (
      <aside className="profile-panel" aria-label="Character dossier">
        <div className="flex items-center justify-between bg-[#17172c] py-2 pr-3 pl-5">
          <span className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.15em] text-slate-300 uppercase">
            <BookOpen size={16} className="text-rose-300" /> Character dossier
          </span>
          <button aria-label="Close details panel" className="rounded-lg p-2 text-slate-300 hover:bg-white/10" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="atlas-scroll min-h-0 overflow-y-auto">
          <CharacterDossier character={selectedCharacter} allCharacters={allCharacters} allRelationships={allRelationships}
            focusCharacterId={focusCharacterId} onToggleFocus={onToggleFocus} onSelectEdge={onSelectEdge}
            onJumpToCharacter={onJumpToCharacter} />
        </div>
      </aside>
    );
  }
  if (!selectedEdge) return null;

  const charById = new Map(allCharacters.map((c) => [c.id, c]));

  return (
    <aside
      aria-label="Character and relationship details"
      className="glass-panel-strong fixed bottom-[var(--legend-height)] left-0 right-0 z-40 flex max-h-[calc(68%-var(--legend-height))] flex-col rounded-t-3xl shadow-2xl sm:bottom-[calc(var(--legend-height)+6px)] sm:left-auto sm:right-3 sm:top-[108px] sm:max-h-none sm:w-[390px] sm:rounded-3xl"
    >
      {/* Drag bar on mobile */}
      <div className="flex justify-center pt-2.5 sm:hidden">
        <div className="h-1 w-10 rounded-full bg-white/20" />
      </div>

      {/* Close button */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <span className="font-display text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
          Relationship Dossier
        </span>
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-white/10 hover:text-white"
          aria-label="Close details panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="atlas-scroll flex-1 overflow-y-auto px-5 py-4">
        {(() => {
          const sourceChar = charById.get(selectedEdge.source);
          const targetChar = charById.get(selectedEdge.target);
          if (!sourceChar || !targetChar) return null;

          // Gather reverse directional edges so both perspectives show side-by-side (stacked)
          const pairEdges = allRelationships.filter(
            (r) =>
              (r.source === selectedEdge.source && r.target === selectedEdge.target) ||
              (r.source === selectedEdge.target && r.target === selectedEdge.source)
          );
          // Put selected edge first
          const sortedPairEdges = [...pairEdges].sort((a, b) =>
            a.id === selectedEdge.id ? -1 : b.id === selectedEdge.id ? 1 : 0
          );

          return (
            <div className="space-y-4">
              {/* Dual Portrait Header */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4">
                <button
                  type="button"
                  onClick={() => onJumpToCharacter(sourceChar.id)}
                  className="flex flex-1 flex-col items-center gap-1.5 text-center transition hover:opacity-90"
                >
                  <AvatarCircle char={sourceChar} size="md" />
                  <span className="text-xs font-semibold text-white">
                    <CharacterName name={sourceChar.name} iconClassName="h-3 w-3" />
                  </span>
                </button>

                <div className="flex flex-col items-center gap-1 px-1">
                  {selectedEdge.directed ? (
                    pairEdges.length > 1 ? (
                      <ArrowLeftRight className="h-5 w-5 text-rose-300" />
                    ) : (
                      <ArrowRight className="h-5 w-5 text-rose-300" />
                    )
                  ) : (
                    <ArrowLeftRight className="h-5 w-5 text-sky-300" />
                  )}
                  <span className="text-[9.5px] font-medium tracking-wider text-slate-400 uppercase">
                    {pairEdges.length > 1 ? 'Two-Sided' : selectedEdge.directed ? 'Directed' : 'Mutual'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onJumpToCharacter(targetChar.id)}
                  className="flex flex-1 flex-col items-center gap-1.5 text-center transition hover:opacity-90"
                >
                  <AvatarCircle char={targetChar} size="md" />
                  <span className="text-xs font-semibold text-white">
                    <CharacterName name={targetChar.name} iconClassName="h-3 w-3" />
                  </span>
                </button>
              </div>

              {/* Each perspective card */}
              <div className="space-y-3">
                {sortedPairEdges.map((edge) => {
                  const s = charById.get(edge.source);
                  const t = charById.get(edge.target);
                  if (!s || !t) return null;
                  const meta = RELATIONSHIP_TYPES[edge.type];
                  const isCurrent = edge.id === selectedEdge.id;
                  return (
                    <div
                      key={edge.id}
                      className={`rounded-2xl border p-4 transition ${
                        isCurrent
                          ? 'bg-white/[0.06] ring-1'
                          : 'border-white/10 bg-white/[0.03]'
                      }`}
                      style={
                        isCurrent
                          ? {
                              borderColor: `${meta.color}70`,
                              boxShadow: `0 0 0 1px ${meta.color}30`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                            style={{
                              backgroundColor: `${meta.color}22`,
                              color: meta.color,
                              border: `1px solid ${meta.color}55`,
                            }}
                          >
                            <RelationshipIcon type={edge.type} className="h-3 w-3 shrink-0" />
                            {meta.label}
                          </span>
                          {edge.inferred && (
                            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-medium text-slate-300">
                              Inferred
                            </span>
                          )}
                        </div>
                        <HeartMeter hearts={edge.hearts} color={meta.color} />
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-300">
                        <CharacterName name={s.name} className="text-white" iconClassName="h-3 w-3" />
                        {edge.directed ? (
                          <ArrowRight className="h-3 w-3 text-slate-400" />
                        ) : (
                          <ArrowLeftRight className="h-3 w-3 text-slate-400" />
                        )}
                        <CharacterName name={t.name} className="text-white" iconClassName="h-3 w-3" />
                      </div>

                      <h3 className="mt-1 font-display text-sm font-semibold text-white">
                        {edge.label}
                      </h3>

                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {edge.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Quick character profile buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onJumpToCharacter(sourceChar.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-white/15"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="truncate">{stripHeartEmojis(sourceChar.name).split(' ')[0]}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToCharacter(targetChar.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-white/15"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="truncate">{stripHeartEmojis(targetChar.name).split(' ')[0]}</span>
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </aside>
  );
};
