"use client";

import { useMemo, useTransition } from "react";
import { Box, Button, Divider, ListSubheader, MenuItem, ToggleButton, ToggleButtonGroup } from "@mui/material";
import {
  IconArrowLeft,
  IconArrowsSort,
  IconSelector,
} from "@tabler/icons-react";
import clsx from "clsx";
import CustomStack from "@/components/ui/CustomStack";
import CustomTypography from "@/components/ui/CustomTypography";
import CustomToggle from "@/components/ui/CustomToggle";
import CustomTextField from "@/components/ui/CustomTextField";
import {
  DASHBOARD_BLOCK_DEFAULTS,
  DASHBOARD_BLOCK_IDS,
  DASHBOARD_LAYOUT_PRESETS,
  DASHBOARD_ZONE_DEFINITIONS,
  DASHBOARD_ZONE_IDS,
  DASHBOARD_ALL_ZONE_IDS,
  type DashboardZoneId,
  type DashboardZoneDensity,
  type DashboardLayoutPreset,
  resolveMetricSlots,
  getMetricSlotWidgetId,
  DASHBOARD_METRIC_SLOT_TYPES,
  filterMetricSlotsByType,
  type DashboardMetricSlotId,
  type MetricSlotConfig,
  type MetricCardAppearance,
} from "@/components/customization/dashboard/dashboardConfig";
import { useCustomizationMode, useCustomizableBlock } from "@/lib/CustomizationModeContext";
import { arrayMove } from "@dnd-kit/sortable";
import {
  getMetricDefinitionsForSlot,
  METRICS,
  type DashboardMetricKey,
  type DashboardMetricSlotType,
} from "@/components/dashboard/metrics/catalog";

const getZoneWidgetId = (zoneId: DashboardZoneId) => `dashboard-zone:${zoneId}`;

const SLOT_TYPE_LABELS: Record<DashboardMetricSlotType, string> = {
  [DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP]: "Hero strip",
  [DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY]: "Monthly summary",
  [DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS]: "Quick stats",
  [DASHBOARD_METRIC_SLOT_TYPES.HABITS]: "Habits anchors",
};

const CARD_PRESETS: Array<{ value: MetricCardAppearance; title: string; description: string }> = [
  {
    value: "spotlight",
    title: "Spotlight",
    description: "Large hero tile with bold typography.",
  },
  {
    value: "panel",
    title: "Panel",
    description: "Glass surface for supporting metrics.",
  },
  {
    value: "stat",
    title: "Stat + progress",
    description: "Compact metric with a progress bar.",
  },
];

const STYLE_PRESET_OPTIONS = [
  { value: "obsidian", label: "Obsidian", helper: "Matte black pill" },
  { value: "graphite", label: "Graphite", helper: "Soft grey glass" },
  { value: "slate", label: "Slate", helper: "Neutral charcoal" },
  { value: "void", label: "Void", helper: "Ultra-dark minimal" },
  { value: "ember", label: "Ember", helper: "Warm pink glow" },
];

const normalizeZoneOrder = (order?: DashboardZoneId[]) => {
  const base = order && order.length > 0 ? order : Object.values(DASHBOARD_ZONE_IDS);
  const filtered = base.filter((zoneId): zoneId is DashboardZoneId =>
    DASHBOARD_ALL_ZONE_IDS.includes(zoneId),
  );
  const missing = DASHBOARD_ALL_ZONE_IDS.filter((zoneId) => !filtered.includes(zoneId));
  return [...filtered, ...missing];
};

const resolveZoneVisibility = (visibility?: Record<DashboardZoneId, boolean>) => {
  const map: Record<DashboardZoneId, boolean> = {} as Record<DashboardZoneId, boolean>;
  DASHBOARD_ALL_ZONE_IDS.forEach((zoneId) => {
    map[zoneId] = visibility?.[zoneId] ?? true;
  });
  return map;
};

