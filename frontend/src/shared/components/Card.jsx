/**
 * Custom Card Component
 * Wrapper สำหรับ Material UI Card
 */

import React from 'react';
import { Card as MuiCard, CardContent, CardActions } from '@mui/material';

const Card = ({ 
  children,
  actions,
  elevation = 2,
  sx,
  ...props 
}) => {
  return (
    <MuiCard 
      elevation={elevation}
      sx={{
        borderRadius: '12px',
        ...sx
      }}
      {...props}
    >
      <CardContent>
        {children}
      </CardContent>
      {actions && <CardActions>{actions}</CardActions>}
    </MuiCard>
  );
};

export default Card;
