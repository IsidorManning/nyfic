"use client";
import { useState } from 'react';
import { TextField } from '@mui/material';

const CustomDateField = ({
    label,
    value,
    onChange,
    defaultDate = '',
    defaultYear = '',
    sx = {},
    ...props
}) => {
    const initial = value ? defaultDate || (defaultYear ? `${defaultYear}-01-01` : '') : ''
    const [internal, setInternal] = useState(initial);

    const handleChange = (e) => {
        setInternal(e.target.value);
        if (onChange) onChange(e);
    };

    return (
        <TextField
            type="date"
            label={label}
            value={value ?? internal}
            onChange={handleChange}
            InputLabelProps={{ shrink: true }}
            {...props}
            sx={{
                '& .MuiOutlinedInput-root': {
                    '& fieldset': { borderColor: '#CEABB1' },
                    '&:hover fieldset': { borderColor: '#CEABB1' },
                    '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
                    bgcolor: 'black',
                },
                '& .MuiInputLabel-root': {
                    color: 'white',
                    '&.Mui-focused': { color: '#CEABB1' },
                    '&.MuiFormLabel-filled': { color: 'white' },
                },
                '& .MuiInputBase-input': { color: 'white' },
                '& .MuiInputLabel-shrink': { bgcolor: 'transparent' },
                ...sx,
            }}
        />
    );
};

export default CustomDateField;