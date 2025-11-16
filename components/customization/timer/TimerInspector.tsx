"use client";

import { useMemo, type ReactNode } from "react";
import { ToggleButton, ToggleButtonGroup, Box, Divider, Typography } from "@mui/material";
import CustomStack from "@/components/ui/CustomStack";
import CustomTypography from "@/components/ui/CustomTypography";
import CustomSlider from "@/components/ui/CustomSlider";
import CustomColorPicker from "@/components/ui/CustomColorPicker";
import CustomTextField from "@/components/ui/CustomTextField";
import CustomToggle from "@/components/ui/CustomToggle";
import { CustomButton } from "@/components/ui";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";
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
} from "./timerConfig";
import TimerBackgroundManager from "./TimerBackgroundManager";

const HEADER_WIDGET_ID = "block:header";

type ControlSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

const ControlSection = ({ title, description, children }: ControlSectionProps) => (
  <Box
    sx={{
      border: "1px solid rgba(255,255,255,0.12)",
      borderRadius: 2,
      p: 2,
      backgroundColor: "rgba(5,5,6,0.6)",
    }}
  >
    <CustomStack spacing={1.5}>
      <Box>
        <CustomTypography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {title}
        </CustomTypography>
        {description ? (
          <CustomTypography variant="body2" color="text.secondary">
            {description}
          </CustomTypography>
        ) : null}
      </Box>
      {children}
    </CustomStack>
  </Box>
);

const SliderField = ({
  label,
  value,
  min,
  max,
  step,
  onChange,
  formatValue,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  formatValue?: (val: number) => string;
}) => (
  <Box>
    <Box display="flex" justifyContent="space-between" alignItems="center" mb={0.5}>
      <CustomTypography variant="body2" color="text.secondary">
        {label}
      </CustomTypography>
      <CustomTypography variant="body2" sx={{ fontWeight: 600 }}>
        {formatValue ? formatValue(value) : value}
      </CustomTypography>
    </Box>
    <CustomSlider
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(_, next) => onChange(Array.isArray(next) ? Number(next[0]) : Number(next))}
    />
  </Box>
);

const TimerInspector = () => {
  const {
    selectedWidgetId,
    selectWidget,
    widgetValues,
    updateWidgetValues,
    blockValues,
    updateBlockValues,
  } = useCustomizationMode();

  const containerConfig = (widgetValues[TIMER_WIDGET_IDS.container] ??
    TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.container]) as TimerContainerConfig;
  const textConfig = (widgetValues[TIMER_WIDGET_IDS.text] ??
    TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.text]) as TimerTextConfig;
  const backgroundConfig = (widgetValues[TIMER_WIDGET_IDS.background] ??
    TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.background]) as TimerBackgroundConfig;
  const containerLayout = (blockValues[TIMER_BLOCK_IDS.timerContainer] ??
    TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.timerContainer]) as TimerContainerBlockLayout;
  const headerConfig = (blockValues[TIMER_BLOCK_IDS.header] ??
    TIMER_BLOCK_DEFAULTS[TIMER_BLOCK_IDS.header]) as TimerHeaderBlockConfig;

  const quickLinks = [
    { id: TIMER_WIDGET_IDS.container, label: "Container" },
    { id: TIMER_WIDGET_IDS.text, label: "Timer text" },
    { id: HEADER_WIDGET_ID, label: "Header" },
    { id: TIMER_WIDGET_IDS.background, label: "Background" },
  ];

  const content = useMemo(() => {
    switch (selectedWidgetId) {
      case HEADER_WIDGET_ID:
        return (
          <CustomStack spacing={2}>
            <ControlSection title="Typography">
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
              <CustomToggle
                checked={headerConfig.uppercase}
                onChange={(_, checked) => updateBlockValues(TIMER_BLOCK_IDS.header, { uppercase: checked })}
                sx={{ mt: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                Uppercase label
              </Typography>
            </ControlSection>
            <ControlSection title="Spacing & behavior">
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
            </ControlSection>
          </CustomStack>
        );
      case TIMER_WIDGET_IDS.text:
        return (
          <CustomStack spacing={2}>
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
            <ControlSection title="Font color">
              <CustomColorPicker
                value={textConfig.color}
                onChange={(e) => updateWidgetValues(TIMER_WIDGET_IDS.text, { color: e.target.value })}
              />
            </ControlSection>
          </CustomStack>
        );
      case TIMER_WIDGET_IDS.background:
        return (
          <TimerBackgroundManager
            blur={backgroundConfig.blur}
            onBlurChange={(value) => updateWidgetValues(TIMER_WIDGET_IDS.background, { blur: value })}
          />
        );
      case TIMER_WIDGET_IDS.container:
      default:
        return (
          <CustomStack spacing={2}>
            <ControlSection title="Color & surface">
              <CustomColorPicker
                value={containerConfig.backgroundColor}
                onChange={(e) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.container, { backgroundColor: e.target.value })
                }
              />
              <SliderField
                label="Opacity"
                value={Math.round(containerConfig.backgroundOpacity * 100)}
                min={20}
                max={100}
                onChange={(next) =>
                  updateWidgetValues(TIMER_WIDGET_IDS.container, { backgroundOpacity: next / 100 })
                }
                formatValue={(val) => `${val}%`}
              />
            </ControlSection>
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
            <ControlSection title="Layout">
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
            </ControlSection>
            <ControlSection title="Alignment">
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
            </ControlSection>
          </CustomStack>
        );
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

      <CustomStack direction="row" spacing={1}>
        {quickLinks.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => selectWidget(link.id)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition ${
              selectedWidgetId === link.id
                ? "border-[#CEABB1] bg-[#CEABB1]/20 text-white"
                : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
            }`}
          >
            {link.label}
          </button>
        ))}
      </CustomStack>

      <Divider sx={{ borderColor: "rgba(255,255,255,0.1)" }} />

      {content}
    </CustomStack>
  );
};

export default TimerInspector;
