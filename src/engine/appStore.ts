import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  NoteBookmarkRecord,
  UserProfile,
  UserProgressRecord,
  WrongAnswerRecord,
} from '../types/curriculum';
import { LanguageId } from '../types/trace';

export type AppPage = 'home' | 'path' | 'workbench' | 'lab' | 'quiz' | 'profile';
export type LearningMode = 'beginner' | 'pro';

interface AppState {
  currentPage: AppPage;
  learningMode: LearningMode;
  activeLessonId: string;
  activePresetId: string;
  pendingRestoreStepIndex: number | null;
  pendingRestoreInput: Record<string, unknown> | null;
  shortcutModalOpen: boolean;
  profile: UserProfile;
  progressMap: Record<string, UserProgressRecord>;
  bookmarks: NoteBookmarkRecord[];
  wrongAnswers: WrongAnswerRecord[];
  backendOnline: boolean;
  sessionToken: string;
  nativeSandboxEnabled: boolean;

  setPage: (page: AppPage) => void;
  setLearningMode: (mode: LearningMode) => void;
  toggleLearningMode: () => void;
  openLesson: (lessonId: string, options?: { stepIndex?: number; input?: Record<string, unknown> }) => void;
  clearPendingRestore: () => void;
  setActivePresetId: (presetId: string) => void;
  setLanguage: (lang: LanguageId) => void;
  setThemeMode: (mode: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setColorblindMode: (enabled: boolean) => void;
  setDefaultSpeed: (speed: number) => void;
  setPreferMajorSteps: (prefer: boolean) => void;
  setShortcutModalOpen: (open: boolean) => void;
  hydrateFromServer: () => Promise<void>;
  updateLessonProgress: (
    lessonId: string,
    status: 'not_started' | 'in_progress' | 'mastered',
    masteryScore: number,
    lastStepIndex: number
  ) => Promise<void>;
  addBookmark: (bookmark: Omit<NoteBookmarkRecord, 'id' | 'createdAt'>) => Promise<void>;
  deleteBookmark: (id: string) => Promise<void>;
  recordAttempt: (payload: {
    exerciseId: string;
    lessonId: string;
    title: string;
    prompt: string;
    userAnswer: string;
    isCorrect: boolean;
    explanation: string;
    stepIndex: number;
    isPredictType?: boolean;
    attemptNum?: number;
  }) => Promise<void>;
  recordParticipation: (kind: 'custom_input' | 'step_backward') => void;
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'local-learner',
  username: '算法探索者',
  preferredLang: 'cpp',
  themeMode: 'light',
  colorblindMode: false,
  defaultSpeed: 1,
  preferMajorSteps: false,
  customInputsCount: 0,
  stepBackwardCount: 0,
  predictFirstTryCorrect: 0,
  predictFirstTryTotal: 0,
  predictSecondTryCorrect: 0,
  predictSecondTryTotal: 0,
};

function applyDomTheme(themeMode: 'light' | 'dark', colorblindMode: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', themeMode);
  document.documentElement.setAttribute('data-colorblind', colorblindMode ? 'true' : 'false');
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export const useAppStore = create<AppState>()(
  immer((set, get) => ({
    currentPage: 'home',
    learningMode: loadLocal<LearningMode>('algolens_learning_mode', 'beginner'),
    activeLessonId: '02-1-iteration-vs-recursion',
    activePresetId: 'default',
    pendingRestoreStepIndex: null,
    pendingRestoreInput: null,
    shortcutModalOpen: false,
    profile: loadLocal('algolens_profile', DEFAULT_PROFILE),
    progressMap: loadLocal('algolens_progress', {}),
    bookmarks: loadLocal('algolens_bookmarks', []),
    wrongAnswers: loadLocal('algolens_wrong_answers', []),
    backendOnline: false,
    sessionToken: '',
    nativeSandboxEnabled: false,

    setPage: (page) =>
      set((state) => {
        state.currentPage = page;
      }),

    setLearningMode: (mode) =>
      set((state) => {
        state.learningMode = mode;
        saveLocal('algolens_learning_mode', mode);
      }),

    toggleLearningMode: () => {
      const next: LearningMode = get().learningMode === 'beginner' ? 'pro' : 'beginner';
      get().setLearningMode(next);
    },

    openLesson: (lessonId, options) =>
      set((state) => {
        state.activeLessonId = lessonId;
        state.currentPage = 'workbench';
        state.pendingRestoreStepIndex = options?.stepIndex ?? null;
        state.pendingRestoreInput = options?.input ?? null;
      }),

    clearPendingRestore: () =>
      set((state) => {
        state.pendingRestoreStepIndex = null;
        state.pendingRestoreInput = null;
      }),

    setActivePresetId: (presetId) =>
      set((state) => {
        state.activePresetId = presetId;
      }),

    setLanguage: (lang) => {
      set((state) => {
        state.profile.preferredLang = lang;
        saveLocal('algolens_profile', state.profile);
      });
      fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLang: lang }),
      }).catch(() => {});
    },

    setThemeMode: (mode) => {
      applyDomTheme(mode, get().profile.colorblindMode);
      set((state) => {
        state.profile.themeMode = mode;
        saveLocal('algolens_profile', state.profile);
      });
      fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ themeMode: mode }),
      }).catch(() => {});
    },

    toggleTheme: () => {
      const next = get().profile.themeMode === 'light' ? 'dark' : 'light';
      get().setThemeMode(next);
    },

    setColorblindMode: (enabled) => {
      applyDomTheme(get().profile.themeMode, enabled);
      set((state) => {
        state.profile.colorblindMode = enabled;
        saveLocal('algolens_profile', state.profile);
      });
      fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ colorblindMode: enabled }),
      }).catch(() => {});
    },

    setDefaultSpeed: (speed) => {
      set((state) => {
        state.profile.defaultSpeed = speed;
        saveLocal('algolens_profile', state.profile);
      });
      fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultSpeed: speed }),
      }).catch(() => {});
    },

    setPreferMajorSteps: (prefer) => {
      set((state) => {
        state.profile.preferMajorSteps = prefer;
        saveLocal('algolens_profile', state.profile);
      });
    },

    setShortcutModalOpen: (open) =>
      set((state) => {
        state.shortcutModalOpen = open;
      }),

    hydrateFromServer: async () => {
      const prof = get().profile;
      applyDomTheme(prof.themeMode, prof.colorblindMode);
      try {
        const [res, sessRes] = await Promise.all([
          fetch('/api/state'),
          fetch('/api/session').catch(() => null),
        ]);
        if (!res.ok) return;
        const data = await res.json();
        const sessData = sessRes && sessRes.ok ? await sessRes.json() : null;
        set((state) => {
          state.backendOnline = true;
          if (sessData?.sessionToken) state.sessionToken = String(sessData.sessionToken);
          state.nativeSandboxEnabled = Boolean(sessData?.nativeSandboxEnabled);
          if (data.profile) {
            state.profile = { ...state.profile, ...data.profile };
            applyDomTheme(state.profile.themeMode, state.profile.colorblindMode);
            saveLocal('algolens_profile', state.profile);
          }
          if (Array.isArray(data.progress)) {
            const map: Record<string, UserProgressRecord> = {};
            for (const p of data.progress) map[p.lessonId] = p;
            state.progressMap = map;
            saveLocal('algolens_progress', map);
          }
          if (Array.isArray(data.bookmarks)) {
            state.bookmarks = data.bookmarks;
            saveLocal('algolens_bookmarks', data.bookmarks);
          }
          if (Array.isArray(data.wrongAnswers)) {
            state.wrongAnswers = data.wrongAnswers;
            saveLocal('algolens_wrong_answers', data.wrongAnswers);
          }
        });
      } catch {
        set((state) => {
          state.backendOnline = false;
        });
      }
    },

    updateLessonProgress: async (lessonId, status, masteryScore, lastStepIndex) => {
      const now = new Date().toISOString();
      set((state) => {
        const prev = state.progressMap[lessonId];
        const nextStatus =
          prev?.status === 'mastered' ? 'mastered' : status;
        const nextScore = Math.max(prev?.masteryScore ?? 0, masteryScore);
        state.progressMap[lessonId] = {
          lessonId,
          status: nextStatus,
          masteryScore: nextScore,
          lastStepIndex,
          lastVisitedAt: now,
        };
        saveLocal('algolens_progress', state.progressMap);
      });
      fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonId, status, masteryScore, lastStepIndex }),
      }).catch(() => {});
    },

    addBookmark: async (bookmark) => {
      const localRecord: NoteBookmarkRecord = {
        ...bookmark,
        id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      set((state) => {
        state.bookmarks.unshift(localRecord);
        saveLocal('algolens_bookmarks', state.bookmarks);
      });
      try {
        const res = await fetch('/api/bookmarks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bookmark),
        });
        if (res.ok) {
          const saved = await res.json();
          set((state) => {
            const idx = state.bookmarks.findIndex((b) => b.id === localRecord.id);
            if (idx >= 0 && saved.bookmark) state.bookmarks[idx] = saved.bookmark;
            saveLocal('algolens_bookmarks', state.bookmarks);
          });
        }
      } catch {
        // local fallback kept
      }
    },

    deleteBookmark: async (id) => {
      set((state) => {
        state.bookmarks = state.bookmarks.filter((b) => b.id !== id);
        saveLocal('algolens_bookmarks', state.bookmarks);
      });
      fetch(`/api/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    },

    recordAttempt: async (payload) => {
      set((state) => {
        if (payload.isPredictType) {
          if ((payload.attemptNum ?? 1) === 1) {
            state.profile.predictFirstTryTotal += 1;
            if (payload.isCorrect) state.profile.predictFirstTryCorrect += 1;
          } else {
            state.profile.predictSecondTryTotal += 1;
            if (payload.isCorrect) state.profile.predictSecondTryCorrect += 1;
          }
          saveLocal('algolens_profile', state.profile);
        }
        if (!payload.isCorrect) {
          const existing = state.wrongAnswers.find((w) => w.exerciseId === payload.exerciseId);
          const now = new Date();
          const nextReview = new Date(now.getTime() + 12 * 3600 * 1000).toISOString();
          if (existing) {
            existing.wrongCount += 1;
            existing.userAnswer = payload.userAnswer;
            existing.stepIndex = payload.stepIndex;
            existing.lastWrongAt = now.toISOString();
            existing.nextReviewAt = nextReview;
          } else {
            state.wrongAnswers.unshift({
              id: `wa_${Date.now()}`,
              exerciseId: payload.exerciseId,
              lessonId: payload.lessonId,
              title: payload.title,
              prompt: payload.prompt,
              userAnswer: payload.userAnswer,
              explanation: payload.explanation,
              stepIndex: payload.stepIndex,
              wrongCount: 1,
              nextReviewAt: nextReview,
              lastWrongAt: now.toISOString(),
            });
          }
          saveLocal('algolens_wrong_answers', state.wrongAnswers);
        }
      });
      fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    },

    recordParticipation: (kind) => {
      set((state) => {
        if (kind === 'custom_input') state.profile.customInputsCount += 1;
        else state.profile.stepBackwardCount += 1;
        saveLocal('algolens_profile', state.profile);
      });
    },
  }))
);
