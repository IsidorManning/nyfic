"use client";
import { FormControl, InputLabel, Select, MenuItem } from '@mui/material';

const CustomDropdown = ({ label, options = [], value, onChange, sx = {}, ...props }) => (
    <FormControl fullWidth sx={sx}>
        {label && (
            <InputLabel
                sx={{
                    color: 'white',
                    '&.Mui-focused': { color: '#CEABB1' },
                    '&.MuiFormLabel-filled': { color: 'white' },
                }}
            >
                {label}
            </InputLabel>
        )}
        <Select
            value={value}
            onChange={onChange}
            label={label}
            {...props}
            sx={{
                color: 'white',
                bgcolor: 'black',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#CEABB1' },
                '& .MuiSvgIcon-root': { color: 'white' },
            }}
            MenuProps={{
                PaperProps: {
                    sx: {
                        bgcolor: 'black',
                        color: 'white',
                        '& .MuiMenuItem-root': {
                            color: 'white',
                            '&:hover': { bgcolor: 'rgba(206, 171, 177, 0.1)' },
                            '&.Mui-selected': { bgcolor: 'rgba(206, 171, 177, 0.2)' },
                        },
                    },
                },
            }}
        >
            {options.map((opt) => (
                <MenuItem key={opt.value ?? opt} value={opt.value ?? opt}>
                    {opt.label ?? opt}
                </MenuItem>
            ))}
        </Select>
    </FormControl>
);

export default CustomDropdown;