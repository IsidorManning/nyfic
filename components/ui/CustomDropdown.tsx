"use client";

import { ReactNode } from 'react';
import {
  Box,
  FormControl,
  FormControlProps,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  SelectProps,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { IconCheck } from '@tabler/icons-react';

import { mergeSx } from './utils';
import { useOverlayPortalContext } from '@/lib/OverlayPortalContext';

export type OptionValue = string | number;

type Option = {
  value: OptionValue;
  label?: ReactNode;
};

export interface CustomDropdownProps
  extends Omit<SelectProps<OptionValue>, 'value' | 'onChange' | 'label' | 'sx' | 'variant'> {
  label?: string;
  options?: (Option | OptionValue)[];
  value?: OptionValue;
  onChange?: (event: SelectChangeEvent<OptionValue>, child: ReactNode) => void;
  autoCompact?: boolean;
  formControlProps?: FormControlProps;
  sx?: FormControlProps['sx'];
  selectSx?: SelectProps<OptionValue>['sx'];
}

const selectStyles = {
  color: 'white',
  bgcolor: 'black',
  maxWidth: '100%',
  fontSize: { xs: 12, sm: 14, md: 16 },
  '& .MuiSelect-select': {
    py: { xs: 0.75, sm: 1, md: 1.25 },
    px: { xs: 1, sm: 1.25, md: 1.5 },
  },
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2a2a2a' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#4a4a4a' },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: '#CEABB1',
  },
  '& .MuiSvgIcon-root': {
    color: 'white',
    fontSize: { xs: 18, sm: 22, md: 24 },
  },
};

const menuPaperStyles = {
  bgcolor: 'black',
  color: 'white',
  border: '1px solid #1e1e1e',
  boxShadow: 6,
  borderRadius: 2,
  p: 0.5,
  width: { xs: '100%', sm: 'auto' },
  maxHeight: { xs: 240, sm: 320 },
};

const menuListStyles = {
  display: 'flex',
  flexDirection: 'column',
  gap: 0.5,
  p: 0,
};

const itemStyles = (compact: boolean) => ({
  borderRadius: 1.5,
  bgcolor: 'rgba(255,255,255,0.035)',
  minHeight: compact ? 36 : 44,
  py: compact ? 0.5 : 0.75,
  px: 1,
  fontSize: { xs: 12, sm: 14, md: 14 },
  lineHeight: 1.25,
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.04)',
  transition: 'background-color 120ms ease, transform 80ms ease',
  '&:hover': {
    bgcolor: 'rgba(206,171,177,0.10)',
  },
  '&:active': { transform: 'translateY(1px)' },
});

const normalizeOption = (option: Option | OptionValue): Option =>
  typeof option === 'object' && option !== null
    ? { value: option.value, label: option.label }
    : { value: option, label: option };

const CustomDropdown = ({
  label,
  options = [],
  value,
  onChange,
  autoCompact = true,
  sx,
  formControlProps,
  selectSx,
  ...restSelectProps
}: CustomDropdownProps) => {
  const { MenuProps: menuPropsOverride, renderValue: customRenderValue, ...selectProps } = restSelectProps;
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const compact = autoCompact && isXs;
  const { sx: formControlSx, ...restFormControl } = formControlProps ?? {};
  const resolvedValue: OptionValue = value ?? ("" as OptionValue);
  const overlayPortal = useOverlayPortalContext();
  const menuContainer = overlayPortal?.target ?? undefined;
  const shouldPortalToOverlay = Boolean(menuContainer);

  return (
    <FormControl
      fullWidth
      size={compact ? 'small' : 'medium'}
      sx={mergeSx({ width: '100%' }, sx, formControlSx)}
      {...restFormControl}
    >
      {label ? (
        <InputLabel
          sx={{
            color: 'white',
            fontSize: { xs: 12, sm: 13, md: 14 },
            '&.Mui-focused': { color: '#CEABB1' },
            '&.MuiFormLabel-filled': { color: 'white' },
          }}
        >
          {label}
        </InputLabel>
      ) : null}

      <Select
        variant="outlined"
        value={resolvedValue}
        onChange={onChange}
        label={label}
        {...selectProps}
        sx={mergeSx(selectStyles, selectSx)}
        MenuProps={{
          disableScrollLock: true,
          disablePortal: !shouldPortalToOverlay,
          container: menuContainer,
          anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
          transformOrigin: { vertical: 'top', horizontal: 'left' },
          BackdropProps: {
            invisible: true,
            sx: { backgroundColor: 'transparent !important', backdropFilter: 'none !important' },
          },
          slotProps: {
            backdrop: {
              invisible: true,
              sx: { backgroundColor: 'transparent !important', backdropFilter: 'none !important' },
            },
          },
          PaperProps: {
            sx: menuPaperStyles,
          },
          MenuListProps: {
            dense: compact,
            sx: menuListStyles,
          },
          ...menuPropsOverride,
        }}
        renderValue={(selected) => {
          if (customRenderValue) {
            return customRenderValue(selected);
          }
          const current = options.find((opt) => {
            const normalized = normalizeOption(opt);
            return normalized.value === selected;
          });
          const normalized = current ? normalizeOption(current) : { value: selected, label: selected };
          return typeof normalized.label === 'string' || typeof normalized.label === 'number'
            ? String(normalized.label)
            : normalized.label;
        }}
      >
        {options.map((opt) => {
          const normalized = normalizeOption(opt);
          const selected = value === normalized.value;
          return (
            <MenuItem key={String(normalized.value)} value={normalized.value} sx={itemStyles(compact)}>
              {selected ? (
                <Box component="span" sx={{ display: 'flex', alignItems: 'center' }}>
                  <IconCheck size={16} style={{ opacity: 0.9 }} />
                </Box>
              ) : null}
              {normalized.label}
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
};

export default CustomDropdown;
