import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawDataset from './data/graphData.json';
import { FilterBar } from './components/FilterBar';
import { GraphCanvas, type CameraRequest } from './components/GraphCanvas';
import { InspectorDrawer } from './components/InspectorDrawer';
import { TopBar } from './components/TopBar';
import {
  RELATIONSHIP_ORDER,
  filterCharactersByOwner,
} from './data/constants';
import type {
  GraphDataset,
  LayoutMode,
  OwnerFilter,
  RelationshipType,
  UniverseId,
} from './types/graph';

const dataset = rawDataset as GraphDataset;

export default function App() {
  const [ownerFilter, setOwnerFilter] = useState<OwnerFilter>('all');
  const [selectedUniverse, setSelectedUniverse] = useState<UniverseId | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [enabledRelTypes, setEnabledRelTypes] = useState<Set<RelationshipType>>(
    () => new Set(RELATIONSHIP_ORDER)
  );
  const [showExternal, setShowExternal] = useState(true);
  const [showSolo, setShowSolo] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('clustered');

  const [selectedCharacterId, setSelectedCharacterId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [focusCharacterId, setFocusCharacterId] = useState<string | null>(null);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const bumpCamera = useCallback(
    (type: CameraRequest['type'], nodeId?: string) => {
      setCameraRequest({ type, nodeId, nonce: Date.now() + Math.random() });
    },
    []
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (selectedCharacterId || selectedEdgeId) {
          setSelectedCharacterId(null);
          setSelectedEdgeId(null);
        } else if (focusCharacterId) {
          setFocusCharacterId(null);
        }
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCharacterId, selectedEdgeId, focusCharacterId]);

  const { visibleCharacters, visibleRelationships } = useMemo(() => {
    const ownerOk = filterCharactersByOwner(
      dataset.characters,
      dataset.relationships,
      ownerFilter,
      showExternal
    );
    const universeOk = ownerOk.filter((c) => {
      if (selectedUniverse !== 'all' && c.universe !== selectedUniverse) return false;
      if (selectedUniverse === 'tales-of-lumina' && selectedDistrict !== 'all') {
        if (c.group === selectedDistrict) return true;
        const districtIds = new Set(
          ownerOk.filter((x) => x.group === selectedDistrict).map((x) => x.id)
        );
        return dataset.relationships.some(
          (r) =>
            (r.source === c.id && districtIds.has(r.target)) ||
            (r.target === c.id && districtIds.has(r.source))
        );
      }
      return true;
    });

    const universeIdSet = new Set(universeOk.map((c) => c.id));
    let edges = dataset.relationships.filter(
      (r) =>
        enabledRelTypes.has(r.type) &&
        universeIdSet.has(r.source) &&
        universeIdSet.has(r.target)
    );

    let nodes = universeOk;

    if (focusCharacterId) {
      const focusEdges = dataset.relationships.filter(
        (r) =>
          enabledRelTypes.has(r.type) &&
          (r.source === focusCharacterId || r.target === focusCharacterId)
      );
      const hopIds = new Set<string>([focusCharacterId]);
      for (const r of focusEdges) {
        hopIds.add(r.source);
        hopIds.add(r.target);
      }
      nodes = dataset.characters.filter(
        (c) => hopIds.has(c.id) && (showExternal || !c.external || c.id === focusCharacterId)
      );
      const finalSet = new Set(nodes.map((c) => c.id));
      edges = dataset.relationships.filter(
        (r) =>
          enabledRelTypes.has(r.type) &&
          finalSet.has(r.source) &&
          finalSet.has(r.target)
      );
    } else if (!showSolo) {
      const connectedIds = new Set<string>();
      for (const r of edges) {
        connectedIds.add(r.source);
        connectedIds.add(r.target);
      }
      nodes = nodes.filter((c) => connectedIds.has(c.id));
    }

    return { visibleCharacters: nodes, visibleRelationships: edges };
  }, [
    dataset,
    ownerFilter,
    selectedUniverse,
    selectedDistrict,
    enabledRelTypes,
    showExternal,
    showSolo,
    focusCharacterId,
  ]);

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

  const handleSelectOwner = useCallback(
    (owner: OwnerFilter) => {
      setOwnerFilter(owner);
      setSelectedDistrict('all');
      setFocusCharacterId(null);
      setTimeout(() => bumpCamera('fit'), 120);
    },
    [bumpCamera]
  );

  const handleSelectUniverse = useCallback(
    (u: UniverseId | 'all') => {
      setSelectedUniverse(u);
      setSelectedDistrict('all');
      setFocusCharacterId(null);
      setTimeout(() => bumpCamera('fit'), 120);
    },
    [bumpCamera]
  );

  const handleSelectDistrict = useCallback(
    (d: string) => {
      setSelectedDistrict(d);
      setFocusCharacterId(null);
      setTimeout(() => bumpCamera('fit'), 120);
    },
    [bumpCamera]
  );

  const handleToggleRelType = useCallback((type: RelationshipType) => {
    setEnabledRelTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  }, []);

  const handleJumpToCharacter = useCallback(
    (id: string) => {
      const target = dataset.characters.find((c) => c.id === id);
      if (!target) return;
      if (target.external && !showExternal) setShowExternal(true);
      if (ownerFilter !== 'all') {
        const inOwnerView = filterCharactersByOwner(
          dataset.characters,
          dataset.relationships,
          ownerFilter,
          true
        ).some((c) => c.id === id);
        if (!inOwnerView) {
          setOwnerFilter('all');
        }
      }
      if (selectedUniverse !== 'all' && target.universe !== selectedUniverse) {
        setSelectedUniverse('all');
        setSelectedDistrict('all');
      }
      setSelectedEdgeId(null);
      setSelectedCharacterId(id);
      setTimeout(() => bumpCamera('focus-node', id), 80);
    },
    [
      dataset.characters,
      dataset.relationships,
      showExternal,
      ownerFilter,
      selectedUniverse,
      bumpCamera,
    ]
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
    <div className="relative h-full w-full overflow-hidden bg-[#090b12]">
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
        characters={dataset.characters}
        sources={sources}
        layoutMode={layoutMode}
        showExternal={showExternal}
        showSolo={showSolo}
        showLabels={showLabels}
        onChangeLayout={setLayoutMode}
        onToggleExternal={() => setShowExternal((v) => !v)}
        onToggleSolo={() => setShowSolo((v) => !v)}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onJumpToCharacter={handleJumpToCharacter}
        searchInputRef={searchInputRef}
      />

      <FilterBar
        allCharacters={dataset.characters}
        allRelationships={dataset.relationships}
        ownerFilter={ownerFilter}
        selectedUniverse={selectedUniverse}
        selectedDistrict={selectedDistrict}
        enabledRelTypes={enabledRelTypes}
        showExternal={showExternal}
        showSolo={showSolo}
        showLabels={showLabels}
        focusCharacterName={focusCharacterName}
        onSelectOwner={handleSelectOwner}
        onSelectUniverse={handleSelectUniverse}
        onSelectDistrict={handleSelectDistrict}
        onToggleRelType={handleToggleRelType}
        onResetRelTypes={() => setEnabledRelTypes(new Set(RELATIONSHIP_ORDER))}
        onToggleExternal={() => setShowExternal((v) => !v)}
        onToggleSolo={() => setShowSolo((v) => !v)}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onExitFocus={() => setFocusCharacterId(null)}
      />

      <InspectorDrawer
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
