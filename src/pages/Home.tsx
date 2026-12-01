import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useStore, missedDays, STREAK_COST_PER_DAY } from '../store/useStore';
import { syncProfileToCloud, PROGRESS_UPDATED } from '../lib/sync';
import StreakRecoveryModal from '../components/ui/StreakRecoveryModal';
import { db } from '../db/db';
import { loadCurriculum } from '../lib/curriculum';
import PathNode from '../components/path/PathNode';
import UnitDivider from '../components/path/UnitDivider';
import DiamondDisplay from '../components/ui/DiamondDisplay';
import UnitIntroGeneric from '../components/questions/UnitIntroGeneric';
import PageBg from '../components/ui/PageBg';
import { UNIT_INTROS } from '../data/unitIntros';
import YeWordsLesson from '../components/questions/YeWordsLesson';
import type { Unit, NodeProgress } from '../types';

// Soft path colors, cycled by unit position so two neighbouring units never share a color
// (the curriculum's own colors are mostly the same violet, which made the path monotone).
const PATH_COLORS = ['#A78BFA', '#F472B6', '#FB923C', '#34D399', '#60A5FA', '#2DD4BF', '#FB7185', '#818CF8', '#F5B041'];
const pathColor = (unitIndex: number) => PATH_COLORS[unitIndex % PATH_COLORS.length];

