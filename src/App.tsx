import { useCallback, useEffect, useMemo, useState } from 'react';
import rawDataset from './data/graphData.json';
import { FilterBar } from './components/FilterBar';
import { GraphCanvas, type CameraRequest } from './components/GraphCanvas';
import { InspectorDrawer } from './components/InspectorDrawer';
import { TopBar, defaultFilters, type MapFilters } from './components/TopBar';
import { RELATIONSHIP_ORDER, filterCharactersByOwner } from './data/constants';
import { computeVisibleGraph } from './data/visibleGraph';
import type {
  GraphDataset,
  RelationshipFilter,
} from './types/graph';

const publicAtlas = rawDataset as GraphDataset;

function allRelationshipFilters(unlocked: boolean) {
  const filters = new Set<RelationshipFilter>(RELATIONSHIP_ORDER);
  if (unlocked) filters.add('private');
  return filters;
}

export default function App() {
  const [unlocked, setUnlocked] = useState<GraphDataset | null>(null);
  useEffect(() => {
    const lock = () => setUnlocked(null);
    window.addEventListener('pagehide', lock);
    return () => window.removeEventListener('pagehide', lock);
  }, []);
  // Discard all graph caches, selections and dossier state when changing layers.
  return <Atlas key={unlocked ? 'private' : 'public'} dataset={unlocked ?? publicAtlas}
    onChangeLayer={setUnlocked} />;
}

