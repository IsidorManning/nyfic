"use client"
import Slider from '@mui/material/Slider';
import { CustomSlider } from '@/components/ui';

const KnowledgeAspect = ({ label, value, onChange }) => {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-white/80">{label}</span>
        <span className="text-white">{value}/10</span>
      </div>
      <CustomSlider
        value={value}
        min={1}
        max={10}
        step={1}
        onChange={(_, newValue) => onChange(newValue)}
      />
    </div>
  );
};

export default KnowledgeAspect; 