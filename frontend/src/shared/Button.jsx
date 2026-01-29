/**
 * Custom Button Component
 * Wrapper สำหรับ Material UI Button
 * ห้ามใช้ <Button> จาก MUI โดยตรงในหน้า Page
 */

import React from 'react';
import { Button as MuiButton } from '@mui/material';

const Button = ({ 
  children, 
  variant = 'contained', 
  color = 'primary',
  size = 'medium',
  fullWidth = false,
  disabled = false,
  onClick,
  type = 'button',
  startIcon,
  endIcon,
  sx,
  ...props 
}) => {
  return (
    <MuiButton
      variant={variant}
      color={color}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      onClick={onClick}
      type={type}
      startIcon={startIcon}
      endIcon={endIcon}
      sx={{
        borderRadius: '8px',
        textTransform: 'none',
        fontWeight: 500,
        ...sx
      }}
      {...props}
    >
      {children}
    </MuiButton>
  );
};

export default Button;
