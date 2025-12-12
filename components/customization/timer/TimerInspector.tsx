"use client";

import { useMemo, type ReactNode } from "react";
import { ToggleButton, ToggleButtonGroup, Box } from "@mui/material";
import CustomStack from "@/components/ui/CustomStack";
import CustomTypography from "@/components/ui/CustomTypography";
import CustomSlider from "@/components/ui/CustomSlider";
import CustomColorPicker from "@/components/ui/CustomColorPicker";
import CustomTextField from "@/components/ui/CustomTextField";
import CustomToggle from "@/components/ui/CustomToggle";
import { CustomButton, CustomSoundSlider } from "@/components/ui";
import {
  useCustomizationMode,
  useCustomizationBlockValue,
  useCustomizationWidgetValue,
} from "@/lib/CustomizationModeContext";
import {
  TIMER_WIDGET_IDS,
  TIMER_WIDGET_DEFAULTS,
  TIMER_LAYOUT_PRESETS,
  TIMER_BLOCK_IDS,
  TIMER_BLOCK_DEFAULTS,
  type TimerContainerConfig,
  type TimerTextConfig,
  type TimerHeaderBlockConfig,
  type TimerContainerBlockLayout,
  type TimerBackgroundConfig,
  type TimerSoundConfig,
} from "./timerConfig";
import TimerBackgroundManager from "./TimerBackgroundManager";
import { useSoundEffects } from "@/lib/timer/context/hooks/useSoundEffects";

const HEADER_WIDGET_ID = "block:header";
const SOUND_WIDGET_ID = "sound";

type SectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

const SectionDivider = () => (
  <Box sx={{ width: "100%", height: 1, backgroundColor: "rgba(255,255,255,0.08)" }} />
);

const InspectorSection = ({ title, description, children }: SectionProps) => (
  <Box>
    <Box mb={1}>
      <CustomTypography
        variant="overline"
        sx={{ letterSpacing: "0.2em", color: "rgba(255,255,255,0.7)" }}
      >
        {title}
      </CustomTypography>
      {description ? (
        <CustomTypography variant="body2" color="text.secondary">
          {description}
        </CustomTypography>
      ) : null}
    </Box>
    <CustomStack spacing={1.5}>{children}</CustomStack>
  </Box>
);

const toFiniteNumber = (input: number | string | null | undefined): number | null => {
  if (input == null) return null;
  const candidate = typeof input === "number" ? input : Number(input);
  return Number.isFinite(candidate) ? candidate : null;
};

const parseSliderValue = (
  next: number | number[] | null | undefined,
): number | null => {
  if (next == null) return null;
  const candidate = Array.isArray(next) ? next[0] : next;
  return toFiniteNumber(candidate as number | string | null | undefined);
};

const normalizeSliderValue = (value: number | string | null | undefined, min: number, max: number) => {
  const numeric = toFiniteNumber(value);
  if (numeric == null) return min;
  if (numeric < min) return min;
  if (numeric > max) return max;
  return numeric;
};

const SliderField = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  formatValue,
  deferChange = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  formatValue?: (val: number) => string;
  deferChange?: boolean;
}) => {
  const sliderValue = normalizeSliderValue(value, min, max);
  const displayValue = formatValue ? formatValue(sliderValue) : sliderValue;

  const handleChange = (_event: Event, next: number | number[] | null | undefined) => {
    const parsed = parseSliderValue(next);
    if (parsed === null) return;
    const clamped = Math.min(Math.max(parsed, min), max);
    onChange(clamped);
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
        <CustomTypography variant="body2" color="text.secondary">
          {label}
        </CustomTypography>
        <CustomTypography variant="body2" sx={{ fontWeight: 600 }}>
          {displayValue}
        </CustomTypography>
      </Box>
      <CustomSlider
        min={min}
        max={max}
        step={step ?? null}
        value={sliderValue}
        onChange={handleChange}
        deferChange={deferChange}
      />
    </Box>
  );
};

