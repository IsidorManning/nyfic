"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ClickAwayListener,
  Grow,
  InputBase,
  List,
  ListItemButton,
  ListSubheader,
  Paper,
  Popper,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { IconChevronDown, IconSearch } from "@tabler/icons-react";

import CustomTextField from "@/components/ui/CustomTextField";
import { allFields, searchFields } from "@/lib/fieldsOfStudy";

type FieldOption = {
  name: string;
  category: string;
};

interface FieldSelectorProps {
  label?: string;
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}

const FieldSelector = ({
  label = "Field / category",
  placeholder = "Select a field",
  value = "",
  onChange,
}: FieldSelectorProps) => {
  const anchorRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = useMemo<FieldOption[]>(() => {
    if (search.trim().length === 0) return allFields;
    return searchFields(search.trim());
  }, [search]);

  const grouped = useMemo<Record<string, FieldOption[]>>(
    () =>
      filtered.reduce<Record<string, FieldOption[]>>((acc, field) => {
        const key = field.category;
        const group = acc[key] ?? (acc[key] = []);
        group.push(field);
        return acc;
      }, {} as Record<string, FieldOption[]>),
    [filtered],
  );

  useEffect(() => {
    if (open && searchRef.current) {
      searchRef.current.focus();
    }
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => !prev);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSelect = (fieldName: string) => {
    onChange?.(fieldName);
    setSearch("");
    handleClose();
  };

  return (
    <ClickAwayListener onClickAway={handleClose}>
      <Box ref={anchorRef} sx={{ width: "100%" }}>
        <CustomTextField
          label={label}
          value={value}
          placeholder={placeholder}
          onClick={handleToggle}
          InputProps={{
            readOnly: true,
            sx: { cursor: "pointer" },
            endAdornment: (
              <IconChevronDown
                size={18}
                style={{
                  color: "rgba(255,255,255,0.7)",
                  transition: "transform 0.15s ease",
                  transform: open ? "rotate(180deg)" : "rotate(0deg)",
                }}
              />
            ),
          }}
        />
        <Popper
          open={open}
          anchorEl={anchorRef.current}
          placement="bottom-start"
          transition
          modifiers={[
            {
              name: "offset",
              options: { offset: [0, 8] },
            },
          ]}
          sx={{ zIndex: (theme) => theme.zIndex.modal + 10 }}
        >
          {({ TransitionProps }) => (
            <Grow {...TransitionProps} style={{ transformOrigin: "top left" }}>
              <Paper
                elevation={8}
                sx={{
                  mt: 1,
                  width: anchorRef.current?.clientWidth ?? "100%",
                  borderRadius: 2,
                  border: "1px solid rgba(255,255,255,0.07)",
                  bgcolor: alpha("#050505", 0.96),
                  color: "white",
                  boxShadow: "0 18px 32px rgba(0,0,0,0.35)",
                  overflow: "hidden",
                }}
              >
                <Box sx={{ p: 1.5, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      bgcolor: "rgba(255,255,255,0.05)",
                      borderRadius: 1.5,
                      px: 1.25,
                      py: 0.75,
                    }}
                  >
                    <IconSearch size={16} style={{ color: "rgba(255,255,255,0.7)" }} />
                    <InputBase
                      inputRef={searchRef}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search fields"
                      sx={{
                        color: "white",
                        fontSize: 13,
                        width: "100%",
                        "& input::placeholder": { color: "rgba(255,255,255,0.5)" },
                      }}
                    />
                  </Box>
                </Box>
                <Box sx={{ maxHeight: 280, overflowY: "auto" }}>
                  {Object.keys(grouped).length === 0 ? (
                    <Typography variant="body2" sx={{ p: 2, color: "text.secondary", textAlign: "center" }}>
                      No fields found
                    </Typography>
                  ) : (
                    <List dense disablePadding>
                      {Object.entries(grouped).map(([category, items]) => (
                        <Box key={category} component="li" sx={{ listStyle: "none" }}>
                          <ListSubheader
                            disableSticky
                            component="div"
                            sx={{
                              bgcolor: "transparent",
                              color: "rgba(255,255,255,0.6)",
                              fontSize: 12,
                              textTransform: "uppercase",
                              letterSpacing: 0.5,
                              px: 2,
                              py: 1,
                            }}
                          >
                            {category}
                          </ListSubheader>
                          {items.map((field) => (
                            <ListItemButton
                              key={field.name}
                              onClick={() => handleSelect(field.name)}
                              selected={value === field.name}
                              sx={{
                                px: 2,
                                py: 1,
                                color: "white",
                                "&.Mui-selected": {
                                  bgcolor: "rgba(206,171,177,0.18)",
                                  "&:hover": { bgcolor: "rgba(206,171,177,0.24)" },
                                },
                                "&:hover": {
                                  bgcolor: "rgba(206,171,177,0.12)",
                                },
                              }}
                            >
                              {field.name}
                            </ListItemButton>
                          ))}
                        </Box>
                      ))}
                    </List>
                  )}
                </Box>
              </Paper>
            </Grow>
          )}
        </Popper>
      </Box>
    </ClickAwayListener>
  );
};

export default FieldSelector;
