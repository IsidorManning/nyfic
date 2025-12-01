"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { PersistedSurfaceMap } from "@/lib/types/dashboard";

const supabase = createBrowserSupabase();

export type CustomizationSurfaceConfig = {
  id: string;
  title: string;
  surfaceLabel?: string;
  description?: string;
};

type DirtyMap = Record<string, boolean>;
type SurfaceRegistry = Record<string, CustomizationSurfaceConfig>;
type WidgetValues = Record<string, Record<string, any>>;

export type CustomizationBlockConfig = {
  id: string;
  title?: string;
  surfaceId: string;
  defaults?: Record<string, any>;
};

type BlockValues = Record<string, Record<string, any>>;

type CustomizationModeStateValue = {
  isEditing: boolean;
  activeSurfaceId: string | null;
  activeSurface: CustomizationSurfaceConfig | null;
  surfaces: SurfaceRegistry;
  selectedWidgetId: string | null;
  hasPendingChanges: boolean;
  isSaving: boolean;
  isResetting: boolean;
  registerSurface: (surface: CustomizationSurfaceConfig) => void;
  unregisterSurface: (surfaceId: string) => void;
  enterEditMode: (surfaceId: string) => void;
  exitEditMode: () => void;
  selectWidget: (widgetId: string | null) => void;
  markSurfaceDirty: (surfaceId: string, dirty: boolean) => void;
  saveChanges: () => Promise<void>;
  resetChanges: () => Promise<void>;
  resetToDefaults: () => Promise<void>;
  primePersistedSurfaces: (payload: PersistedSurfaceMap, options?: { replace?: boolean }) => void;
};

type CustomizationModeValuesValue = {
  registerWidget: (widgetId: string, surfaceId: string, defaults?: Record<string, any>) => void;
  unregisterWidget: (widgetId: string) => void;
  updateWidgetValues: (
    widgetId: string,
    values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
  ) => void;
  getWidgetValue: (widgetId: string) => Record<string, any>;
  subscribeWidgetValue: (widgetId: string, listener: () => void) => () => void;
  registerBlock: (config: CustomizationBlockConfig) => void;
  unregisterBlock: (blockId: string) => void;
  updateBlockValues: (
    blockId: string,
    values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
  ) => void;
  getBlockValue: (blockId: string) => Record<string, any>;
  subscribeBlockValue: (blockId: string, listener: () => void) => () => void;
};

const CustomizationStateContext = createContext<CustomizationModeStateValue | null>(null);
const CustomizationValuesContext = createContext<CustomizationModeValuesValue | null>(null);

type CustomizationSubscriptionStore<T> = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => T;
};

type CustomizationEditingSnapshot = {
  isEditing: boolean;
  activeSurfaceId: string | null;
};

type CustomizationSelectionSnapshot = {
  selectedWidgetId: string | null;
};

const CustomizationEditingSubscriptionContext = createContext<
  CustomizationSubscriptionStore<CustomizationEditingSnapshot> | null
>(null);
const CustomizationSelectionSubscriptionContext = createContext<
  CustomizationSubscriptionStore<CustomizationSelectionSnapshot> | null
>(null);

