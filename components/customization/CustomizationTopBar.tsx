"use client";

import { Box, Button, Stack, Typography } from "@mui/material";
import { IconArrowLeft, IconDeviceFloppy, IconHistory, IconRefresh } from "@tabler/icons-react";
import { AnimatePresence, motion } from "framer-motion";
import CustomButton from "@/components/ui/CustomButton";
import CustomTypography from "@/components/ui/CustomTypography";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";

export const CUSTOMIZATION_TOP_BAR_HEIGHT = 82;

const CustomizationTopBar = () => {
  const {
    isEditing,
    activeSurface,
    hasPendingChanges,
    isSaving,
    isResetting,
    exitEditMode,
    saveChanges,
    resetChanges,
    resetToDefaults,
  } = useCustomizationMode();

  const disableSave = !hasPendingChanges || isSaving;
  const disableUndo = !hasPendingChanges || isResetting;
  const disableDefaultReset = isResetting;

  const handleSave = () => {
    if (!disableSave) void saveChanges();
  };

  const handleUndoAll = () => {
    if (!disableUndo) void resetChanges();
  };

  const handleResetDefaults = () => {
    if (!disableDefaultReset) void resetToDefaults();
  };

  return (
    <AnimatePresence>
      {isEditing && activeSurface ? (
        <motion.div
          key={activeSurface.id}
          initial={{ y: -36, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 140 }}
        >
          <Box
            component="header"
            sx={{
              height: CUSTOMIZATION_TOP_BAR_HEIGHT,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: { xs: 2, md: 6, lg: 8 },
              py: 1.5,
              background: "linear-gradient(180deg, rgba(8,8,10,0.95) 0%, rgba(8,8,10,0.7) 100%)",
              borderBottom: "1px solid rgba(255,255,255,0.18)",
              boxShadow: "0px 4px 18px rgba(0,0,0,0.35)",
              backdropFilter: "blur(24px)",
            }}
          >
            <Button
              onClick={exitEditMode}
              startIcon={<IconArrowLeft size={18} />}
              sx={{
                color: "rgba(255,255,255,0.75)",
                textTransform: "none",
                fontWeight: 500,
                letterSpacing: 0.4,
                px: 0,
                "&:hover": {
                  color: "#ffffff",
                  backgroundColor: "transparent",
                },
              }}
            >
              Back to {activeSurface.surfaceLabel ?? "workspace"}
            </Button>

            <Stack spacing={0.75} alignItems="center" textAlign="center" sx={{ pt: 0.5 }}>
              <Typography
                variant="caption"
                sx={{
                  color: "rgba(255,255,255,0.6)",
                  letterSpacing: 2.4,
                  textTransform: "uppercase",
                }}
              >
                Customization mode
              </Typography>
              <Stack direction="row" alignItems="center" spacing={1.2}>
                <CustomTypography
                  variant="subtitle1"
                  sx={{
                    fontWeight: 600,
                    letterSpacing: 1.8,
                    textTransform: "uppercase",
                  }}
                >
                  {activeSurface.title}
                </CustomTypography>
                <Box
                  sx={{
                    fontSize: 11,
                    lineHeight: 1,
                    fontWeight: 600,
                    letterSpacing: 1,
                    textTransform: "uppercase",
                    px: 1.25,
                    py: 0.5,
                    borderRadius: 999,
                    backgroundColor: "rgba(206,171,177,0.15)",
                    color: "#F7DCE1",
                  }}
                >
                  Live
                </Box>
              </Stack>
              {activeSurface.description ? (
                <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.6)" }}>
                  {activeSurface.description}
                </Typography>
              ) : null}
            </Stack>

            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Stack direction="row" spacing={1.5}>
                <Button
                  onClick={handleUndoAll}
                  startIcon={<IconRefresh size={16} />}
                  disabled={disableUndo}
                  sx={{
                    color: disableUndo ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.85)",
                    border: "1px solid rgba(255,255,255,0.25)",
                    textTransform: "none",
                    fontWeight: 500,
                    px: 2.5,
                    borderRadius: 2,
                    "&:hover": disableUndo
                      ? undefined
                      : {
                        borderColor: "rgba(255,255,255,0.45)",
                        backgroundColor: "rgba(255,255,255,0.04)",
                      },
                  }}
                >
                  Undo all
                </Button>
                <Button
                  onClick={handleResetDefaults}
                  startIcon={<IconHistory size={16} />}
                  disabled={disableDefaultReset}
                  sx={{
                    color: disableDefaultReset ? "rgba(255,255,255,0.35)" : "#F0D9DE",
                    border: "1px solid rgba(255,255,255,0.25)",
                    textTransform: "none",
                    fontWeight: 500,
                    px: 2.5,
                    borderRadius: 2,
                    "&:hover": disableDefaultReset
                      ? undefined
                      : {
                        borderColor: "rgba(255,255,255,0.45)",
                        backgroundColor: "rgba(255,255,255,0.04)",
                      },
                  }}
                >
                  Reset to default
                </Button>
                <CustomButton
                  onClick={handleSave}
                  disabled={disableSave}
                  startIcon={<IconDeviceFloppy size={16} />}
                  sx={{
                    bgcolor: disableSave ? "rgba(206,171,177,0.35)" : "#CEABB1",
                    color: disableSave ? "rgba(12,12,12,0.6)" : "#0c0c0c",
                    borderColor: "transparent",
                    fontWeight: 600,
                    textTransform: "none",
                    px: 3,
                    borderRadius: 999,
                    "&:hover": disableSave
                      ? undefined
                      : {
                        bgcolor: "#F4C8CF",
                      },
                  }}
                >
                  Save
                </CustomButton>
              </Stack>
            </motion.div>
          </Box>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default CustomizationTopBar;
