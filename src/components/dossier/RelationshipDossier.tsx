import { ArrowLeftRight, ArrowRight, Moon, User } from 'lucide-react';
import { CharacterName, RelationshipIcon, stripHeartEmojis } from '../Icons';
import { RELATIONSHIP_TYPES } from '../../data/constants';
import { orderPairEdges } from '../../data/relationshipPair';
import type { CharacterNode, RelationshipEdge } from '../../types/graph';
import { AvatarCircle } from './AvatarCircle';
import { HeartMeter } from './HeartMeter';

interface RelationshipDossierProps {
  selectedEdge: RelationshipEdge;
  allCharacters: CharacterNode[];
  allRelationships: RelationshipEdge[];
  onJumpToCharacter: (id: string) => void;
}

export function RelationshipDossier({
  selectedEdge, allCharacters, allRelationships, onJumpToCharacter,
}: RelationshipDossierProps) {
  const charById = new Map(allCharacters.map((c) => [c.id, c]));
  const sourceChar = charById.get(selectedEdge.source);
  const targetChar = charById.get(selectedEdge.target);
  if (!sourceChar || !targetChar) return null;

  // Both perspectives of the pair, selected edge first.
  const sortedPairEdges = orderPairEdges(allRelationships, selectedEdge);
  const twoSided = selectedEdge.directed && sortedPairEdges.some(r => r.source === selectedEdge.target);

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
                twoSided ? (
                  <ArrowLeftRight className="h-5 w-5 text-rose-300" />
                ) : (
                  <ArrowRight className="h-5 w-5 text-rose-300" />
                )
              ) : (
                <ArrowLeftRight className="h-5 w-5 text-sky-300" />
              )}
              <span className="text-[9.5px] font-medium tracking-wider text-slate-400 uppercase">
                    {twoSided ? 'Two-Sided' : selectedEdge.directed ? 'Directed' : 'Mutual'}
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
                      {edge.private && <span className="night-tag"><Moon className="night-mark" />Private</span>}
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
}
