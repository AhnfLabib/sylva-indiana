import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  MANAGEMENT_PRESCRIPTIONS,
  ManagementPrescription,
} from '../data/indianaForestData';
import { SimulationParams } from '../utils/networkEngine';

interface ManagementLabProps {
  onApplyPrescription: (params: SimulationParams, prescriptionName: string) => void;
}

const RADAR_AXES: Array<{
  key: keyof ManagementPrescription['scores'];
  label: string;
}> = [
  { key: 'oakRegeneration', label: 'OAK REGEN' },
  { key: 'ecmConnectivity', label: 'ECM NETWORK' },
  { key: 'soilCarbonStability', label: 'SOIL CARBON' },
  { key: 'nitrateRetention', label: 'N RETENTION' },
  { key: 'droughtResilience', label: 'DROUGHT RESIL.' },
];

function polarPoint(cx: number, cy: number, radius: number, angleIndex: number, total: number) {
  const angle = -Math.PI / 2 + (angleIndex * 2 * Math.PI) / total;
  return {
    x: cx + Math.cos(angle) * radius,
    y: cy + Math.sin(angle) * radius,
  };
}

function buildPolygonPoints(
  scores: ManagementPrescription['scores'],
  cx: number,
  cy: number,
  maxRadius: number
): string {
  return RADAR_AXES.map((axis, idx) => {
    const val = scores[axis.key] / 100;
    const pt = polarPoint(cx, cy, maxRadius * val, idx, RADAR_AXES.length);
    return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
  }).join(' ');
}

