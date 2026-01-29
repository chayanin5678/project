/**
 * Custom Checkbox Component
 * Wrapper สำหรับ Material UI Checkbox
 */

import React from 'react';
import { FormControlLabel, Checkbox as MuiCheckbox } from '@mui/material';

const Checkbox = ({ 
  label,
  checked,
  onChange,
  disabled = false,
  color = 'primary',
  size = 'medium',
  sx,
  ...props 
}) => {
  if (label) {
    return (
      <FormControlLabel
        control={
          <MuiCheckbox
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            color={color}
            size={size}
            {...props}
          />
        }
        label={label}
        sx={sx}
      />
    );
  }

  return (
    <MuiCheckbox
      checked={checked}
      onChange={onChange}
      disabled={disabled}
      color={color}
      size={size}
      sx={sx}
      {...props}
    />
  );
};

export default Checkbox;
