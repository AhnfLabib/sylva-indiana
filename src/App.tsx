import { useState } from 'react';
import { TopBar, AppView } from './components/TopBar';
import { NetworkExplorer } from './components/NetworkExplorer';
import { CanopyAtlas } from './components/CanopyAtlas';
import { SpeciesGuide } from './components/SpeciesGuide';
import { ManagementLab } from './components/ManagementLab';
import { LearningCenter } from './components/LearningCenter';
import { SourcesModal } from './components/SourcesModal';
import { RegionId } from './data/indianaForestData';
import {
  SimulationParams,
  getDefaultParamsForRegion,
} from './utils/networkEngine';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('atlas');
  const [regionId, setRegionId] = useState<RegionId>('knobs');
  const [params, setParams] = useState<SimulationParams>(() =>
    getDefaultParamsForRegion('knobs')
  );
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('white-oak');
  const [sourcesOpen, setSourcesOpen] = useState<boolean>(false);
  const [openMicroPlotRequested, setOpenMicroPlotRequested] = useState<boolean>(false);
  const [activePrescriptionNotice, setActivePrescriptionNotice] = useState<string | null>(
    null
  );

  const handleSelectRegion = (nextRegionId: RegionId) => {
    setRegionId(nextRegionId);
    setParams(getDefaultParamsForRegion(nextRegionId));
    setActivePrescriptionNotice(null);
  };

  const handleChangeParams = (next: SimulationParams) => {
    setParams(next);
    setActivePrescriptionNotice(null);
  };

  const handleResetParams = () => {
    setParams(getDefaultParamsForRegion(regionId));
    setActivePrescriptionNotice(null);
  };

  const handleExploreRegionNetwork = (targetRegion: RegionId) => {
    handleSelectRegion(targetRegion);
    setActiveView('network');
  };

  const handleOpenSpecies = (speciesId: string) => {
    setSelectedSpeciesId(speciesId);
    setActiveView('species');
  };

  const handleOpenMicroPlot = () => {
    setOpenMicroPlotRequested(true);
    setActiveView('atlas');
  };

  const handleApplyPrescription = (
    prescriptionParams: SimulationParams,
    prescriptionName: string
  ) => {
    setParams(prescriptionParams);
    setActivePrescriptionNotice(prescriptionName);
    setActiveView('network');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenSources={() => setSourcesOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'network' && activePrescriptionNotice && (
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
            <div className="flex items-center justify-between gap-4 px-4 py-2.5 text-xs bg-[var(--color-ecm-soft)] border border-[var(--color-ecm)]/25 rounded-md text-[var(--color-ecm)]">
              <span>
                Active management simulation preset:{' '}
                <strong className="font-semibold">{activePrescriptionNotice}</strong>
              </span>
              <button
                type="button"
                onClick={handleResetParams}
                className="font-medium underline hover:opacity-80 whitespace-nowrap cursor-pointer"
              >
                Return to FIA baseline
              </button>
            </div>
          </div>
        )}

        {activeView === 'atlas' && (
          <CanopyAtlas
            selectedRegionId={regionId}
            params={params}
            initialMicroMode={openMicroPlotRequested}
            onMicroModeConsumed={() => setOpenMicroPlotRequested(false)}
            onSelectRegion={handleSelectRegion}
            onChangeParams={handleChangeParams}
            onExploreRegionNetwork={handleExploreRegionNetwork}
            onOpenSpecies={handleOpenSpecies}
            onOpenLearn={() => setActiveView('learn')}
          />
        )}

        {activeView === 'network' && (
          <NetworkExplorer
            regionId={regionId}
            params={params}
            onSelectRegion={handleSelectRegion}
            onChangeParams={handleChangeParams}
            onResetParams={handleResetParams}
            onOpenSpecies={handleOpenSpecies}
            onOpenManagement={() => setActiveView('management')}
          />
        )}

        {activeView === 'species' && (
          <SpeciesGuide
            selectedSpeciesId={selectedSpeciesId}
            onSelectSpecies={setSelectedSpeciesId}
            onReturnToNetwork={() => setActiveView('atlas')}
          />
        )}

        {activeView === 'management' && (
          <ManagementLab onApplyPrescription={handleApplyPrescription} />
        )}

        {activeView === 'learn' && (
          <LearningCenter
            onOpenAtlas={() => setActiveView('atlas')}
            onOpenMicroPlot={handleOpenMicroPlot}
            onOpenStandLab={() => setActiveView('network')}
            onOpenManagement={() => setActiveView('management')}
          />
        )}
      </main>

      <footer className="mt-12 border-t border-[var(--color-hairline)] bg-[var(--color-canvas)]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--color-ink-faint)]">
          <div>
            Sylva Indiana · Data synthesized from USFS FIA, Indiana University Phillips Lab
            (MANE), Purdue FNR (HEE), and Indiana DNR Forestry.
          </div>
          <button
            type="button"
            onClick={() => setSourcesOpen(true)}
            className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] underline-offset-4 hover:underline whitespace-nowrap cursor-pointer"
          >
            Inspect Sources &amp; Export CSV
          </button>
        </div>
      </footer>

      <SourcesModal
        isOpen={sourcesOpen}
        regionId={regionId}
        params={params}
        onClose={() => setSourcesOpen(false)}
      />
    </div>
  );
}
