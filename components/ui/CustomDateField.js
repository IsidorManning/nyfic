"use client";
import { useState } from 'react';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs'; // Or your chosen adapter
import dayjs from 'dayjs';

const CustomDateField = ({
  label,
  value,
  onChange,
  defaultDate = '',
  defaultYear = '',
  sx = {},
  ...props
}) => {

  // Safe initial date logic
  const fallbackDate =
    defaultDate && dayjs(defaultDate).isValid()
      ? dayjs(defaultDate)
      : defaultYear && dayjs(`${defaultYear}-01-01`).isValid()
        ? dayjs(`${defaultYear}-01-01`)
        : null;

  const [internal, setInternal] = useState(() => {
    if (value && dayjs(value).isValid()) return dayjs(value);
    return fallbackDate;
  });

  const handleChange = (newValue) => {
    setInternal(newValue);
    if (onChange) onChange(newValue); // newValue is a dayjs object
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        label={label}
        onChange={handleChange}
        value={value ? dayjs(value) : internal}
        InputLabelProps={{ shrink: true }}
        slotProps={{
          dialog: { disableScrollLock: true },
          leftArrowIcon: { sx: { color: '#CEABB1' } },
          rightArrowIcon: { sx: { color: '#CEABB1' } },
          previousIconButton: { sx: { color: '#CEABB1' } },
          nextIconButton: { sx: { color: '#CEABB1' } },
        }}
        {...props}
        sx={{
          border: '1px solid #CEABB1',
          borderRadius: '4px',
          bgcolor: 'black',
          '& .MuiSvgIcon-root': {
            color: '#CEABB1', // your custom icon color
          },

          '& .MuiOutlinedInput-root': {
            '& fieldset': { borderColor: '#CEABB1' },
            bgcolor: 'black',
          },
          '& .MuiInputLabel-root': {
            color: 'white',
            '&.Mui-focused': { color: 'transparent' },
            '&.MuiFormLabel-filled': { color: 'white' },
          },
          '& .MuiInputBase-input': { color: 'white' },
          '& .MuiInputLabel-shrink': { bgcolor: 'transparent' },
          ...sx,
        }}
        {...props}
      />
    </LocalizationProvider>

  );
};

export default CustomDateField;