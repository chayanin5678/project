/**
 * Custom TextField Component
 * Wrapper สำหรับ Material UI TextField
 * ห้ามใช้ <TextField> จาก MUI โดยตรงในหน้า Page
 */

import React from 'react';
import { TextField as MuiTextField } from '@mui/material';

const TextField = ({ 
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  fullWidth = true,
  multiline = false,
  rows = 1,
  error = false,
  helperText,
  variant = 'outlined',
  size = 'medium',
  InputProps,
  sx,
  ...props 
}) => {
  return (
    <MuiTextField
      label={label}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      type={type}
      required={required}
      disabled={disabled}
      fullWidth={fullWidth}
      multiline={multiline}
      rows={rows}
      error={error}
      helperText={helperText}
      variant={variant}
      size={size}
      InputProps={InputProps}
      sx={{
        '& .MuiOutlinedInput-root': {
          borderRadius: '8px',
        },
        ...sx
      }}
      {...props}
    />
  );
};

export default TextField;
