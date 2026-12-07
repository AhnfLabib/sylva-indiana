import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw, Search } from 'lucide-react';
import {
  CONCEPT_CHECK_QUESTIONS,
  GLOSSARY_TERMS,
  GUILD_PRIMER_PROFILES,
  GlossaryCategory,
  WALKTHROUGH_STAGES,
} from '../data/educationalContent';

interface LearningCenterProps {
  onOpenAtlas: () => void;
  onOpenMicroPlot: () => void;
  onOpenStandLab: () => void;
  onOpenManagement: () => void;
}

const GLOSSARY_CATEGORIES: GlossaryCategory[] = [
  'All',
  'Fungi & Networks',
  'Trees & Soil',
  'Forest Management',
];

export const LearningCenter: React.FC<LearningCenterProps> = ({
  onOpenAtlas,
  onOpenMicroPlot,
  onOpenStandLab,
  onOpenManagement,
}) => {
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [animateDiagram, setAnimateDiagram] = useState<boolean>(true);
  const [microscopeGuild, setMicroscopeGuild] = useState<'ECM' | 'AM'>('ECM');
  const [glossaryCategory, setGlossaryCategory] = useState<GlossaryCategory>('All');
  const [glossaryQuery, setGlossaryQuery] = useState<string>('');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const stage = WALKTHROUGH_STAGES[stageIndex];
  const guildProfile = GUILD_PRIMER_PROFILES[microscopeGuild];

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (glossaryCategory !== 'All' && item.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.plainDefinition.toLowerCase().includes(q) ||
        item.whyItMattersInIndiana.toLowerCase().includes(q)
      );
    });
  }, [glossaryCategory, glossaryQuery]);

  const handleGlossaryJump = (action: 'microplot' | 'atlas' | 'stand' | 'management') => {
    if (action === 'microplot') onOpenMicroPlot();
    else if (action === 'atlas') onOpenAtlas();
    else if (action === 'stand') onOpenStandLab();
    else onOpenManagement();
  };

  const correctCount = CONCEPT_CHECK_QUESTIONS.filter(
    (q) => answers[q.id] === q.correctOptionId
  ).length;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-12">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-1.5 max-w-2xl">
          <h1
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Forest Networks &amp; Mycorrhizal Primer
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            New to forest ecology? Step through how Indiana trees trade sunlight for soil minerals,
            compare ECM and AM fungal roots up close, and look up any forestry term in plain English.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMicroPlot}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          <span>Explore a 30×30m Micro-Plot</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* SECTION 1: Interactive 4-Stage Guided Walkthrough */}
      <section aria-labelledby="walkthrough-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2
              id="walkthrough-heading"
              className="text-xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              01. How a Forest Shares Nutrients Underground
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Click through the four stages to see how sunlight above ground powers fungal trade below ground.
            </p>
          </div>

          {/* Stage Selector Buttons */}
          <div
            role="group"
            aria-label="Forest nutrient sharing walkthrough stages"
            className="flex flex-wrap items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md"
          >
            {WALKTHROUGH_STAGES.map((item, idx) => (
              <button
                key={item.step}
                type="button"
                aria-pressed={stageIndex === idx}
                onClick={() => setStageIndex(idx)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  stageIndex === idx
                    ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {item.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Two-Zone Educational Sandbox */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-6 items-stretch">
          {/* Interactive Visual Stage */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-2.5 border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] flex items-center justify-between text-xs">
              <span className="font-mono tabular-nums text-[var(--color-ink-muted)]">
                Stage {stage.step} of {WALKTHROUGH_STAGES.length} · Interactive Soil &amp; Canopy Diagram
              </span>
              <button
                type="button"
                aria-label={animateDiagram ? 'Pause diagram motion' : 'Play diagram motion'}
                onClick={() => setAnimateDiagram((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded cursor-pointer"
              >
                {animateDiagram ? (
                  <>
                    <Pause className="w-3 h-3" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-3 bg-[var(--color-canvas)] flex-1 flex items-center">
              <svg
                viewBox="0 0 680 390"
                role="img"
                aria-label={`Diagram illustrating ${stage.title}`}
                className="w-full h-auto block"
              >
                {/* Sky & Soil Background */}
                <rect x={0} y={0} width={680} height={210} fill="#fafaf8" />
                <rect x={0} y={210} width={680} height={20} fill="#e5ded0" />
                <rect x={0} y={230} width={680} height={85} fill="#d7ccb9" />
                <rect x={0} y={315} width={680} height={75} fill="#b9c6ca" fillOpacity={0.55} />
                <line x1={0} y1={210} x2={680} y2={210} stroke="#6d6456" strokeWidth={1.3} />

                {/* Horizon Labels */}
                <g fontFamily="IBM Plex Mono, monospace" fontSize={9} fill="#5c5952">
                  <text x={12} y={224}>O-HORIZON · LEAF LITTER</text>
                  <text x={12} y={246}>A-HORIZON · MYCORRHIZAL HYPHAL ZONE</text>
                  <text x={12} y={332} fill="#25546e">DEEP SUBSOIL WATER</text>
                </g>

                {/* Sun rays (Stages 1-3 clear sun; Stage 4 partially shaded by maple) */}
                <g opacity={stage.visualMode === 'mesophication' ? 0.45 : 0.9}>
                  <circle cx={72} cy={46} r={18} fill="#f2d388" />
                  <line x1={96} y1={56} x2={152} y2={76} stroke="#d6a740" strokeWidth={1.6} strokeDasharray="4 4" />
                  <line x1={88} y1={68} x2={140} y2={98} stroke="#d6a740" strokeWidth={1.6} strokeDasharray="4 4" />
                  <text x={72} y={80} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fill="#8b6214">
                    Sunlight + CO₂
                  </text>
                </g>

                {/* ADULT WHITE OAK HUB (Left, x=210) */}
                <g>
                  {/* Taproot reaching deep moisture */}
                  <path d="M 210 212 Q 204 285 212 366" fill="none" stroke="#5a4734" strokeWidth={4.2} strokeLinecap="round" />
                  {/* Lateral roots */}
                  <path d="M 210 222 Q 165 250 120 264 M 210 222 Q 260 250 305 264" fill="none" stroke="#6c5842" strokeWidth={2.2} />
                  {/* Trunk */}
                  <rect x={200} y={118} width={20} height={92} rx={3} fill="#4d4034" />
                  {/* Canopy Crown */}
                  <ellipse cx={210} cy={92} rx={86} ry={52} fill="var(--color-ecm)" fillOpacity={0.22} stroke="var(--color-ecm)" strokeWidth={2} />
                  <text x={210} y={88} textAnchor="middle" fontSize={12} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif" fill="#171916">
                    Mature White Oak
                  </text>
                  <text x={210} y={104} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fill="var(--color-ecm)">
                    ECM Hub · 130 yrs
                  </text>
                </g>

                {/* STAGE 1 & ALL: Downward Sugar Flow inside Oak Phloem */}
                <g>
                  <path
                    d="M 192 126 L 192 254"
                    fill="none"
                    stroke="var(--color-ecm)"
                    strokeWidth={2.4}
                    strokeDasharray="6 5"
                    style={animateDiagram ? { animation: 'hyphalFlow 1.8s linear infinite' } : undefined}
                  />
                  <text x={182} y={175} textAnchor="end" fontSize={10} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-ecm)">
                    Sugars (C) ↓
                  </text>
                </g>

                {/* STAGE 2+: Fungal Hyphal Foraging & Mineral Return */}
                {stage.step >= 2 && (
                  <g>
                    <path
                      d="M 102 264 Q 152 290 202 264"
                      fill="none"
                      stroke="var(--color-ecm)"
                      strokeWidth={2}
                      strokeDasharray="4 4"
                      style={animateDiagram ? { animation: 'hyphalFlow 2.2s linear infinite reverse' } : undefined}
                    />
                    <text x={112} y={302} textAnchor="middle" fontSize={9.5} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="#171916">
                      N + P mined by ECM ↑
                    </text>
                  </g>
                )}

                {/* SHADED OAK SAPLING (Right, x=520) */}
                <g opacity={stage.visualMode === 'mesophication' ? 0.45 : 1}>
                  <path d="M 520 212 Q 522 246 518 268" fill="none" stroke="#6c5842" strokeWidth={2} />
                  <path d="M 520 225 Q 492 245 468 258" fill="none" stroke="#6c5842" strokeWidth={1.4} />
                  <rect x={516} y={168} width={8} height={42} rx={1.5} fill="#5c4d3e" />
                  <ellipse cx={520} cy={156} rx={36} ry={24} fill="var(--color-ecm)" fillOpacity={0.22} stroke="var(--color-ecm)" strokeWidth={1.6} />
                  <text x={520} y={154} textAnchor="middle" fontSize={10.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif" fill="#171916">
                    Oak Sapling
                  </text>
                  <text x={520} y={167} textAnchor="middle" fontSize={8.5} fontFamily="IBM Plex Mono, monospace" fill="var(--color-ecm)">
                    ECM · 14 yrs
                  </text>
                </g>

                {/* STAGE 3: Active ECM Bridge + Hydraulic Lift to Oak Sapling */}
                {stage.visualMode === 'mother-tree' && (
                  <g>
                    {/* Hydraulic Lift up the oak taproot */}
                    <path
                      d="M 224 362 L 224 256"
                      fill="none"
                      stroke="var(--color-flux)"
                      strokeWidth={2.4}
                      strokeDasharray="5 5"
                      style={animateDiagram ? { animation: 'hyphalFlow 1.9s linear infinite reverse' } : undefined}
                    />
                    <text x={232} y={356} fontSize={9.5} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-flux)">
                      Hydraulic Lift (H₂O ↑)
                    </text>

                    {/* Shared Hyphal Bridge connecting Mature Oak -> Shaded Oak Sapling */}
                    <path
                      d="M 295 262 Q 388 302 474 258"
                      fill="none"
                      stroke="var(--color-ecm)"
                      strokeWidth={3}
                      strokeOpacity={0.35}
                    />
                    <path
                      d="M 295 262 Q 388 302 474 258"
                      fill="none"
                      stroke="var(--color-ecm)"
                      strokeWidth={2}
                      strokeDasharray="6 5"
                      style={animateDiagram ? { animation: 'hyphalFlow 1.6s linear infinite' } : undefined}
                    />
                    <text x={388} y={302} textAnchor="middle" fontSize={10} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-ecm)">
                      Shared ECM Bridge: Sugar + Water →
                    </text>
                  </g>
                )}

                {/* STAGE 4: Mesophication — Sugar Maple (AM) invades midstory & breaks ECM link */}
                {stage.visualMode === 'mesophication' && (
                  <g>
                    {/* Shade-casting Sugar Maple in the middle (x=370) */}
                    <path d="M 370 212 Q 350 245 322 256 M 370 212 Q 394 246 426 254" fill="none" stroke="var(--color-am)" strokeWidth={1.8} strokeDasharray="3 2" />
                    <rect x={364} y={128} width={12} height={82} rx={2} fill="#6b5d4e" />
                    <ellipse cx={370} cy={112} rx={68} ry={40} fill="var(--color-am)" fillOpacity={0.28} stroke="var(--color-am)" strokeWidth={2} strokeDasharray="5 3" />
                    <text x={370} y={108} textAnchor="middle" fontSize={11.5} fontWeight={600} fontFamily="Plus Jakarta Sans, sans-serif" fill="#171916">
                      Sugar Maple
                    </text>
                    <text x={370} y={123} textAnchor="middle" fontSize={9} fontFamily="IBM Plex Mono, monospace" fill="var(--color-am)">
                      AM Guild · Deep Shade
                    </text>

                    {/* Severed / incompatible guild barrier */}
                    <line x1={302} y1={264} x2={464} y2={264} stroke="var(--color-alert)" strokeWidth={1.8} strokeDasharray="3 5" />
                    <text x={383} y={288} textAnchor="middle" fontSize={9.5} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-alert)">
                      ✖ Guild Mismatch (AM ≠ ECM) · Oak Sapling Starved
                    </text>
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Right Concept Deck for Current Walkthrough Stage */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono tabular-nums text-[var(--color-ecm)]">
                  Step 0{stage.step} / 0{WALKTHROUGH_STAGES.length}
                </div>
                <h3
                  className="text-xl font-medium text-[var(--color-ink)]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {stage.title}
                </h3>
              </div>

              <p className="text-sm text-[var(--color-ink)] leading-relaxed">
                {stage.plainSummary}
              </p>

              <div className="pt-3 border-t border-[var(--color-hairline)] space-y-1">
                <div className="text-xs font-semibold text-[var(--color-ink)]">
                  How It Works Belowground
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                  {stage.mechanismDetail}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--color-hairline)] space-y-1">
                <div className="text-xs font-semibold text-[var(--color-ink)]">
                  In Indiana Forests
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed">
                  {stage.indianaExample}
                </p>
              </div>

              <div className="pt-3 border-t border-[var(--color-hairline)] flex items-baseline justify-between text-xs">
                <span className="text-[var(--color-ink-faint)]">{stage.keyMetricLabel}</span>
                <span className="font-mono tabular-nums font-semibold text-[var(--color-ink)]">
                  {stage.keyMetricValue}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-hairline)]">
              <button
                type="button"
                disabled={stageIndex === 0}
                onClick={() => setStageIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[var(--color-ink)] border border-[var(--color-hairline-strong)] rounded-md hover:bg-[var(--color-surface-subtle)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Previous</span>
              </button>

              {stageIndex < WALKTHROUGH_STAGES.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStageIndex((i) => Math.min(WALKTHROUGH_STAGES.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ink)] rounded-md hover:bg-[#2a2e29] transition-colors cursor-pointer"
                >
                  <span>Next Stage</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenMicroPlot}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors cursor-pointer"
                >
                  <span>See Live Micro-Plot</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Root-to-Fungus Microscope (ECM vs. AM) */}
      <section aria-labelledby="microscope-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2
              id="microscope-heading"
              className="text-xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              02. Root Microscope: ECM vs. AM Fungi
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Toggle between Indiana’s two fungal guilds to see why Oaks and Maples build completely different soils.
            </p>
          </div>

          <div
            role="group"
            aria-label="Select fungal guild for root microscope"
            className="flex items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md self-start sm:self-auto"
          >
            <button
              type="button"
              aria-pressed={microscopeGuild === 'ECM'}
              onClick={() => setMicroscopeGuild('ECM')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                microscopeGuild === 'ECM'
                  ? 'bg-[var(--color-ecm)] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              ECM · Oak &amp; Hickory
            </button>
            <button
              type="button"
              aria-pressed={microscopeGuild === 'AM'}
              onClick={() => setMicroscopeGuild('AM')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                microscopeGuild === 'AM'
                  ? 'bg-[var(--color-am)] text-white'
                  : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
              }`}
            >
              AM · Maple &amp; Poplar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-6 items-stretch">
          {/* Interactive Cellular Root Cross-Section SVG */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-4 flex flex-col justify-between">
            <div className="text-xs text-[var(--color-ink-muted)] mb-2">
              Magnified Fine-Root Cross-Section (~200×)
            </div>
            <svg
              viewBox="0 0 460 280"
              role="img"
              aria-label={`Cellular root cross-section showing ${guildProfile.name}`}
              className="w-full h-auto block"
            >
              <rect x={0} y={0} width={460} height={280} fill="#f7f7f3" rx={6} />

              {/* Root Vascular Core (Xylem/Phloem Stele) */}
              <circle cx={230} cy={140} r={28} fill="#ebe4d6" stroke="#8a7c66" strokeWidth={1.5} />
              <text x={230} y={143} textAnchor="middle" fontSize={9.5} fontFamily="IBM Plex Mono, monospace" fill="#4f4538">
                Stele
              </text>

              {/* Ring of Root Cortex Cells */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const cx = 230 + Math.cos(rad) * 58;
                const cy = 140 + Math.sin(rad) * 58;
                return (
                  <g key={deg}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={20}
                      fill="#ffffff"
                      stroke="#a39c8e"
                      strokeWidth={1.4}
                    />
                    {/* AM Arbuscules grow INSIDE the root cells */}
                    {microscopeGuild === 'AM' && (
                      <path
                        d={`M ${cx} ${cy + 14} L ${cx} ${cy - 4} M ${cx} ${cy + 2} L ${cx - 8} ${cy - 6} M ${cx} ${cy + 2} L ${cx + 8} ${cy - 6} M ${cx} ${cy - 4} L ${cx - 5} ${cy - 10} M ${cx} ${cy - 4} L ${cx + 5} ${cy - 10}`}
                        fill="none"
                        stroke="var(--color-am)"
                        strokeWidth={1.6}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}

              {/* ECM Outer Fungal Mantle & Hartig Net weaving BETWEEN cells */}
              {microscopeGuild === 'ECM' ? (
                <g>
                  <circle
                    cx={230}
                    cy={140}
                    r={86}
                    fill="none"
                    stroke="var(--color-ecm)"
                    strokeWidth={7}
                    strokeOpacity={0.28}
                  />
                  <circle
                    cx={230}
                    cy={140}
                    r={86}
                    fill="none"
                    stroke="var(--color-ecm)"
                    strokeWidth={2}
                  />
                  {/* Outward foraging hyphae */}
                  {[20, 70, 115, 160, 205, 250, 300, 340].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const x1 = 230 + Math.cos(rad) * 88;
                    const y1 = 140 + Math.sin(rad) * 88;
                    const x2 = 230 + Math.cos(rad) * 128;
                    const y2 = 140 + Math.sin(rad) * 128;
                    return (
                      <line
                        key={deg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="var(--color-ecm)"
                        strokeWidth={1.6}
                        strokeDasharray="4 3"
                      />
                    );
                  })}
                  <text x={14} y={24} fontSize={10} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-ecm)">
                    Protective Fungal Mantle (outside cells)
                  </text>
                  <text x={14} y={266} fontSize={10} fontFamily="IBM Plex Mono, monospace" fill="#5b6159">
                    Hartig net exchanges C &amp; N between cell walls
                  </text>
                </g>
              ) : (
                <g>
                  {/* AM sparse external hyphae piercing into cells */}
                  {[15, 100, 195, 280].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const x1 = 230 + Math.cos(rad) * 72;
                    const y1 = 140 + Math.sin(rad) * 72;
                    const x2 = 230 + Math.cos(rad) * 126;
                    const y2 = 140 + Math.sin(rad) * 126;
                    return (
                      <line
                        key={deg}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke="var(--color-am)"
                        strokeWidth={1.6}
                        strokeDasharray="3 3"
                      />
                    );
                  })}
                  <text x={14} y={24} fontSize={10} fontWeight={600} fontFamily="IBM Plex Mono, monospace" fill="var(--color-am)">
                    Branching Arbuscules (inside root cells)
                  </text>
                  <text x={14} y={266} fontSize={10} fontFamily="IBM Plex Mono, monospace" fill="#5b6159">
                    Rapid uptake of dissolved inorganic nitrate &amp; phosphorus
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Guild Comparison & Plain-English Traits */}
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-6 space-y-4">
            <div className="space-y-1">
              <div
                className={`text-xs font-semibold ${
                  microscopeGuild === 'ECM' ? 'text-[var(--color-ecm)]' : 'text-[var(--color-am)]'
                }`}
              >
                {guildProfile.nickname}
              </div>
              <h3
                className="text-xl font-medium text-[var(--color-ink)]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {guildProfile.name}
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Key Indiana trees: {guildProfile.indianaTrees.join(' · ')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--color-hairline)] text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-[var(--color-ink)]">How Fungi Attach</div>
                <p className="text-[var(--color-ink-muted)] leading-relaxed">
                  {guildProfile.howItConnects}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-[var(--color-ink)]">What Gets Traded</div>
                <p className="text-[var(--color-ink-muted)] leading-relaxed">
                  {guildProfile.whatItTrades}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-[var(--color-ink)]">Effect on Indiana Soil</div>
                <p className="text-[var(--color-ink-muted)] leading-relaxed">
                  {guildProfile.soilImpact}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-[var(--color-ink)]">Drought Resilience</div>
                <p className="text-[var(--color-ink-muted)] leading-relaxed">
                  {guildProfile.droughtBehavior}
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--color-hairline)] text-xs">
              <div>
                <dt className="text-[var(--color-ink-faint)]">Soil Carbon Storage</dt>
                <dd className="font-mono tabular-nums font-semibold text-[var(--color-ink)] mt-0.5">
                  {guildProfile.carbonRetentionYears}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-faint)]">Leaf Litter Decay</dt>
                <dd className="font-mono tabular-nums font-semibold text-[var(--color-ink)] mt-0.5">
                  {guildProfile.litterDecaySpeed}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-ink-faint)]">Nitrogen Strategy</dt>
                <dd className="font-mono tabular-nums font-semibold text-[var(--color-ink)] mt-0.5">
                  {guildProfile.nitrogenStyle}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* SECTION 3: Plain-English Field Glossary */}
      <section aria-labelledby="glossary-heading" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2
              id="glossary-heading"
              className="text-xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              03. Plain-English Field Glossary
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Every scientific term used across Sylva Indiana—explained clearly with a direct link to see it live.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter glossary by topic"
              className="flex items-center gap-1 p-1 bg-[var(--color-surface-subtle)] rounded-md"
            >
              {GLOSSARY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={glossaryCategory === cat}
                  onClick={() => setGlossaryCategory(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    glossaryCategory === cat
                      ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-xs'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-52">
              <label htmlFor="glossary-search" className="sr-only">
                Filter glossary terms
              </label>
              <Search
                className="w-3.5 h-3.5 text-[var(--color-ink-faint)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="glossary-search"
                type="search"
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search terms..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[var(--color-surface)] border border-[var(--color-hairline-strong)] rounded-md text-[var(--color-ink)] placeholder:text-[var(--color-ink-faint)]"
              />
            </div>
          </div>
        </div>

        {filteredGlossary.length === 0 ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-8 text-center text-xs text-[var(--color-ink-muted)]">
            No glossary entries matched &ldquo;{glossaryQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGlossary.map((entry) => (
              <article
                key={entry.id}
                className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="text-[11px] text-[var(--color-ink-faint)]">
                    <span>{entry.category}</span>
                    {entry.pronunciation && (
                      <>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="italic">{entry.pronunciation}</span>
                      </>
                    )}
                  </div>
                  <h3
                    className="text-lg font-medium text-[var(--color-ink)]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {entry.term}
                  </h3>
                  <p className="text-xs text-[var(--color-ink)] leading-relaxed">
                    {entry.plainDefinition}
                  </p>
                  <p className="text-xs text-[var(--color-ink-muted)] leading-relaxed pt-2 border-t border-[var(--color-hairline)]">
                    <strong className="font-semibold text-[var(--color-ink)]">Indiana context:</strong>{' '}
                    {entry.whyItMattersInIndiana}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleGlossaryJump(entry.targetAction)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ecm)] hover:underline underline-offset-4 self-start cursor-pointer"
                >
                  <span>{entry.tryInAppLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 4: Quick 3-Question Concept Check */}
      <section aria-labelledby="check-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="check-heading"
              className="text-xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              04. Quick Intuition Check
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-1">
              Test your understanding of Indiana tree-fungal networks with three quick field scenarios.
            </p>
          </div>
          {answeredCount > 0 && (
            <div className="flex items-center gap-3 text-xs">
              <span className="font-mono tabular-nums font-semibold text-[var(--color-ink)]">
                {correctCount} / {CONCEPT_CHECK_QUESTIONS.length} correct
              </span>
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="inline-flex items-center gap-1 text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CONCEPT_CHECK_QUESTIONS.map((q, qIdx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctOptionId;

            return (
              <div
                key={q.id}
                className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="text-[11px] font-mono tabular-nums text-[var(--color-ink-faint)]">
                    Question 0{qIdx + 1}
                  </div>
                  <p className="text-sm font-medium text-[var(--color-ink)] leading-snug">
                    {q.prompt}
                  </p>
                  <div className="space-y-2 pt-1">
                    {q.options.map((opt) => {
                      const selected = chosen === opt.id;
                      const showRight = chosen && opt.id === q.correctOptionId;
                      const showWrong = selected && opt.id !== q.correctOptionId;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                          }
                          className={`w-full text-left px-3 py-2 text-xs rounded-md border transition-colors cursor-pointer ${
                            showRight
                              ? 'bg-[var(--color-ecm-soft)] border-[var(--color-ecm)] text-[var(--color-ink)] font-medium'
                              : showWrong
                              ? 'bg-[#fbeee9] border-[var(--color-alert)] text-[var(--color-ink)]'
                              : 'bg-[var(--color-canvas)] border-[var(--color-hairline-strong)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {chosen && (
                  <p
                    className={`text-xs leading-relaxed pt-3 border-t border-[var(--color-hairline)] ${
                      isCorrect ? 'text-[var(--color-ecm)]' : 'text-[var(--color-ink-muted)]'
                    }`}
                  >
                    <strong className="font-semibold">
                      {isCorrect ? '● Correct — ' : '▲ Not quite — '}
                    </strong>
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
