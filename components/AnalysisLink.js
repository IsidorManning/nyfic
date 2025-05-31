import React from 'react';
import Link from 'next/link';
import CustomTooltip from './CustomTooltip';
import { IconChartBar } from '@tabler/icons-react';

const AnalysisLink = ({ 
  analysisType, 
  href, 
  className = '',
  iconSize = 24,
  tooltipText = 'View detailed analysis'
}) => {
  return (
    <CustomTooltip title={tooltipText}>
      <Link 
        href={href} 
        passHref 
        className={`flex items-center justify-center gap-2 text-white hover:text-[#CEABB1] transition-all duration-200 ease-in-out group ${className}`}
      >
        <IconChartBar 
          size={iconSize} 
          className="text-white group-hover:text-[#CEABB1] transition-all duration-200 ease-in-out" 
        />
        <span className="text-lg font-semibold">
          View Your {analysisType} Analysis
        </span>
      </Link>
    </CustomTooltip>
  );
};

export default AnalysisLink; 