export const CustomizationModeProvider = ({ children }: { children: ReactNode }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [activeSurfaceId, setActiveSurfaceId] = useState<string | null>(null);
  const [surfaces, setSurfaces] = useState<SurfaceRegistry>({});
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [dirtyMap, setDirtyMap] = useState<DirtyMap>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [persistedSurfaces, setPersistedSurfaces] = useState<
    Record<string, { widgets: Record<string, any>; blocks: Record<string, any> }>
  >({});
  const widgetValuesRef = useRef<WidgetValues>({});
  const blockValuesRef = useRef<BlockValues>({});
  const widgetListenersRef = useRef<Map<string, Set<() => void>>>(new Map());
  const blockListenersRef = useRef<Map<string, Set<() => void>>>(new Map());
  const pendingSurfacesRef = useRef<Set<string>>(new Set());
  const persistenceTimerRef = useRef<number | null>(null);
  const editingSnapshotRef = useRef<CustomizationEditingSnapshot>({
    isEditing: false,
    activeSurfaceId: null,
  });
  const selectionSnapshotRef = useRef<CustomizationSelectionSnapshot>({ selectedWidgetId: null });
  const editingListenersRef = useRef<Set<() => void>>(new Set());
  const selectionListenersRef = useRef<Set<() => void>>(new Set());
  const getWidgetValue = useCallback(
    (widgetId: string) => widgetValuesRef.current[widgetId] ?? widgetDefaultsRef.current[widgetId] ?? {},
    [],
  );
  const getBlockValue = useCallback(
    (blockId: string) => blockValuesRef.current[blockId] ?? blockDefaultsRef.current[blockId] ?? {},
    [],
  );
  const notifyWidgetListeners = useCallback((widgetId: string) => {
    const listeners = widgetListenersRef.current.get(widgetId);
    if (!listeners) return;
    listeners.forEach((listener) => listener());
  }, []);
  const notifyBlockListeners = useCallback((blockId: string) => {
    const listeners = blockListenersRef.current.get(blockId);
    if (!listeners) return;
    listeners.forEach((listener) => listener());
  }, []);
  const subscribeWidgetValue = useCallback(
    (widgetId: string, listener: () => void) => {
      let listeners = widgetListenersRef.current.get(widgetId);
      if (!listeners) {
        listeners = new Set();
        widgetListenersRef.current.set(widgetId, listeners);
      }
      listeners.add(listener);
      return () => {
        listeners?.delete(listener);
        if (listeners && listeners.size === 0) {
          widgetListenersRef.current.delete(widgetId);
        }
      };
    },
    [],
  );
  const subscribeBlockValue = useCallback(
    (blockId: string, listener: () => void) => {
      let listeners = blockListenersRef.current.get(blockId);
      if (!listeners) {
        listeners = new Set();
        blockListenersRef.current.set(blockId, listeners);
      }
      listeners.add(listener);
      return () => {
        listeners?.delete(listener);
        if (listeners && listeners.size === 0) {
          blockListenersRef.current.delete(blockId);
        }
      };
    },
    [],
  );

  const { user } = useAuth();
  const userId = user?.id ?? null;
  const surfacesRef = useRef(surfaces);
  const activeSurfaceRef = useRef(activeSurfaceId);
  const widgetDefaultsRef = useRef<Record<string, Record<string, any>>>({});
  const widgetSurfaceRef = useRef<Record<string, string>>({});
  const blockDefaultsRef = useRef<Record<string, Record<string, any>>>({});
  const blockSurfaceRef = useRef<Record<string, string>>({});
  const persistedSurfacesRef = useRef(persistedSurfaces);
  const skipRemoteLoadRef = useRef(false);
  const scheduleBackgroundWork = useCallback((work: () => Promise<void> | void) => {
    if (typeof window !== "undefined") {
      const idle = (window as typeof window & { requestIdleCallback?: (cb: IdleRequestCallback) => number })
        .requestIdleCallback;
      if (idle) {
        idle(() => {
          void work();
        });
        return;
      }
    }
    setTimeout(() => {
      void work();
    }, 0);
  }, []);

  useEffect(() => {
    surfacesRef.current = surfaces;
  }, [surfaces]);

  useEffect(() => {
    activeSurfaceRef.current = activeSurfaceId;
  }, [activeSurfaceId]);

  useEffect(() => {
    persistedSurfacesRef.current = persistedSurfaces;
  }, [persistedSurfaces]);

  useEffect(() => {
    editingSnapshotRef.current = { isEditing, activeSurfaceId };
    editingListenersRef.current.forEach((listener) => listener());
  }, [isEditing, activeSurfaceId]);

  useEffect(() => {
    selectionSnapshotRef.current = { selectedWidgetId };
    selectionListenersRef.current.forEach((listener) => listener());
  }, [selectedWidgetId]);

  useEffect(() => {
    return () => {
      if (persistenceTimerRef.current) {
        clearTimeout(persistenceTimerRef.current);
        persistenceTimerRef.current = null;
      }
    };
  }, []);

  const hydrateSurfaceFromPersisted = useCallback(
    (surfaceId: string) => {
      const persisted = persistedSurfacesRef.current[surfaceId];
      Object.entries(widgetSurfaceRef.current).forEach(([widgetId, sid]) => {
        if (sid !== surfaceId) return;
        const persistedValue = persisted?.widgets?.[widgetId];
        const fallback = widgetDefaultsRef.current[widgetId] ?? {};
        widgetValuesRef.current[widgetId] = { ...(persistedValue ?? fallback) };
        notifyWidgetListeners(widgetId);
      });
      Object.entries(blockSurfaceRef.current).forEach(([blockId, sid]) => {
        if (sid !== surfaceId) return;
        const persistedValue = persisted?.blocks?.[blockId];
        const fallback = blockDefaultsRef.current[blockId] ?? {};
        blockValuesRef.current[blockId] = { ...(persistedValue ?? fallback) };
        notifyBlockListeners(blockId);
      });
    },
    [notifyBlockListeners, notifyWidgetListeners],
  );
  const primePersistedSurfaces = useCallback(
    (payload: PersistedSurfaceMap, options?: { replace?: boolean }) => {
      if (!payload || Object.keys(payload).length === 0) return;
      skipRemoteLoadRef.current = true;
      setPersistedSurfaces((prev) => {
        if (options?.replace === false) {
          return { ...prev, ...payload };
        }
        return { ...payload };
      });
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setPersistedSurfaces({});
      widgetValuesRef.current = {};
      blockValuesRef.current = {};
      widgetListenersRef.current.forEach((listeners) => listeners.forEach((listener) => listener()));
      blockListenersRef.current.forEach((listeners) => listeners.forEach((listener) => listener()));
      return;
    }
    if (skipRemoteLoadRef.current) {
      skipRemoteLoadRef.current = false;
      return;
    }
    const loadCustomizations = async () => {
      try {
        const { data, error } = await supabase
          .from("user_customizations")
          .select("surface_id, widget_values, block_values")
          .eq("user_id", userId);
        if (error) throw error;
        if (cancelled) return;
        const map: Record<string, { widgets: Record<string, any>; blocks: Record<string, any> }> =
          {};
        (data ?? []).forEach((row) => {
          map[row.surface_id] = {
            widgets: (row.widget_values as Record<string, any>) ?? {},
            blocks: (row.block_values as Record<string, any>) ?? {},
          };
        });
        setPersistedSurfaces(map);
      } catch (error) {
        console.error("Failed to load customizations:", error);
      }
    };
    void loadCustomizations();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    Object.keys(persistedSurfaces).forEach((surfaceId) => {
      hydrateSurfaceFromPersisted(surfaceId);
    });
  }, [persistedSurfaces, hydrateSurfaceFromPersisted]);

  const registerSurface = useCallback((surface: CustomizationSurfaceConfig) => {
    setSurfaces((prev) => ({
      ...prev,
      [surface.id]: surface,
    }));
  }, []);

  const unregisterSurface = useCallback((surfaceId: string) => {
    setSurfaces((prev) => {
      if (!prev[surfaceId]) return prev;
      const next = { ...prev };
      delete next[surfaceId];
      return next;
    });

    setDirtyMap((prev) => {
      if (prev[surfaceId] == null) return prev;
      const next = { ...prev };
      delete next[surfaceId];
      return next;
    });

    setSelectedWidgetId((prev) => (prev && prev.startsWith(`${surfaceId}:`) ? null : prev));
    setActiveSurfaceId((prev) => (prev === surfaceId ? null : prev));
    setIsEditing((prev) => {
      if (prev && activeSurfaceRef.current === surfaceId) {
        return false;
      }
      return prev;
    });
  }, []);

  const enterEditMode = useCallback((surfaceId: string) => {
    if (!surfacesRef.current[surfaceId]) {
      console.warn(`Cannot enter edit mode for unregistered surface: ${surfaceId}`);
      return;
    }
    setActiveSurfaceId(surfaceId);
    setIsEditing(true);
  }, []);

  const exitEditMode = useCallback(() => {
    setIsEditing(false);
    setActiveSurfaceId(null);
    setSelectedWidgetId(null);
  }, []);

  const selectWidget = useCallback((widgetId: string | null) => {
    setSelectedWidgetId(widgetId);
  }, []);

  const collectSurfacePayload = useCallback(
    (surfaceId: string) => {
      const widgetPayload: Record<string, any> = {};
      Object.entries(widgetSurfaceRef.current).forEach(([widgetId, sid]) => {
        if (sid !== surfaceId) return;
        widgetPayload[widgetId] = getWidgetValue(widgetId);
      });
      const blockPayload: Record<string, any> = {};
      Object.entries(blockSurfaceRef.current).forEach(([blockId, sid]) => {
        if (sid !== surfaceId) return;
        blockPayload[blockId] = getBlockValue(blockId);
      });
      return { widgetPayload, blockPayload };
    },
    [getBlockValue, getWidgetValue],
  );

  const registerWidget = useCallback(
    (widgetId: string, surfaceId: string, defaults?: Record<string, any>) => {
      widgetSurfaceRef.current[widgetId] = surfaceId;
      if (defaults) {
        widgetDefaultsRef.current[widgetId] = { ...defaults };
      } else if (!widgetDefaultsRef.current[widgetId]) {
        widgetDefaultsRef.current[widgetId] = {};
      }
      if (!widgetValuesRef.current[widgetId]) {
        const persisted = persistedSurfacesRef.current[surfaceId]?.widgets?.[widgetId];
        const nextDefaults = persisted ?? widgetDefaultsRef.current[widgetId] ?? {};
        widgetValuesRef.current[widgetId] = { ...nextDefaults };
        notifyWidgetListeners(widgetId);
      }
    },
    [notifyWidgetListeners],
  );

  const unregisterWidget = useCallback((widgetId: string) => {
    delete widgetValuesRef.current[widgetId];
    delete widgetDefaultsRef.current[widgetId];
    delete widgetSurfaceRef.current[widgetId];
  }, []);

  const markSurfaceDirty = useCallback((surfaceId: string, dirty: boolean) => {
    setDirtyMap((prev) => {
      if (!dirty) {
        if (!prev[surfaceId]) return prev;
        const next = { ...prev };
        delete next[surfaceId];
        return next;
      }
      return {
        ...prev,
        [surfaceId]: true,
      };
    });
  }, []);

  const persistSurface = useCallback(
    async (surfaceId: string) => {
      const { widgetPayload, blockPayload } = collectSurfacePayload(surfaceId);
      const { error } = await supabase.from("user_customizations").upsert(
        {
          user_id: userId,
          surface_id: surfaceId,
          widget_values: widgetPayload,
          block_values: blockPayload,
        },
        { onConflict: "user_id,surface_id" },
      );
      if (error) throw error;
      setPersistedSurfaces((prev) => ({
        ...prev,
        [surfaceId]: { widgets: widgetPayload, blocks: blockPayload },
      }));
      setDirtyMap((prev) => {
        if (!prev[surfaceId]) return prev;
        const next = { ...prev };
        delete next[surfaceId];
        return next;
      });
    },
    [collectSurfacePayload, userId],
  );

  const flushPersistenceQueue = useCallback(
    async (forceSurfaceId?: string, options?: { markSaving?: boolean }) => {
      if (!userId) return;
      const surfaces = new Set(pendingSurfacesRef.current);
      if (forceSurfaceId) {
        surfaces.add(forceSurfaceId);
      }
      pendingSurfacesRef.current.clear();
      if (surfaces.size === 0) return;
      if (persistenceTimerRef.current) {
        clearTimeout(persistenceTimerRef.current);
        persistenceTimerRef.current = null;
      }
      await new Promise<void>((resolve) => {
        scheduleBackgroundWork(async () => {
          if (options?.markSaving) {
            setIsSaving(true);
          }
          try {
            for (const surfaceId of surfaces) {
              await persistSurface(surfaceId);
            }
          } catch (error) {
            console.error("Failed to save customizations:", error);
          } finally {
            if (options?.markSaving) {
              setIsSaving(false);
            }
            resolve();
          }
        });
      });
    },
    [persistSurface, scheduleBackgroundWork, userId],
  );

  const scheduleSurfacePersistence = useCallback(
    (surfaceId: string, options?: { autoFlush?: boolean }) => {
      if (!surfaceId || !userId) return;
      pendingSurfacesRef.current.add(surfaceId);
      if (options?.autoFlush === false) {
        return;
      }
      if (persistenceTimerRef.current) {
        clearTimeout(persistenceTimerRef.current);
      }
      const flush = () => {
        persistenceTimerRef.current = null;
        void flushPersistenceQueue();
      };
      if (typeof window !== "undefined") {
        persistenceTimerRef.current = window.setTimeout(flush, 400);
      } else {
        void flushPersistenceQueue();
      }
    },
    [flushPersistenceQueue, userId],
  );

  const updateWidgetValues = useCallback(
    (
      widgetId: string,
      values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
    ) => {
      const current = widgetValuesRef.current[widgetId] ?? widgetDefaultsRef.current[widgetId] ?? {};
      const nextValues = typeof values === "function" ? values(current) : { ...current, ...values };
      widgetValuesRef.current[widgetId] = nextValues;
      notifyWidgetListeners(widgetId);
      const surfaceId = widgetSurfaceRef.current[widgetId];
      if (surfaceId) {
        setDirtyMap((prev) => ({
          ...prev,
          [surfaceId]: true,
        }));
        const snapshot = editingSnapshotRef.current;
        const shouldAutoFlush = !(snapshot.isEditing && snapshot.activeSurfaceId === surfaceId);
        scheduleSurfacePersistence(surfaceId, { autoFlush: shouldAutoFlush });
      }
    },
    [notifyWidgetListeners, scheduleSurfacePersistence],
  );

  const saveChanges = useCallback(async () => {
    const surfaceId = activeSurfaceRef.current;
    if (!surfaceId || !userId) return;
    await flushPersistenceQueue(surfaceId, { markSaving: true });
  }, [flushPersistenceQueue, userId]);

  const resetChanges = useCallback(async () => {
    const surfaceId = activeSurfaceRef.current;
    if (!surfaceId) return;
    setIsResetting(true);
    try {
      const persisted = persistedSurfacesRef.current[surfaceId];
      if (persisted) {
        hydrateSurfaceFromPersisted(surfaceId);
      } else {
        const widgetEntries = Object.entries(widgetSurfaceRef.current).filter(
          ([, sId]) => sId === surfaceId,
        );
        if (widgetEntries.length) {
          widgetEntries.forEach(([widgetId]) => {
            widgetValuesRef.current[widgetId] = { ...(widgetDefaultsRef.current[widgetId] ?? {}) };
            notifyWidgetListeners(widgetId);
          });
        }
        const blockEntries = Object.entries(blockSurfaceRef.current).filter(
          ([, sId]) => sId === surfaceId,
        );
        if (blockEntries.length) {
          blockEntries.forEach(([blockId]) => {
            blockValuesRef.current[blockId] = { ...(blockDefaultsRef.current[blockId] ?? {}) };
            notifyBlockListeners(blockId);
          });
        }
      }
      setDirtyMap((prev) => {
        if (!prev[surfaceId]) return prev;
        const next = { ...prev };
        delete next[surfaceId];
        return next;
      });
      setSelectedWidgetId(null);
    } finally {
      setIsResetting(false);
    }
  }, [hydrateSurfaceFromPersisted, notifyBlockListeners, notifyWidgetListeners]);

  const applySurfaceDefaults = useCallback(
    (surfaceId: string) => {
      let changed = false;
      Object.entries(widgetSurfaceRef.current).forEach(([widgetId, sid]) => {
        if (sid !== surfaceId) return;
        const defaults = widgetDefaultsRef.current[widgetId] ?? {};
        widgetValuesRef.current[widgetId] = { ...defaults };
        notifyWidgetListeners(widgetId);
        changed = true;
      });
      Object.entries(blockSurfaceRef.current).forEach(([blockId, sid]) => {
        if (sid !== surfaceId) return;
        const defaults = blockDefaultsRef.current[blockId] ?? {};
        blockValuesRef.current[blockId] = { ...defaults };
        notifyBlockListeners(blockId);
        changed = true;
      });
      return changed;
    },
    [notifyBlockListeners, notifyWidgetListeners],
  );

  const resetToDefaults = useCallback(async () => {
    const surfaceId = activeSurfaceRef.current;
    if (!surfaceId) return;
    setIsResetting(true);
    try {
      const changed = applySurfaceDefaults(surfaceId);
      if (changed) {
        setDirtyMap((prev) => ({
          ...prev,
          [surfaceId]: true,
        }));
        setSelectedWidgetId(null);
      }
    } finally {
      setIsResetting(false);
    }
  }, [applySurfaceDefaults]);

  const registerBlock = useCallback(
    (config: CustomizationBlockConfig) => {
      blockSurfaceRef.current[config.id] = config.surfaceId;
      blockDefaultsRef.current[config.id] = { ...(config.defaults ?? {}) };
      if (!blockValuesRef.current[config.id]) {
        const persisted = persistedSurfacesRef.current[config.surfaceId]?.blocks?.[config.id];

        blockValuesRef.current[config.id] = { ...(persisted ?? config.defaults ?? {}) };
        notifyBlockListeners(config.id);
      }
    },
    [notifyBlockListeners],
  );

  const unregisterBlock = useCallback((blockId: string) => {
    delete blockValuesRef.current[blockId];
    delete blockDefaultsRef.current[blockId];
    delete blockSurfaceRef.current[blockId];
  }, []);

  const updateBlockValues = useCallback(
    (
      blockId: string,
      values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
    ) => {
      const startMark = `customization-block-update-${blockId}-start`;
      const endMark = `customization-block-update-${blockId}-end`;
      if (typeof performance !== "undefined" && performance.mark) {
        performance.mark(startMark);
      }
      const current = blockValuesRef.current[blockId] ?? blockDefaultsRef.current[blockId] ?? {};
      const nextValues = typeof values === "function" ? values(current) : { ...current, ...values };
      blockValuesRef.current[blockId] = nextValues;
      notifyBlockListeners(blockId);
      const surfaceId = blockSurfaceRef.current[blockId];
      if (surfaceId) {
        setDirtyMap((prev) => ({
          ...prev,
          [surfaceId]: true,
        }));
        const snapshot = editingSnapshotRef.current;
        const shouldAutoFlush = !(snapshot.isEditing && snapshot.activeSurfaceId === surfaceId);
        scheduleSurfacePersistence(surfaceId, { autoFlush: shouldAutoFlush });
      }
      if (typeof performance !== "undefined" && performance.mark) {
        performance.mark(endMark);
        if (performance.measure) {
          performance.measure(`customization-block-update-${blockId}`, startMark, endMark);
        }
      }
    },
    [notifyBlockListeners, scheduleSurfacePersistence],
  );

  const hasPendingChanges = activeSurfaceId ? Boolean(dirtyMap[activeSurfaceId]) : false;
  const activeSurface = activeSurfaceId ? surfaces[activeSurfaceId] ?? null : null;

  const stateValue = useMemo<CustomizationModeStateValue>(
    () => ({
      isEditing,
      activeSurfaceId,
      activeSurface,
      surfaces,
      selectedWidgetId,
      hasPendingChanges,
      isSaving,
      isResetting,
      registerSurface,
      unregisterSurface,
      enterEditMode,
      exitEditMode,
      selectWidget,
      markSurfaceDirty,
      saveChanges,
      resetChanges,
      resetToDefaults,
      primePersistedSurfaces,
    }),
    [
      isEditing,
      activeSurfaceId,
      activeSurface,
      surfaces,
      selectedWidgetId,
      hasPendingChanges,
      isSaving,
      isResetting,
      registerSurface,
      unregisterSurface,
      enterEditMode,
      exitEditMode,
      selectWidget,
      markSurfaceDirty,
      saveChanges,
      resetChanges,
      resetToDefaults,
      primePersistedSurfaces,
    ],
  );

  const valuesValue = useMemo<CustomizationModeValuesValue>(
    () => ({
      registerWidget,
      unregisterWidget,
      updateWidgetValues,
      getWidgetValue,
      subscribeWidgetValue,
      registerBlock,
      unregisterBlock,
      updateBlockValues,
      getBlockValue,
      subscribeBlockValue,
    }),
    [
      registerWidget,
      unregisterWidget,
      updateWidgetValues,
      getWidgetValue,
      subscribeWidgetValue,
      registerBlock,
      unregisterBlock,
      updateBlockValues,
      getBlockValue,
      subscribeBlockValue,
    ],
  );

  const editingStore = useMemo(
    () => ({
      subscribe: (listener: () => void) => {
        editingListenersRef.current.add(listener);
        return () => editingListenersRef.current.delete(listener);
      },
      getSnapshot: () => editingSnapshotRef.current,
    }),
    [],
  );

  const selectionStore = useMemo(
    () => ({
      subscribe: (listener: () => void) => {
        selectionListenersRef.current.add(listener);
        return () => selectionListenersRef.current.delete(listener);
      },
      getSnapshot: () => selectionSnapshotRef.current,
    }),
    [],
  );

  return (
    <CustomizationEditingSubscriptionContext.Provider value={editingStore}>
      <CustomizationSelectionSubscriptionContext.Provider value={selectionStore}>
        <CustomizationStateContext.Provider value={stateValue}>
          <CustomizationValuesContext.Provider value={valuesValue}>
            {children}
          </CustomizationValuesContext.Provider>
        </CustomizationStateContext.Provider>
      </CustomizationSelectionSubscriptionContext.Provider>
    </CustomizationEditingSubscriptionContext.Provider>
  );
};

