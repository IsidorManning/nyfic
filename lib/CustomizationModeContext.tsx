"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";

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
  title: string;
  surfaceId: string;
  defaults?: Record<string, any>;
};

type BlockValues = Record<string, Record<string, any>>;

type CustomizationModeContextValue = {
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
  widgetValues: WidgetValues;
  registerWidget: (widgetId: string, surfaceId: string, defaults?: Record<string, any>) => void;
  unregisterWidget: (widgetId: string) => void;
  updateWidgetValues: (
    widgetId: string,
    values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
  ) => void;
  blockValues: BlockValues;
  registerBlock: (config: CustomizationBlockConfig) => void;
  unregisterBlock: (blockId: string) => void;
  updateBlockValues: (
    blockId: string,
    values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
  ) => void;
};

const CustomizationModeContext = createContext<CustomizationModeContextValue | null>(null);

export const CustomizationModeProvider = ({ children }: { children: ReactNode }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [activeSurfaceId, setActiveSurfaceId] = useState<string | null>(null);
  const [surfaces, setSurfaces] = useState<SurfaceRegistry>({});
  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [dirtyMap, setDirtyMap] = useState<DirtyMap>({});
  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [widgetValues, setWidgetValues] = useState<WidgetValues>({});
  const [blockValues, setBlockValues] = useState<BlockValues>({});
  const [persistedSurfaces, setPersistedSurfaces] = useState<
    Record<string, { widgets: Record<string, any>; blocks: Record<string, any> }>
  >({});

  const { user } = useAuth();
  const userId = user?.id ?? null;
  const surfacesRef = useRef(surfaces);
  const activeSurfaceRef = useRef(activeSurfaceId);
  const widgetDefaultsRef = useRef<Record<string, Record<string, any>>>({});
  const widgetSurfaceRef = useRef<Record<string, string>>({});
  const blockDefaultsRef = useRef<Record<string, Record<string, any>>>({});
  const blockSurfaceRef = useRef<Record<string, string>>({});
  const persistedSurfacesRef = useRef(persistedSurfaces);

  useEffect(() => {
    surfacesRef.current = surfaces;
  }, [surfaces]);

  useEffect(() => {
    activeSurfaceRef.current = activeSurfaceId;
  }, [activeSurfaceId]);

  useEffect(() => {
    persistedSurfacesRef.current = persistedSurfaces;
  }, [persistedSurfaces]);

  const hydrateSurfaceFromPersisted = useCallback((surfaceId: string) => {
    const persisted = persistedSurfacesRef.current[surfaceId];
    if (!persisted) return;
    setWidgetValues((prev) => {
      let changed = false;
      const next = { ...prev };
      Object.entries(widgetSurfaceRef.current).forEach(([widgetId, sid]) => {
        if (sid !== surfaceId) return;
        const persistedValue = persisted.widgets?.[widgetId];
        if (persistedValue) {
          next[widgetId] = { ...persistedValue };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    setBlockValues((prev) => {
      let changed = false;
      const next = { ...prev };
      Object.entries(blockSurfaceRef.current).forEach(([blockId, sid]) => {
        if (sid !== surfaceId) return;
        const persistedValue = persisted.blocks?.[blockId];
        if (persistedValue) {
          next[blockId] = { ...persistedValue };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!userId) {
      setPersistedSurfaces({});
      setWidgetValues((prev) => {
        if (!Object.keys(prev).length) return prev;
        const next: WidgetValues = {};
        Object.keys(prev).forEach((widgetId) => {
          next[widgetId] = { ...(widgetDefaultsRef.current[widgetId] ?? {}) };
        });
        return next;
      });
      setBlockValues((prev) => {
        if (!Object.keys(prev).length) return prev;
        const next: BlockValues = {};
        Object.keys(prev).forEach((blockId) => {
          next[blockId] = { ...(blockDefaultsRef.current[blockId] ?? {}) };
        });
        return next;
      });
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

    console.log("in unregisterSurface")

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
    console.log("in exitEditMode")

    setIsEditing(false);
    setActiveSurfaceId(null);
    setSelectedWidgetId(null);
  }, []);

  const selectWidget = useCallback((widgetId: string | null) => {
    console.log("selectWidget called with:", widgetId, new Error().stack);
    setSelectedWidgetId(widgetId);
  }, []);

  const registerWidget = useCallback(
    (widgetId: string, surfaceId: string, defaults?: Record<string, any>) => {
      widgetSurfaceRef.current[widgetId] = surfaceId;
      if (defaults) {
        widgetDefaultsRef.current[widgetId] = { ...defaults };
      } else if (!widgetDefaultsRef.current[widgetId]) {
        widgetDefaultsRef.current[widgetId] = {};
      }
      setWidgetValues((prev) => {
        if (prev[widgetId]) return prev;
        const persisted = persistedSurfacesRef.current[surfaceId]?.widgets?.[widgetId];
        const nextDefaults = persisted ?? widgetDefaultsRef.current[widgetId] ?? {};
        return {
          ...prev,
          [widgetId]: { ...nextDefaults },
        };
      });
    },
    [],
  );

  const unregisterWidget = useCallback((widgetId: string) => {
    setWidgetValues((prev) => {
      if (!prev[widgetId]) return prev;
      const next = { ...prev };
      delete next[widgetId];
      return next;
    });
    delete widgetDefaultsRef.current[widgetId];
    delete widgetSurfaceRef.current[widgetId];
  }, []);

  const updateWidgetValues = useCallback(
    (
      widgetId: string,
      values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
    ) => {
      setWidgetValues((prev) => {
        const current = prev[widgetId] ?? widgetDefaultsRef.current[widgetId] ?? {};
        const nextValues = typeof values === "function" ? values(current) : { ...current, ...values };
        return {
          ...prev,
          [widgetId]: nextValues,
        };
      });
      const surfaceId = widgetSurfaceRef.current[widgetId];
      if (surfaceId) {
        setDirtyMap((prev) => ({
          ...prev,
          [surfaceId]: true,
        }));
      }
    },
    [],
  );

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

  const collectSurfacePayload = useCallback(
    (surfaceId: string) => {
      const widgetPayload: Record<string, any> = {};
      Object.entries(widgetSurfaceRef.current).forEach(([widgetId, sid]) => {
        if (sid !== surfaceId) return;
        widgetPayload[widgetId] =
          widgetValues[widgetId] ?? widgetDefaultsRef.current[widgetId] ?? {};
      });
      const blockPayload: Record<string, any> = {};
      Object.entries(blockSurfaceRef.current).forEach(([blockId, sid]) => {
        if (sid !== surfaceId) return;
        blockPayload[blockId] =
          blockValues[blockId] ?? blockDefaultsRef.current[blockId] ?? {};
      });
      return { widgetPayload, blockPayload };
    },
    [widgetValues, blockValues],
  );

  const saveChanges = useCallback(async () => {
    const surfaceId = activeSurfaceRef.current;
    if (!surfaceId || !userId) return;
    setIsSaving(true);
    try {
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
    } catch (error) {
      console.error("Failed to save customizations:", error);
    } finally {
      setIsSaving(false);
    }
  }, [collectSurfacePayload, userId]);

  const resetChanges = useCallback(async () => {
    const surfaceId = activeSurfaceRef.current;
    if (!surfaceId) return;
    setIsResetting(true);
    try {
      const persisted = persistedSurfacesRef.current[surfaceId];
      if (persisted) {
        hydrateSurfaceFromPersisted(surfaceId);
      } else {
        setWidgetValues((prev) => {
          const entries = Object.entries(widgetSurfaceRef.current).filter(
            ([, sId]) => sId === surfaceId,
          );
          if (entries.length === 0) return prev;
          const next = { ...prev };
          for (const [widgetId] of entries) {
            next[widgetId] = { ...(widgetDefaultsRef.current[widgetId] ?? {}) };
          }
          return next;
        });
        setBlockValues((prev) => {
          const entries = Object.entries(blockSurfaceRef.current).filter(
            ([, sId]) => sId === surfaceId,
          );
          if (entries.length === 0) return prev;
          const next = { ...prev };
          for (const [blockId] of entries) {
            next[blockId] = { ...(blockDefaultsRef.current[blockId] ?? {}) };
          }
          return next;
        });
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
  }, [hydrateSurfaceFromPersisted]);

  const registerBlock = useCallback((config: CustomizationBlockConfig) => {
    blockSurfaceRef.current[config.id] = config.surfaceId;
    blockDefaultsRef.current[config.id] = { ...(config.defaults ?? {}) };
    setBlockValues((prev) => {
      if (prev[config.id]) return prev;
      const persisted = persistedSurfacesRef.current[config.surfaceId]?.blocks?.[config.id];
      return {
        ...prev,
        [config.id]: { ...(persisted ?? config.defaults ?? {}) },
      };
    });
  }, []);

  const unregisterBlock = useCallback((blockId: string) => {
    setBlockValues((prev) => {
      if (!prev[blockId]) return prev;
      const next = { ...prev };
      delete next[blockId];
      return next;
    });
    delete blockDefaultsRef.current[blockId];
    delete blockSurfaceRef.current[blockId];
  }, []);

  const updateBlockValues = useCallback(
    (
      blockId: string,
      values: Partial<Record<string, any>> | ((prev: Record<string, any>) => Record<string, any>),
    ) => {
      setBlockValues((prev) => {
        const current = prev[blockId] ?? blockDefaultsRef.current[blockId] ?? {};
        const nextValues = typeof values === "function" ? values(current) : { ...current, ...values };
        return {
          ...prev,
          [blockId]: nextValues,
        };
      });
      const surfaceId = blockSurfaceRef.current[blockId];
      if (surfaceId) {
        setDirtyMap((prev) => ({
          ...prev,
          [surfaceId]: true,
        }));
      }
    },
    [],
  );

  const hasPendingChanges = activeSurfaceId ? Boolean(dirtyMap[activeSurfaceId]) : false;
  const activeSurface = activeSurfaceId ? surfaces[activeSurfaceId] ?? null : null;

  const value = useMemo<CustomizationModeContextValue>(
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
      widgetValues,
      registerWidget,
      unregisterWidget,
      updateWidgetValues,
      blockValues,
      registerBlock,
      unregisterBlock,
      updateBlockValues,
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
      widgetValues,
      registerWidget,
      unregisterWidget,
      updateWidgetValues,
      blockValues,
      registerBlock,
      unregisterBlock,
      updateBlockValues,
    ],
  );

  return <CustomizationModeContext.Provider value={value}>{children}</CustomizationModeContext.Provider>;
};

export const useCustomizationMode = () => {
  const context = useContext(CustomizationModeContext);
  if (!context) {
    throw new Error("useCustomizationMode must be used within a CustomizationModeProvider");
  }
  return context;
};

export const useCustomizationSurface = (surface: CustomizationSurfaceConfig | null) => {
  const { registerSurface, unregisterSurface } = useCustomizationMode();
  const surfaceId = surface?.id ?? null;
  const surfaceTitle = surface?.title ?? null;
  const surfaceLabel = surface?.surfaceLabel ?? null;
  const surfaceDescription = surface?.description ?? null;

  useEffect(() => {
    if (!surfaceId || !surfaceTitle) return () => { };
    const payload: CustomizationSurfaceConfig = {
      id: surfaceId,
      title: surfaceTitle,
      surfaceLabel: surfaceLabel ?? undefined,
      description: surfaceDescription ?? undefined,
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
  const { registerWidget, unregisterWidget, widgetValues, updateWidgetValues } = useCustomizationMode();

  useEffect(() => {
    registerWidget(widgetId, surfaceId, defaults);
    return () => unregisterWidget(widgetId);
  }, [widgetId, surfaceId, defaults, registerWidget, unregisterWidget]);

  const currentValues = widgetValues[widgetId] ?? defaults;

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
  const { registerBlock, unregisterBlock, blockValues, updateBlockValues } = useCustomizationMode();

  useEffect(() => {
    registerBlock({ id: blockId, surfaceId, defaults });
    return () => unregisterBlock(blockId);
  }, [blockId, surfaceId, defaults, registerBlock, unregisterBlock]);

  const currentValues = blockValues[blockId] ?? defaults;

  const setValues = useCallback(
    (updates: Partial<Record<string, any>>) => {
      updateBlockValues(blockId, updates);
    },
    [blockId, updateBlockValues],
  );

  return [currentValues, setValues] as const;
};
