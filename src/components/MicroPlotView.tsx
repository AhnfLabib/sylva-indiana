import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { FungalGuild, NutrientLayer } from '../data/indianaForestData';
import { ProjectedCounty } from '../utils/countyGeoNetwork';
import {
  MicroHyphalLink,
  MicroSeason,
  MicroTree,
  PLOT_SIZE_METERS,
  buildMicroPlot,
} from '../utils/microPlotEngine';
import { SimulationParams } from '../utils/networkEngine';

interface MicroPlotViewProps {
  county: ProjectedCounty;
  params: SimulationParams;
  guildFilter: 'all' | FungalGuild;
  nutrientLayer: NutrientLayer;
  onChangeParams: (next: SimulationParams) => void;
  onBackToCountyMap: () => void;
  onOpenSpecies: (speciesId: string) => void;
  onOpenLearn: () => void;
}

type MicroVisualMode = 'plan' | 'cross-section';

const SHORT_LABELS: Record<string, string> = {
  'white-oak': 'W. Oak',
  'northern-red-oak': 'R. Oak',
  'tulip-poplar': 'T. Poplar',
  'sugar-maple': 'S. Maple',
  'shagbark-hickory': 'Hickory',
  'american-beech': 'Beech',
  'black-walnut': 'Walnut',
  'american-sycamore': 'Sycamore',
};

const SEASONS: Array<{ id: MicroSeason; label: string }> = [
  { id: 'spring-flush', label: 'Spring Flush' },
  { id: 'summer-drought', label: 'Summer Drought' },
  { id: 'autumn-mast', label: 'Autumn Mast' },
];

const SVG_SIZE = 680;
const PAD = 52;
const PLOT_PX = SVG_SIZE - PAD * 2;
const PX_PER_METER = PLOT_PX / PLOT_SIZE_METERS;

function toSvgX(meters: number): number {
  return PAD + meters * PX_PER_METER;
}

function toSvgY(meters: number): number {
  return PAD + meters * PX_PER_METER;
}