export const useCustomizationState = () => {
  const state = useContext(CustomizationStateContext);
  if (!state) {
    throw new Error("useCustomizationMode must be used within a CustomizationModeProvider");
  }
  return state;
};

export const useCustomizationValues = () => {
  const values = useContext(CustomizationValuesContext);
  if (!values) {
    throw new Error("useCustomizationMode must be used within a CustomizationModeProvider");
  }
  return values;
};

export const useCustomizationMode = () => ({
  ...useCustomizationState(),
  ...useCustomizationValues(),
});

export const useCustomizationEditingState = () => {
  const store = useContext(CustomizationEditingSubscriptionContext);
  if (!store) {
    throw new Error("useCustomizationEditingState must be used within a CustomizationModeProvider");
  }
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
};

export const useCustomizationSelectionState = () => {
  const store = useContext(CustomizationSelectionSubscriptionContext);
  if (!store) {
    throw new Error("useCustomizationSelectionState must be used within a CustomizationModeProvider");
  }
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
};

export const useCustomizationWidgetValue = (widgetId: string) => {
  const { getWidgetValue, subscribeWidgetValue } = useCustomizationValues();
  const widgetSnapshotRef = useRef<Record<string, any>>(getWidgetValue(widgetId));

  useEffect(() => {
    widgetSnapshotRef.current = getWidgetValue(widgetId);
  }, [getWidgetValue, widgetId]);

  const getSnapshot = useCallback(() => widgetSnapshotRef.current, []);

  const subscribeToWidgetValues = useCallback(
    (listener: () => void) => {
      const updateSnapshotAndNotify = () => {
        widgetSnapshotRef.current = getWidgetValue(widgetId);
        listener();
      };
      const unsubscribe = subscribeWidgetValue(widgetId, updateSnapshotAndNotify);
      widgetSnapshotRef.current = getWidgetValue(widgetId);
      return unsubscribe;
    },
    [getWidgetValue, widgetId, subscribeWidgetValue],
  );

  return useSyncExternalStore(subscribeToWidgetValues, getSnapshot, getSnapshot);
};

