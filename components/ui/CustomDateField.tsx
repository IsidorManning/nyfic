"use client";

import { useMemo, useState } from 'react';
import { useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker, DatePickerProps } from '@mui/x-date-pickers/DatePicker';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';

import { mergeSx } from './utils';

const PINK = '#CEABB1';
const BG_HOVER = 'rgba(206,171,177,0.06)';

export interface CustomDateFieldProps
  extends Omit<DatePickerProps<Dayjs>, 'value' | 'onChange'> {
  value?: string | Dayjs | null;
  defaultDate?: string;
  defaultYear?: string;
  autoCompact?: boolean;
  onChange?: (value: Dayjs | null) => void;
}

const fallbackValue = (defaultDate?: string, defaultYear?: string): Dayjs | null => {
  if (defaultDate && dayjs(defaultDate).isValid()) {
    return dayjs(defaultDate);
  }
  if (defaultYear) {
    const candidate = `${defaultYear}-01-01`;
    if (dayjs(candidate).isValid()) {
      return dayjs(candidate);
    }
  }
  return null;
};

const baseFieldStyles = {
  '& fieldset': { borderColor: '#2a2a2a' },
  '&:hover fieldset': { borderColor: '#4a4a4a' },
  '&.Mui-focused fieldset': { borderColor: PINK },
  borderRadius: '4px',
  bgcolor: 'black',
  '& .MuiSvgIcon-root': {
    color: PINK,
  },
};

const CustomDateField = ({
  value,
  defaultDate = '',
  defaultYear = '',
  autoCompact = true,
  onChange,
  sx,
  ...props
}: CustomDateFieldProps) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down('sm'));
  const compact = autoCompact && isXs;

  const fallback = useMemo(() => fallbackValue(defaultDate, defaultYear), [defaultDate, defaultYear]);

  const [internal, setInternal] = useState<Dayjs | null>(() => {
    if (value && dayjs(value).isValid()) {
      return dayjs(value);
    }
    return fallback;
  });

  const resolvedValue = value && dayjs(value).isValid() ? dayjs(value) : internal;

  const handleChange = (newValue: Dayjs | null) => {
    setInternal(newValue);
    onChange?.(newValue);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        value={resolvedValue}
        onChange={handleChange}
        sx={mergeSx(baseFieldStyles, sx)}
        slotProps={{
          popper: {
            sx: {
              '& .MuiPaper-root': {
                bgcolor: 'rgb(10,10,10)',
                color: 'white',
                border: '1px solid #1e1e1e',
                borderRadius: 12,
                boxShadow: 6,
                overflow: 'hidden',
              },
              '& .MuiPickersLayout-toolbar': {
                borderBottom: '1px solid #1e1e1e',
                backgroundColor: 'rgba(255,255,255,0.02)',
              },
              '& .MuiPickersDay-root': {
                borderRadius: 10,
                '&:hover': { backgroundColor: BG_HOVER },
                '&.Mui-selected': {
                  backgroundColor: 'rgba(206,171,177,0.22)',
                  color: 'white',
                  '&:hover': { backgroundColor: 'rgba(206,171,177,0.28)' },
                },
                '&.MuiPickersDay-today': {
                  outline: `1px solid ${PINK}`,
                },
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
                bgcolor: 'rgb(10,10,10)',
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
        openTo="day"
        views={['year', 'month', 'day']}
        disableCloseOnSelect={false}
        {...props}
      />
    </LocalizationProvider>
  );
};

export default CustomDateField;
