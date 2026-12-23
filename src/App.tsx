import { useCallback, useEffect, useRef, useState } from 'react';
import { MuseumHUD } from './components/MuseumHUD';
import { MUSEUM_DATA } from './museum/constants';
import { MoveDirection, MuseumEngine, MuseumHudState, ViewMode } from './museum/MuseumEngine';

const INITIAL_HUD_STATE: MuseumHudState = {
  ready: false,
  error: null,
  mode: 'walk',
  activeLocationId: 'entrance',
  activeTitle: MUSEUM_DATA.entrance.title,
  activeSubtitle: MUSEUM_DATA.entrance.school,
  activeAccentHex: MUSEUM_DATA.entrance.accentHex,
  activeWingId: null,
  activeWingSegments: 0,
  activeWingLengthMeters: 0,
  benchActionLabel: null,
  isSeated: false,
  iranTimeText: '',
  iranPhaseLabel: '',
  toastMessage: null,
};

function readIranHourQueryParam(): number | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('iranHour');
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MuseumEngine | null>(null);
  const [hudState, setHudState] = useState<MuseumHudState>(INITIAL_HUD_STATE);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const overrideHour = readIranHourQueryParam();
    const engine = new MuseumEngine(
      container,
      (nextState) => {
        setHudState(nextState);
      },
      overrideHour
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleTeleport = useCallback((locId: string) => {
    engineRef.current?.teleportToLocation(locId);
  }, []);

  const handleToggleMode = useCallback((nextMode: ViewMode) => {
    engineRef.current?.setViewMode(nextMode, true);
  }, []);

  const handleExtendWing = useCallback(() => {
    engineRef.current?.extendActiveWing();
  }, []);

  const handleBenchAction = useCallback(() => {
    engineRef.current?.toggleBenchAction();
  }, []);

  const handleTouchMove = useCallback((dir: MoveDirection, active: boolean) => {
    engineRef.current?.setTouchMove(dir, active);
  }, []);

  return (
    <main
      data-testid="museum-app"
      data-ready={hudState.ready ? 'true' : 'false'}
      data-mode={hudState.mode}
      data-location={hudState.activeLocationId}
      className="relative h-full w-full overflow-hidden bg-[#171412]"
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        data-testid="canvas-container"
        className="fixed inset-0 z-1 h-full w-full"
      />

      <MuseumHUD
        state={hudState}
        onTeleport={handleTeleport}
        onToggleMode={handleToggleMode}
        onExtendWing={handleExtendWing}
        onBenchAction={handleBenchAction}
        onTouchMove={handleTouchMove}
      />
    </main>
  );
}