const TimerInspector = () => {
  const { selectedWidgetId, selectWidget, updateWidgetValues, updateBlockValues } =
    useCustomizationMode();
  const { volume: soundVolume, setVolume: setSoundVolume, muted: soundMuted, setMuted: setSoundMuted } =
    useSoundEffects();

  const containerConfigValues = useCustomizationWidgetValue(
    TIMER_WIDGET_IDS.container,
  ) as Partial<TimerContainerConfig>;
  const textConfigValues = useCustomizationWidgetValue(TIMER_WIDGET_IDS.text) as Partial<TimerTextConfig>;
  const backgroundConfigValues = useCustomizationWidgetValue(
    TIMER_WIDGET_IDS.background,
  ) as Partial<TimerBackgroundConfig>;
  const soundConfigValues = useCustomizationWidgetValue(
    TIMER_WIDGET_IDS.sound,
  ) as Partial<TimerSoundConfig>;
  const containerLayoutValues = useCustomizationBlockValue(
    TIMER_BLOCK_IDS.timerContainer,
  ) as Partial<TimerContainerBlockLayout>;
  const headerConfigValues = useCustomizationBlockValue(TIMER_BLOCK_IDS.header) as Partial<TimerHeaderBlockConfig>;

  const containerConfig = useMemo(
    () => ({
      ...TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.container],
      ...containerConfigValues,
    }),
    [containerConfigValues],
  );
  const textConfig = useMemo(
    () => ({
      ...TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.text],
      ...textConfigValues,
    }),
    [textConfigValues],
  );
  const backgroundConfig = useMemo(
    () => ({
      ...TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.background],
      ...backgroundConfigValues,
    }),
    [backgroundConfigValues],
  );
  const containerLayout = useMemo(
    () => ({
      ...TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.timerContainer],
      ...containerLayoutValues,
    }),
    [containerLayoutValues],
  );
  const headerConfig = useMemo(
    () => ({
      ...TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.header],
      ...headerConfigValues,
    }),
    [headerConfigValues],
  );
  const soundConfig = useMemo(
    () => ({
      ...TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.sound],
      ...soundConfigValues,
    }),
    [soundConfigValues],
  );

  const quickLinks = [
    { id: TIMER_WIDGET_IDS.container, label: "Container" },
    { id: TIMER_WIDGET_IDS.text, label: "Timer text" },
    { id: HEADER_WIDGET_ID, label: "Header" },
    { id: TIMER_WIDGET_IDS.background, label: "Background" },
    { id: SOUND_WIDGET_ID, label: "Sound" },
  ];

  const content = useMemo(() => {
    switch (selectedWidgetId) {
      case HEADER_WIDGET_ID:
        return (
          <CustomStack spacing={3}>
            <InspectorSection title="Typography">
              <SliderField
                label="Font size"
                value={headerConfig.fontSize}
                min={16}
                max={40}
                step={1}
                onChange={(next) => updateBlockValues(TIMER_BLOCK_IDS.header, { fontSize: next })}
                formatValue={(val) => `${val}px`}
              />
              <SliderField
                label="Font weight"
                value={headerConfig.fontWeight}
                min={300}
                max={900}
                step={50}
                onChange={(next) => updateBlockValues(TIMER_BLOCK_IDS.header, { fontWeight: next })}
              />
              <CustomColorPicker
                value={headerConfig.color}
                onChange={(e) => updateBlockValues(TIMER_BLOCK_IDS.header, { color: e.target.value })}
              />
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Spacing & behavior">
              <SliderField
                label="Spacing to timer"
                value={headerConfig.gapToTimer}
                min={0}
                max={80}
                onChange={(next) => updateBlockValues(TIMER_BLOCK_IDS.header, { gapToTimer: next })}
                formatValue={(val) => `${val}px`}
              />
              <CustomTextField
                label="Custom title"
                value={headerConfig.customLabel}
                onChange={(e) => updateBlockValues(TIMER_BLOCK_IDS.header, { customLabel: e.target.value })}
                placeholder="Study Time"
              />
              <Box display="flex" flexDirection="column" gap={1}>
                <label className="flex items-center gap-2">
                  <CustomToggle
                    checked={headerConfig.visible}
                    onChange={(_, checked) => updateBlockValues(TIMER_BLOCK_IDS.header, { visible: checked })}
                  />
                  <span>Show header</span>
                </label>
                <label className="flex items-center gap-2">
                  <CustomToggle
                    checked={headerConfig.showTopic}
                    onChange={(_, checked) => updateBlockValues(TIMER_BLOCK_IDS.header, { showTopic: checked })}
                  />
                  <span>Show topic label</span>
                </label>
                <label className="flex items-center gap-2">
                  <CustomToggle
                    checked={headerConfig.showPomodoroCTA}
                    onChange={(_, checked) =>
                      updateBlockValues(TIMER_BLOCK_IDS.header, { showPomodoroCTA: checked })
                    }
                  />
                  <span>Show Pomodoro button</span>
                </label>
              </Box>
            </InspectorSection>
          </CustomStack>
        );
      case TIMER_WIDGET_IDS.text:
        return (
          <CustomStack spacing={3}>
            <InspectorSection title="Typography">
              <SliderField
                label="Font size"
                value={textConfig.fontSize}
                min={40}
                max={160}
                step={2}
                onChange={(next) => updateWidgetValues(TIMER_WIDGET_IDS.text, { fontSize: next })}
                formatValue={(val) => `${val}px`}
              />
              <SliderField
                label="Font weight"
                value={textConfig.fontWeight}
                min={200}
                max={900}
                step={50}
                onChange={(next) => updateWidgetValues(TIMER_WIDGET_IDS.text, { fontWeight: next })}
              />
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Font color">
              <CustomColorPicker
                value={textConfig.color}
                onChange={(e) => updateWidgetValues(TIMER_WIDGET_IDS.text, { color: e.target.value })}
              />
            </InspectorSection>
          </CustomStack>
        );
      case TIMER_WIDGET_IDS.background:
        return (
          <CustomStack spacing={3}>
            <InspectorSection title="Background surface">
              <TimerBackgroundManager
                blur={backgroundConfig.blur}
                overlayColor={backgroundConfig.overlayColor}
                overlayOpacity={backgroundConfig.overlayOpacity}
                onBlurChange={(value) => updateWidgetValues(TIMER_WIDGET_IDS.background, { blur: value })}
                onOverlayColorChange={(value) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.background, { overlayColor: value })
                }
                onOverlayOpacityChange={(value) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.background, { overlayOpacity: value })
                }
              />
            </InspectorSection>
          </CustomStack>
        );
      case SOUND_WIDGET_ID:
        return (
          <CustomStack spacing={3}>
            <InspectorSection title="Volume">
              <CustomSoundSlider
                value={soundVolume}
                muted={soundMuted}
                onChange={(value) => setSoundVolume(value, true)}
                onMuteToggle={() => setSoundMuted(!soundMuted, true)}
              />
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Inline controls" description="Toggle a quick slider under Start / Stop.">
              <Box display="flex" alignItems="center" gap={2}>
                <CustomToggle
                  checked={Boolean(soundConfig.showInlineControls)}
                  onChange={(_, checked) =>
                    updateWidgetValues(TIMER_WIDGET_IDS.sound, { showInlineControls: checked })
                  }
                />
                <CustomTypography variant="body2">
                  Show quick volume slider under the timer actions.
                </CustomTypography>
              </Box>
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Coming soon">
              <CustomTypography variant="body2" color="text.secondary">
                Upload custom effects, choose when sounds play, and more advanced audio routing are on the roadmap.
              </CustomTypography>
            </InspectorSection>
          </CustomStack>
        );
      case TIMER_WIDGET_IDS.container:
      default: {
        return (
          <CustomStack spacing={3}>
            <InspectorSection title="Color & surface">
              <CustomColorPicker
                value={containerConfig.backgroundColor}
                onChange={(e) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.container, { backgroundColor: e.target.value })
                }
              />
              <SliderField
                label="Opacity"
                value={Number((containerConfig.backgroundOpacity * 100).toFixed(4))}
                min={0}
                max={100}
                step={1}
                onChange={(next) => {
                  const normalized = Math.min(Math.max(next / 100, 0), 1);
                  updateWidgetValues(TIMER_WIDGET_IDS.container, {
                    backgroundOpacity: Number(normalized),
                  });
                }}
                formatValue={(val) => `${val}%`}
              />
              <SliderField
                label="Corner radius"
                value={containerConfig.borderRadius}
                min={0}
                max={72}
                step={2}
                onChange={(next) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.container, { borderRadius: next })
                }
                formatValue={(val) => `${val}px`}
              />
              <SliderField
                label="Max width"
                value={containerConfig.maxWidth}
                min={420}
                max={960}
                step={10}
                onChange={(next) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.container, { maxWidth: next })
                }
                formatValue={(val) => `${val}px`}
              />
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Layout">
              <CustomStack spacing={1.5}>
                <SliderField
                  label="Vertical offset"
                  value={containerLayout.verticalOffset}
                  min={-120}
                  max={160}
                  step={2}
                  onChange={(next) =>
                    updateBlockValues(TIMER_BLOCK_IDS.timerContainer, { verticalOffset: next })
                  }
                  formatValue={(val) => `${val}px`}
                />
                <SliderField
                  label="Padding"
                  value={containerLayout.padding}
                  min={16}
                  max={72}
                  step={2}
                  onChange={(next) =>
                    updateBlockValues(TIMER_BLOCK_IDS.timerContainer, { padding: next })
                  }
                  formatValue={(val) => `${val}px`}
                />
                <SliderField
                  label="Margin above"
                  value={containerLayout.marginTop}
                  min={0}
                  max={120}
                  step={2}
                  onChange={(next) =>
                    updateBlockValues(TIMER_BLOCK_IDS.timerContainer, { marginTop: next })
                  }
                  formatValue={(val) => `${val}px`}
                />
                <SliderField
                  label="Margin below"
                  value={containerLayout.marginBottom}
                  min={0}
                  max={160}
                  step={2}
                  onChange={(next) =>
                    updateBlockValues(TIMER_BLOCK_IDS.timerContainer, { marginBottom: next })
                  }
                  formatValue={(val) => `${val}px`}
                />
                <Box>
                  <CustomTypography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    Presets
                  </CustomTypography>
                  <CustomStack direction="row" spacing={1} flexWrap="wrap">
                    {Object.entries(TIMER_LAYOUT_PRESETS).map(([key, preset]) => (
                      <CustomButton
                        key={key}
                        variant={containerConfig.layoutPreset === key ? "contained" : "outlined"}
                        size="small"
                        sx={{ textTransform: "none", fontSize: 12, px: 1.5, py: 0.5 }}
                        onClick={() => {
                          updateWidgetValues(TIMER_WIDGET_IDS.container, {
                            maxWidth: preset.maxWidth,
                            borderRadius: preset.borderRadius,
                            layoutPreset: key,
                          });
                          updateBlockValues(TIMER_BLOCK_IDS.timerContainer, {
                            padding: preset.padding,
                            marginTop: preset.marginTop,
                            marginBottom: preset.marginBottom,
                            verticalOffset: preset.verticalOffset,
                          });
                        }}
                      >
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                      </CustomButton>
                    ))}
                  </CustomStack>
                </Box>
              </CustomStack>
            </InspectorSection>
            <SectionDivider />
            <InspectorSection title="Alignment">
              <ToggleButtonGroup
                exclusive
                value={containerLayout.alignment}
                onChange={(_, next) => {
                  if (next) {
                    updateBlockValues(TIMER_BLOCK_IDS.timerContainer, { alignment: next });
                  }
                }}
                color="standard"
                fullWidth
                sx={{
                  "& .MuiToggleButton-root": {
                    flex: 1,
                    borderColor: "rgba(255,255,255,0.15)",
                    color: "rgba(255,255,255,0.7)",
                    textTransform: "none",
                    "&.Mui-selected": {
                      borderColor: "#CEABB1",
                      color: "#fff",
                      backgroundColor: "rgba(206,171,177,0.15)",
                    },
                  },
                }}
              >
                <ToggleButton value="left">Left</ToggleButton>
                <ToggleButton value="center">Center</ToggleButton>
                <ToggleButton value="right">Right</ToggleButton>
              </ToggleButtonGroup>
            </InspectorSection>
          </CustomStack>
        );
      }
    }
  }, [
    selectedWidgetId,
    containerConfig,
    textConfig,
    backgroundConfig,
    containerLayout,
    headerConfig,
    updateWidgetValues,
    updateBlockValues,
    setSoundMuted,
    setSoundVolume,
    soundConfig.showInlineControls,
    soundMuted,
    soundVolume
  ]);


  return (
    <CustomStack spacing={2.5}>
      <Box>
        <CustomTypography variant="subtitle2" sx={{ textTransform: "uppercase", letterSpacing: 1 }}>
          Timer surfaces
        </CustomTypography>
        <CustomTypography variant="body2" color="text.secondary">
          Choose a region to fine-tune its look.
        </CustomTypography>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        {quickLinks.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => selectWidget(link.id)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition ${selectedWidgetId === link.id
              ? "border-[#CEABB1] bg-[#CEABB1]/20 text-white"
              : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
              }`}
          >
            {link.label}
          </button>
        ))}
      </Box>

      <SectionDivider />

      {content}
    </CustomStack>
  );
};

export default TimerInspector;
