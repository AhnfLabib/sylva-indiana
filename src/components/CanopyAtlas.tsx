import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  FungalGuild,
  NutrientLayer,
  RegionId,
  STATEWIDE_STATS,
  getRegionById,
  getSpeciesById,
} from '../data/indianaForestData';
import { getCountyCanopyColor } from '../data/indianaCountiesData';
import {
  GeoHyphalEdge,
  GeoTreeNode,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapZoomTier,
  ProjectedCounty,
  buildCountyStandClusters,
  buildGeoTreeNetwork,
  filterGeoEdges,
  getProjectedIndianaMap,
  getViewportCounties,
  getZoomTier,
} from '../utils/countyGeoNetwork';
import { SimulationParams } from '../utils/networkEngine';
import { MicroPlotView } from './MicroPlotView';

interface CanopyAtlasProps {
  selectedRegionId: RegionId;
  params: SimulationParams;
  initialMicroMode?: boolean;
  onMicroModeConsumed?: () => void;
  onSelectRegion: (regionId: RegionId) => void;
  onChangeParams: (next: SimulationParams) => void;
  onExploreRegionNetwork: (regionId: RegionId) => void;
  onOpenSpecies: (speciesId: string) => void;
  onOpenLearn: () => void;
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

const NUTRIENT_OPTIONS: Array<{ id: NutrientLayer; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'carbon', label: 'C' },
  { id: 'nitrogen', label: 'N' },
  { id: 'phosphorus', label: 'P' },
  { id: 'water', label: 'H₂O' },
];

const FIA_UNIT_LABELS: Array<{ label: string; x: number; y: number }> = [
  { label: 'NORTHERN UNIT', x: 430, y: 210 },
  { label: 'LOWER WABASH', x: 318, y: 556 },
  { label: 'KNOBS UNIT', x: 430, y: 590 },
  { label: 'UPLAND FLATS', x: 582, y: 525 },
];

const MIN_ZOOM = 1;
const MAX_ZOOM = 8.5;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function buildCurve(x1: number, y1: number, x2: number, y2: number, idx: number): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const bend = (idx % 2 === 0 ? 1 : -1) * Math.min(4.2, len * 0.14);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return `M ${x1} ${y1} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2} ${y2}`;
}

