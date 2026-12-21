import { useState } from 'react';
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, ExternalLink, Focus, Moon, Music,
  BookOpen, Cake, ContactRound, Drama, PawPrint, Ruler, Users, VenusAndMars, Sparkles,
} from 'lucide-react';
import { CharacterName, RelationshipIcon } from '../Icons';
import { RELATIONSHIP_TYPES } from '../../data/constants';
import type { CharacterNode, RelationshipEdge } from '../../types/graph';
import { AvatarCircle } from './AvatarCircle';
import { HeartMeter } from './HeartMeter';

interface CharacterDossierProps {
  character: CharacterNode;
  allCharacters: CharacterNode[];
  allRelationships: RelationshipEdge[];
  focusCharacterId: string | null;
  onJumpToCharacter: (id: string) => void;
  onSelectEdge: (id: string) => void;
  onToggleFocus: (id: string) => void;
}

const dossierTabs = [
  ['Overview', ContactRound], ['Connections', Users], ['Lore', BookOpen],
] as const;
type DossierTab = typeof dossierTabs[number][0];

export function CharacterDossier({ character: c, allCharacters, allRelationships, focusCharacterId,
  onJumpToCharacter, onToggleFocus, onSelectEdge }: CharacterDossierProps) {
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
                          {edge.private && <Moon className="night-mark" aria-label="Private" />}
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
            {c.privateLore && <section className="night-lore">
              <h3><Moon className="night-mark" /> After dark</h3>
              <p>{c.privateLore}</p>
            </section>}
            <p>{c.summary || (!c.privateLore && 'No lore recorded yet.')}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {c.tags.map(t => <span key={t} className="rounded-md bg-indigo-500/15 px-2 py-1 text-xs text-indigo-200">#{t}</span>)}
            </div>
          </>
        )}
      </div>
    </>
  );
}
