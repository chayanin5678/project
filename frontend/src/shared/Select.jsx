/**
 * Custom Select Component
 * Wrapper สำหรับ Material UI Select
 */

import React from 'react';
import { FormControl, InputLabel, Select as MuiSelect, MenuItem, FormHelperText } from '@mui/material';

const Select = ({ 
  label,
  value,
  onChange,
  options = [],
  required = false,
  disabled = false,
  fullWidth = true,
  error = false,
  helperText,
  size = 'medium',
  sx,
  ...props 
}) => {
  return (
    <FormControl fullWidth={fullWidth} required={required} error={error} size={size} sx={sx}>
      {label && <InputLabel>{label}</InputLabel>}
      <MuiSelect
        value={value}
        onChange={onChange}
        label={label}
        disabled={disabled}
        sx={{
          borderRadius: '8px',
        }}
        {...props}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </MuiSelect>
      {helperText && <FormHelperText>{helperText}</FormHelperText>}
    </FormControl>
  );
};

export default Select;