function buildHyphalCurve(x1: number, y1: number, x2: number, y2: number, idx: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = (idx % 2 === 0 ? 1 : -1) * Math.min(22, len * 0.14);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export const MicroPlotView: React.FC<MicroPlotViewProps> = ({
  county,
  params,
  guildFilter,
  nutrientLayer,
  onChangeParams,
  onBackToCountyMap,
  onOpenSpecies,
  onOpenLearn,
}) => {
  const [season, setSeason] = useState<MicroSeason>('summer-drought');
  const [visualMode, setVisualMode] = useState<MicroVisualMode>('plan');
  const [showCrowns, setShowCrowns] = useState<boolean>(true);
  const [showRootZones, setShowRootZones] = useState<boolean>(true);
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [selectedTreeId, setSelectedTreeId] = useState<string | null>(null);
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(null);

  const plot = useMemo(
    () => buildMicroPlot(county, params, season),
    [county, params, season]
  );

  // Default to the primary hub tree whenever county changes
  useEffect(() => {
    const primaryHub = plot.trees.find((t) => t.isHub) ?? plot.trees[0] ?? null;
    setSelectedTreeId(primaryHub ? primaryHub.id : null);
    setSelectedLinkId(null);
  }, [county.fips, plot.trees.length]);

  const treeMap = useMemo(
    () => new Map<string, MicroTree>(plot.trees.map((t) => [t.id, t])),
    [plot.trees]
  );

  const visibleLinks = useMemo(() => {
    return plot.links.filter((link) => {
      if (guildFilter !== 'all' && link.guild !== guildFilter) return false;
      if (nutrientLayer === 'all') return true;
      if (link.guild === 'Allelopathy') return false;
      if (nutrientLayer === 'carbon') return link.carbonGramsWk >= 5;
      if (nutrientLayer === 'nitrogen') return link.nitrogenMgKg >= 10;
      if (nutrientLayer === 'phosphorus') return link.phosphorusMgKg >= 5;
      if (nutrientLayer === 'water') return link.waterLitersWk >= 4;
      return true;
    });
  }, [plot.links, guildFilter, nutrientLayer]);

  const selectedTree = useMemo(() => {
    if (selectedTreeId && treeMap.has(selectedTreeId)) {
      return treeMap.get(selectedTreeId) ?? null;
    }
    return plot.trees[0] ?? null;
  }, [selectedTreeId, treeMap, plot.trees]);

  const selectedLink = useMemo(
    () => (selectedLinkId ? visibleLinks.find((l) => l.id === selectedLinkId) ?? null : null),
    [selectedLinkId, visibleLinks]
  );

  // Direct neighbor links for the active focal tree
  const neighborLinksForSelected = useMemo(() => {
    if (!selectedTree) return [];
    return plot.links
      .filter((l) => l.sourceId === selectedTree.id || l.targetId === selectedTree.id)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [selectedTree, plot.links]);

  const highlightedIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedLink) {
      set.add(selectedLink.sourceId);
      set.add(selectedLink.targetId);
    } else if (selectedTree) {
      set.add(selectedTree.id);
      for (const l of neighborLinksForSelected) {
        set.add(l.sourceId);
        set.add(l.targetId);
      }
    }
    return set;
  }, [selectedTree, selectedLink, neighborLinksForSelected]);

  // Trees displayed in the Soil & Canopy Cross-Section view (selected focal tree + up to 3 nearest neighbors)
  const crossSectionTrees = useMemo(() => {
    if (!selectedTree) return plot.trees.slice(0, 4);
    const neighbors: MicroTree[] = [];
    for (const l of neighborLinksForSelected) {
      const otherId = l.sourceId === selectedTree.id ? l.targetId : l.sourceId;
      const other = treeMap.get(otherId);
      if (other && !neighbors.some((n) => n.id === other.id)) {
        neighbors.push(other);
      }
      if (neighbors.length >= 3) break;
    }
    // Fill with nearest remaining plot trees if fewer than 3 direct connections
    if (neighbors.length < 3) {
      const others = plot.trees
        .filter((t) => t.id !== selectedTree.id && !neighbors.some((n) => n.id === t.id))
        .sort(
          (a, b) =>
            Math.hypot(a.xMeters - selectedTree.xMeters, a.yMeters - selectedTree.yMeters) -
            Math.hypot(b.xMeters - selectedTree.xMeters, b.yMeters - selectedTree.yMeters)
        );
      for (const o of others) {
        neighbors.push(o);
        if (neighbors.length >= 3) break;
      }
    }
    // Order left-to-right by xMeters for faithful spatial continuity
    return [selectedTree, ...neighbors].sort((a, b) => a.xMeters - b.xMeters);
  }, [selectedTree, neighborLinksForSelected, treeMap, plot.trees]);

  const getLinkColor = (link: MicroHyphalLink): string => {
    if (link.guild === 'Allelopathy') return 'var(--color-alert)';
    if (nutrientLayer === 'water') return 'var(--color-flux)';
    return link.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
  };

  return (
    <div
      data-testid="micro-plot-stage"
      className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start"
    >
      {/* LEFT STAGE: 30m x 30m Metered Micro-Plot OR Above/Below-Ground Soil Cross-Section */}
      <section
        aria-label={`30 by 30 meter micro-plot in ${plot.countyName} County`}
        className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg overflow-hidden flex flex-col"
      >
        {/* Top Micro-Plot Controls Bar */}
        <div className="px-4 py-3 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToCountyMap}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>County Map</span>
            </button>

            <div
              role="group"
              aria-label="Micro-plot visual perspective"
              className="flex items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md"
            >
              <button
                type="button"
                aria-pressed={visualMode === 'plan'}
                onClick={() => setVisualMode('plan')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  visualMode === 'plan'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                30×30m Plan Map
              </button>
              <button
                type="button"
                aria-pressed={visualMode === 'cross-section'}
                onClick={() => setVisualMode('cross-section')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  visualMode === 'cross-section'
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                Soil Cross-Section
              </button>
            </div>
          </div>

          {/* Season Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Season ecological conditions"
              className="flex items-center gap-0.5 p-0.5 bg-[var(--color-surface-subtle)] rounded-md"
            >
              {SEASONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={season === s.id}
                  onClick={() => setSeason(s.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    season === s.id
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {visualMode === 'plan' && (
              <>
                <button
                  type="button"
                  aria-pressed={showCrowns}
                  onClick={() => setShowCrowns((p) => !p)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                    showCrowns
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-hairline-strong)]'
                      : 'bg-transparent text-[var(--color-ink-faint)] border-[var(--color-hairline)]'
                  }`}
                >
                  Crowns
                </button>
                <button
                  type="button"
                  aria-pressed={showRootZones}
                  onClick={() => setShowRootZones((p) => !p)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                    showRootZones
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-hairline-strong)]'
                      : 'bg-transparent text-[var(--color-ink-faint)] border-[var(--color-hairline)]'
                  }`}
                >
                  Roots
                </button>
              </>
            )}

            <button
              type="button"
              aria-label={animateFlow ? 'Pause nutrient flow pulses' : 'Play nutrient flow pulses'}
              onClick={() => setAnimateFlow((p) => !p)}
              className="w-7 h-7 flex items-center justify-center bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              {animateFlow ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Sub-Header Plot Metadata Bar (Clean unboxed metadata) */}
        <div className="px-4 py-2 border-b border-[var(--color-hairline)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[var(--color-ink)]">{plot.plotLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{plot.soilSeries}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 font-mono tabular-nums text-[11px]">
            <span>Elev {plot.elevationFeet} ft</span>
            <span aria-hidden="true">·</span>
            <span>Soil pH {plot.meanSoilPh.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span>OM {plot.organicMatterPct.toFixed(1)}%</span>
            <span aria-hidden="true">·</span>
            <span>Moisture {plot.soilMoisturePct}%</span>
          </div>
        </div>

        {/* Interactive Visualization Area */}
        <div className="relative bg-[var(--color-canvas)]">
          {visualMode === 'plan' ? (
            <svg
              viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
              role="img"
              aria-label={`Top-down 30m by 30m forest micro-plot in ${plot.countyName} County showing ${plot.trees.length} individual trees and ${visibleLinks.length} mycorrhizal bridges`}
              className="w-full h-[540px] sm:h-[600px] block select-none"
            >
              {/* Plot Boundary Frame */}
              <rect
                x={PAD}
                y={PAD}
                width={PLOT_PX}
                height={PLOT_PX}
                fill="#f6f6f2"
                stroke="#d2d5cd"
                strokeWidth={1.2}
              />

              {/* Metered 5m Coordinate Grid */}
              <g pointerEvents="none">
                {[0, 5, 10, 15, 20, 25, 30].map((m) => {
                  const pos = toSvgX(m);
                  return (
                    <g key={m}>
                      <line
                        x1={pos}
                        y1={PAD}
                        x2={pos}
                        y2={PAD + PLOT_PX}
                        stroke="#e5e7df"
                        strokeWidth={m % 10 === 0 ? 1 : 0.65}
                        strokeDasharray={m % 10 === 0 ? undefined : '2 3'}
                      />
                      <line
                        x1={PAD}
                        y1={pos}
                        x2={PAD + PLOT_PX}
                        y2={pos}
                        stroke="#e5e7df"
                        strokeWidth={m % 10 === 0 ? 1 : 0.65}
                        strokeDasharray={m % 10 === 0 ? undefined : '2 3'}
                      />
                      <text
                        x={pos}
                        y={PAD - 12}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#7e857c"
                      >
                        {m}m
                      </text>
                      <text
                        x={PAD - 10}
                        y={pos + 3.5}
                        textAnchor="end"
                        fontSize={10}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#7e857c"
                      >
                        {m}m
                      </text>
                    </g>
                  );
                })}
                <text
                  x={PAD + PLOT_PX}
                  y={SVG_SIZE - 16}
                  textAnchor="end"
                  fontSize={10}
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#6e756c"
                >
                  900 m² (30 m × 30 m) · Click any tree or hyphal bridge
                </text>
              </g>

              {/* Layer 1: Lateral Fine-Root Exploration Zones */}
              {showRootZones && (
                <g pointerEvents="none">
                  {plot.trees.map((tree) => {
                    const isFocused = highlightedIds.has(tree.id);
                    const rx = tree.rootRadiusMeters * PX_PER_METER;
                    const color =
                      tree.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
                    return (
                      <circle
                        key={`root-${tree.id}`}
                        cx={toSvgX(tree.xMeters)}
                        cy={toSvgY(tree.yMeters)}
                        r={Math.min(rx, PLOT_PX * 0.36)}
                        fill="none"
                        stroke={color}
                        strokeWidth={isFocused ? 1.15 : 0.7}
                        strokeOpacity={isFocused ? 0.38 : 0.14}
                        strokeDasharray="3 4"
                      />
                    );
                  })}
                </g>
              )}

              {/* Layer 2: Scaled Above-Ground Canopy Crown Drip-Lines */}
              {showCrowns && (
                <g pointerEvents="none">
                  {plot.trees.map((tree) => {
                    const isFocused = highlightedIds.has(tree.id);
                    const cr = tree.crownRadiusMeters * PX_PER_METER;
                    const fill =
                      tree.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
                    return (
                      <circle
                        key={`crown-${tree.id}`}
                        cx={toSvgX(tree.xMeters)}
                        cy={toSvgY(tree.yMeters)}
                        r={cr}
                        fill={fill}
                        fillOpacity={isFocused ? 0.13 : 0.055}
                        stroke={fill}
                        strokeWidth={isFocused ? 1 : 0.6}
                        strokeOpacity={isFocused ? 0.42 : 0.18}
                      />
                    );
                  })}
                </g>
              )}

              {/* Layer 3: Multi-Strand Subsurface Mycorrhizal Hyphal Bridges */}
              <g>
                {visibleLinks.map((link, idx) => {
                  const src = treeMap.get(link.sourceId);
                  const tgt = treeMap.get(link.targetId);
                  if (!src || !tgt) return null;

                  const x1 = toSvgX(src.xMeters);
                  const y1 = toSvgY(src.yMeters);
                  const x2 = toSvgX(tgt.xMeters);
                  const y2 = toSvgY(tgt.yMeters);
                  const d = buildHyphalCurve(x1, y1, x2, y2, idx);
                  const isLinkSelected = selectedLink?.id === link.id;
                  const isIncident =
                    selectedTree !== null &&
                    !selectedLink &&
                    (link.sourceId === selectedTree.id || link.targetId === selectedTree.id);
                  const isDimmed =
                    (selectedLink !== null && !isLinkSelected) ||
                    (selectedTree !== null && !selectedLink && !isIncident);

                  const color = getLinkColor(link);
                  const strokeW = link.guild === 'Allelopathy' ? 1.5 : 1.3 + link.strength * 2.2;

                  return (
                    <g
                      key={link.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${link.guild} hyphal bridge (${link.fungalTaxon}, ${link.distanceMeters} meters) between ${src.tag} ${src.species.commonName} and ${tgt.tag} ${tgt.species.commonName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLinkId((prev) => (prev === link.id ? null : link.id));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLinkId(link.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                      style={{ opacity: isDimmed ? 0.2 : 1 }}
                    >
                      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
                      <path
                        d={d}
                        fill="none"
                        stroke={color}
                        strokeWidth={isLinkSelected ? strokeW * 1.45 : strokeW}
                        strokeOpacity={link.guild === 'Allelopathy' ? 0.78 : 0.34}
                        strokeDasharray={link.guild === 'Allelopathy' ? '3 4' : undefined}
                      />
                      {link.guild !== 'Allelopathy' && (
                        <path
                          d={d}
                          fill="none"
                          stroke={color}
                          strokeWidth={Math.max(1.2, strokeW * 0.75)}
                          strokeOpacity={isLinkSelected || isIncident ? 0.96 : 0.7}
                          strokeDasharray="5 6"
                          style={
                            animateFlow
                              ? {
                                  animation: `hyphalFlow ${link.strength > 0.55 ? '1.7s' : '2.8s'} linear infinite`,
                                }
                              : undefined
                          }
                        />
                      )}
                      {(isLinkSelected || isIncident) && (
                        <text
                          x={(x1 + x2) / 2}
                          y={(y1 + y2) / 2 - 4}
                          textAnchor="middle"
                          fontSize={9}
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#171916"
                          paintOrder="stroke"
                          stroke="#fafaf8"
                          strokeWidth={3.5}
                          pointerEvents="none"
                        >
                          {link.distanceMeters.toFixed(1)}m
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Layer 4: Individual Trees (Trunks Scaled to Real DBH + Tag Labels) */}
              <g>
                {plot.trees.map((tree) => {
                  const cx = toSvgX(tree.xMeters);
                  const cy = toSvgY(tree.yMeters);
                  const guildHidden = guildFilter !== 'all' && tree.guild !== guildFilter;
                  const isSelected = selectedTree?.id === tree.id && !selectedLink;
                  const isHighlighted = highlightedIds.has(tree.id);
                  const isDimmed = guildHidden || !isHighlighted;

                  const accent =
                    tree.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
                  const softFill =
                    tree.guild === 'ECM' ? 'var(--color-ecm-soft)' : 'var(--color-am-soft)';
                  const r = 6.5 + Math.sqrt(tree.dbhInches) * 1.65;

                  return (
                    <g
                      key={tree.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect micro-tree ${tree.tag} ${tree.species.commonName} (${tree.guild}, ${tree.dbhInches} inch DBH, ${tree.ageYears} years old)`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLinkId(null);
                        setSelectedTreeId(tree.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLinkId(null);
                          setSelectedTreeId(tree.id);
                        }
                      }}
                      className="cursor-pointer focus:outline-none transition-opacity duration-150"
                      style={{ opacity: isDimmed ? 0.3 : 1 }}
                    >
                      <circle cx={cx} cy={cy} r={r + 5} fill="transparent" />
                      {tree.isHub && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r + 4.5}
                          fill="none"
                          stroke={accent}
                          strokeWidth={1.15}
                          strokeOpacity={0.6}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={softFill}
                        stroke={accent}
                        strokeWidth={isSelected ? 2.4 : 1.5}
                        strokeDasharray={tree.guild === 'AM' ? '3.5 2.5' : undefined}
                      />
                      <circle cx={cx} cy={cy} r={Math.max(2.6, r * 0.34)} fill={accent} />

                      {isSelected && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r + 8.5}
                          fill="none"
                          stroke="#171916"
                          strokeWidth={1.35}
                          strokeDasharray="3 3"
                        />
                      )}

                      <text
                        x={cx}
                        y={cy + r + 13}
                        textAnchor="middle"
                        fontSize={10.5}
                        fontWeight={isSelected || tree.isHub ? 600 : 500}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill="#171916"
                        paintOrder="stroke"
                        stroke="#fafaf8"
                        strokeWidth={3.8}
                        pointerEvents="none"
                      >
                        {SHORT_LABELS[tree.speciesId] ?? tree.species.commonName}
                      </text>
                      <text
                        x={cx}
                        y={cy + r + 23.5}
                        textAnchor="middle"
                        fontSize={8.8}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#5d645b"
                        paintOrder="stroke"
                        stroke="#fafaf8"
                        strokeWidth={3.2}
                        pointerEvents="none"
                      >
                        {tree.tag} · {tree.dbhInches.toFixed(0)}&Prime;
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          ) : (
            /* ABOVE & BELOW-GROUND VERTICAL SOIL & CANOPY CROSS-SECTION */
            <svg
              viewBox="0 0 760 560"
              role="img"
              aria-label={`Vertical canopy and soil horizon cross-section through ${selectedTree?.species.commonName ?? 'focal tree'} and connected neighbors`}
              className="w-full h-[540px] sm:h-[600px] block select-none"
            >
              {/* Atmospheric Canopy Zone (+35m down to 0m ground line at y=250) */}
              <rect x={0} y={0} width={760} height={250} fill="#fafaf8" />

              {/* Soil Horizons */}
              {/* O-Horizon (Leaf litter: 250 - 270) */}
              <rect x={0} y={250} width={760} height={22} fill="#e6dfd2" />
              {/* A-Horizon (Topsoil & Hyphal Mat: 272 - 348) */}
              <rect x={0} y={272} width={760} height={78} fill="#d6cbb9" />
              {/* B-Horizon (Clay Subsoil: 350 - 455) */}
              <rect x={0} y={350} width={760} height={105} fill="#c8b9a3" />
              {/* C-Horizon (Deep Taproot & Hydraulic Lift Moisture Zone: 455 - 560) */}
              <rect x={0} y={455} width={760} height={105} fill="#b8c4c7" fillOpacity={0.62} />

              {/* Horizon Divider Hairlines & Depth Scale Labels */}
              <g pointerEvents="none" fontFamily="IBM Plex Mono, monospace" fontSize={9.5} fill="#4b5049">
                <line x1={0} y1={250} x2={760} y2={250} stroke="#6d6456" strokeWidth={1.4} />
                <text x={14} y={264}>O · Leaf Litter (0–6 cm)</text>

                <line x1={0} y1={272} x2={760} y2={272} stroke="#a69882" strokeWidth={0.8} strokeDasharray="3 3" />
                <text x={14} y={288}>A · Topsoil &amp; Mycorrhizal Hyphal Mat (6–28 cm)</text>

                <line x1={0} y1={350} x2={760} y2={350} stroke="#9c8d77" strokeWidth={0.8} strokeDasharray="3 3" />
                <text x={14} y={367}>B · Clay-Loam Subsoil (28–120 cm)</text>

                <line x1={0} y1={455} x2={760} y2={455} stroke="#7b8f96" strokeWidth={0.9} strokeDasharray="4 4" />
                <text x={14} y={473} fill="#25546e">
                  C · Deep Moisture &amp; Hydraulic Lift Reservoir (1.2–3.0 m)
                </text>

                {/* Above-ground height ticks */}
                <text x={14} y={40} fill="#7e857c">+100 ft Canopy</text>
                <line x1={110} y1={36} x2={746} y2={36} stroke="#e7e8e2" strokeWidth={0.7} />
                <text x={14} y={145} fill="#7e857c">+50 ft Midstory</text>
                <line x1={115} y1={141} x2={746} y2={141} stroke="#e7e8e2" strokeWidth={0.7} />
                <text x={14} y={244} fill="#5c625a">0 ft Forest Floor</text>
              </g>

              {/* Underground Hyphal Bridges Connecting Cross-Section Trees */}
              {(() => {
                const slotPositions = new Map<string, number>();
                const count = crossSectionTrees.length;
                const startX = 165;
                const endX = 655;
                crossSectionTrees.forEach((t, i) => {
                  const x =
                    count <= 1
                      ? 410
                      : startX + (i / (count - 1)) * (endX - startX);
                  slotPositions.set(t.id, x);
                });

                const crossLinks = plot.links.filter(
                  (l) => slotPositions.has(l.sourceId) && slotPositions.has(l.targetId)
                );

                return (
                  <>
                    {/* Horizontal fungal strands weaving through A-Horizon (y = 290..358) */}
                    {crossLinks.map((link, idx) => {
                      const x1 = slotPositions.get(link.sourceId) ?? 300;
                      const x2 = slotPositions.get(link.targetId) ?? 500;
                      const yDepth = 290 + (idx % 4) * 24;
                      const midX = (x1 + x2) / 2;
                      const curveDrop = 16 + (idx % 2) * 8;
                      const pathD = `M ${x1} ${yDepth} Q ${midX} ${yDepth + curveDrop} ${x2} ${yDepth}`;
                      const color = getLinkColor(link);
                      const shortTaxon = link.fungalTaxon.split(' ')[0];
                      return (
                        <g
                          key={`cs-link-${link.id}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`Inspect subsurface ${link.fungalTaxon} bridge`}
                          onClick={() => setSelectedLinkId((p) => (p === link.id ? null : link.id))}
                          className="cursor-pointer focus:outline-none"
                        >
                          <path d={pathD} fill="none" stroke="transparent" strokeWidth={12} />
                          <path
                            d={pathD}
                            fill="none"
                            stroke={color}
                            strokeWidth={2.2}
                            strokeOpacity={0.35}
                          />
                          {link.guild !== 'Allelopathy' && (
                            <path
                              d={pathD}
                              fill="none"
                              stroke={color}
                              strokeWidth={1.8}
                              strokeDasharray="5 5"
                              style={
                                animateFlow
                                  ? { animation: 'hyphalFlow 2s linear infinite' }
                                  : undefined
                              }
                            />
                          )}
                          <text
                            x={midX}
                            y={yDepth + curveDrop + 4}
                            textAnchor="middle"
                            fontSize={8.8}
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#171916"
                            paintOrder="stroke"
                            stroke="#d6cbb9"
                            strokeWidth={3.2}
                            pointerEvents="none"
                          >
                            {shortTaxon} · {link.distanceMeters.toFixed(1)}m
                          </text>
                        </g>
                      );
                    })}

                    {/* Render Each Tree's Canopy, Trunk, Lateral Roots & Deep Taproot */}
                    {crossSectionTrees.map((tree) => {
                      const x = slotPositions.get(tree.id) ?? 410;
                      const isFocal = selectedTree?.id === tree.id;
                      const trunkHeightPx = Math.min(168, Math.max(46, tree.heightFeet * 1.56));
                      const crownRy = Math.min(48, Math.max(18, trunkHeightPx * 0.32));
                      const crownRx = Math.min(68, Math.max(24, tree.crownRadiusMeters * 11));
                      const crownCenterY = 250 - trunkHeightPx + crownRy * 0.45;
                      const crownTopEdgeY = crownCenterY - crownRy;
                      const trunkW = Math.min(18, Math.max(4.5, tree.dbhInches * 0.45));
                      const taprootEndY = 250 + Math.min(265, tree.rootDepthMeters * 86);
                      const accent =
                        tree.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';

                      return (
                        <g
                          key={`cs-tree-${tree.id}`}
                          role="button"
                          tabIndex={0}
                          aria-label={`Focus cross-section on ${tree.tag} ${tree.species.commonName}`}
                          onClick={() => {
                            setSelectedLinkId(null);
                            setSelectedTreeId(tree.id);
                          }}
                          className="cursor-pointer focus:outline-none"
                        >
                          {/* Deep Taproot + Hydraulic Lift Arrows (when deep taproot reaches C-horizon) */}
                          <path
                            d={`M ${x} 252 Q ${x - 6} ${(252 + taprootEndY) / 2} ${x + 3} ${taprootEndY}`}
                            fill="none"
                            stroke="#5a4734"
                            strokeWidth={Math.max(1.8, trunkW * 0.28)}
                            strokeLinecap="round"
                          />
                          {/* Lateral Fine Roots in A/B Horizon */}
                          <path
                            d={`M ${x} 262 Q ${x - 36} 285 ${x - 68} 298 M ${x} 264 Q ${x + 38} 286 ${x + 68} 302 M ${x} 285 Q ${x - 28} 325 ${x - 48} 342 M ${x} 285 Q ${x + 28} 324 ${x + 50} 340`}
                            fill="none"
                            stroke="#6c5842"
                            strokeWidth={1.3}
                            strokeOpacity={0.75}
                          />

                          {/* Hydraulic Lift Upward Water Flow Indicator on Deep ECM Taproots */}
                          {tree.rootDepthMeters >= 2.2 && (
                            <path
                              d={`M ${x + 9} ${taprootEndY - 8} L ${x + 9} 296`}
                              fill="none"
                              stroke="var(--color-flux)"
                              strokeWidth={1.6}
                              strokeDasharray="4 4"
                              style={
                                animateFlow
                                  ? { animation: 'hyphalFlow 2.2s linear infinite reverse' }
                                  : undefined
                              }
                            />
                          )}

                          {/* Trunk */}
                          <rect
                            x={x - trunkW / 2}
                            y={crownCenterY + crownRy * 0.15}
                            width={trunkW}
                            height={250 - (crownCenterY + crownRy * 0.15)}
                            rx={2}
                            fill={isFocal ? '#4a3d31' : '#6e6256'}
                          />

                          {/* Crown Silhouette */}
                          <ellipse
                            cx={x}
                            cy={crownCenterY}
                            rx={crownRx}
                            ry={crownRy}
                            fill={accent}
                            fillOpacity={isFocal ? 0.24 : 0.12}
                            stroke={accent}
                            strokeWidth={isFocal ? 2 : 1.2}
                            strokeDasharray={tree.guild === 'AM' ? '4 3' : undefined}
                          />

                          {/* Phloem Sugar Downward Flow Line on Focal Tree */}
                          {isFocal && (
                            <path
                              d={`M ${x - trunkW / 2 - 5} ${crownCenterY + crownRy * 0.55} L ${x - trunkW / 2 - 5} 288`}
                              fill="none"
                              stroke={accent}
                              strokeWidth={1.6}
                              strokeDasharray="4 4"
                              style={
                                animateFlow
                                  ? { animation: 'hyphalFlow 1.8s linear infinite' }
                                  : undefined
                              }
                            />
                          )}

                          {/* Clean Label Positioned Strictly Above Crown Outline */}
                          <text
                            x={x}
                            y={Math.max(18, crownTopEdgeY - 18)}
                            textAnchor="middle"
                            fontSize={10.5}
                            fontWeight={isFocal ? 700 : 500}
                            fontFamily="Plus Jakarta Sans, sans-serif"
                            fill="#171916"
                            paintOrder="stroke"
                            stroke="#fafaf8"
                            strokeWidth={3.5}
                          >
                            {tree.tag} · {SHORT_LABELS[tree.speciesId] ?? tree.species.commonName}
                          </text>
                          <text
                            x={x}
                            y={Math.max(30, crownTopEdgeY - 6)}
                            textAnchor="middle"
                            fontSize={8.8}
                            fontFamily="IBM Plex Mono, monospace"
                            fill="#5c625a"
                            paintOrder="stroke"
                            stroke="#fafaf8"
                            strokeWidth={3}
                          >
                            {tree.heightFeet} ft · Root {tree.rootDepthMeters.toFixed(1)}m
                          </text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          )}
        </div>

        {/* Bottom Micro-Plot Legend & Soil Horizon Strip */}
        <div className="px-4 py-3 border-t border-[var(--color-hairline)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-ink-muted)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="font-semibold text-[var(--color-ecm)]">Solid ring</strong> · ECM
              Oak / Hickory / Beech
            </span>
            <span>
              <strong className="font-semibold text-[var(--color-am)]">Dashed ring</strong> · AM
              Maple / Poplar / Walnut
            </span>
            <span>
              <strong className="font-semibold text-[var(--color-flux)]">Blue flow</strong> ·
              Hydraulic lift water
            </span>
          </div>
          <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-faint)]">
            {plot.trees.length} stems · {visibleLinks.length} hyphal bridges
          </span>
        </div>
      </section>

      {/* RIGHT PANEL: Ultra-Detailed Individual Tree Physiological & Microbiome Dossier */}
      <aside
        aria-label="Individual tree biometrics, fungal microbiome, and neighbor exchange ledger"
        className="space-y-5"
      >
        {selectedLink ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-4">
            {(() => {
              const src = treeMap.get(selectedLink.sourceId);
              const tgt = treeMap.get(selectedLink.targetId);
              return (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={
                          selectedLink.guild === 'ECM'
                            ? 'font-semibold text-[var(--color-ecm)]'
                            : selectedLink.guild === 'AM'
                            ? 'font-semibold text-[var(--color-am)]'
                            : 'font-semibold text-[var(--color-alert)]'
                        }
                      >
                        {selectedLink.guild === 'Allelopathy'
                          ? 'Allelopathic Root Zone'
                          : `${selectedLink.guild} Micro-Hyphal Bridge`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedLinkId(null)}
                        className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] underline underline-offset-2 cursor-pointer"
                      >
                        Back to tree
                      </button>
                    </div>
                    <h2
                      className="text-lg font-medium text-[var(--color-ink)]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {selectedLink.directionLabel}
                    </h2>
                    <p className="text-xs italic text-[var(--color-ink-muted)]">
                      {selectedLink.fungalTaxon} · {selectedLink.distanceMeters.toFixed(1)} m span ·
                      Depth ~{selectedLink.soilHorizonDepthCm} cm
                    </p>
                  </div>

                  <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed border-t border-[var(--color-hairline)] pt-3">
                    {selectedLink.mechanismPlain}
                  </p>

                  {selectedLink.guild !== 'Allelopathy' && (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-[var(--color-hairline)] text-xs">
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Carbon Routed</dt>
                        <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                          {selectedLink.carbonGramsWk.toFixed(1)} g C/wk
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Nitrogen Trade</dt>
                        <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                          {selectedLink.nitrogenMgKg.toFixed(1)} mg/kg
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Phosphorus</dt>
                        <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                          {selectedLink.phosphorusMgKg.toFixed(1)} mg/kg
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--color-ink-faint)]">Water / Signal</dt>
                        <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-flux)] mt-0.5">
                          {selectedLink.waterLitersWk.toFixed(1)} L/wk
                        </dd>
                      </div>
                    </dl>
                  )}

                  <div className="flex gap-2 pt-2">
                    {src && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLinkId(null);
                          setSelectedTreeId(src.id);
                        }}
                        className="flex-1 px-2.5 py-2 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] cursor-pointer truncate"
                      >
                        Inspect {src.tag}
                      </button>
                    )}
                    {tgt && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLinkId(null);
                          setSelectedTreeId(tgt.id);
                        }}
                        className="flex-1 px-2.5 py-2 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] cursor-pointer truncate"
                      >
                        Inspect {tgt.tag}
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        ) : selectedTree ? (
          <>
            {/* Card 1: Individual Tree Physiological Profile */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums text-[var(--color-ink-muted)]">
                    Tree {selectedTree.tag} · {selectedTree.stratum}
                  </span>
                  <span
                    className={`font-medium ${
                      selectedTree.healthStatus === 'Stressed'
                        ? 'text-[var(--color-alert)]'
                        : selectedTree.healthStatus === 'Thriving'
                        ? 'text-[var(--color-ecm)]'
                        : 'text-[var(--color-ink-muted)]'
                    }`}
                  >
                    {selectedTree.healthStatus === 'Stressed'
                      ? '▲ Stressed'
                      : selectedTree.healthStatus === 'Thriving'
                      ? '● Thriving'
                      : '● Balanced'}
                  </span>
                </div>

                <h2
                  className="text-2xl font-medium text-[var(--color-ink)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {selectedTree.species.commonName}
                </h2>
                <p className="text-xs italic text-[var(--color-ink-muted)]">
                  {selectedTree.species.scientificName} · {selectedTree.species.guildLabel}
                </p>
              </div>

              {/* Plain-English Ecological Role for Newcomers */}
              <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed pt-3 border-t border-[var(--color-hairline)]">
                {selectedTree.plainEnglishRole}
              </p>

              {/* Individual Tree Biometrics Grid */}
              <dl className="grid grid-cols-3 gap-x-3 gap-y-3 pt-3 border-t border-[var(--color-hairline)] text-xs">
                <div>
                  <dt className="text-[var(--color-ink-faint)]">Est. Age</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                    {selectedTree.ageYears} yrs
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">Trunk DBH</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                    {selectedTree.dbhInches.toFixed(1)}&Prime;
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">Height</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                    {selectedTree.heightFeet} ft
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">Crown Width</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                    {(selectedTree.crownRadiusMeters * 6.56).toFixed(0)} ft
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">Biomass</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                    {(selectedTree.biomassLbs / 1000).toFixed(1)}k lb
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--color-ink-faint)]">C Capture</dt>
                  <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ecm)] mt-0.5">
                    +{selectedTree.annualCarbonKg.toFixed(0)} kg/yr
                  </dd>
                </div>
              </dl>

              {/* Rhizosphere & Fungal Microbiome Breakdown */}
              <div className="pt-3 border-t border-[var(--color-hairline)] space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                    Root-Zone Fungal Microbiome
                  </h3>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)]">
                    {selectedTree.rootColonizationPct}% tips · {selectedTree.hyphalDensityKmPerM2.toFixed(1)} km/m²
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedTree.fungalMicrobiome.map((fungus) => (
                    <div key={fungus.taxon} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="italic font-medium text-[var(--color-ink)]">
                          {fungus.taxon}
                        </span>
                        <span className="font-mono tabular-nums text-[var(--color-ink-muted)]">
                          {fungus.sharePct}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-[var(--color-surface-subtle)] rounded-xs overflow-hidden">
                        <div
                          className={`h-full ${
                            selectedTree.guild === 'ECM'
                              ? 'bg-[var(--color-ecm)]'
                              : 'bg-[var(--color-am)]'
                          }`}
                          style={{ width: `${fungus.sharePct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--color-ink-faint)] leading-snug">
                        {fungus.role}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-[var(--color-ink-muted)] font-mono tabular-nums">
                  <span>Soil pH {selectedTree.rhizospherePh.toFixed(1)}</span>
                  <span>Litter C:N {selectedTree.litterCnRatio}:1</span>
                  <span>LAI {selectedTree.leafAreaIndex.toFixed(1)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenSpecies(selectedTree.speciesId)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>Species Profile</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenLearn}
                  className="px-3 py-2 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Learn Terms
                </button>
              </div>
            </div>

            {/* Card 2: Direct Neighbor Exchange Ledger */}
            <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Connected Neighbors ({neighborLinksForSelected.length})
                </h3>
                <span className="text-[11px] text-[var(--color-ink-faint)]">
                  Click to jump
                </span>
              </div>

              {neighborLinksForSelected.length === 0 ? (
                <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                  No direct fungal partner within root reach in this 30×30m plot. Try lowering
                  mesophication or selecting a veteran oak hub.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--color-hairline)]">
                  {neighborLinksForSelected.map((link) => {
                    const otherId =
                      link.sourceId === selectedTree.id ? link.targetId : link.sourceId;
                    const other = treeMap.get(otherId);
                    if (!other) return null;
                    const isDonor = link.sourceId === selectedTree.id;

                    return (
                      <li key={link.id} className="py-2.5 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => setSelectedTreeId(other.id)}
                          className="w-full text-left group cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-[var(--color-ink)] group-hover:text-[var(--color-ecm)] transition-colors">
                              {other.tag} · {other.species.commonName}
                            </span>
                            <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)]">
                              {link.distanceMeters.toFixed(1)} m
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-ink-faint)]">
                            <span className="italic truncate">{link.fungalTaxon}</span>
                            {link.guild === 'Allelopathy' ? (
                              <span className="text-[var(--color-alert)] font-medium">
                                Inhibitory
                              </span>
                            ) : (
                              <span className="font-mono tabular-nums whitespace-nowrap">
                                {isDonor ? '→' : '←'} {link.carbonGramsWk.toFixed(1)}g C ·{' '}
                                {link.waterLitersWk.toFixed(1)}L H₂O
                              </span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Compact Live Stress Sliders for Micro-Plot Experimentation */}
              <div className="pt-3 border-t border-[var(--color-hairline)] space-y-2.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="micro-drought" className="text-[var(--color-ink-muted)]">
                      Drought Stress
                    </label>
                    <span className="font-mono tabular-nums font-medium">
                      {params.droughtStress.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="micro-drought"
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
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <label htmlFor="micro-meso" className="text-[var(--color-ink-muted)]">
                      Mesophication Pressure
                    </label>
                    <span className="font-mono tabular-nums font-medium">
                      {params.mesophicationPressure}%
                    </span>
                  </div>
                  <input
                    id="micro-meso"
                    type="range"
                    min={0}
                    max={100}
                    step={2}
                    value={params.mesophicationPressure}
                    onChange={(e) =>
                      onChangeParams({
                        ...params,
                        mesophicationPressure: Number(e.target.value),
                      })
                    }
                    className="w-full sylva-slider"
                  />
                </div>
              </div>
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
};
