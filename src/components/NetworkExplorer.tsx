import React, { useMemo, useState } from 'react';
import { Pause, Play, RotateCcw, ArrowRight } from 'lucide-react';
import {
  FungalGuild,
  INDIANA_REGIONS,
  NutrientLayer,
  RegionId,
  getRegionById,
} from '../data/indianaForestData';
import {
  HyphalConnection,
  SimulationParams,
  StandTreeNode,
  buildStandNetwork,
  filterNetworkEdges,
  getEdgeLayerMetric,
} from '../utils/networkEngine';

interface NetworkExplorerProps {
  regionId: RegionId;
  params: SimulationParams;
  onSelectRegion: (regionId: RegionId) => void;
  onChangeParams: (next: SimulationParams) => void;
  onResetParams: () => void;
  onOpenSpecies: (speciesId: string) => void;
  onOpenManagement: () => void;
}

const SHORT_SPECIES_LABELS: Record<string, string> = {
  'white-oak': 'W. Oak',
  'northern-red-oak': 'R. Oak',
  'tulip-poplar': 'T. Poplar',
  'sugar-maple': 'S. Maple',
  'shagbark-hickory': 'Hickory',
  'american-beech': 'Beech',
  'black-walnut': 'Walnut',
  'american-sycamore': 'Sycamore',
};

const NUTRIENT_LAYERS: Array<{ id: NutrientLayer; label: string }> = [
  { id: 'all', label: 'All Flows' },
  { id: 'carbon', label: 'Carbon' },
  { id: 'nitrogen', label: 'Nitrogen' },
  { id: 'phosphorus', label: 'Phosphorus' },
  { id: 'water', label: 'Water' },
];

