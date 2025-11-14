"use client";

import { useState } from 'react';
import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DateTimePicker, DateTimePickerProps } from '@mui/x-date-pickers/DateTimePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';

import { mergeSx } from './utils';

const PINK = '#CEABB1';
const BG_HOVER = 'rgba(206,171,177,0.06)';

export interface CustomDateTimeFieldProps
  extends Omit<DateTimePickerProps<Dayjs>, 'value' | 'onChange'> {
  value?: string | Dayjs | null;
  autoCompact?: boolean;
  onChange?: (value: Dayjs | null) => void;
}

const baseFieldStyles = {
  '& fieldset': { borderColor: '#2a2a2a' },
  '&:hover fieldset': { borderColor: '#4a4a4a' },
  '&.Mui-focused fieldset': { borderColor: PINK },
  borderRadius: '4px',
  bgcolor: 'black',
  '& .MuiSvgIcon-root': { color: PINK },
};

const CustomDateTimeField = ({
  value,
  autoCompact = true,
  onChange,
  sx,
  ...props
}: CustomDateTimeFieldProps) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const compact = autoCompact && isXs;

  const [internal, setInternal] = useState<Dayjs | null>(() => {
    if (value && dayjs(value).isValid()) {
      return dayjs(value);
    }
    return null;
  });

  const resolvedValue = value && dayjs(value).isValid() ? dayjs(value) : internal;

  const handleChange = (newValue: Dayjs | null) => {
    setInternal(newValue);
    onChange?.(newValue);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DateTimePicker
        value={resolvedValue}
        onChange={handleChange}
        sx={mergeSx(baseFieldStyles, sx)}
        slotProps={{
          popper: {
            sx: {
              '& .MuiPaper-root': {
                bgcolor: '#111',
                color: 'white',
                border: '1px solid #1e1e1e',
                borderRadius: 12,
                boxShadow: 6,
                overflow: 'hidden',
              },
              '& .MuiPickersDay-root': {
                borderRadius: 10,
                '&:hover': { backgroundColor: BG_HOVER },
                '&.Mui-selected': {
                  backgroundColor: 'rgba(206,171,177,0.22)',
                  color: 'white',
                  '&:hover': { backgroundColor: 'rgba(206,171,177,0.28)' },
                },
                '&.MuiPickersDay-today': { outline: `1px solid ${PINK}` },
              },
              '& .MuiPickersYear-yearButton, & .MuiPickersMonth-monthButton': {
                color: 'white',
                borderRadius: 10,
                '&:hover': { backgroundColor: BG_HOVER },
                '&.Mui-selected': {
                  backgroundColor: 'rgba(206,171,177,0.22)',
                  '&:hover': { backgroundColor: 'rgba(206,171,177,0.28)' },
                },
              },
              '& .MuiDialogActions-root .MuiButton-root, & .MuiPickersActionBar-root .MuiButton-root': {
                color: 'white',
                textTransform: 'none',
              },
              '& .MuiPickersCalendarHeader-switchViewButton, & .MuiPickersArrowSwitcher-button': {
                color: 'white',
                '&:hover': { color: PINK, backgroundColor: 'transparent' },
              },
            },
          },
          dialog: {
            sx: {
              '& .MuiPaper-root': {
                bgcolor: '#111',
                color: 'white',
                border: '1px solid #1e1e1e',
                borderRadius: 12,
              },
            },
          },
          textField: {
            size: compact ? 'small' : 'medium',
          },
        }}
        {...props}
      />
    </LocalizationProvider>
  );
};

export default CustomDateTimeField;