export const useCustomizationBlockValue = (blockId: string) => {
  const { getBlockValue, subscribeBlockValue } = useCustomizationValues();
  const blockSnapshotRef = useRef<Record<string, any>>(getBlockValue(blockId));

  useEffect(() => {
    blockSnapshotRef.current = getBlockValue(blockId);
  }, [getBlockValue, blockId]);

  const getSnapshot = useCallback(() => blockSnapshotRef.current, []);

  const subscribeToBlockValues = useCallback(
    (listener: () => void) => {
      const updateSnapshotAndNotify = () => {
        blockSnapshotRef.current = getBlockValue(blockId);
        listener();
      };
      const unsubscribe = subscribeBlockValue(blockId, updateSnapshotAndNotify);
      blockSnapshotRef.current = getBlockValue(blockId);
      return unsubscribe;
    },
    [blockId, getBlockValue, subscribeBlockValue],
  );

  return useSyncExternalStore(subscribeToBlockValues, getSnapshot, getSnapshot);
};

export const useCustomizationSurface = (surface: CustomizationSurfaceConfig | null) => {
  const { registerSurface, unregisterSurface } = useCustomizationState();
  const surfaceId = surface?.id ?? null;
  const surfaceTitle = surface?.title ?? null;
  const surfaceLabel = surface?.surfaceLabel ?? null;
  const surfaceDescription = surface?.description ?? null;

  useEffect(() => {
    if (!surfaceId || !surfaceTitle) return () => { };
    const payload: CustomizationSurfaceConfig = {
      id: surfaceId,
      title: surfaceTitle,
      ...(surfaceLabel != null ? { surfaceLabel } : {}),
      ...(surfaceDescription != null ? { description: surfaceDescription } : {}),
    };
    registerSurface(payload);
    return () => unregisterSurface(surfaceId);
  }, [
    surfaceId,
    surfaceTitle,
    surfaceLabel,
    surfaceDescription,
    registerSurface,
    unregisterSurface,
  ]);
};