function buildCurvedPath(x1: number, y1: number, x2: number, y2: number, index: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = (index % 2 === 0 ? 1 : -1) * Math.min(26, len * 0.12);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

export const NetworkExplorer: React.FC<NetworkExplorerProps> = ({
  regionId,
  params,
  onSelectRegion,
  onChangeParams,
  onResetParams,
  onOpenSpecies,
  onOpenManagement,
}) => {
  const [guildFilter, setGuildFilter] = useState<'all' | FungalGuild>('all');
  const [nutrientLayer, setNutrientLayer] = useState<NutrientLayer>('all');
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const region = useMemo(() => getRegionById(regionId), [regionId]);
  const network = useMemo(() => buildStandNetwork(regionId, params), [regionId, params]);

  const visibleEdges = useMemo(
    () => filterNetworkEdges(network.edges, guildFilter, nutrientLayer),
    [network.edges, guildFilter, nutrientLayer]
  );

  const nodeMap = useMemo(
    () => new Map<string, StandTreeNode>(network.nodes.map((n) => [n.id, n])),
    [network.nodes]
  );

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    const found = nodeMap.get(selectedNodeId);
    if (!found || found.suppressedByThinning) return null;
    return found;
  }, [selectedNodeId, nodeMap]);

  const selectedEdge = useMemo(() => {
    if (!selectedEdgeId) return null;
    return visibleEdges.find((e) => e.id === selectedEdgeId) ?? null;
  }, [selectedEdgeId, visibleEdges]);

  const connectedEdgesForSelectedNode = useMemo(() => {
    if (!selectedNode) return [];
    return visibleEdges.filter(
      (e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id
    );
  }, [selectedNode, visibleEdges]);

  const connectedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedNode) {
      set.add(selectedNode.id);
      for (const e of connectedEdgesForSelectedNode) {
        set.add(e.sourceId);
        set.add(e.targetId);
      }
    } else if (selectedEdge) {
      set.add(selectedEdge.sourceId);
      set.add(selectedEdge.targetId);
    }
    return set;
  }, [selectedNode, selectedEdge, connectedEdgesForSelectedNode]);

  const handleSelectNode = (nodeId: string) => {
    setSelectedEdgeId(null);
    setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
  };

  const handleSelectEdge = (edgeId: string) => {
    setSelectedNodeId(null);
    setSelectedEdgeId((prev) => (prev === edgeId ? null : edgeId));
  };

  const handleClearSelection = () => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const getEdgeStroke = (edge: HyphalConnection): string => {
    if (edge.guild === 'Allelopathy') return 'var(--color-alert)';
    if (nutrientLayer === 'water') return 'var(--color-flux)';
    return edge.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
  };

  const hubNodes = network.nodes.filter((n) => n.isHub && !n.suppressedByThinning);
  const hubCount = hubNodes.length;
  const ecmEdgeCount = visibleEdges.filter((e) => e.guild === 'ECM').length;
  const amEdgeCount = visibleEdges.filter((e) => e.guild === 'AM').length;
  const jugloneEdge = visibleEdges.find((e) => e.guild === 'Allelopathy') ?? null;

  const statusGlyph =
    network.metrics.nitrificationRiskSeverity === 'nominal'
      ? '●'
      : network.metrics.nitrificationRiskSeverity === 'caution'
      ? '▲'
      : '✖';

  const statusTextClass =
    network.metrics.nitrificationRiskSeverity === 'nominal'
      ? 'text-[var(--color-ecm)]'
      : network.metrics.nitrificationRiskSeverity === 'caution'
      ? 'text-[var(--color-am)]'
      : 'text-[var(--color-alert)]';

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Minimal editorial header strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--color-hairline)]">
        <div className="space-y-1 max-w-3xl">
          <h1
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            {region.name}: Canopy &amp; Mycorrhizal Network
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            <span>{region.subtitle.split('·')[0].trim()}</span>
            <span aria-hidden="true" className="mx-2 text-[var(--color-hairline-strong)]">·</span>
            <span className="font-mono tabular-nums">
              {(region.forestAcres / 1_000_000).toFixed(2)}M forest acres
            </span>
            <span aria-hidden="true" className="mx-2 text-[var(--color-hairline-strong)]">·</span>
            <span>USFS FIA &amp; IU Phillips Lab MANE model</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setAnimateFlow((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
          >
            {animateFlow ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>{animateFlow ? 'Pause Flow' : 'Animate Flow'}</span>
          </button>
          <button
            type="button"
            onClick={onResetParams}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-ink-muted)] bg-transparent border border-[var(--color-hairline)] rounded-md hover:text-[var(--color-ink)] hover:border-[var(--color-hairline-strong)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>

      {/* Main 3-zone scientific workspace (Network Stage appears first on mobile) */}
      <div className="grid grid-cols-1 lg:grid-cols-[288px_minmax(0,1fr)_316px] gap-6 items-start">
        {/* LEFT RAIL: Region, Guild Filter & Ecological Parameters */}
        <aside
          aria-label="Network controls and simulation parameters"
          className="order-3 lg:order-1 bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-5"
        >
          {/* FIA Survey Unit Selector */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold text-[var(--color-ink)] tracking-tight">
              Indiana FIA Survey Unit
            </legend>
            <div className="grid grid-cols-1 gap-1.5">
              {INDIANA_REGIONS.map((unit) => {
                const isSelected = unit.id === regionId;
                return (
                  <button
                    key={unit.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectRegion(unit.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs rounded-md border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                        : 'bg-[var(--color-canvas)] text-[var(--color-ink)] border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)]'
                    }`}
                  >
                    <span className="font-medium whitespace-nowrap truncate pr-2">
                      {unit.shortName}
                    </span>
                    <span
                      className={`font-mono tabular-nums whitespace-nowrap shrink-0 ${
                        isSelected ? 'text-white/80' : 'text-[var(--color-ink-muted)]'
                      }`}
                    >
                      {unit.canopyCoverPct.toFixed(1)}% cover
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <hr className="border-[var(--color-hairline)]" />

          {/* Fungal Guild Filter */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold text-[var(--color-ink)] tracking-tight">
              Mycorrhizal Guild Filter
            </legend>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md">
              {(['all', 'ECM', 'AM'] as const).map((g) => {
                const active = guildFilter === g;
                return (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGuildFilter(g)}
                    className={`py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {g === 'all' ? 'All Guilds' : g}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Nutrient Exchange Layer */}
          <fieldset className="space-y-2.5">
            <legend className="text-xs font-semibold text-[var(--color-ink)] tracking-tight">
              Nutrient Exchange Pathway
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {NUTRIENT_LAYERS.map((layer) => {
                const active = nutrientLayer === layer.id;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setNutrientLayer(layer.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--color-ecm-soft)] text-[var(--color-ecm)] border-[var(--color-ecm)]/40'
                        : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-hairline)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {layer.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <hr className="border-[var(--color-hairline)]" />

          {/* Stand Dynamics Sliders */}
          <div className="space-y-4">
            <div className="text-xs font-semibold text-[var(--color-ink)] tracking-tight">
              Stand Stress &amp; Silviculture
            </div>

            {/* Mesophication Pressure */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-mesophication" className="text-[var(--color-ink-muted)]">
                  Mesophication (Fire Suppression)
                </label>
                <span className="font-mono tabular-nums font-medium text-[var(--color-ink)]">
                  {params.mesophicationPressure}%
                </span>
              </div>
              <input
                id="slider-mesophication"
                type="range"
                min={0}
                max={100}
                step={2}
                value={params.mesophicationPressure}
                onChange={(e) =>
                  onChangeParams({ ...params, mesophicationPressure: Number(e.target.value) })
                }
                className="w-full sylva-slider"
              />
              <div className="flex justify-between text-[11px] text-[var(--color-ink-faint)]">
                <span>Periodic fire</span>
                <span>Dense maple infill</span>
              </div>
            </div>

            {/* Drought Stress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-drought" className="text-[var(--color-ink-muted)]">
                  Summer Drought Stress
                </label>
                <span className="font-mono tabular-nums font-medium text-[var(--color-ink)]">
                  {params.droughtStress.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-drought"
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={params.droughtStress}
                onChange={(e) =>
                  onChangeParams({ ...params, droughtStress: Number(e.target.value) })
                }
                className="w-full sylva-slider"
              />
              <div className="flex justify-between text-[11px] text-[var(--color-ink-faint)]">
                <span>Moist season</span>
                <span>Severe deficit</span>
              </div>
            </div>

            {/* Shelterwood Thinning */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-thinning" className="text-[var(--color-ink-muted)]">
                  Shelterwood Thinning
                </label>
                <span className="font-mono tabular-nums font-medium text-[var(--color-ink)]">
                  {params.thinningIntensity}%
                </span>
              </div>
              <input
                id="slider-thinning"
                type="range"
                min={0}
                max={40}
                step={2}
                value={params.thinningIntensity}
                onChange={(e) =>
                  onChangeParams({ ...params, thinningIntensity: Number(e.target.value) })
                }
                className="w-full sylva-slider"
              />
              <div className="flex justify-between text-[11px] text-[var(--color-ink-faint)]">
                <span>Closed canopy</span>
                <span>Midstory release</span>
              </div>
            </div>
          </div>
        </aside>

        {/* CENTER STAGE: Interactive Canopy & Mycorrhizal SVG Network */}
        <section
          aria-label="Interactive forest canopy and mycorrhizal fungal network"
          data-testid="mycorrhizal-network-stage"
          className="order-1 lg:order-2 bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg overflow-hidden flex flex-col"
        >
          {/* Clean minimalist single-row legend bar */}
          <div className="px-4 py-2.5 border-b border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)] bg-[var(--color-canvas)]">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill="var(--color-ecm-soft)" stroke="var(--color-ecm)" strokeWidth="1.5" />
                </svg>
                <span>ECM (Solid)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.5" fill="var(--color-am-soft)" stroke="var(--color-am)" strokeWidth="1.5" strokeDasharray="2.5 1.8" />
                </svg>
                <span>AM (Dashed)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="5" fill="none" stroke="var(--color-ecm)" strokeWidth="1" />
                  <circle cx="6" cy="6" r="2.6" fill="var(--color-ecm)" />
                </svg>
                <span>Keystone Hub</span>
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
                  <line x1="1" y1="6" x2="15" y2="6" stroke="var(--color-alert)" strokeWidth="1.5" strokeDasharray="2 3" />
                </svg>
                <span>Juglone</span>
              </span>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-faint)] whitespace-nowrap">
              40×25 m plot
            </span>
          </div>

          {/* Main SVG Canvas */}
          <div className="relative w-full bg-[var(--color-canvas)]">
            <svg
              viewBox="0 0 760 480"
              role="img"
              aria-label={`Interactive mycorrhizal network diagram for ${region.name} showing ${network.nodes.length} trees and ${visibleEdges.length} visible fungal connections`}
              className="w-full h-auto block select-none"
            >
              <defs>
                <pattern id="surveyGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="#ecece6"
                    strokeWidth="0.75"
                  />
                </pattern>
              </defs>

              {/* Coordinate Grid */}
              <rect x="0" y="0" width="760" height="480" fill="url(#surveyGrid)" />

              {/* Subtle Topographic Elevation / Moisture Gradient Contours */}
              <path
                d="M 0 365 Q 190 340 360 390 T 760 375"
                fill="none"
                stroke="#e2e5df"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
              <text
                x="18"
                y="24"
                fill="#8e948b"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                UPLAND RIDGE / OAK-HICKORY MATRIX
              </text>
              <text
                x="18"
                y="464"
                fill="#8e948b"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                LOWER SLOPE / RIPARIAN CORRIDOR
              </text>

              {/* Hyphal Symbiosis & Allelopathy Edges */}
              <g>
                {visibleEdges.map((edge, idx) => {
                  const src = nodeMap.get(edge.sourceId);
                  const tgt = nodeMap.get(edge.targetId);
                  if (!src || !tgt) return null;

                  const pathD = buildCurvedPath(src.x, src.y, tgt.x, tgt.y, idx);
                  const isEdgeSelected = selectedEdgeId === edge.id;
                  const isIncidentToSelectedNode =
                    selectedNode !== null &&
                    (edge.sourceId === selectedNode.id || edge.targetId === selectedNode.id);
                  const isDimmed =
                    (selectedNode !== null && !isIncidentToSelectedNode) ||
                    (selectedEdge !== null && !isEdgeSelected);

                  const strokeColor = getEdgeStroke(edge);
                  const baseWidth =
                    edge.guild === 'Allelopathy'
                      ? 1.5
                      : 1.3 + edge.strength * 2.3;

                  return (
                    <g
                      key={edge.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${edge.guild} connection from ${src.species.commonName} to ${tgt.species.commonName} via ${edge.fungalTaxon}`}
                      onClick={() => handleSelectEdge(edge.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectEdge(edge.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                      style={{ opacity: isDimmed ? 0.22 : isEdgeSelected ? 1 : 0.9 }}
                    >
                      {/* Wide invisible hit target */}
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth={12} />

                      {/* Base hyphal filament */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isEdgeSelected ? baseWidth + 1.4 : baseWidth}
                        strokeOpacity={edge.guild === 'Allelopathy' ? 0.7 : 0.34}
                        strokeDasharray={edge.guild === 'Allelopathy' ? '3 4' : undefined}
                      />

                      {/* Animated nutrient pulse along hyphal conduit */}
                      {edge.guild !== 'Allelopathy' && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={isEdgeSelected ? baseWidth + 0.6 : Math.max(1.2, baseWidth * 0.72)}
                          strokeOpacity={isEdgeSelected || isIncidentToSelectedNode ? 0.96 : 0.78}
                          className={
                            animateFlow
                              ? edge.strength > 0.55
                                ? 'hyphal-flow-animated'
                                : 'hyphal-flow-slow'
                              : undefined
                          }
                          strokeDasharray={animateFlow ? undefined : '4 5'}
                        />
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Tree Canopy Nodes */}
              <g>
                {network.nodes.map((node) => {
                  const isSelected = selectedNodeId === node.id;
                  const guildHidden = guildFilter !== 'all' && node.guild !== guildFilter;

                  if (node.suppressedByThinning) {
                    return (
                      <g key={node.id} opacity={0.55}>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={12}
                          fill="none"
                          stroke="#9ca39a"
                          strokeWidth="1"
                          strokeDasharray="2 3"
                        />
                        <text
                          x={node.x}
                          y={node.y + 23}
                          textAnchor="middle"
                          fontSize="9"
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#7d847a"
                          paintOrder="stroke"
                          stroke="#fafaf8"
                          strokeWidth="3.5"
                        >
                          Thinned
                        </text>
                      </g>
                    );
                  }

                  const isConnected = connectedNodeIds.has(node.id);
                  const isDimmed =
                    guildHidden ||
                    ((selectedNode !== null || selectedEdge !== null) && !isConnected);

                  const accent =
                    node.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
                  const softFill =
                    node.guild === 'ECM' ? 'var(--color-ecm-soft)' : 'var(--color-am-soft)';

                  const shortLabel =
                    SHORT_SPECIES_LABELS[node.speciesId] ?? node.species.commonName;
                  const labelOffset = node.canopyRadius + (isSelected ? 21 : node.isHub ? 17 : 14);

                  return (
                    <g
                      key={node.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select ${node.species.commonName} (${node.guild}, ${node.stratum}, ${node.dbhInches} inch DBH)`}
                      onClick={() => handleSelectNode(node.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectNode(node.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none transition-opacity duration-150"
                      style={{ opacity: isDimmed ? 0.34 : 1 }}
                    >
                      {/* Outer canopy crown footprint */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.canopyRadius}
                        fill={softFill}
                        fillOpacity={isSelected ? 0.9 : 0.72}
                        stroke={accent}
                        strokeWidth={isSelected ? 2.4 : node.isHub ? 1.85 : 1.35}
                        strokeDasharray={node.guild === 'AM' ? '4 3' : undefined}
                      />

                      {/* Keystone Hub double concentric halo */}
                      {node.isHub && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.canopyRadius + 5}
                          fill="none"
                          stroke={accent}
                          strokeWidth="1.1"
                          strokeOpacity={isSelected ? 0.85 : 0.48}
                        />
                      )}

                      {/* Inner trunk basal core */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={Math.max(4, Math.min(8.5, node.dbhInches * 0.24))}
                        fill={accent}
                      />

                      {/* Subtle crisp selection ring */}
                      {isSelected && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.canopyRadius + 9}
                          fill="none"
                          stroke="var(--color-ink)"
                          strokeWidth="1.25"
                          strokeDasharray="3 3"
                        />
                      )}

                      {/* Crisp readable species label with clean canvas halo */}
                      <text
                        x={node.x}
                        y={node.y + labelOffset}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight={isSelected || node.isHub ? 600 : 500}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill="var(--color-ink)"
                        paintOrder="stroke"
                        stroke="#fafaf8"
                        strokeWidth="4.5"
                        strokeLinejoin="round"
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Subtle footer guidance line inside stage */}
          <div className="px-4 py-2.5 border-t border-[var(--color-hairline)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
            <span>
              Oak seedling survival under current stand settings:{' '}
              <strong className="font-mono tabular-nums text-[var(--color-ink)]">
                {network.metrics.oakSeedlingSurvivalPct}%
              </strong>
            </span>
            <button
              type="button"
              onClick={onOpenManagement}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-ecm)] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Compare silvicultural prescriptions</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* RIGHT INSPECTOR: Selected Tree Node, Hyphal Connection, or Stand Overview */}
        <aside
          aria-label="Selected tree or fungal connection inspector"
          className="order-2 lg:order-3 bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-5"
        >
          {selectedNode ? (
            <>
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={
                        selectedNode.guild === 'ECM'
                          ? 'font-semibold text-[var(--color-ecm)]'
                          : 'font-semibold text-[var(--color-am)]'
                      }
                    >
                      {selectedNode.species.guildLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedNode.stratum}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Full network
                  </button>
                </div>
                <h2
                  className="text-xl font-medium text-[var(--color-ink)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {selectedNode.species.commonName}
                </h2>
                <p className="text-xs italic text-[var(--color-ink-muted)]">
                  {selectedNode.species.scientificName} · {selectedNode.dbhInches}&Prime; DBH
                  {selectedNode.isHub ? ' · Keystone Hub Node' : ''}
                </p>
              </div>

              <hr className="border-[var(--color-hairline)]" />

              {/* Quantitative Nutrient Flux Table */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Belowground Flux Profile
                </h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Net Carbon</dt>
                    <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                      {selectedNode.carbonFluxGrams >= 0 ? '+' : ''}
                      {selectedNode.carbonFluxGrams.toFixed(1)}{' '}
                      <span className="text-[11px] font-normal text-[var(--color-ink-faint)]">g/m²</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Nitrogen Flux</dt>
                    <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                      {selectedNode.nitrogenUptakeMg.toFixed(1)}{' '}
                      <span className="text-[11px] font-normal text-[var(--color-ink-faint)]">mg/kg</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Phosphorus</dt>
                    <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                      {selectedNode.phosphorusUptakeMg.toFixed(1)}{' '}
                      <span className="text-[11px] font-normal text-[var(--color-ink-faint)]">mg/kg</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Water / Signal</dt>
                    <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                      {selectedNode.waterTransferLiters.toFixed(1)}{' '}
                      <span className="text-[11px] font-normal text-[var(--color-ink-faint)]">L/wk</span>
                    </dd>
                  </div>
                </dl>
              </div>

              <hr className="border-[var(--color-hairline)]" />

              {/* Fungal Partners */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Primary Symbiotic Fungi
                </h3>
                <p className="text-xs italic text-[var(--color-ink-muted)] leading-relaxed">
                  {selectedNode.species.fungalPartners.join(' · ')}
                </p>
              </div>

              {/* Active Hyphal Links for this Tree */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Connected Neighbors ({connectedEdgesForSelectedNode.length})
                </h3>
                {connectedEdgesForSelectedNode.length === 0 ? (
                  <p className="text-xs text-[var(--color-ink-muted)]">
                    No active connections match the current guild or nutrient pathway filter.
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {connectedEdgesForSelectedNode.map((edge) => {
                      const otherId =
                        edge.sourceId === selectedNode.id ? edge.targetId : edge.sourceId;
                      const other = nodeMap.get(otherId);
                      if (!other) return null;
                      const metric = getEdgeLayerMetric(edge, nutrientLayer);
                      const direction =
                        edge.guild === 'Allelopathy'
                          ? 'Inhibits'
                          : edge.sourceId === selectedNode.id
                          ? 'Donor →'
                          : '← Sink';
                      return (
                        <li key={edge.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectEdge(edge.id)}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs rounded border border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)] hover:bg-[var(--color-canvas)] transition-colors cursor-pointer"
                          >
                            <span className="truncate font-medium text-[var(--color-ink)]">
                              {other.species.commonName}{' '}
                              <span className="font-normal text-[var(--color-ink-faint)]">
                                ({direction})
                              </span>
                            </span>
                            <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)] whitespace-nowrap shrink-0">
                              {metric.value}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenSpecies(selectedNode.speciesId)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Open Species Resilience Guide</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </>
          ) : selectedEdge ? (
            (() => {
              const src = nodeMap.get(selectedEdge.sourceId);
              const tgt = nodeMap.get(selectedEdge.targetId);
              return (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            selectedEdge.guild === 'ECM'
                              ? 'font-semibold text-[var(--color-ecm)]'
                              : selectedEdge.guild === 'AM'
                              ? 'font-semibold text-[var(--color-am)]'
                              : 'font-semibold text-[var(--color-alert)]'
                          }
                        >
                          {selectedEdge.guild === 'Allelopathy'
                            ? 'Allelopathic Interaction'
                            : `${selectedEdge.guild} Hyphal Bridge`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{selectedEdge.status}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Full network
                      </button>
                    </div>
                    <h2
                      className="text-lg font-medium text-[var(--color-ink)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {src?.species.commonName} → {tgt?.species.commonName}
                    </h2>
                    <p className="text-xs italic text-[var(--color-ink-muted)]">
                      {selectedEdge.fungalTaxon}
                    </p>
                  </div>

                  <hr className="border-[var(--color-hairline)]" />

                  <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                    {selectedEdge.description}
                  </p>

                  {selectedEdge.guild !== 'Allelopathy' && (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs pt-1">
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Carbon Transfer</dt>
                        <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                          {selectedEdge.carbonTransfer.toFixed(1)} g/m²
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Nitrogen Transfer</dt>
                        <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                          {selectedEdge.nitrogenTransfer.toFixed(1)} mg/kg
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Phosphorus</dt>
                        <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                          {selectedEdge.phosphorusTransfer.toFixed(1)} mg/kg
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Hydraulic / Signal</dt>
                        <dd className="font-mono tabular-nums text-sm font-medium text-[var(--color-ink)] mt-0.5">
                          {selectedEdge.waterSignalFlux.toFixed(1)} L/wk
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="flex gap-2 pt-2">
                    {src && (
                      <button
                        type="button"
                        onClick={() => handleSelectNode(src.id)}
                        className="flex-1 px-3 py-2 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-canvas)] transition-colors cursor-pointer truncate"
                      >
                        Inspect {src.species.commonName}
                      </button>
                    )}
                    {tgt && (
                      <button
                        type="button"
                        onClick={() => handleSelectNode(tgt.id)}
                        className="flex-1 px-3 py-2 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-canvas)] transition-colors cursor-pointer truncate"
                      >
                        Inspect {tgt.species.commonName}
                      </button>
                    )}
                  </div>
                </>
              );
            })()
          ) : (
            <>
              <div className="space-y-1">
                <div className="text-xs text-[var(--color-ink-muted)]">
                  Stand Network Overview · {region.shortName}
                </div>
                <h2
                  className="text-xl font-medium text-[var(--color-ink)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Dual-Guild Rhizosphere
                </h2>
                <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed pt-1">
                  Click any tree crown or curved hyphal conduit on the stand plot to inspect fungal
                  species and directional nutrient transfer.
                </p>
              </div>

              <hr className="border-[var(--color-hairline)]" />

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="text-[var(--color-ink-faint)]">ECM Bridges</dt>
                  <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ecm)] mt-0.5">
                    {ecmEdgeCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">AM Web Links</dt>
                  <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-am)] mt-0.5">
                    {amEdgeCount}
                  </dd>
                </div>
              </dl>

              <hr className="border-[var(--color-hairline)]" />

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Keystone ECM Hub Trees ({hubNodes.length})
                </h3>
                <ul className="space-y-1.5">
                  {hubNodes.map((hub) => (
                    <li key={hub.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectNode(hub.id)}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs rounded-md border border-[var(--color-hairline)] hover:border-[var(--color-ecm)]/50 hover:bg-[var(--color-canvas)] transition-colors cursor-pointer"
                      >
                        <span className="font-medium text-[var(--color-ink)] truncate">
                          {hub.species.commonName}{' '}
                          <span className="font-normal text-[var(--color-ink-faint)]">
                            · {hub.dbhInches}&Prime;
                          </span>
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[var(--color-ecm)] whitespace-nowrap shrink-0">
                          {hub.degree} links
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {jugloneEdge && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                    Rhizosphere Allelopathy
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleSelectEdge(jugloneEdge.id)}
                    className="w-full px-3 py-2 text-left text-xs rounded-md border border-[var(--color-hairline)] hover:border-[var(--color-alert)]/40 hover:bg-[var(--color-canvas)] transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-[var(--color-alert)]">
                      Inspect Black Walnut Juglone Zone →
                    </span>
                  </button>
                </div>
              )}

              <div className="pt-1 text-xs text-[var(--color-ink-muted)] leading-relaxed">
                <strong className="text-[var(--color-ink)] font-semibold">Management insight: </strong>
                {region.managementPriority}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Bottom 4-Column Quantitative Telemetry Strip */}
      <section
        aria-label="Stand ecological telemetry summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--color-hairline)] bg-[var(--color-surface)] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-hairline)]"
      >
        <div className="p-4 sm:p-5 space-y-1">
          <div className="text-xs text-[var(--color-ink-muted)]">Effective Canopy Cover</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[var(--color-ink)]">
            {network.metrics.effectiveCanopyPct.toFixed(1)}
            <span className="text-xs font-normal text-[var(--color-ink-faint)] ml-1">%</span>
          </div>
          <div className="text-xs text-[var(--color-ink-faint)]">
            {region.shortName} FIA baseline {region.canopyCoverPct.toFixed(1)}%
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="text-xs text-[var(--color-ink-muted)]">ECM / AM Guild Ratio</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[var(--color-ink)]">
            {network.metrics.ecmNodeSharePct}
            <span className="text-xs font-normal text-[var(--color-ink-faint)] mx-1">:</span>
            {network.metrics.amNodeSharePct}
            <span className="text-xs font-normal text-[var(--color-ink-faint)] ml-1">%</span>
          </div>
          <div className="text-xs text-[var(--color-ink-faint)]">
            Active overstory &amp; midstory stems
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="text-xs text-[var(--color-ink-muted)]">Hyphal Network Density</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[var(--color-ink)]">
            {network.metrics.activeHyphalLinks}
            <span className="text-xs font-normal text-[var(--color-ink-faint)] ml-1.5">links</span>
          </div>
          <div className="text-xs text-[var(--color-ink-faint)] font-mono tabular-nums">
            {network.metrics.networkDensityPct.toFixed(1)}% density · {hubCount} hub trees
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1">
          <div className="text-xs text-[var(--color-ink-muted)]">Soil Carbon &amp; N Cycle (MANE)</div>
          <div className="font-mono tabular-nums text-2xl font-semibold text-[var(--color-ink)]">
            {network.metrics.soilCarbonStabilityPct}
            <span className="text-xs font-normal text-[var(--color-ink-faint)] ml-1">% C stability</span>
          </div>
          <div className={`text-xs font-medium ${statusTextClass}`}>
            {statusGlyph} {network.metrics.nitrificationRiskLabel}
          </div>
        </div>
      </section>
    </div>
  );
};
