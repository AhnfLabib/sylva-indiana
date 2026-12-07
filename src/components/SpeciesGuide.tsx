import React, { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import {
  FungalGuild,
  INDIANA_SPECIES,
  SpeciesProfile,
} from '../data/indianaForestData';

interface SpeciesGuideProps {
  selectedSpeciesId: string;
  onSelectSpecies: (speciesId: string) => void;
  onReturnToNetwork: () => void;
}

type SpeciesFilter = 'all' | FungalGuild | 'hub';

const BotanicalPlateSvg: React.FC<{ species: SpeciesProfile }> = ({ species }) => {
  const isEcm = species.guild === 'ECM';
  const strokeColor = isEcm ? 'var(--color-ecm)' : 'var(--color-am)';
  const softFill = isEcm ? 'var(--color-ecm-soft)' : 'var(--color-am-soft)';

  const renderLeafPath = () => {
    switch (species.leafMotif) {
      case 'lobed-white':
        return (
          <path
            d="M 70 112 L 70 30 M 70 100 C 52 98 44 86 52 78 C 40 72 38 56 50 52 C 44 40 54 28 64 34 C 66 22 74 22 76 34 C 86 28 96 40 90 52 C 102 56 100 72 88 78 C 96 86 88 98 70 100 Z"
            fill={softFill}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'lobed-red':
        return (
          <path
            d="M 70 112 L 70 26 M 70 98 L 46 86 L 56 76 L 38 60 L 54 54 L 46 34 L 62 42 L 70 22 L 78 42 L 94 34 L 86 54 L 102 60 L 84 76 L 94 86 Z"
            fill={softFill}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'tulip':
        return (
          <path
            d="M 70 112 L 70 40 M 70 96 C 46 96 36 80 44 66 L 54 64 L 44 42 C 56 38 64 46 70 50 C 76 46 84 38 96 42 L 86 64 L 96 66 C 104 80 94 96 70 96 Z"
            fill={softFill}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'maple':
        return (
          <path
            d="M 70 114 L 70 30 M 70 94 L 44 90 L 50 76 L 32 62 L 52 56 L 46 36 L 62 46 L 70 22 L 78 46 L 94 36 L 88 56 L 108 62 L 90 76 L 96 90 Z"
            fill={softFill}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 'compound-hickory':
        return (
          <g fill={softFill} stroke={strokeColor} strokeWidth="1.5">
            <line x1="70" y1="112" x2="70" y2="38" />
            <ellipse cx="70" cy="34" rx="11" ry="18" />
            <ellipse cx="48" cy="58" rx="9" ry="15" transform="rotate(-38 48 58)" />
            <ellipse cx="92" cy="58" rx="9" ry="15" transform="rotate(38 92 58)" />
            <ellipse cx="52" cy="84" rx="8" ry="13" transform="rotate(-48 52 84)" />
            <ellipse cx="88" cy="84" rx="8" ry="13" transform="rotate(48 88 84)" />
          </g>
        );
      case 'beech':
        return (
          <g>
            <path
              d="M 70 112 L 70 24 M 70 100 C 44 88 42 52 70 24 C 98 52 96 88 70 100 Z"
              fill={softFill}
              stroke={strokeColor}
              strokeWidth="1.6"
            />
            <path
              d="M 70 84 L 54 74 M 70 68 L 50 56 M 70 52 L 56 42 M 70 84 L 86 74 M 70 68 L 90 56 M 70 52 L 84 42"
              stroke={strokeColor}
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />
          </g>
        );
      case 'walnut':
        return (
          <g fill={softFill} stroke={strokeColor} strokeWidth="1.4">
            <line x1="70" y1="114" x2="70" y2="28" />
            {[36, 54, 72, 90].map((cy) => (
              <React.Fragment key={cy}>
                <ellipse cx="52" cy={cy} rx="6" ry="11" transform={`rotate(-52 52 ${cy})`} />
                <ellipse cx="88" cy={cy} rx="6" ry="11" transform={`rotate(52 88 ${cy})`} />
              </React.Fragment>
            ))}
          </g>
        );
      case 'sycamore':
        return (
          <path
            d="M 70 112 L 70 30 M 70 96 C 46 98 34 84 38 66 L 48 64 L 38 44 L 56 48 L 70 24 L 84 48 L 102 44 L 92 64 L 102 66 C 106 84 94 98 70 96 Z"
            fill={softFill}
            stroke={strokeColor}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 320 148"
      role="img"
      aria-label={`Botanical foliage and ${species.guild} mycorrhizal root architecture schematic for ${species.commonName}`}
      className="w-full h-auto bg-[var(--color-canvas)] border border-[var(--color-hairline)] rounded-md"
    >
      {/* Left panel: Botanical Foliage Silhouette */}
      <g>
        <text
          x="74"
          y="16"
          textAnchor="middle"
          fontSize="8.5"
          fontFamily="IBM Plex Mono, monospace"
          fill="#7d847a"
        >
          FOLIAGE MORPHOLOGY
        </text>
        <g transform="translate(4, 2)">{renderLeafPath()}</g>
      </g>

      {/* Center hairline divider */}
      <line x1="150" y1="14" x2="150" y2="134" stroke="#e4e4dd" strokeWidth="1" />

      {/* Right panel: Mycorrhizal Root Architecture */}
      <g>
        <text
          x="235"
          y="16"
          textAnchor="middle"
          fontSize="8.5"
          fontFamily="IBM Plex Mono, monospace"
          fill="#7d847a"
        >
          {isEcm ? 'ECM SHEATH & HYPHAE' : 'AM ARBUSCULAR WEB'}
        </text>

        {/* Soil horizon line */}
        <line
          x1="166"
          y1="44"
          x2="304"
          y2="44"
          stroke="#cfcfc5"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Primary Root Axis */}
        <path
          d="M 235 34 L 235 106 M 235 56 L 205 82 M 235 68 L 267 94 M 235 86 L 212 112"
          fill="none"
          stroke="#494f47"
          strokeWidth={isEcm ? '3.5' : '2.2'}
          strokeLinecap="round"
        />

        {isEcm ? (
          /* ECM external fungal mantle + long rhizomorph hyphae */
          <g fill="none" stroke="var(--color-ecm)">
            <path
              d="M 235 56 L 205 82 M 235 68 L 267 94 M 235 86 L 212 112"
              strokeWidth="6.5"
              strokeOpacity="0.22"
              strokeLinecap="round"
            />
            <path
              d="M 205 82 Q 186 92 174 108 M 205 82 Q 190 72 176 66 M 267 94 Q 282 102 292 118 M 267 94 Q 284 84 294 74 M 212 112 Q 238 122 272 120"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <circle cx="205" cy="82" r="2.5" fill="var(--color-ecm)" />
            <circle cx="267" cy="94" r="2.5" fill="var(--color-ecm)" />
            <circle cx="212" cy="112" r="2.5" fill="var(--color-ecm)" />
          </g>
        ) : (
          /* AM fine branching arbuscular vesicles penetrating cortical roots */
          <g fill="none" stroke="var(--color-am)">
            <path
              d="M 205 82 L 188 86 M 205 82 L 194 96 M 267 94 L 284 92 M 267 94 L 278 108 M 235 106 L 248 118 M 235 106 L 222 120"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            {[
              [219, 70],
              [251, 81],
              [223, 98],
              [194, 84],
              [275, 93],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="3.2"
                fill="var(--color-am-soft)"
                stroke="var(--color-am)"
                strokeWidth="1.2"
              />
            ))}
          </g>
        )}

        <text
          x="235"
          y="137"
          textAnchor="middle"
          fontSize="8.5"
          fontFamily="IBM Plex Mono, monospace"
          fill="#7d847a"
        >
          {isEcm ? 'Hartig net · Organic N' : 'Arbuscules · NO3- / P'}
        </text>
      </g>
    </svg>
  );
};

export const SpeciesGuide: React.FC<SpeciesGuideProps> = ({
  selectedSpeciesId,
  onSelectSpecies,
  onReturnToNetwork,
}) => {
  const [filter, setFilter] = useState<SpeciesFilter>('all');
  const [query, setQuery] = useState<string>('');

  const filteredSpecies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDIANA_SPECIES.filter((sp) => {
      if (filter === 'ECM' && sp.guild !== 'ECM') return false;
      if (filter === 'AM' && sp.guild !== 'AM') return false;
      if (filter === 'hub' && !sp.isKeystoneHub) return false;
      if (!q) return true;
      return (
        sp.commonName.toLowerCase().includes(q) ||
        sp.scientificName.toLowerCase().includes(q) ||
        sp.fungalPartners.some((f) => f.toLowerCase().includes(q)) ||
        sp.resilienceContribution.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const activeSpecies =
    filteredSpecies.find((s) => s.id === selectedSpeciesId) ??
    filteredSpecies[0] ??
    INDIANA_SPECIES[0];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-1.5 max-w-2xl">
          <h1
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Indiana Hardwood Species &amp; Ecosystem Resilience Guide
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            How Indiana’s dominant native tree species partner with ectomycorrhizal and arbuscular
            fungi to cycle soil carbon, stabilize watersheds, and sustain wildlife.
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToNetwork}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>View in Live Network</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter species by fungal guild"
          className="flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md w-fit"
        >
          {(
            [
              { id: 'all', label: 'All Species (8)' },
              { id: 'ECM', label: 'Ectomycorrhizal (ECM)' },
              { id: 'AM', label: 'Arbuscular (AM)' },
              { id: 'hub', label: 'Keystone Hubs' },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="species-search" className="sr-only">
            Search Indiana tree species or fungal genera
          </label>
          <Search
            className="w-3.5 h-3.5 text-[var(--color-ink-faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="species-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search species or fungal genus..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)]"
          />
        </div>
      </div>

      {/* Master-Detail Educational Workspace */}
      {filteredSpecies.length === 0 ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-10 text-center space-y-3">
          <p className="text-sm text-[var(--color-ink-muted)]">
            No Indiana tree species matched &ldquo;{query}&rdquo; under the current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[var(--color-ink)] rounded-md hover:bg-[#2a2e29] transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start">
          {/* Left Species Index */}
          <nav
            aria-label="Indiana native tree species list"
            className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg divide-y divide-[var(--color-hairline)] overflow-hidden"
          >
            {filteredSpecies.map((sp) => {
              const selected = sp.id === activeSpecies.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => onSelectSpecies(sp.id)}
                  className={`w-full px-4 py-3.5 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    selected
                      ? 'bg-[var(--color-surface-subtle)]'
                      : 'bg-[var(--color-surface)] hover:bg-[var(--color-canvas)]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-[var(--color-ink)] truncate">
                      {sp.commonName}
                    </div>
                    <div className="text-xs italic text-[var(--color-ink-muted)] truncate">
                      {sp.scientificName}
                    </div>
                    <div className="text-[11px] text-[var(--color-ink-faint)] pt-0.5">
                      <span
                        className={
                          sp.guild === 'ECM'
                            ? 'font-medium text-[var(--color-ecm)]'
                            : 'font-medium text-[var(--color-am)]'
                        }
                      >
                        {sp.guild}
                      </span>
                      {sp.isKeystoneHub && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span>Keystone Hub</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-xs font-semibold text-[var(--color-ink)]">
                      {sp.fiaVolumePct.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-[var(--color-ink-faint)]">vol.</div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Right Detailed Resilience Dossier */}
          <article className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px] gap-6 items-start">
              <div className="space-y-3">
                <div className="text-xs text-[var(--color-ink-muted)] flex flex-wrap items-center gap-1.5">
                  <span
                    className={
                      activeSpecies.guild === 'ECM'
                        ? 'font-semibold text-[var(--color-ecm)]'
                        : 'font-semibold text-[var(--color-am)]'
                    }
                  >
                    {activeSpecies.guildLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Family {activeSpecies.family}</span>
                  {activeSpecies.isKeystoneHub && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[var(--color-ink)]">
                        Network Keystone Hub
                      </span>
                    </>
                  )}
                </div>

                <div>
                  <h2
                    className="text-2xl sm:text-3xl font-medium text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeSpecies.commonName}
                  </h2>
                  <p className="text-sm italic text-[var(--color-ink-muted)] mt-0.5">
                    {activeSpecies.scientificName}
                  </p>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[var(--color-hairline)]">
                  <div>
                    <dt className="text-[11px] text-[var(--color-ink-faint)]">FIA Timber Vol.</dt>
                    <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)] mt-0.5">
                      {activeSpecies.fiaVolumePct.toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--color-ink-faint)]">FIA Stem Share</dt>
                    <dd className="font-mono tabular-nums text-base font-semibold text-[var(--color-ink)] mt-0.5">
                      {activeSpecies.fiaStemPct.toFixed(1)}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--color-ink-faint)]">Drought Tol.</dt>
                    <dd className="text-sm font-semibold text-[var(--color-ink)] mt-1">
                      {activeSpecies.droughtTolerance}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--color-ink-faint)]">Shade Tol.</dt>
                    <dd className="text-sm font-semibold text-[var(--color-ink)] mt-1">
                      {activeSpecies.shadeTolerance}
                    </dd>
                  </div>
                </dl>
              </div>

              <BotanicalPlateSvg species={activeSpecies} />
            </div>

            <hr className="border-[var(--color-hairline)]" />

            {/* Core Educational Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Regional Ecosystem Resilience Contribution
                </h3>
                <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.resilienceContribution}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Mycorrhizal Nutrient Economy
                </h3>
                <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.nutrientRole}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Soil Chemistry &amp; Litter Feedback
                </h3>
                <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.soilImpact}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[var(--color-ink)]">
                  Indiana Wildlife &amp; Habitat Value
                </h3>
                <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.wildlifeValue}
                </p>
              </div>
            </div>

            <hr className="border-[var(--color-hairline)]" />

            {/* Fungal Partners + Management Guidance + Watchpoint */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-1.5">
                <h3 className="font-semibold text-[var(--color-ink)]">
                  Associated Fungal Genera
                </h3>
                <p className="italic text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.fungalPartners.join(' · ')}
                </p>
                <p className="text-[var(--color-ink-faint)] pt-1 font-mono tabular-nums">
                  Typical height: up to {activeSpecies.maxHeightFt} ft · Lifespan:{' '}
                  {activeSpecies.lifespanYears}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-semibold text-[var(--color-ink)]">
                  Silvicultural Management Guidance
                </h3>
                <p className="text-[var(--color-ink-muted)] leading-relaxed">
                  {activeSpecies.managementGuidance}
                </p>
                {activeSpecies.threatWatch && (
                  <p className="text-[var(--color-alert)] font-medium pt-1">
                    ▲ Watchpoint: {activeSpecies.threatWatch}
                  </p>
                )}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* Educational Primer: ECM vs AM Biogeochemical Syndromes (Phillips Lab MANE Framework) */}
      <section
        aria-label="Mycorrhizal-Associated Nutrient Economy primer"
        className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-6 space-y-4"
      >
        <div className="space-y-1">
          <h2
            className="text-lg font-medium text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Why Fungal Guilds Matter: The MANE Framework in Indiana Forests
          </h2>
          <p className="text-xs text-[var(--color-ink-muted)] max-w-3xl leading-relaxed">
            Field research at Morgan-Monroe State Forest and Lilly-Dickey Woods (Indiana University
            Phillips Lab) demonstrates that canopy tree species directly engineer soil carbon and
            nitrogen cycles through their fungal symbionts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[var(--color-hairline)] text-xs leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[var(--color-ecm)]">
              Ectomycorrhizal (ECM) Economy — Oaks, Hickories, Beech
            </h3>
            <p className="text-[var(--color-ink-muted)]">
              ECM fungi wrap root tips in an external mantle and secrete extracellular enzymes that
              mine nitrogen directly from decaying organic matter. ECM stands allocate up to 3× more
              root exudate carbon belowground, produce slower-decaying leaf litter, store more
              durable topsoil carbon, and minimize nitrate leaching into streams.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[var(--color-am)]">
              Arbuscular Mycorrhizal (AM) Economy — Maples, Tulip Poplar, Walnut, Sycamore
            </h3>
            <p className="text-[var(--color-ink-muted)]">
              AM fungi penetrate root cells to absorb fast-moving inorganic nitrate and dissolved
              phosphorus. AM leaf litter decomposes rapidly, accelerating soil bacterial activity and
              nitrification. While AM trees drive rapid canopy regrowth and flood-corridor filtration,
              unmanaged upland AM dominance (mesophication) erodes drought-adapted oak networks.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