const resolveZoneDensity = (density?: Record<DashboardZoneId, DashboardZoneDensity>) => {
  const map: Record<DashboardZoneId, DashboardZoneDensity> = {} as Record<
    DashboardZoneId,
    DashboardZoneDensity
  >;
  DASHBOARD_ALL_ZONE_IDS.forEach((zoneId) => {
    map[zoneId] = density?.[zoneId] ?? "comfortable";
  });
  return map;
};

const OptionCard = ({
  title,
  description,
  active,
  onClick,
}: {
  title: string;
  description: string;
  active?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={clsx(
      "rounded-2xl border px-4 py-3 text-left transition",
      active ? "border-[#CEABB1] bg-[#CEABB1]/10" : "border-white/15 hover:border-white/35",
    )}
  >
    <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
      {title}
    </CustomTypography>
    <CustomTypography variant="body2" color="text.secondary">
      {description}
    </CustomTypography>
  </button>
);

const DensityToggle = ({
  value,
  onChange,
}: {
  value: DashboardZoneDensity;
  onChange: (next: DashboardZoneDensity) => void;
}) => (
  <ToggleButtonGroup
    size="small"
    exclusive
    value={value}
    onChange={(_, next) => {
      if (next) onChange(next);
    }}
    sx={{
      "& .MuiToggleButton-root": {
        color: "rgba(255,255,255,0.6)",
        borderColor: "rgba(255,255,255,0.2)",
        textTransform: "none",
        "&.Mui-selected": {
          color: "#0c0c0c",
          backgroundColor: "#CEABB1",
          borderColor: "#CEABB1",
        },
      },
    }}
  >
    <ToggleButton value="comfortable">Comfortable</ToggleButton>
    <ToggleButton value="compact">Compact</ToggleButton>
  </ToggleButtonGroup>
);

const DashboardCustomizationPanel = () => {
  const { selectedWidgetId, selectWidget } = useCustomizationMode();
  const [zoneLayout, setZoneLayout] = useCustomizableBlock(
    DASHBOARD_BLOCK_IDS.layout,
    "dashboard",
    DASHBOARD_BLOCK_DEFAULTS[DASHBOARD_BLOCK_IDS.layout],
  );
  const [metricSlots, setMetricSlots] = useCustomizableBlock(
    DASHBOARD_BLOCK_IDS.metricSlots,
    "dashboard",
    DASHBOARD_BLOCK_DEFAULTS[DASHBOARD_BLOCK_IDS.metricSlots],
  );
  const [, startPanelTransition] = useTransition();
  const resolvedMetricSlots = useMemo(
    () => resolveMetricSlots(metricSlots.slots),
    [metricSlots.slots],
  );
  const heroSlots = useMemo(
    () => filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP),
    [resolvedMetricSlots],
  );
  const calendarSlots = useMemo(
    () =>
      filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY),
    [resolvedMetricSlots],
  );

  const order = useMemo(() => normalizeZoneOrder(zoneLayout.order), [zoneLayout.order]);
  const visibility = useMemo(
    () => resolveZoneVisibility(zoneLayout.visibility),
    [zoneLayout.visibility],
  );
  const density = useMemo(
    () => resolveZoneDensity(zoneLayout.density),
    [zoneLayout.density],
  );
  const selectedZoneId = useMemo(() => {
    if (!selectedWidgetId?.startsWith("dashboard-zone:")) return null;
    const zoneKey = selectedWidgetId.replace("dashboard-zone:", "") as DashboardZoneId;
    return DASHBOARD_ALL_ZONE_IDS.includes(zoneKey) ? zoneKey : null;
  }, [selectedWidgetId]);
  const selectedMetricSlot = useMemo(() => {
    if (!selectedWidgetId?.startsWith("metric-slot:")) return null;
    const slotId = selectedWidgetId.replace("metric-slot:", "") as DashboardMetricSlotId;
    return resolvedMetricSlots.find((slot) => slot.id === slotId) ?? null;
  }, [selectedWidgetId, resolvedMetricSlots]);
  const metricDropdownGroups = useMemo(() => {
    if (!selectedMetricSlot) return null;
    return getMetricDefinitionsForSlot(selectedMetricSlot.slotType).reduce<
      Record<string, Array<(typeof METRICS)[DashboardMetricKey]>>
    >((acc, definition) => {
      const group = definition.group;
      if (!acc[group]) {
        acc[group] = [];
      }
      acc[group].push(definition);
      return acc;
    }, {});
  }, [selectedMetricSlot]);
  const handleMetricSlotUpdate = (slotId: DashboardMetricSlotId, updates: Partial<MetricSlotConfig>) => {
    const nextSlots = resolvedMetricSlots.map((slot) =>
      slot.id === slotId ? { ...slot, ...updates } : slot,
    );
    startPanelTransition(() => {
      setMetricSlots({ slots: nextSlots });
    });
  };

  const handleApplyPreset = (preset: DashboardLayoutPreset) => {
    startPanelTransition(() => {
      setZoneLayout({
        order: preset.order,
        visibility: preset.visibility,
        density: preset.density,
        presetId: preset.id,
      });
    });
  };

  const handleZoneVisibilityChange = (zoneId: DashboardZoneId, next: boolean) => {
    const nextVisibility = { ...visibility, [zoneId]: next };
    startPanelTransition(() => {
      setZoneLayout({ visibility: nextVisibility, presetId: null });
    });
  };

  const handleDensityChange = (zoneId: DashboardZoneId, next: DashboardZoneDensity) => {
    const nextDensity = { ...density, [zoneId]: next };
    startPanelTransition(() => {
      setZoneLayout({ density: nextDensity, presetId: null });
    });
  };

  const handleZoneMove = (zoneId: DashboardZoneId, direction: "up" | "down") => {
    const currentIndex = order.indexOf(zoneId);
    if (currentIndex < 0) return;
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= order.length) return;
    const nextOrder = arrayMove(order, currentIndex, targetIndex);
    startPanelTransition(() => {
      setZoneLayout({ order: nextOrder, presetId: null });
    });
  };

  if (selectedMetricSlot) {
    const zoneId = selectedMetricSlot.zoneId;
    const slotGroupLabel = SLOT_TYPE_LABELS[selectedMetricSlot.slotType] ?? "Slot";
    const slotPeers = resolvedMetricSlots.filter((slot) => slot.slotType === selectedMetricSlot.slotType);
    const slotPosition = slotPeers.findIndex((slot) => slot.id === selectedMetricSlot.id);
    return (
      <CustomStack spacing={3}>
        <Button
          onClick={() => selectWidget(getZoneWidgetId(zoneId))}
          startIcon={<IconArrowLeft size={16} />}
          sx={{ alignSelf: "flex-start", color: "rgba(255,255,255,0.8)", textTransform: "none" }}
        >
          Back to zone settings
        </Button>
        <div>
          <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
            Metric card
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            Choose what this card tracks.
          </CustomTypography>
        </div>
        <Box
          sx={{
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 2,
            p: 2,
            backgroundColor: "rgba(5,5,6,0.6)",
          }}
        >
          <CustomStack spacing={2.5}>
            <div>
              <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Slot details
              </CustomTypography>
              <CustomTypography variant="body2" color="text.secondary">
                {slotPosition >= 0
                  ? `Slot ${slotPosition + 1} of ${slotPeers.length} in ${slotGroupLabel}`
                  : slotGroupLabel}
              </CustomTypography>
            </div>
            <CustomTextField
              select
              fullWidth
              label="Metric"
              value={selectedMetricSlot.metricKey}
              onChange={(event) =>
                handleMetricSlotUpdate(selectedMetricSlot.id, {
                  metricKey: event.target.value as DashboardMetricKey,
                })
              }
            >
              {Object.entries(metricDropdownGroups ?? {}).map(([group, definitions]) => [
                <ListSubheader key={group} disableSticky>
                  {group}
                </ListSubheader>,
                definitions.map((definition) => (
                  <MenuItem key={definition.key} value={definition.key}>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold">{definition.label}</span>
                      <span className="text-xs text-white/60">{definition.description}</span>
                    </div>
                  </MenuItem>
                )),
              ])}
            </CustomTextField>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Visibility
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  Hide this card without deleting it.
                </CustomTypography>
              </div>
              <CustomToggle
                checked={selectedMetricSlot.isVisible !== false}
                onChange={(_, checked) => handleMetricSlotUpdate(selectedMetricSlot.id, { isVisible: checked })}
              />
            </div>
            <div>
              <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                Card preset
              </CustomTypography>
              <CustomTypography variant="body2" color="text.secondary">
                Swap between spotlight, panel, or stat layouts.
              </CustomTypography>
              <div className="mt-2 grid gap-2">
                {CARD_PRESETS.map((preset) => {
                  const isActive = (selectedMetricSlot.appearance ?? "panel") === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handleMetricSlotUpdate(selectedMetricSlot.id, { appearance: preset.value })}
                      className={clsx(
                        "rounded-2xl border px-3 py-2 text-left transition",
                        isActive
                          ? "border-[#CEABB1] bg-[#CEABB1]/15"
                          : "border-white/15 hover:border-white/35",
                      )}
                    >
                      <div className="text-sm font-semibold">{preset.title}</div>
                      <div className="text-xs text-white/60">{preset.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>
            <CustomTextField
              select
              fullWidth
              label="Visual preset"
              value={selectedMetricSlot.stylePreset ?? "obsidian"}
              onChange={(event) =>
                handleMetricSlotUpdate(selectedMetricSlot.id, {
                  stylePreset: event.target.value,
                })
              }
              helperText="Choose a pill background + border combo"
            >
              {STYLE_PRESET_OPTIONS.map((preset) => (
                <MenuItem key={preset.value} value={preset.value}>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold">{preset.label}</span>
                    <span className="text-xs text-white/60">{preset.helper}</span>
                  </div>
                </MenuItem>
              ))}
            </CustomTextField>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div>
                  <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    Emoji or icon
                  </CustomTypography>
                  <CustomTypography variant="body2" color="text.secondary">
                    Drop an emoji or show the default icon.
                  </CustomTypography>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase tracking-[0.18em] text-white/50">Icon</span>
                  <CustomToggle
                    checked={selectedMetricSlot.useMetricIcon !== false}
                    onChange={(_, checked) => handleMetricSlotUpdate(selectedMetricSlot.id, { useMetricIcon: checked })}
                  />
                </div>
              </div>
              <CustomTextField
                label="Emoji"
                value={selectedMetricSlot.customEmoji ?? ""}
                placeholder="✨"
                inputProps={{ maxLength: 2 }}
                onChange={(event) => handleMetricSlotUpdate(selectedMetricSlot.id, { customEmoji: event.target.value })}
                helperText="Shown instead of the icon when provided"
              />
            </div>
          </CustomStack>
        </Box>
      </CustomStack>
    );
  }

  if (selectedZoneId) {
    const zoneMeta = DASHBOARD_ZONE_DEFINITIONS[selectedZoneId];
    const currentIndex = order.indexOf(selectedZoneId);
    return (
      <CustomStack spacing={3}>
        <Button
          onClick={() => selectWidget(null)}
          startIcon={<IconArrowLeft size={16} />}
          sx={{ alignSelf: "flex-start", color: "rgba(255,255,255,0.8)", textTransform: "none" }}
        >
          Back to layout overview
        </Button>
        <div>
          <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
            {zoneMeta.title}
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            {zoneMeta.description}
          </CustomTypography>
        </div>

        <Box
          sx={{
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 2,
            p: 2,
            backgroundColor: "rgba(5,5,6,0.6)",
          }}
        >
          <CustomStack spacing={2}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Visibility
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  Hide zones you do not need on your dashboard.
                </CustomTypography>
              </div>
              <CustomToggle
                checked={visibility[selectedZoneId]}
                onChange={(_, checked) => handleZoneVisibilityChange(selectedZoneId, checked)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Density
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  Adjust vertical spacing and padding within this zone.
                </CustomTypography>
              </div>
              <DensityToggle value={density[selectedZoneId]} onChange={(next) => handleDensityChange(selectedZoneId, next)} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                  Position
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  {currentIndex >= 0 ? `Slot ${currentIndex + 1} of ${order.length}` : "Hidden"}
                </CustomTypography>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  disabled={currentIndex <= 0}
                  onClick={() => handleZoneMove(selectedZoneId, "up")}
                  startIcon={<IconSelector size={16} style={{ transform: "rotate(180deg)" }} />}
                  sx={{ textTransform: "none" }}
                >
                  Move up
                </Button>
                <Button
                  disabled={currentIndex === -1 || currentIndex >= order.length - 1}
                  onClick={() => handleZoneMove(selectedZoneId, "down")}
                  startIcon={<IconSelector size={16} />}
                  sx={{ textTransform: "none" }}
                >
                  Move down
                </Button>
              </div>
            </div>
          </CustomStack>
        </Box>
      </CustomStack>
    );
  }

  return (
    <CustomStack spacing={4}>
      <div>
        <CustomTypography variant="subtitle2" color="text.secondary">
          Presets
        </CustomTypography>
        <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
          Layout templates
        </CustomTypography>
        <CustomTypography variant="body2" color="text.secondary">
          Start with a preset, then drag and fine-tune.
        </CustomTypography>
        <CustomStack spacing={1.5} sx={{ mt: 2 }}>
          {Object.values(DASHBOARD_LAYOUT_PRESETS).map((preset) => (
            <OptionCard
              key={preset.id}
              title={preset.title}
              description={preset.description}
              active={zoneLayout.presetId === preset.id}
              onClick={() => handleApplyPreset(preset)}
            />
          ))}
        </CustomStack>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <div>
            <CustomTypography variant="subtitle2" color="text.secondary">
              Zones
            </CustomTypography>
            <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
              Arrange sections
            </CustomTypography>
          </div>
          <span className="text-xs uppercase tracking-[0.2em] text-white/40">Drag in canvas</span>
        </div>
        <CustomStack spacing={1.5} sx={{ mt: 2 }}>
          {order.map((zoneId, index) => {
            const zoneMeta = DASHBOARD_ZONE_DEFINITIONS[zoneId];
            return (
              <Box
                key={zoneId}
                sx={{
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 2,
                  p: 2,
                  backgroundColor: "rgba(7,7,9,0.7)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                      {index + 1}. {zoneMeta.title}
                    </CustomTypography>
                    <CustomTypography variant="body2" color="text.secondary">
                      {zoneMeta.description}
                    </CustomTypography>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="small"
                      onClick={() => handleZoneMove(zoneId, "up")}
                      disabled={index === 0}
                      startIcon={<IconSelector size={14} style={{ transform: "rotate(180deg)" }} />}
                      sx={{ textTransform: "none" }}
                    >
                      Up
                    </Button>
                    <Button
                      size="small"
                      onClick={() => handleZoneMove(zoneId, "down")}
                      disabled={index === order.length - 1}
                      startIcon={<IconSelector size={14} />}
                      sx={{ textTransform: "none" }}
                    >
                      Down
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => selectWidget(getZoneWidgetId(zoneId))}
                      startIcon={<IconArrowsSort size={14} />}
                      sx={{ textTransform: "none" }}
                    >
                      Inspect
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <CustomToggle
                      checked={visibility[zoneId]}
                      onChange={(_, checked) => handleZoneVisibilityChange(zoneId, checked)}
                    />
                    Show on dashboard
                  </label>
                  <DensityToggle value={density[zoneId]} onChange={(next) => handleDensityChange(zoneId, next)} />
                </div>
              </Box>
            );
          })}
        </CustomStack>
      </div>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.1)" }} />

    </CustomStack>
  );
};

export default DashboardCustomizationPanel;
