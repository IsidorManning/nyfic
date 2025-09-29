import React from 'react';
import { Accordion, AccordionSummary, AccordionDetails, Typography } from '@mui/material';
import { IconChevronDown } from '@tabler/icons-react';

/**
 * @typedef {Object} CustomAccordionProps
 * @property {string} id
 * @property {string} title
 * @property {string=} subtitle
 * @property {import('react').ComponentType<any>=} icon
 * @property {string} expandedSection
 * @property {(v: string) => void} setExpandedSection
 * @property {import('react').ReactNode} children
 */

/**
 * @param {CustomAccordionProps} props
 */
const CustomAccordion = ({
  id,
  title,
  subtitle = undefined,
  icon: Icon = undefined,
  expandedSection,
  setExpandedSection,
  children,
}) => (
  <Accordion
    expanded={expandedSection === id}
    onChange={(_, isExpanded) => {
      setExpandedSection(isExpanded ? id : '');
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

