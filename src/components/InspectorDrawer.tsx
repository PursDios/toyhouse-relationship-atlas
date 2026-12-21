import React from 'react';
import { BookOpen, X } from 'lucide-react';
import { CharacterDossier } from './dossier/CharacterDossier';
import { RelationshipDossier } from './dossier/RelationshipDossier';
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
          {/* key resets the active tab when the character changes */}
          <CharacterDossier key={selectedCharacter.id} character={selectedCharacter} allCharacters={allCharacters}
            allRelationships={allRelationships} focusCharacterId={focusCharacterId} onToggleFocus={onToggleFocus}
            onSelectEdge={onSelectEdge} onJumpToCharacter={onJumpToCharacter} />
        </div>
      </aside>
    );
  }
  if (!selectedEdge) return null;

  return (
    <aside
      aria-label="Character and relationship details"
      className="glass-panel-strong fixed bottom-[var(--legend-height)] left-0 right-0 z-40 flex max-h-[calc(68%-var(--legend-height))] flex-col rounded-t-3xl shadow-2xl sm:bottom-[calc(var(--legend-height)+6px)] sm:left-auto sm:right-3 sm:top-[108px] sm:max-h-none sm:w-[390px] sm:rounded-3xl"
    >
      {/* Drag bar on mobile */}
      <div className="flex justify-center pt-2.5 sm:hidden">
        <div className="h-1 w-10 rounded-full bg-white/20" />
      </div>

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
        <RelationshipDossier selectedEdge={selectedEdge} allCharacters={allCharacters}
          allRelationships={allRelationships} onJumpToCharacter={onJumpToCharacter} />
      </div>
    </aside>
  );
};