const Home: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const scrollToNode = (location.state as { scrollToNode?: string } | null)?.scrollToNode;
  const currentUser = useStore((s) => s.currentUser);
  const [progressMap, setProgressMap] = useState<Record<string, NodeProgress>>({});
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [introUnit, setIntroUnit] = useState<Unit | null>(null);
  const [yeWordsOpen, setYeWordsOpen] = useState(false);
  const didScrollRef = useRef(false);
  const restoreStreak = useStore((s) => s.restoreStreak);
  const resetStreak = useStore((s) => s.resetStreak);
  const missed = currentUser && currentUser.streakDays > 0 ? missedDays(currentUser.lastActiveDate) : 0;
  const streakCost = missed * STREAK_COST_PER_DAY;

  const syncCurrentUser = () => {
    const u = useStore.getState().currentUser;
    if (u) syncProfileToCloud(u).catch((e) => console.error('[sync] streak profile sync failed', e));
  };

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 15000); // safety fallback
    loadCurriculum().then((u) => { setUnits(u); setLoading(false); }).finally(() => clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const load = () => db.progress
      .where('userId')
      .equals(currentUser.id)
      .toArray()
      .then((rows) => {
        const map: Record<string, NodeProgress> = {};
        rows.forEach((r) => { map[r.nodeId] = r; });
        setProgressMap(map);
      });
    load();
    // lessons finished on another device arrive via background sync
    window.addEventListener(PROGRESS_UPDATED, load);
    return () => window.removeEventListener(PROGRESS_UPDATED, load);
  }, [currentUser]);

  // Scroll to the node the user just came from
  useEffect(() => {
    if (!scrollToNode || didScrollRef.current || loading) return;
    const el = document.querySelector(`[data-node-id="${scrollToNode}"]`);
    if (el) {
      didScrollRef.current = true;
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'center' }), 150);
    }
  }, [scrollToNode, loading, units]);

  if (loading) {
    return (
      <div dir="rtl" className="h-full flex items-center justify-center">
        <p className="text-gray-500">در حال بارگذاری...</p>
      </div>
    );
  }

  if (!currentUser) {
    navigate('/');
    return null;
  }

  // Exclude intro nodes from the path — intro is shown via UnitDivider book button
  const allNodes = units.flatMap((u) =>
    u.nodes.filter((n) => n.type !== 'intro').map((n) => ({ ...n, unitColor: pathColor(units.indexOf(u)) }))
  );

  const isNodeCompleted = (nodeId: string) => !!progressMap[nodeId]?.completed;
  const isNodeUnlocked = (nodeId: string): boolean => {
    const idx = allNodes.findIndex((n) => n.id === nodeId);
    if (idx === 0) return true;
    return isNodeCompleted(allNodes[idx - 1].id);
  };

  const firstIncompleteNodeId = allNodes.find((n) => !isNodeCompleted(n.id))?.id ?? null;

  // Winding path: offset each node left/right in a repeating wave, like a Duolingo-style trail
  const ZIGZAG_OFFSETS = [0, 56, 84, 56, 0, -56, -84, -56];
  const nodeOffset = (nodeId: string) => {
    const idx = allNodes.findIndex((n) => n.id === nodeId);
    return ZIGZAG_OFFSETS[idx % ZIGZAG_OFFSETS.length];
  };

  const greetHour = new Date().getHours();
  const greetText = greetHour < 12 ? 'صبح بخیر' : greetHour < 17 ? 'روز بخیر' : 'شب بخیر';

  const introData = introUnit ? UNIT_INTROS[introUnit.letter] : null;

  return (
    <div dir="rtl" className="min-h-full relative pb-24 overflow-hidden">
      <PageBg variant="green" />

      {/* Unit intro overlay — shown for any unit */}
      {introUnit && introData && (
        <UnitIntroGeneric
          data={introData}
          onComplete={() => setIntroUnit(null)}
        />
      )}

      {yeWordsOpen && <YeWordsLesson onClose={() => setYeWordsOpen(false)} />}

      {missed > 0 && (
        <StreakRecoveryModal
          streakDays={currentUser.streakDays}
          missed={missed}
          cost={streakCost}
          coins={currentUser.diamonds}
          onPayCoins={() => { if (restoreStreak(streakCost)) syncCurrentUser(); }}
          onReset={() => { resetStreak(); syncCurrentUser(); }}
        />
      )}

      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/70 backdrop-blur-sm shadow-sm px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-500 text-sm">{greetText}،</p>
            <h1 className="text-xl font-extrabold text-gray-800">{currentUser.name} 👋</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 bg-orange-100 text-orange-600 font-bold px-3 py-1 rounded-full text-sm">
              🔥 {currentUser.streakDays.toLocaleString('fa-IR')}
            </span>
            <DiamondDisplay count={currentUser.diamonds} />
          </div>
        </div>
      </div>

      {/* Path */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-5 pt-6">
        {units.length === 0 ? (
          <p className="text-gray-400 text-center py-10">محتوایی یافت نشد</p>
        ) : (
          units.map((unit, unitIdx) => {
            const unitColor = pathColor(unitIdx);
            const lessonNodes = unit.nodes.filter((n) => n.type !== 'intro');
            const introAvailable = !!UNIT_INTROS[unit.letter];

            return (
              <React.Fragment key={unit.id}>
                <div className="w-full">
                  <UnitDivider
                    letter={unit.letter}
                    color={unitColor}
                    unitNumber={unit.order}
                    onPlayIntro={introAvailable ? () => setIntroUnit(unit) : undefined}
                    onPlayExtra={unit.letter === 'ی' ? () => setYeWordsOpen(true) : undefined}
                    extraLabel={unit.letter === 'ی' ? 'بیا' : undefined}
                  />
                </div>

                {lessonNodes.map((node) => {
                  const unlocked = isNodeUnlocked(node.id);
                  const completed = isNodeCompleted(node.id);
                  const isCurrent = node.id === firstIncompleteNodeId && unlocked;

                  return (
                    <div
                      key={node.id}
                      data-node-id={node.id}
                      style={{ transform: `translateX(${nodeOffset(node.id)}px)` }}
                    >
                      <PathNode
                        node={node}
                        isUnlocked={unlocked}
                        isCurrent={isCurrent}
                        isCompleted={completed}
                        unitColor={unitColor}
                        stars={progressMap[node.id]?.stars ?? 0}
                        onClick={() => {
                          if (unlocked || completed) navigate(`/lesson/${node.id}`);
                        }}
                      />
                    </div>
                  );
                })}

                <div className="w-1 h-6 bg-gray-200 rounded-full" />
              </React.Fragment>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Home;
