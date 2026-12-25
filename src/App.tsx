import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MuseumHUD } from './components/MuseumHUD';
import { PhotoBoothModal } from './components/PhotoBoothModal';
import { PresenterChatModal } from './components/PresenterChatModal';
import { ProjectDetailModal } from './components/ProjectDetailModal';
import { QuizBoothModal } from './components/QuizBoothModal';
import { WelcomeHologramModal } from './components/WelcomeHologramModal';
import { WorkshopWallModal } from './components/WorkshopWallModal';
import { PROJECTS } from './data/projects';
import { MUSEUM_DATA } from './museum/constants';
import {
  InteractionTarget,
  MoveDirection,
  MuseumEngine,
  MuseumHudState,
  ViewMode,
} from './museum/MuseumEngine';
import {
  DEFAULT_PERFORMANCE_MODE,
  shouldShowWelcomeHologram3D,
} from './museum/performanceConfig';
import { DEFAULT_WORKSHOP_PHOTOS } from './museum/workshopWall';
import { EXHIBITION_PROJECTS_DB } from './services/presenterAI';

type ActiveModal =
  | { type: 'presenter'; roomId: string }
  | { type: 'project'; projectId: string }
  | { type: 'photo-booth' }
  | { type: 'quiz-booth' }
  | { type: 'welcome-hologram' }
  | { type: 'workshop-wall' }
  | null;

const INITIAL_HUD_STATE: MuseumHudState = {
  ready: false,
  error: null,
  mode: 'walk',
  performanceMode: DEFAULT_PERFORMANCE_MODE,
  welcomeHologramVisible: shouldShowWelcomeHologram3D(DEFAULT_PERFORMANCE_MODE),
  activeLocationId: 'entrance',
  activeTitle: MUSEUM_DATA.entrance.title,
  activeSubtitle: MUSEUM_DATA.entrance.school,
  activeAccentHex: MUSEUM_DATA.entrance.accentHex,
  activeWingId: null,
  activeWingProjectCount: 0,
  activeWingLengthMeters: 0,
  benchActionLabel: null,
  nearbyInteraction: null,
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
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const projectsById = useMemo(
    () => new Map(PROJECTS.map((project) => [project.id, project])),
    []
  );

  const handleInteractionTrigger = useCallback((target: InteractionTarget) => {
    if (target.type === 'presenter') {
      setActiveModal({ type: 'presenter', roomId: target.id });
    } else if (target.type === 'project') {
      setActiveModal({ type: 'project', projectId: target.id });
    } else if (target.type === 'photo-booth') {
      setActiveModal({ type: 'photo-booth' });
    } else if (target.type === 'quiz-booth') {
      setActiveModal({ type: 'quiz-booth' });
    } else if (target.type === 'welcome-hologram') {
      setActiveModal({ type: 'welcome-hologram' });
    } else if (target.type === 'workshop-wall') {
      setActiveModal({ type: 'workshop-wall' });
    }
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const overrideHour = readIranHourQueryParam();
    const engine = new MuseumEngine(
      container,
      (nextState) => {
        setHudState(nextState);
      },
      overrideHour,
      handleInteractionTrigger
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleInteractionTrigger]);

  // Pause 3D movement hotkeys whenever a modal is open
  useEffect(() => {
    engineRef.current?.setInputPaused(activeModal !== null);
  }, [activeModal]);

  const handleTeleport = useCallback((locId: string) => {
    setActiveModal(null);
    engineRef.current?.teleportToLocation(locId);
  }, []);

  const handleToggleMode = useCallback((nextMode: ViewMode) => {
    engineRef.current?.setViewMode(nextMode, true);
  }, []);

  const handleTogglePerformance = useCallback(() => {
    const nextEnabled = !hudState.performanceMode;
    engineRef.current?.setPerformanceMode(nextEnabled);
    if (nextEnabled) {
      setActiveModal((prev) => (prev?.type === 'welcome-hologram' ? null : prev));
    }
  }, [hudState.performanceMode]);

  const handleEnablePerformanceFromHologram = useCallback(() => {
    engineRef.current?.setPerformanceMode(true);
    setActiveModal(null);
  }, []);

  const handleBenchAction = useCallback(() => {
    engineRef.current?.toggleBenchAction();
  }, []);

  const handleInteractAction = useCallback(() => {
    engineRef.current?.triggerNearbyInteraction();
  }, []);

  const handleTouchMove = useCallback((dir: MoveDirection, active: boolean) => {
    engineRef.current?.setTouchMove(dir, active);
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystickInput(x, y);
  }, []);

  const handlePresenterSpeak = useCallback((roomId: string, durationSec: number) => {
    engineRef.current?.setPresenterSpeaking(roomId, durationSec);
  }, []);

  const handleCorrectQuizAnswer = useCallback(() => {
    engineRef.current?.triggerQuizCelebration();
  }, []);

  const handleCaptureBackdrop = useCallback(() => {
    return engineRef.current?.captureViewportSnapshot() ?? null;
  }, []);

  const handleCapturePresenterPortrait = useCallback((roomId: string, poseId: string) => {
    return engineRef.current?.capturePresenterPortrait(roomId, poseId) ?? null;
  }, []);

  const activeProject =
    activeModal?.type === 'project' ? projectsById.get(activeModal.projectId) ?? null : null;

  return (
    <main
      data-testid="museum-app"
      data-ready={hudState.ready ? 'true' : 'false'}
      data-mode={hudState.mode}
      data-location={hudState.activeLocationId}
      data-perf={hudState.performanceMode ? 'optimized' : 'standard'}
      data-hologram-visible={hudState.welcomeHologramVisible ? 'true' : 'false'}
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
        onTogglePerformance={handleTogglePerformance}
        onBenchAction={handleBenchAction}
        onInteractAction={handleInteractAction}
        onTouchMove={handleTouchMove}
        onJoystickMove={handleJoystickMove}
      />

      {/* Interactive Modals (opened strictly on user click / F interaction in 3D space) */}
      {activeModal?.type === 'presenter' && (
        <PresenterChatModal
          roomId={activeModal.roomId}
          projectsDb={EXHIBITION_PROJECTS_DB}
          onClose={() => setActiveModal(null)}
          onPresenterSpeak={handlePresenterSpeak}
        />
      )}

      {activeProject && (
        <ProjectDetailModal
          project={activeProject}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'photo-booth' && (
        <PhotoBoothModal
          onClose={() => setActiveModal(null)}
          onCaptureBackdrop={handleCaptureBackdrop}
          onCapturePresenterPortrait={handleCapturePresenterPortrait}
        />
      )}

      {activeModal?.type === 'welcome-hologram' && (
        <WelcomeHologramModal
          performanceMode={hudState.performanceMode}
          onEnablePerformance={handleEnablePerformanceFromHologram}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'workshop-wall' && (
        <WorkshopWallModal
          entries={engineRef.current?.getWorkshopWallEntries() ?? DEFAULT_WORKSHOP_PHOTOS}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal?.type === 'quiz-booth' && (
        <QuizBoothModal
          onClose={() => setActiveModal(null)}
          onCorrectAnswer={handleCorrectQuizAnswer}
        />
      )}
    </main>
  );
}