export const ManagementLab: React.FC<ManagementLabProps> = ({
  onApplyPrescription,
}) => {
  const [selectedId, setSelectedId] = useState<string>('prescribed-fire');

  const baseline = MANAGEMENT_PRESCRIPTIONS[0];
  const selected =
    MANAGEMENT_PRESCRIPTIONS.find((p) => p.id === selectedId) ??
    MANAGEMENT_PRESCRIPTIONS[1];

  const cx = 210;
  const cy = 158;
  const maxR = 98;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-1.5 max-w-2xl">
          <h1
            className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--color-ink)]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Forest Management Insights &amp; Silvicultural Trade-offs
          </h1>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            Evidence-based management strategies from Purdue’s Hardwood Ecosystem Experiment, USFS
            Hoosier National Forest, and Indiana DNR evaluated by mycorrhizal network outcomes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onApplyPrescription(selected.simulationParams, selected.shortName)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ecm)] rounded-md hover:bg-[#154b3b] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Apply {selected.shortName} to Live Network</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Strategy Selector Tabs */}
      <div
        role="group"
        aria-label="Select Indiana forest management strategy"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {MANAGEMENT_PRESCRIPTIONS.map((item) => {
          const isSelected = item.id === selected.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedId(item.id)}
              className={`p-4 text-left rounded-lg border transition-colors cursor-pointer space-y-1.5 ${
                isSelected
                  ? 'bg-[var(--color-ink)] text-white border-[var(--color-ink)]'
                  : 'bg-[var(--color-surface)] text-[var(--color-ink)] border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)]'
              }`}
            >
              <div className="text-sm font-semibold">{item.shortName}</div>
              <div
                className={`text-xs leading-snug ${
                  isSelected ? 'text-white/75' : 'text-[var(--color-ink-muted)]'
                }`}
              >
                {item.cadence}
              </div>
            </button>
          );
        })}
      </div>

      {/* Center Split: SVG Multi-Axis Ecological Radar Chart + Prescription Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-[420px_minmax(0,1fr)] gap-6 items-start">
        {/* Precision SVG Radar Chart */}
        <section
          aria-label="Five-axis ecological resilience radar comparison"
          className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[var(--color-ink)]">
              Ecosystem Resilience Profile (0–100)
            </h2>
            <span className="font-mono text-[11px] text-[var(--color-ink-faint)]">
              vs. Baseline
            </span>
          </div>

          <svg
            viewBox="0 0 420 310"
            role="img"
            aria-label={`Radar chart comparing ${selected.name} against Continued Fire Suppression baseline`}
            className="w-full h-auto block"
          >
            {/* Concentric reference rings (25, 50, 75, 100) */}
            {[0.25, 0.5, 0.75, 1].map((step) => {
              const pts = RADAR_AXES.map((_, idx) => {
                const pt = polarPoint(cx, cy, maxR * step, idx, RADAR_AXES.length);
                return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
              }).join(' ');
              return (
                <polygon
                  key={step}
                  points={pts}
                  fill="none"
                  stroke="#e4e4dd"
                  strokeWidth="1"
                />
              );
            })}

            {/* Radial axes & uppercase monospace labels */}
            {RADAR_AXES.map((axis, idx) => {
              const outer = polarPoint(cx, cy, maxR, idx, RADAR_AXES.length);
              const labelPt = polarPoint(cx, cy, maxR + 18, idx, RADAR_AXES.length);
              const anchor =
                idx === 0 ? 'middle' : idx === 1 || idx === 2 ? 'start' : 'end';
              return (
                <g key={axis.key}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="#e4e4dd"
                    strokeWidth="1"
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y}
                    textAnchor={anchor}
                    dominantBaseline="middle"
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#565c54"
                  >
                    {axis.label}
                  </text>
                </g>
              );
            })}

            {/* Baseline Polygon (Dashed) */}
            <polygon
              points={buildPolygonPoints(baseline.scores, cx, cy, maxR)}
              fill="rgba(23, 25, 22, 0.06)"
              stroke="#7d847a"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />

            {/* Selected Strategy Polygon */}
            <polygon
              points={buildPolygonPoints(selected.scores, cx, cy, maxR)}
              fill="rgba(27, 94, 75, 0.16)"
              stroke="var(--color-ecm)"
              strokeWidth="2"
            />

            {/* Selected vertices */}
            {RADAR_AXES.map((axis, idx) => {
              const pt = polarPoint(
                cx,
                cy,
                maxR * (selected.scores[axis.key] / 100),
                idx,
                RADAR_AXES.length
              );
              return (
                <circle
                  key={axis.key}
                  cx={pt.x}
                  cy={pt.y}
                  r="3.2"
                  fill="var(--color-ecm)"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              );
            })}
          </svg>

          <div className="flex items-center justify-between text-xs text-[var(--color-ink-muted)] pt-2 border-t border-[var(--color-hairline)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-0.5 bg-[var(--color-ecm)] inline-block" />
              <span>{selected.shortName}</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-0.5 border-t border-dashed border-[#7d847a] inline-block" />
              <span>No Intervention Baseline</span>
            </span>
          </div>
        </section>

        {/* Detailed Prescription Dossier */}
        <section className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg p-6 space-y-5">
          <div className="space-y-1">
            <div className="text-xs text-[var(--color-ink-muted)]">
              <span>{selected.agencyReference}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{selected.cadence}</span>
            </div>
            <h2
              className="text-2xl font-medium text-[var(--color-ink)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {selected.name}
            </h2>
          </div>

          <p className="text-sm text-[var(--color-ink)] leading-relaxed">{selected.summary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-3 border-t border-[var(--color-hairline)] text-xs leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--color-ink)]">
                Mycorrhizal &amp; Soil Mechanism
              </h3>
              <p className="text-[var(--color-ink-muted)]">{selected.mechanism}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[var(--color-ink)]">Target Stand Conditions</h3>
              <p className="text-[var(--color-ink-muted)]">{selected.targetConditions}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--color-hairline)] text-xs leading-relaxed space-y-1.5">
            <h3 className="font-semibold text-[var(--color-ink)]">
              Projected Multi-Decade Outcome
            </h3>
            <p className="text-[var(--color-ink-muted)]">{selected.expectedOutcome}</p>
          </div>

          <div className="pt-3 border-t border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-[var(--color-ink-muted)] font-mono tabular-nums">
              Simulation preset: Mesophication {selected.simulationParams.mesophicationPressure}% ·
              Drought {selected.simulationParams.droughtStress.toFixed(2)} · Thinning{' '}
              {selected.simulationParams.thinningIntensity}%
            </div>
            <button
              type="button"
              onClick={() => onApplyPrescription(selected.simulationParams, selected.shortName)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--color-ink)] rounded-md hover:bg-[#2a2e29] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Simulate in Network View</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>

      {/* Tabular Comparison Matrix */}
      <section
        aria-label="Comparative table of Indiana forest management strategies"
        className="bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[var(--color-hairline)]">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">
            Quantitative Strategy Comparison Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--color-hairline)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)]">
                <th scope="col" className="py-3 px-5 font-semibold">
                  Prescription
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Oak Regen
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  ECM Network
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Soil Carbon
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  N Retention
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Drought Resil.
                </th>
                <th scope="col" className="py-3 px-5 font-semibold text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-hairline)]">
              {MANAGEMENT_PRESCRIPTIONS.map((row) => {
                const isSelected = row.id === selected.id;
                return (
                  <tr
                    key={row.id}
                    className={
                      isSelected ? 'bg-[var(--color-surface-subtle)]' : 'bg-[var(--color-surface)]'
                    }
                  >
                    <td className="py-3 px-5 font-medium text-[var(--color-ink)]">
                      {row.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.scores.oakRegeneration}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.scores.ecmConnectivity}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.scores.soilCarbonStability}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.scores.nitrateRetention}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {row.scores.droughtResilience}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onApplyPrescription(row.simulationParams, row.shortName)}
                        className="text-xs font-medium text-[var(--color-ecm)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Load in Network
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