export const useCustomizableWidget = (
  widgetId: string,
  surfaceId: string,
  defaults: Record<string, any> = {},
) => {
  const {
    registerWidget,
    unregisterWidget,
    updateWidgetValues,
    getWidgetValue,
    subscribeWidgetValue,
  } = useCustomizationValues();

  useEffect(() => {
    registerWidget(widgetId, surfaceId, defaults);
    return () => unregisterWidget(widgetId);
  }, [widgetId, surfaceId, defaults, registerWidget, unregisterWidget]);

  const currentValues = useSyncExternalStore(
    useCallback(
      (listener: () => void) => subscribeWidgetValue(widgetId, listener),
      [subscribeWidgetValue, widgetId],
    ),
    useCallback(() => getWidgetValue(widgetId), [getWidgetValue, widgetId]),
    useCallback(() => getWidgetValue(widgetId), [getWidgetValue, widgetId]),
  );

  const setValues = useCallback(
    (updates: Partial<Record<string, any>>) => {
      updateWidgetValues(widgetId, updates);
    },
    [widgetId, updateWidgetValues],
  );

  return [currentValues, setValues] as const;
};

export const useCustomizableBlock = (
  blockId: string,
  surfaceId: string,
  defaults: Record<string, any> = {},
) => {
  const {
    registerBlock,
    unregisterBlock,
    updateBlockValues,
    getBlockValue,
    subscribeBlockValue,
  } = useCustomizationValues();

  useEffect(() => {
    registerBlock({ id: blockId, surfaceId, defaults });
    return () => unregisterBlock(blockId);
  }, [blockId, surfaceId, defaults, registerBlock, unregisterBlock]);

  const blockSnapshotRef = useRef<Record<string, any>>(getBlockValue(blockId));

  useEffect(() => {
    blockSnapshotRef.current = getBlockValue(blockId);
  }, [getBlockValue, blockId]);

  const subscribeToBlockValues = useCallback(
    (listener: () => void) => {
      const updateSnapshotAndNotify = () => {
        blockSnapshotRef.current = getBlockValue(blockId);
        listener();
      };
      const unsubscribe = subscribeBlockValue(blockId, updateSnapshotAndNotify);
      blockSnapshotRef.current = getBlockValue(blockId);
      return unsubscribe;
    },
    [blockId, getBlockValue, subscribeBlockValue],
  );

  const getSnapshot = useCallback(() => blockSnapshotRef.current, []);

  const currentValues = useSyncExternalStore(
    subscribeToBlockValues,
    getSnapshot,
    getSnapshot,
  );

  const setValues = useCallback(
    (updates: Partial<Record<string, any>>) => {
      updateBlockValues(blockId, updates);
    },
    [blockId, updateBlockValues],
  );

  return [currentValues, setValues] as const;
};