function Atlas({ dataset, onChangeLayer }: {
  dataset: GraphDataset;
  onChangeLayer: (graph: GraphDataset | null) => void;
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const { owner: ownerFilter, universe: selectedUniverse, district: selectedDistrict,
    external: showExternal, solo: showSolo, labels: showLabels, layout: layoutMode } = filters;
  const unlocked = dataset !== publicAtlas;
  const [enabledRelTypes, setEnabledRelTypes] = useState(() => allRelationshipFilters(unlocked));

  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [focusCharacterId, setFocusCharacterId] = useState<string | null>(null);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest | null>(null);

  const bumpCamera = useCallback(
    (type: CameraRequest['type'], nodeId?: string) => {
      setCameraRequest({ type, nodeId, nonce: Date.now() + Math.random() });
    },
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (selectedCharacterId || selectedEdgeId) {
          setSelectedCharacterId(null);
          setSelectedEdgeId(null);
        } else if (focusCharacterId) {
          setFocusCharacterId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCharacterId, selectedEdgeId, focusCharacterId]);

  const { visibleCharacters, visibleRelationships } = useMemo(
    () => computeVisibleGraph(dataset, filters, enabledRelTypes, focusCharacterId),
    // layout/labels changes don't affect the graph; list the fields it reads
    [dataset, ownerFilter, selectedUniverse, selectedDistrict, showExternal, showSolo, enabledRelTypes, focusCharacterId]
  );

  const selectedCharacter = useMemo(
    () =>
      selectedCharacterId
        ? dataset.characters.find((c) => c.id === selectedCharacterId) ?? null
        : null,
    [dataset.characters, selectedCharacterId]
  );

  const selectedEdge = useMemo(
    () =>
      selectedEdgeId
        ? dataset.relationships.find((r) => r.id === selectedEdgeId) ?? null
        : null,
    [dataset.relationships, selectedEdgeId]
  );

  const focusCharacterName = useMemo(
    () =>
      focusCharacterId
        ? dataset.characters.find((c) => c.id === focusCharacterId)?.name ?? null
        : null,
    [dataset.characters, focusCharacterId]
  );

  const sources = useMemo(
    () =>
      dataset.meta.sources ?? [
        { label: dataset.meta.owner, url: dataset.meta.sourceUrl },
      ],
    [dataset.meta]
  );

  const applyFilters = (filters: MapFilters, resetRelationships = false) => {
    setFilters(filters);
    if (resetRelationships) setEnabledRelTypes(allRelationshipFilters(unlocked));
    setFocusCharacterId(null);
    setSelectedCharacterId(null);
    setSelectedEdgeId(null);
    bumpCamera('fit'); // GraphCanvas waits for the new layout before fitting
  };

  const handleToggleRelType = useCallback((type: RelationshipFilter) => {
    if (type === 'private' && selectedEdge?.private && enabledRelTypes.has(type)) {
      setSelectedEdgeId(null);
    }
    setEnabledRelTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, [selectedEdge, enabledRelTypes]);

  const handleJumpToCharacter = useCallback(
    (id: string) => {
      const target = dataset.characters.find((c) => c.id === id);
      if (!target) return;
      if (!visibleCharacters.some(c => c.id === id)) {
        const inOwnerView = filterCharactersByOwner(
          dataset.characters, dataset.relationships, ownerFilter, true
        ).some(c => c.id === id);
        setFocusCharacterId(null);
        setFilters(prev => ({
          ...prev, external: prev.external || !!target.external, solo: true,
          owner: inOwnerView ? prev.owner : 'all',
          universe: prev.universe === target.universe ? prev.universe : 'all',
          district: 'all',
        }));
      }
      setSelectedEdgeId(null);
      setSelectedCharacterId(id);
      bumpCamera('focus-node', id); // applied once the layout contains the character
    },
    [dataset, visibleCharacters, ownerFilter, bumpCamera]
  );

  const handleSelectCharacter = useCallback((id: string | null) => {
    setSelectedEdgeId(null);
    setSelectedCharacterId(id);
  }, []);

  const handleSelectEdge = useCallback((id: string | null) => {
    setSelectedCharacterId(null);
    setSelectedEdgeId(id);
  }, []);

  const handleToggleFocus = useCallback((id: string) => {
    setFocusCharacterId((prev) => (prev === id ? null : id));
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090b12]" data-after-dark={unlocked || undefined}>
      <GraphCanvas
        characters={visibleCharacters}
        relationships={visibleRelationships}
        layoutMode={layoutMode}
        showLabels={showLabels}
        selectedCharacterId={selectedCharacterId}
        selectedEdgeId={selectedEdgeId}
        focusCharacterId={focusCharacterId}
        cameraRequest={cameraRequest}
        onSelectCharacter={handleSelectCharacter}
        onSelectEdge={handleSelectEdge}
        onResetLayout={() => bumpCamera('reset')}
      />

      <TopBar
        publicAtlas={publicAtlas}
        unlocked={unlocked}
        onChangeLayer={onChangeLayer}
        onInspect={handleSelectEdge}
        characters={dataset.characters}
        sources={sources}
        filters={filters}
        relationships={dataset.relationships}
        onApply={applyFilters}
        onFit={() => {
          setSelectedCharacterId(null);
          setSelectedEdgeId(null);
          setFocusCharacterId(null);
          bumpCamera('fit');
        }}
        onJumpToCharacter={handleJumpToCharacter}
      />

      <FilterBar
        unlocked={unlocked}
        enabledRelTypes={enabledRelTypes}
        focusCharacterName={focusCharacterName}
        onToggleRelType={handleToggleRelType}
        onResetRelTypes={() => setEnabledRelTypes(allRelationshipFilters(unlocked))}
        onExitFocus={() => setFocusCharacterId(null)}
      />

      <InspectorDrawer
        key={selectedCharacterId ?? selectedEdgeId}
        selectedCharacter={selectedCharacter}
        selectedEdge={selectedEdge}
        allCharacters={dataset.characters}
        allRelationships={dataset.relationships}
        focusCharacterId={focusCharacterId}
        onClose={() => {
          setSelectedCharacterId(null);
          setSelectedEdgeId(null);
        }}
        onJumpToCharacter={handleJumpToCharacter}
        onSelectEdge={handleSelectEdge}
        onToggleFocus={handleToggleFocus}
      />
    </div>
  );
}
