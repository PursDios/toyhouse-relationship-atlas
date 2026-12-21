import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ExternalLink,
  Focus,
  Heart,
  Music,
  Quote,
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
      ? 'h-16 w-16 text-lg'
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
  if (!selectedCharacter && !selectedEdge) return null;

  const charById = new Map(allCharacters.map((c) => [c.id, c]));

  return (
    <aside
      aria-label="Character and relationship details"
      className="glass-panel-strong fixed bottom-0 left-0 right-0 z-40 flex max-h-[68vh] flex-col rounded-t-3xl shadow-2xl sm:bottom-[60px] sm:left-auto sm:right-3 sm:top-[108px] sm:max-h-none sm:w-[390px] sm:rounded-3xl"
    >
      {/* Drag bar on mobile */}
      <div className="flex justify-center pt-2.5 sm:hidden">
        <div className="h-1 w-10 rounded-full bg-white/20" />
      </div>

      {/* Close button */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <span className="font-display text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
          {selectedEdge ? 'Relationship Dossier' : 'Character Dossier'}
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
        {selectedCharacter && (() => {
          const u = UNIVERSES[selectedCharacter.universe];
          const isFocused = focusCharacterId === selectedCharacter.id;
          const relatedEdges = allRelationships.filter(
            (r) =>
              r.source === selectedCharacter.id || r.target === selectedCharacter.id
          );

          const metaFields = [
            { label: 'Age', value: selectedCharacter.age },
            { label: 'Gender', value: selectedCharacter.gender },
            { label: 'Species / Race', value: selectedCharacter.race },
            { label: 'Height', value: selectedCharacter.height },
            { label: 'Role', value: selectedCharacter.role },
          ].filter((f) => Boolean(f.value));

          return (
            <div className="space-y-4">
              {/* Header */}
              <div className="flex items-start gap-3.5">
                <AvatarCircle char={selectedCharacter} size="lg" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-semibold leading-snug text-white">
                    <CharacterName name={selectedCharacter.name} iconClassName="h-4 w-4" />
                  </h2>
                  {selectedCharacter.fullName &&
                    selectedCharacter.fullName !== selectedCharacter.name && (
                      <p className="text-[11px] text-slate-400">
                        {selectedCharacter.fullName}
                      </p>
                    )}
                  {selectedCharacter.nickname && (
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      Also known as{' '}
                      <span className="font-medium text-amber-200">
                        {selectedCharacter.nickname}
                      </span>
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: u.badgeBg,
                        color: u.badgeText,
                        border: `1px solid ${u.badgeBorder}`,
                      }}
                    >
                      {u.label}
                    </span>
                    {selectedCharacter.group !== u.label && (
                      <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                        {selectedCharacter.group}
                      </span>
                    )}
                    {selectedCharacter.external ? (
                      <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                        {selectedCharacter.owner || 'External'}
                      </span>
                    ) : (
                      selectedCharacter.owner && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ${
                            selectedCharacter.owner === 'SleepiiRosiie'
                              ? 'bg-indigo-500/15 text-indigo-200 ring-indigo-400/35'
                              : 'bg-rose-500/15 text-rose-200 ring-rose-400/35'
                          }`}
                        >
                          by {selectedCharacter.owner}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFocus(selectedCharacter.id)}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    isFocused
                      ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50 hover:bg-amber-500/35'
                      : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  <Focus className="h-3.5 w-3.5" />
                  {isFocused ? 'Exit 1-Hop Focus' : 'Focus 1-Hop Network'}
                </button>
                {selectedCharacter.url && (
                  <a
                    href={selectedCharacter.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-500/18 px-3 py-2 text-xs font-semibold text-rose-100 ring-1 ring-rose-400/35 transition hover:bg-rose-500/28"
                  >
                    Toyhou.se
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {/* Quote */}
              {selectedCharacter.quote && (
                <blockquote className="relative rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs italic text-slate-200">
                  <Quote className="mb-1 h-3.5 w-3.5 text-rose-300/70" />
                  &ldquo;{selectedCharacter.quote}&rdquo;
                </blockquote>
              )}

              {/* Traits */}
              {selectedCharacter.traits && selectedCharacter.traits.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedCharacter.traits.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10.5px] font-medium text-indigo-200 ring-1 ring-indigo-400/25"
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Metadata grid */}
              {metaFields.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {metaFields.map((f) => (
                    <div
                      key={f.label}
                      className={`rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 ${
                        f.label === 'Role' ? 'col-span-2' : ''
                      }`}
                    >
                      <div className="text-[9.5px] font-semibold tracking-wider text-slate-400 uppercase">
                        {f.label}
                      </div>
                      <div className="mt-0.5 text-xs font-medium text-slate-100">
                        {f.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Theme song */}
              {selectedCharacter.theme && (
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <Music className="h-4 w-4 shrink-0 text-amber-300" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[9.5px] font-semibold tracking-wider text-slate-400 uppercase">
                      Theme Song
                    </div>
                    {selectedCharacter.theme.url ? (
                      <a
                        href={selectedCharacter.theme.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 truncate text-xs font-medium text-amber-200 hover:underline"
                      >
                        {selectedCharacter.theme.title}
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    ) : (
                      <div className="truncate text-xs font-medium text-slate-200">
                        {selectedCharacter.theme.title}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Summary */}
              {selectedCharacter.summary && (
                <div>
                  <h3 className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                    Lore Summary
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {selectedCharacter.summary}
                  </p>
                </div>
              )}

              {/* Tags */}
              {selectedCharacter.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedCharacter.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[10px] text-slate-300 ring-1 ring-white/10"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {/* Connections list */}
              <div className="border-t border-white/10 pt-3.5">
                <h3 className="mb-2.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                  <span>Connections</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-200">
                    {relatedEdges.length}
                  </span>
                </h3>

                {relatedEdges.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-xs text-slate-400">
                    No relationships mapped yet — add connections in{' '}
                    <code className="rounded bg-white/10 px-1.5 py-0.5 text-[10.5px] text-slate-200">
                      src/data/graphData.json
                    </code>
                    .
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {relatedEdges.map((edge) => {
                      const isOutgoing = edge.source === selectedCharacter.id;
                      const otherId = isOutgoing ? edge.target : edge.source;
                      const other = charById.get(otherId);
                      if (!other) return null;
                      const relMeta = RELATIONSHIP_TYPES[edge.type];

                      return (
                        <div
                          key={edge.id}
                          className="rounded-2xl border border-white/10 bg-white/[0.035] p-3 transition hover:border-white/20 hover:bg-white/[0.055]"
                        >
                          <div className="flex items-center gap-2.5">
                            <AvatarCircle char={other} size="sm" />
                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => onJumpToCharacter(other.id)}
                                className="truncate text-left text-xs font-semibold text-white transition hover:text-rose-200"
                              >
                                <CharacterName name={other.name} iconClassName="h-3 w-3" />
                              </button>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold"
                                  style={{
                                    backgroundColor: `${relMeta.color}22`,
                                    color: relMeta.color,
                                    border: `1px solid ${relMeta.color}55`,
                                  }}
                                >
                                  <RelationshipIcon type={edge.type} className="h-2.5 w-2.5 shrink-0" />
                                  {edge.directed ? (
                                    isOutgoing ? (
                                      <ArrowRight className="h-2.5 w-2.5" />
                                    ) : (
                                      <ArrowLeft className="h-2.5 w-2.5" />
                                    )
                                  ) : (
                                    <ArrowLeftRight className="h-2.5 w-2.5" />
                                  )}
                                  {relMeta.label}
                                </span>
                                <HeartMeter hearts={edge.hearts} color={relMeta.color} />
                                {edge.inferred && (
                                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-300">
                                    Inferred
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-slate-200">
                              {edge.directed
                                ? isOutgoing
                                  ? `Views them as: ${edge.label}`
                                  : `Viewed as: ${edge.label}`
                                : edge.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => onSelectEdge(edge.id)}
                              className="shrink-0 text-[10px] font-semibold text-rose-300 hover:text-rose-200 hover:underline"
                            >
                              Inspect
                            </button>
                          </div>

                          {edge.description && (
                            <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-slate-400">
                              {edge.description}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {!selectedCharacter && selectedEdge && (() => {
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
