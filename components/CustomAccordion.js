import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails, Typography } from '@mui/material';
import { IconChevronDown } from '@tabler/icons-react';

const CustomAccordion = ({
  id,
  title,
  subtitle,
  icon: Icon,
  expandedSection,
  setExpandedSection,
  children,
}) => (
  <Accordion
    expanded={expandedSection === id}
    onChange={(_, isExpanded) => {
      setExpandedSection(isExpanded ? id : '');
      if (isExpanded) {
        window.location.hash = id;
      }
    }}
    sx={{
      backgroundColor: 'transparent',
      '&:before': {
        display: 'none',
      },
      '& .MuiAccordionSummary-root': {
        backgroundColor: '#0a0a0a',
        borderRadius: '8px 8px 0 0',
        '&:hover': {
          backgroundColor: '#151515',
        },
      },
      '& .MuiAccordionDetails-root': {
        backgroundColor: '#0a0a0a',
        borderRadius: '0 0 8px 8px',
      },
    }}
  >
    <AccordionSummary expandIcon={<IconChevronDown className="text-white" />} id={id}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          {Icon && <Icon className="text-white w-6 h-6" />}
          <Typography className="text-white text-xl font-semibold">{title}</Typography>
        </div>
        {subtitle && (
          <Typography className="text-gray-400 text-sm ml-9">{subtitle}</Typography>
        )}
      </div>
    </AccordionSummary>
    <AccordionDetails>{children}</AccordionDetails>
  </Accordion>
);

export default CustomAccordion;