export const CanopyAtlas: React.FC<CanopyAtlasProps> = ({
  selectedRegionId: _selectedRegionId,
  params,
  initialMicroMode = false,
  onMicroModeConsumed,
  onSelectRegion,
  onChangeParams,
  onExploreRegionNetwork,
  onOpenSpecies,
  onOpenLearn,
}) => {
  const geo = useMemo(() => getProjectedIndianaMap(), []);

  // Default focus county: Brown County (highest forest canopy density in Indiana, Knobs unit)
  const defaultCounty = useMemo(
    () => geo.counties.find((c) => c.name === 'Brown') ?? geo.counties[0],
    [geo.counties]
  );

  const [selectedCountyFips, setSelectedCountyFips] = useState<string>(defaultCounty.fips);
  const [hoveredCountyFips, setHoveredCountyFips] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1.0);
  const [center, setCenter] = useState<{ x: number; y: number }>({
    x: MAP_WIDTH / 2,
    y: MAP_HEIGHT / 2,
  });
  const [microPlotMode, setMicroPlotMode] = useState<boolean>(initialMicroMode);

  useEffect(() => {
    if (initialMicroMode) {
      setMicroPlotMode(true);
      onMicroModeConsumed?.();
    }
  }, [initialMicroMode, onMicroModeConsumed]);

  const [guildFilter, setGuildFilter] = useState<'all' | FungalGuild>('all');
  const [nutrientLayer, setNutrientLayer] = useState<NutrientLayer>('all');
  const [animateFlow, setAnimateFlow] = useState<boolean>(true);
  const [showNetworkOverlay, setShowNetworkOverlay] = useState<boolean>(true);
  const [countySearch, setCountySearch] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);

  const [selectedTreeId, setSelectedTreeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Drag-to-pan state
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startCenterX: number;
    startCenterY: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startCenterX: MAP_WIDTH / 2,
    startCenterY: MAP_HEIGHT / 2,
  });

  const selectedCounty = useMemo(
    () => geo.countyByFips.get(selectedCountyFips) ?? defaultCounty,
    [geo.countyByFips, selectedCountyFips, defaultCounty]
  );

  const hoveredCounty = useMemo(
    () => (hoveredCountyFips ? geo.countyByFips.get(hoveredCountyFips) ?? null : null),
    [geo.countyByFips, hoveredCountyFips]
  );

  const region = useMemo(
    () => getRegionById(selectedCounty.regionId),
    [selectedCounty.regionId]
  );

  const zoomTier: MapZoomTier = getZoomTier(zoom);

  // Compute clamped SVG viewBox from center + zoom
  const viewBox = useMemo(() => {
    const w = MAP_WIDTH / zoom;
    const h = MAP_HEIGHT / zoom;
    const minCx = w / 2;
    const maxCx = MAP_WIDTH - w / 2;
    const minCy = h / 2;
    const maxCy = MAP_HEIGHT - h / 2;
    const cx = zoom <= 1 ? MAP_WIDTH / 2 : clamp(center.x, minCx, maxCx);
    const cy = zoom <= 1 ? MAP_HEIGHT / 2 : clamp(center.y, minCy, maxCy);
    return {
      x: cx - w / 2,
      y: cy - h / 2,
      w,
      h,
      cx,
      cy,
    };
  }, [zoom, center]);

  // Viewport-culled visible counties for fast multi-scale rendering
  const visibleCounties = useMemo(
    () =>
      zoomTier === 'state'
        ? geo.counties
        : getViewportCounties(geo.counties, viewBox),
    [geo.counties, zoomTier, viewBox]
  );

  // Tier-2 county stand clusters (visible when zoom >= 1.65 and < 3.2)
  const standClusters = useMemo(() => {
    if (zoomTier !== 'county' || !showNetworkOverlay) return [];
    const raw = buildCountyStandClusters(visibleCounties);
    if (guildFilter === 'all') return raw;
    return raw.filter((c) => c.dominantGuild === guildFilter);
  }, [zoomTier, showNetworkOverlay, visibleCounties, guildFilter]);

  // Tier-3 detailed geo-positioned trees & mycorrhizal network (visible when zoom >= 3.2)
  const geoNetwork = useMemo(() => {
    if (zoomTier !== 'network' || !showNetworkOverlay) {
      return { nodes: [] as GeoTreeNode[], edges: [] as GeoHyphalEdge[] };
    }
    return buildGeoTreeNetwork(visibleCounties, params);
  }, [zoomTier, showNetworkOverlay, visibleCounties, params]);

  const visibleGeoEdges = useMemo(
    () => filterGeoEdges(geoNetwork.edges, guildFilter, nutrientLayer),
    [geoNetwork.edges, guildFilter, nutrientLayer]
  );

  const visibleGeoNodeMap = useMemo(
    () => new Map<string, GeoTreeNode>(geoNetwork.nodes.map((n) => [n.id, n])),
    [geoNetwork.nodes]
  );

  const selectedTree = useMemo(
    () => (selectedTreeId ? visibleGeoNodeMap.get(selectedTreeId) ?? null : null),
    [selectedTreeId, visibleGeoNodeMap]
  );

  const selectedEdge = useMemo(
    () => (selectedEdgeId ? visibleGeoEdges.find((e) => e.id === selectedEdgeId) ?? null : null),
    [selectedEdgeId, visibleGeoEdges]
  );

  // Count of trees/links specifically inside the currently selected county for inspector summary
  const selectedCountyStats = useMemo(() => {
    const net = buildGeoTreeNetwork([selectedCounty], params);
    const symbiotic = net.edges.filter((e) => e.guild !== 'Allelopathy');
    const hubs = net.nodes.filter((n) => n.isHub).length;
    return {
      treeCount: net.nodes.length,
      hyphalLinkCount: symbiotic.length,
      hubCount: hubs,
    };
  }, [selectedCounty, params]);

  const matchingSearchCounties = useMemo(() => {
    const q = countySearch.trim().toLowerCase();
    if (!q) return [];
    return geo.counties
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 7);
  }, [countySearch, geo.counties]);

  const focusOnCounty = (county: ProjectedCounty, targetZoom?: number) => {
    setSelectedCountyFips(county.fips);
    onSelectRegion(county.regionId);
    setSelectedTreeId(null);
    setSelectedEdgeId(null);
    if (targetZoom !== undefined) {
      setZoom(clamp(targetZoom, MIN_ZOOM, MAX_ZOOM));
      setCenter({ x: county.centroid[0], y: county.centroid[1] });
    }
  };

  const handleSetZoomTier = (tier: MapZoomTier | 'micro') => {
    setSelectedTreeId(null);
    setSelectedEdgeId(null);
    if (tier === 'micro') {
      setMicroPlotMode(true);
      setZoom(5.0);
      setCenter({ x: selectedCounty.centroid[0], y: selectedCounty.centroid[1] });
      return;
    }
    setMicroPlotMode(false);
    if (tier === 'state') {
      setZoom(1.0);
      setCenter({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
    } else if (tier === 'county') {
      setZoom(2.35);
      setCenter({ x: selectedCounty.centroid[0], y: selectedCounty.centroid[1] });
    } else {
      setZoom(5.0);
      setCenter({ x: selectedCounty.centroid[0], y: selectedCounty.centroid[1] });
    }
  };

  const handleZoomStep = (factor: number) => {
    setZoom((prev) => {
      const next = clamp(Math.round(prev * factor * 100) / 100, MIN_ZOOM, MAX_ZOOM);
      if (next <= 1.02) {
        setCenter({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
        return 1.0;
      }
      // If zooming in from statewide, smoothly center toward selected county
      if (prev <= 1.15 && next > 1.15) {
        setCenter({ x: selectedCounty.centroid[0], y: selectedCounty.centroid[1] });
      }
      return next;
    });
  };

  const handleResetView = () => {
    setZoom(1.0);
    setCenter({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
    setSelectedTreeId(null);
    setSelectedEdgeId(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    const mapX = viewBox.x + relX * viewBox.w;
    const mapY = viewBox.y + relY * viewBox.h;

    const factor = e.deltaY < 0 ? 1.24 : 0.8;
    const nextZoom = clamp(zoom * factor, MIN_ZOOM, MAX_ZOOM);

    if (nextZoom <= 1.02) {
      setZoom(1.0);
      setCenter({ x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 });
      return;
    }

    const nextW = MAP_WIDTH / nextZoom;
    const nextH = MAP_HEIGHT / nextZoom;
    const nextCx = mapX - (relX - 0.5) * nextW;
    const nextCy = mapY - (relY - 0.5) * nextH;

    setZoom(nextZoom);
    setCenter({ x: nextCx, y: nextCy });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 || zoom <= 1.01) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCenterX: viewBox.cx,
      startCenterY: viewBox.cy,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || zoom <= 1.01) return;
    const dxPx = e.clientX - drag.startClientX;
    const dyPx = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dxPx, dyPx) > 4) {
      drag.moved = true;
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (!drag.moved) return;

    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = viewBox.w / rect.width;
    const scaleY = viewBox.h / rect.height;

    setCenter({
      x: drag.startCenterX - dxPx * scaleX,
      y: drag.startCenterY - dyPx * scaleY,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleCountyClick = (county: ProjectedCounty) => {
    if (dragStateRef.current.moved) return;
    // Progressive semantic zoom on click:
    // From Statewide -> zooms into County tier centered on clicked county
    // From County tier -> clicking an already-selected county zooms directly into Tree Network tier!
    if (zoomTier === 'state') {
      focusOnCounty(county, 2.35);
    } else if (zoomTier === 'county' && county.fips === selectedCountyFips) {
      focusOnCounty(county, 5.0);
    } else {
      focusOnCounty(county);
      setCenter({ x: county.centroid[0], y: county.centroid[1] });
    }
  };

  const getEdgeColor = (edge: GeoHyphalEdge): string => {
    if (edge.guild === 'Allelopathy') return 'var(--color-alert)';
    if (nutrientLayer === 'water') return 'var(--color-flux)';
    return edge.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
  };

  // Connected set for highlighting clicked tree/edge on the geographical map
  const focusedNodeIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedTree) {
      set.add(selectedTree.id);
      for (const e of visibleGeoEdges) {
        if (e.sourceId === selectedTree.id || e.targetId === selectedTree.id) {
          set.add(e.sourceId);
          set.add(e.targetId);
        }
      }
    } else if (selectedEdge) {
      set.add(selectedEdge.sourceId);
      set.add(selectedEdge.targetId);
    }
    return set;
  }, [selectedTree, selectedEdge, visibleGeoEdges]);

  const tierLabel =
    zoomTier === 'state'
      ? 'Statewide Canopy & Macro-Corridors'
      : zoomTier === 'county'
      ? 'County Names & Forest Stand Clusters'
      : 'Tree Canopy & Live Mycorrhizal Network';

  const invScale = 1 / zoom;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Header & Statewide FIA Metrics */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[var(--color-hairline)]">
        <div className="space-y-1 max-w-2xl">
          <h1
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Indiana Canopy &amp; Geographic Mycorrhizal Atlas
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            Explore all 92 Indiana counties by canopy density. Zoom from statewide corridors down to
            county names, tree networks, and 30×30m individual tree micro-plots.{' '}
            <button
              type="button"
              onClick={onOpenLearn}
              className="text-[var(--color-ecm)] font-medium hover:underline underline-offset-4 cursor-pointer"
            >
              New to these concepts? Open the Learn guide →
            </button>
          </p>
        </div>

        <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs shrink-0">
          <div>
            <dt className="text-[var(--color-ink-faint)]">Statewide Forest</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)]">
              {(STATEWIDE_STATS.totalForestAcres / 1_000_000).toFixed(2)}M acres
            </dd>
          </div>
          <div>
            <dt className="text-[var(--color-ink-faint)]">Mean Cover</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)]">
              {STATEWIDE_STATS.canopyCoverPct}%
            </dd>
          </div>
          <div>
            <dt className="text-[var(--color-ink-faint)]">Counties</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)]">
              92
            </dd>
          </div>
          <div>
            <dt className="text-[var(--color-ink-faint)]">Oak / Hickory</dt>
            <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)]">
              {STATEWIDE_STATS.oakHickoryGroupPct}%
            </dd>
          </div>
        </dl>
      </div>

      {/* Mode 4: Deep Micro-Plot (30m x 30m) View with Top Scale Bar */}
      {microPlotMode ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Geographic zoom detail level"
              className="flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md"
            >
              {(
                [
                  { id: 'state', label: '1. Statewide' },
                  { id: 'county', label: '2. Counties' },
                  { id: 'network', label: '3. Tree Network' },
                  { id: 'micro', label: '4. Micro-Plot (30×30m)' },
                ] as const
              ).map((t) => {
                const active = t.id === 'micro';
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSetZoomTier(t.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
              <span>Inspecting</span>
              <strong className="font-semibold text-[var(--color-ink)]">
                {selectedCounty.name} County
              </strong>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {selectedCounty.canopyCoverPct.toFixed(1)}% canopy
              </span>
            </div>
          </div>

          <MicroPlotView
            county={selectedCounty}
            params={params}
            guildFilter={guildFilter}
            nutrientLayer={nutrientLayer}
            onChangeParams={onChangeParams}
            onBackToCountyMap={() => handleSetZoomTier('network')}
            onOpenSpecies={onOpenSpecies}
            onOpenLearn={onOpenLearn}
          />
        </div>
      ) : (
      /* Main Split Workspace: Interactive Geographic Map + Contextual County/Tree Inspector */
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_364px] gap-6 items-start">
        {/* LEFT / MAIN STAGE: Multi-Scale Interactive Geographic Atlas */}
        <section
          aria-label="Interactive Indiana geographical canopy and mycorrhizal network map"
          data-testid="indiana-geo-atlas"
          className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg overflow-hidden flex flex-col"
        >
          {/* Top Atlas Toolbar: Semantic Zoom Levels + County Search + Network Filters */}
          <div className="px-4 py-3 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex flex-wrap items-center justify-between gap-3">
            {/* Semantic Zoom Scale Switcher */}
            <div
              role="group"
              aria-label="Geographic zoom detail level"
              className="flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md"
            >
              {(
                [
                  { id: 'state', label: '1. Statewide' },
                  { id: 'county', label: '2. Counties' },
                  { id: 'network', label: '3. Tree Network' },
                  { id: 'micro', label: '4. Micro-Plot' },
                ] as const
              ).map((t) => {
                const active = zoomTier === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSetZoomTier(t.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* County Search / Jump */}
            <div className="relative w-full sm:w-56">
              <label htmlFor="county-search" className="sr-only">
                Jump to any of Indiana’s 92 counties
              </label>
              <Search
                className="w-3.5 h-3.5 text-[var(--color-ink-faint)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="county-search"
                type="search"
                value={countySearch}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 160)}
                onChange={(e) => setCountySearch(e.target.value)}
                placeholder="Jump to county (e.g. Monroe)..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)]"
              />
              {searchFocused && matchingSearchCounties.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Matching Indiana counties"
                  className="absolute left-0 right-0 top-full mt-1 z-30 bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md shadow-md divide-y divide-[var(--color-hairline)] overflow-hidden"
                >
                  {matchingSearchCounties.map((c) => (
                    <li key={c.fips}>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          focusOnCounty(c, Math.max(zoom, 4.6));
                          setCountySearch('');
                          setSearchFocused(false);
                        }}
                        className="w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-[var(--color-surface-subtle)] cursor-pointer"
                      >
                        <span className="font-medium text-[var(--color-ink)]">{c.name} County</span>
                        <span className="font-mono tabular-nums text-[11px] text-[var(--color-ink-muted)]">
                          {c.canopyCoverPct.toFixed(1)}%
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Guild & Nutrient Pathway Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter fungal guild on map"
                className="flex items-center gap-0.5 p-0.5 bg-[var(--color-surface-subtle)] rounded-md"
              >
                {(['all', 'ECM', 'AM'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={guildFilter === g}
                    onClick={() => setGuildFilter(g)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      guildFilter === g
                        ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {g === 'all' ? 'All' : g}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Filter nutrient flow pathway"
                className="flex items-center gap-0.5 p-0.5 bg-[var(--color-surface-subtle)] rounded-md"
              >
                {NUTRIENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={nutrientLayer === opt.id}
                    onClick={() => setNutrientLayer(opt.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      nutrientLayer === opt.id
                        ? 'bg-[var(--color-ecm-soft)] text-[var(--color-ecm)]'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                aria-pressed={showNetworkOverlay}
                onClick={() => setShowNetworkOverlay((prev) => !prev)}
                className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  showNetworkOverlay
                    ? 'bg-[var(--color-surface)] text-[var(--color-ecm)] border-[var(--color-ecm)]/40'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] border-[var(--color-hairline)]'
                }`}
              >
                {showNetworkOverlay ? 'Network On' : 'Network Off'}
              </button>
            </div>
          </div>

          {/* Interactive Geographic SVG Map Stage */}
          <div className="relative bg-[var(--color-canvas)] overflow-hidden">
            {/* Compact Floating HUD: Zoom Level + Hover Readout */}
            <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1">
              <div className="px-2.5 py-1.5 bg-[var(--color-surface)]/92 backdrop-blur-xs border border-[var(--color-hairline)] rounded text-[11px] text-[var(--color-ink)] flex items-center gap-2">
                <span className="font-mono tabular-nums font-semibold">
                  {zoom.toFixed(1)}×
                </span>
                <span aria-hidden="true" className="text-[var(--color-hairline-strong)]">·</span>
                <span className="text-[var(--color-ink-muted)]">{tierLabel}</span>
              </div>
              {hoveredCounty && (
                <div className="px-2.5 py-1 bg-[var(--color-ink)]/90 text-white rounded text-[11px] font-mono tabular-nums w-fit">
                  {hoveredCounty.name} Co. · {hoveredCounty.canopyCoverPct.toFixed(1)}% canopy ·{' '}
                  {hoveredCounty.ecmSharePct}% ECM
                </div>
              )}
            </div>

            {/* Corner Map Zoom & Flow Controls */}
            <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Zoom in on Indiana map"
                onClick={() => handleZoomStep(1.55)}
                className="w-8 h-8 flex items-center justify-center bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Zoom out on Indiana map"
                onClick={() => handleZoomStep(0.65)}
                className="w-8 h-8 flex items-center justify-center bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Reset map view to statewide Indiana"
                onClick={handleResetView}
                className="w-8 h-8 flex items-center justify-center bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {zoomTier === 'network' && showNetworkOverlay && (
                <button
                  type="button"
                  aria-label={animateFlow ? 'Pause hyphal flow animation' : 'Animate hyphal flow'}
                  onClick={() => setAnimateFlow((prev) => !prev)}
                  className="w-8 h-8 flex items-center justify-center bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer"
                >
                  {animateFlow ? (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <svg
              ref={svgRef}
              viewBox={`${viewBox.x.toFixed(2)} ${viewBox.y.toFixed(2)} ${viewBox.w.toFixed(2)} ${viewBox.h.toFixed(2)}`}
              role="img"
              aria-label={`Geographical map of Indiana's 92 counties at ${zoom.toFixed(1)}x zoom (${tierLabel})`}
              onWheel={handleWheel}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`w-full h-[540px] sm:h-[620px] block select-none touch-none ${
                zoom > 1.05 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              }`}
            >
              {/* True Lat/Lon Geographic Graticule */}
              <g pointerEvents="none">
                {geo.graticuleLat.map((g) => (
                  <g key={g.lat}>
                    <line
                      x1={0}
                      y1={g.y}
                      x2={MAP_WIDTH}
                      y2={g.y}
                      stroke="#e8e8e1"
                      strokeWidth={0.8 * invScale}
                    />
                    <text
                      x={viewBox.x + 10 * invScale}
                      y={g.y - 4 * invScale}
                      fontSize={9.5 * invScale}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#8f968c"
                    >
                      {g.label}
                    </text>
                  </g>
                ))}
                {geo.graticuleLon.map((g) => (
                  <g key={g.lon}>
                    <line
                      x1={g.x}
                      y1={0}
                      x2={g.x}
                      y2={MAP_HEIGHT}
                      stroke="#e8e8e1"
                      strokeWidth={0.8 * invScale}
                    />
                    <text
                      x={g.x + 4 * invScale}
                      y={viewBox.y + viewBox.h - 8 * invScale}
                      fontSize={9.5 * invScale}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#8f968c"
                    >
                      {g.label}
                    </text>
                  </g>
                ))}
              </g>

              {/* Layer 1: All 92 Authentic Indiana County Polygons */}
              <g>
                {geo.counties.map((county) => {
                  const isSelected = county.fips === selectedCountyFips;
                  const isHovered = county.fips === hoveredCountyFips;
                  const fill = getCountyCanopyColor(county.canopyCoverPct);

                  // Soften county fills in Tier 3 so overlaid trees & hyphal pathways pop sharply
                  const fillOpacity =
                    zoomTier === 'network'
                      ? isSelected
                        ? 0.34
                        : 0.22
                      : isHovered
                      ? 0.92
                      : 0.88;

                  return (
                    <path
                      key={county.fips}
                      d={county.pathD}
                      fill={fill}
                      fillOpacity={fillOpacity}
                      stroke={
                        isSelected
                          ? '#171916'
                          : zoomTier === 'network'
                          ? '#9aa398'
                          : '#ffffff'
                      }
                      strokeWidth={(isSelected ? 2.1 : zoomTier === 'network' ? 0.95 : 0.8) * invScale}
                      strokeLinejoin="round"
                      role="button"
                      tabIndex={0}
                      aria-label={`${county.name} County, ${county.canopyCoverPct.toFixed(1)}% canopy cover`}
                      onClick={() => handleCountyClick(county)}
                      onDoubleClick={() => focusOnCounty(county, Math.min(MAX_ZOOM, Math.max(zoom * 1.9, 4.8)))}
                      onMouseEnter={() => setHoveredCountyFips(county.fips)}
                      onMouseLeave={() => setHoveredCountyFips((prev) => (prev === county.fips ? null : prev))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCountyClick(county);
                        }
                      }}
                      className="cursor-pointer focus:outline-none transition-opacity duration-150"
                    />
                  );
                })}
              </g>

              {/* Highlighted Selected County Border on Top */}
              <path
                d={selectedCounty.pathD}
                fill="none"
                stroke="#171916"
                strokeWidth={2.2 * invScale}
                strokeLinejoin="round"
                pointerEvents="none"
              />

              {/* Tier 1 Overlay: Macro-Scale Ecological Corridors & FIA Unit Labels */}
              {zoomTier === 'state' && (
                <g pointerEvents="none">
                  {showNetworkOverlay &&
                    geo.corridors
                      .filter((c) => guildFilter === 'all' || c.guild === guildFilter)
                      .map((corridor, idx) => (
                        <g key={corridor.id}>
                          <path
                            d={buildCurve(corridor.x1, corridor.y1, corridor.x2, corridor.y2, idx)}
                            fill="none"
                            stroke={corridor.guild === 'ECM' ? '#ffffff' : '#fef3c7'}
                            strokeWidth={2.8}
                            strokeOpacity={0.55}
                          />
                          <path
                            d={buildCurve(corridor.x1, corridor.y1, corridor.x2, corridor.y2, idx)}
                            fill="none"
                            stroke={corridor.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)'}
                            strokeWidth={1.6}
                            strokeDasharray="4 3"
                          />
                          <circle
                            cx={corridor.x1}
                            cy={corridor.y1}
                            r={2.8}
                            fill={corridor.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)'}
                            stroke="#ffffff"
                            strokeWidth={1}
                          />
                          <circle
                            cx={corridor.x2}
                            cy={corridor.y2}
                            r={2.8}
                            fill={corridor.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)'}
                            stroke="#ffffff"
                            strokeWidth={1}
                          />
                        </g>
                      ))}

                  {/* Clean Statewide FIA Unit & Lake Michigan Labels */}
                  <text
                    x={198}
                    y={44}
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#7d847a"
                  >
                    LAKE MICHIGAN
                  </text>
                  {FIA_UNIT_LABELS.map((u) => (
                    <text
                      key={u.label}
                      x={u.x}
                      y={u.y}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={600}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#171916"
                      paintOrder="stroke"
                      stroke="#fafaf8"
                      strokeWidth={4}
                      strokeLinejoin="round"
                    >
                      {u.label}
                    </text>
                  ))}
                </g>
              )}

              {/* Tier 2 Overlay: County Names + Canopy % + Forest Stand Clusters */}
              {zoomTier === 'county' && (
                <g>
                  {/* Inter-stand regional corridors */}
                  {showNetworkOverlay &&
                    geo.corridors
                      .filter((c) => guildFilter === 'all' || c.guild === guildFilter)
                      .map((corridor, idx) => (
                        <path
                          key={corridor.id}
                          d={buildCurve(corridor.x1, corridor.y1, corridor.x2, corridor.y2, idx)}
                          fill="none"
                          stroke={corridor.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)'}
                          strokeWidth={1.5 * invScale}
                          strokeOpacity={0.62}
                          strokeDasharray={`${4 * invScale} ${3 * invScale}`}
                          pointerEvents="none"
                        />
                      ))}

                  {/* Forest Stand Cluster Nodes inside visible counties */}
                  {standClusters.map((cluster) => {
                    const isEcm = cluster.dominantGuild === 'ECM';
                    const r = (3.4 + (cluster.canopyDensity / 100) * 3.2) * invScale;
                    return (
                      <g
                        key={cluster.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Zoom into ${cluster.dominantGuild} forest stand in ${cluster.countyName} County`}
                        onClick={() => {
                          const c = geo.countyByFips.get(cluster.countyFips);
                          if (c) {
                            setSelectedCountyFips(c.fips);
                            onSelectRegion(c.regionId);
                          }
                          setZoom(5.0);
                          setCenter({ x: cluster.x, y: cluster.y });
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setZoom(5.0);
                            setCenter({ x: cluster.x, y: cluster.y });
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <circle
                          cx={cluster.x}
                          cy={cluster.y}
                          r={r}
                          fill={isEcm ? 'var(--color-ecm-soft)' : 'var(--color-am-soft)'}
                          fillOpacity={0.9}
                          stroke={isEcm ? 'var(--color-ecm)' : 'var(--color-am)'}
                          strokeWidth={1.5 * invScale}
                          strokeDasharray={isEcm ? undefined : `${2.5 * invScale} ${1.8 * invScale}`}
                        />
                        <circle
                          cx={cluster.x}
                          cy={cluster.y}
                          r={Math.max(1.4 * invScale, r * 0.36)}
                          fill={isEcm ? 'var(--color-ecm)' : 'var(--color-am)'}
                        />
                      </g>
                    );
                  })}

                  {/* Crisp Official County Names & Canopy Density % */}
                  {visibleCounties.map((county) => (
                    <g key={`lbl-${county.fips}`} pointerEvents="none">
                      <text
                        x={county.centroid[0]}
                        y={county.centroid[1] - 2 * invScale}
                        textAnchor="middle"
                        fontSize={11 * invScale}
                        fontWeight={county.fips === selectedCountyFips ? 700 : 600}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        fill="#171916"
                        paintOrder="stroke"
                        stroke="#fafaf8"
                        strokeWidth={3.6 * invScale}
                        strokeLinejoin="round"
                      >
                        {county.name}
                      </text>
                      <text
                        x={county.centroid[0]}
                        y={county.centroid[1] + 10 * invScale}
                        textAnchor="middle"
                        fontSize={9.5 * invScale}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#3e453d"
                        paintOrder="stroke"
                        stroke="#fafaf8"
                        strokeWidth={3.2 * invScale}
                        strokeLinejoin="round"
                      >
                        {county.canopyCoverPct.toFixed(0)}%
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Tier 3 Overlay: Full County Names + Geo-Positioned Trees + Live Mycorrhizal Networks */}
              {zoomTier === 'network' && (
                <g>
                  {/* Architectural County Name Headers (positioned cleanly near top-center of each county) */}
                  {visibleCounties.map((county) => (
                    <text
                      key={`geo-name-${county.fips}`}
                      x={county.centroid[0]}
                      y={county.bounds[0][1] + Math.min(county.height * 0.22, 13 * invScale)}
                      textAnchor="middle"
                      fontSize={11.5 * invScale}
                      fontWeight={600}
                      fontFamily="IBM Plex Mono, monospace"
                      fill={county.fips === selectedCountyFips ? '#171916' : '#565c54'}
                      paintOrder="stroke"
                      stroke="#fafaf8"
                      strokeWidth={4 * invScale}
                      strokeLinejoin="round"
                      pointerEvents="none"
                    >
                      {county.name.toUpperCase()} ({county.canopyCoverPct.toFixed(0)}%)
                    </text>
                  ))}

                  {/* Live Curved Mycorrhizal Hyphal Bridges */}
                  {showNetworkOverlay &&
                    visibleGeoEdges.map((edge, idx) => {
                      const src = visibleGeoNodeMap.get(edge.sourceId);
                      const tgt = visibleGeoNodeMap.get(edge.targetId);
                      if (!src || !tgt) return null;

                      const pathD = buildCurve(src.x, src.y, tgt.x, tgt.y, idx);
                      const isEdgeSelected = selectedEdgeId === edge.id;
                      const isIncident =
                        selectedTree !== null &&
                        (edge.sourceId === selectedTree.id || edge.targetId === selectedTree.id);
                      const isDimmed =
                        (selectedTree !== null && !isIncident) ||
                        (selectedEdge !== null && !isEdgeSelected);

                      const color = getEdgeColor(edge);
                      const width =
                        (edge.guild === 'Allelopathy' ? 1.4 : 1.15 + edge.strength * 2.0) *
                        invScale;

                      return (
                        <g
                          key={edge.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`Inspect ${edge.guild} hyphal link from ${src.species.commonName} to ${tgt.species.commonName} in ${src.countyName} County`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTreeId(null);
                            setSelectedEdgeId((prev) => (prev === edge.id ? null : edge.id));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedTreeId(null);
                              setSelectedEdgeId(edge.id);
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                          style={{ opacity: isDimmed ? 0.18 : isEdgeSelected ? 1 : 0.88 }}
                        >
                          <path d={pathD} fill="none" stroke="transparent" strokeWidth={5 * invScale} />
                          <path
                            d={pathD}
                            fill="none"
                            stroke={color}
                            strokeWidth={isEdgeSelected ? width * 1.45 : width}
                            strokeOpacity={edge.guild === 'Allelopathy' ? 0.75 : 0.36}
                            strokeDasharray={
                              edge.guild === 'Allelopathy'
                                ? `${2.5 * invScale} ${3 * invScale}`
                                : undefined
                            }
                          />
                          {edge.guild !== 'Allelopathy' && (
                            <path
                              d={pathD}
                              fill="none"
                              stroke={color}
                              strokeWidth={Math.max(1.0 * invScale, width * 0.72)}
                              strokeOpacity={isEdgeSelected || isIncident ? 0.96 : 0.78}
                              strokeDasharray={`${4 * invScale} ${5 * invScale}`}
                              style={
                                animateFlow
                                  ? {
                                      animation: `hyphalFlow ${edge.strength > 0.55 ? '1.8s' : '3s'} linear infinite`,
                                    }
                                  : undefined
                              }
                            />
                          )}
                        </g>
                      );
                    })}

                  {/* Individual Geo-Positioned Tree Canopy Nodes */}
                  {showNetworkOverlay &&
                    geoNetwork.nodes.map((node) => {
                      const guildHidden = guildFilter !== 'all' && node.guild !== guildFilter;
                      const isSelected = selectedTreeId === node.id;
                      const isFocused = focusedNodeIds.has(node.id);
                      const isDimmed =
                        guildHidden ||
                        ((selectedTree !== null || selectedEdge !== null) && !isFocused);

                      const accent =
                        node.guild === 'ECM' ? 'var(--color-ecm)' : 'var(--color-am)';
                      const softFill =
                        node.guild === 'ECM' ? 'var(--color-ecm-soft)' : 'var(--color-am-soft)';

                      const radius = (4.5 + Math.sqrt(node.dbhInches) * 1.45) * invScale;
                      const showLabel = zoom >= 4.4 || node.isHub || isSelected;
                      const shortName =
                        SHORT_SPECIES_LABELS[node.speciesId] ?? node.species.commonName;

                      return (
                        <g
                          key={node.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select tree: ${node.species.commonName} (${node.guild}, ${node.dbhInches} inch DBH) in ${node.countyName} County`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEdgeId(null);
                            setSelectedTreeId((prev) => (prev === node.id ? null : node.id));
                            setSelectedCountyFips(node.countyFips);
                            onSelectRegion(node.regionId);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedEdgeId(null);
                              setSelectedTreeId(node.id);
                            }
                          }}
                          className="cursor-pointer focus:outline-none transition-opacity duration-150"
                          style={{ opacity: isDimmed ? 0.25 : 1 }}
                        >
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={radius + 2.5 * invScale}
                            fill="transparent"
                          />
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={radius}
                            fill={softFill}
                            fillOpacity={isSelected ? 0.95 : 0.8}
                            stroke={accent}
                            strokeWidth={(isSelected ? 2.2 : node.isHub ? 1.7 : 1.25) * invScale}
                            strokeDasharray={
                              node.guild === 'AM'
                                ? `${3 * invScale} ${2.2 * invScale}`
                                : undefined
                            }
                          />

                          {node.isHub && (
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r={radius + 3.2 * invScale}
                              fill="none"
                              stroke={accent}
                              strokeWidth={1.0 * invScale}
                              strokeOpacity={0.55}
                            />
                          )}

                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={Math.max(2 * invScale, radius * 0.34)}
                            fill={accent}
                          />

                          {isSelected && (
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r={radius + 6 * invScale}
                              fill="none"
                              stroke="#171916"
                              strokeWidth={1.25 * invScale}
                              strokeDasharray={`${2.5 * invScale} ${2.5 * invScale}`}
                            />
                          )}

                          {showLabel && (
                            <text
                              x={node.x}
                              y={node.y + radius + (isSelected || node.isHub ? 12.5 : 9.5) * invScale}
                              textAnchor="middle"
                              fontSize={9.5 * invScale}
                              fontWeight={isSelected || node.isHub ? 600 : 500}
                              fontFamily="Plus Jakarta Sans, sans-serif"
                              fill="#171916"
                              paintOrder="stroke"
                              stroke="#fafaf8"
                              strokeWidth={3.5 * invScale}
                              strokeLinejoin="round"
                              pointerEvents="none"
                            >
                              {shortName}
                            </text>
                          )}
                        </g>
                      );
                    })}
                </g>
              )}
            </svg>
          </div>

          {/* Bottom Legend & Viewport Telemetry Bar */}
          <div className="px-4 py-3 border-t border-[var(--color-hairline)] bg-[var(--color-surface)] flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Canopy Density Choropleth Ramp */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[var(--color-ink-muted)]">
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-[11px]">2%</span>
                <div className="grid grid-cols-6 w-28 h-2 rounded-xs overflow-hidden">
                  <div className="bg-[#e7efeb]" />
                  <div className="bg-[#ccddd6]" />
                  <div className="bg-[#a4c2b6]" />
                  <div className="bg-[#6e9f8e]" />
                  <div className="bg-[#3a7c68]" />
                  <div className="bg-[#1b5e4b]" />
                </div>
                <span className="font-mono tabular-nums text-[11px]">78% canopy</span>
              </div>

              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.2" fill="var(--color-ecm-soft)" stroke="var(--color-ecm)" strokeWidth="1.5" />
                </svg>
                <span>ECM (Solid)</span>
              </span>

              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true">
                  <circle cx="6" cy="6" r="4.2" fill="var(--color-am-soft)" stroke="var(--color-am)" strokeWidth="1.5" strokeDasharray="2.5 1.8" />
                </svg>
                <span>AM (Dashed)</span>
              </span>
            </div>

            {/* Live Viewport Element Telemetry */}
            <div className="font-mono tabular-nums text-[11px] text-[var(--color-ink-faint)]">
              {zoomTier === 'state' && `92 counties · ${geo.corridors.length} macro-corridors`}
              {zoomTier === 'county' &&
                `${visibleCounties.length} counties in view · ${standClusters.length} stand clusters`}
              {zoomTier === 'network' &&
                `${visibleCounties.length} counties · ${geoNetwork.nodes.length} trees · ${visibleGeoEdges.length} hyphal links`}
            </div>
          </div>
        </section>

        {/* RIGHT INSPECTOR: County Dossier, Clicked Tree Node, or Clicked Hyphal Bridge */}
        <aside
          aria-label="Selected Indiana county, tree, or mycorrhizal connection details"
          className="space-y-5"
        >
          {/* Primary Inspector Panel */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-4">
            {selectedTree ? (
              <>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                    <span
                      className={
                        selectedTree.guild === 'ECM'
                          ? 'font-semibold text-[var(--color-ecm)]'
                          : 'font-semibold text-[var(--color-am)]'
                      }
                    >
                      {selectedTree.species.guildLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedTreeId(null)}
                      className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] underline underline-offset-2 cursor-pointer"
                    >
                      County summary
                    </button>
                  </div>
                  <h2
                    className="text-xl font-medium text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {selectedTree.species.commonName}
                  </h2>
                  <p className="text-xs italic text-[var(--color-ink-muted)]">
                    {selectedTree.species.scientificName} · {selectedTree.countyName} County ·{' '}
                    {selectedTree.dbhInches}&Prime; DBH
                  </p>
                </div>

                <hr className="border-[var(--color-hairline)]" />

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Net Carbon</dt>
                    <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                      {selectedTree.carbonFluxGrams >= 0 ? '+' : ''}
                      {selectedTree.carbonFluxGrams.toFixed(1)} g/m²
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Nitrogen Flux</dt>
                    <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                      {selectedTree.nitrogenUptakeMg.toFixed(1)} mg/kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Phosphorus</dt>
                    <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                      {selectedTree.phosphorusUptakeMg.toFixed(1)} mg/kg
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Water / Signal</dt>
                    <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                      {selectedTree.waterTransferLiters.toFixed(1)} L/wk
                    </dd>
                  </div>
                </dl>

                <hr className="border-[var(--color-hairline)]" />

                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[var(--color-ink)]">
                    Symbiotic Fungi
                  </div>
                  <p className="text-xs italic text-[var(--color-ink-muted)] leading-relaxed">
                    {selectedTree.species.fungalPartners.join(' · ')}
                  </p>
                </div>

                <div className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                  {selectedTree.species.resilienceContribution}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSetZoomTier('micro')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>Inspect 30×30m Plot</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSpecies(selectedTree.speciesId)}
                    className="px-3 py-2 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Species
                  </button>
                </div>
              </>
            ) : selectedEdge ? (
              (() => {
                const src = visibleGeoNodeMap.get(selectedEdge.sourceId);
                const tgt = visibleGeoNodeMap.get(selectedEdge.targetId);
                return (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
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
                            ? 'Allelopathic Zone'
                            : `${selectedEdge.guild} Hyphal Bridge`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedEdgeId(null)}
                          className="text-[11px] text-[var(--color-ink-faint)] hover:text-[var(--color-ink)] underline underline-offset-2 cursor-pointer"
                        >
                          County summary
                        </button>
                      </div>
                      <h2
                        className="text-lg font-medium text-[var(--color-ink)]"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {src?.species.commonName} → {tgt?.species.commonName}
                      </h2>
                      <p className="text-xs italic text-[var(--color-ink-muted)]">
                        {selectedEdge.fungalTaxon} · {selectedEdge.status}
                      </p>
                    </div>

                    <hr className="border-[var(--color-hairline)]" />

                    <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                      {selectedEdge.description}
                    </p>

                    {selectedEdge.guild !== 'Allelopathy' && (
                      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                        <div>
                          <dt className="text-[var(--color-ink-faint)]">Carbon Transfer</dt>
                          <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                            {selectedEdge.carbonTransfer.toFixed(1)} g/m²
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--color-ink-faint)]">Nitrogen Flux</dt>
                          <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                            {selectedEdge.nitrogenTransfer.toFixed(1)} mg/kg
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--color-ink-faint)]">Phosphorus</dt>
                          <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                            {selectedEdge.phosphorusTransfer.toFixed(1)} mg/kg
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[var(--color-ink-faint)]">Water / Signal</dt>
                          <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-0.5">
                            {selectedEdge.waterSignalFlux.toFixed(1)} L/wk
                          </dd>
                        </div>
                      </dl>
                    )}

                    <div className="flex gap-2 pt-1">
                      {src && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEdgeId(null);
                            setSelectedTreeId(src.id);
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-canvas)] cursor-pointer truncate"
                        >
                          {src.species.commonName}
                        </button>
                      )}
                      {tgt && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEdgeId(null);
                            setSelectedTreeId(tgt.id);
                          }}
                          className="flex-1 px-2.5 py-1.5 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-canvas)] cursor-pointer truncate"
                        >
                          {tgt.species.commonName}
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
                    <span>{region.name}</span>
                    <span aria-hidden="true" className="mx-1.5">·</span>
                    <span className="font-mono tabular-nums">FIPS {selectedCounty.fips}</span>
                  </div>
                  <h2
                    className="text-2xl font-medium text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {selectedCounty.name} County
                  </h2>
                  {selectedCounty.landmark && (
                    <p className="text-xs text-[var(--color-ink-muted)]">
                      {selectedCounty.landmark}
                    </p>
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t border-[var(--color-hairline)] text-xs">
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Canopy Cover</dt>
                    <dd className="font-mono tabular-nums text-lg font-semibold text-[var(--color-ink)] mt-0.5">
                      {selectedCounty.canopyCoverPct.toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Forest Area</dt>
                    <dd className="font-mono tabular-nums text-lg font-semibold text-[var(--color-ink)] mt-0.5">
                      {(selectedCounty.forestAcres / 1000).toFixed(0)}k{' '}
                      <span className="text-[11px] font-normal text-[var(--color-ink-faint)]">ac</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">ECM Guild Share</dt>
                    <dd className="font-mono tabular-nums text-lg font-semibold text-[var(--color-ecm)] mt-0.5">
                      {selectedCounty.ecmSharePct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--color-ink-faint)]">Mapped Network</dt>
                    <dd className="font-mono tabular-nums text-sm font-semibold text-[var(--color-ink)] mt-1">
                      {selectedCountyStats.treeCount} trees · {selectedCountyStats.hyphalLinkCount} links
                    </dd>
                  </div>
                </dl>

                {/* Primary Zoom Action for Selected County */}
                <div className="flex gap-2 pt-1">
                  {zoomTier !== 'network' ? (
                    <button
                      type="button"
                      onClick={() => focusOnCounty(selectedCounty, 5.0)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Zoom to Tree Network</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetZoomTier('micro')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect 30×30m Micro-Plot</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onExploreRegionNetwork(selectedCounty.regionId)}
                    className="px-3 py-2 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Stand Lab
                  </button>
                </div>

                {/* Live Ecological Modifiers Affecting Map Networks */}
                <div className="pt-3 border-t border-[var(--color-hairline)] space-y-3">
                  <div className="text-xs font-semibold text-[var(--color-ink)]">
                    Live Map Stress Conditions
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="atlas-mesophication" className="text-[var(--color-ink-muted)]">
                        Mesophication Pressure
                      </label>
                      <span className="font-mono tabular-nums font-medium">
                        {params.mesophicationPressure}%
                      </span>
                    </div>
                    <input
                      id="atlas-mesophication"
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
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label htmlFor="atlas-drought" className="text-[var(--color-ink-muted)]">
                        Summer Drought Stress
                      </label>
                      <span className="font-mono tabular-nums font-medium">
                        {params.droughtStress.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="atlas-drought"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={params.droughtStress}
                      onChange={(e) =>
                        onChangeParams({
                          ...params,
                          droughtStress: Number(e.target.value),
                        })
                      }
                      className="w-full sylva-slider"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Regional Canopy vs Understory Mesophication Card (for Selected County's FIA Unit) */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  {region.shortName} Unit: Canopy vs. Understory
                </h3>
                <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
                  Mature canopy share (%) vs. regenerating stems (%)
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-[var(--color-ink-muted)] shrink-0">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[var(--color-ink)] inline-block rounded-[1px]" />
                  <span>Canopy</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 bg-[var(--color-am)] inline-block rounded-[1px]" />
                  <span>Understory</span>
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {region.speciesComposition.slice(0, 5).map((item) => {
                const sp = getSpeciesById(item.speciesId);
                return (
                  <div key={item.speciesId} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-[var(--color-ink)]">
                        {sp.commonName}{' '}
                        <span
                          className={`font-mono text-[10px] ${
                            sp.guild === 'ECM'
                              ? 'text-[var(--color-ecm)]'
                              : 'text-[var(--color-am)]'
                          }`}
                        >
                          {sp.guild}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[var(--color-ink-muted)]">
                        {item.canopySharePct}% / {item.understorySharePct}%
                      </span>
                    </div>
                    <div className="space-y-0.5">
                      <div className="h-1.5 bg-[var(--color-surface-subtle)] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[var(--color-ink)]"
                          style={{ width: `${Math.min(100, item.canopySharePct * 2.2)}%` }}
                        />
                      </div>
                      <div className="h-1.5 bg-[var(--color-surface-subtle)] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[var(--color-am)]"
                          style={{ width: `${Math.min(100, item.understorySharePct * 2.2)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
      )}
    </div>
  );
};
