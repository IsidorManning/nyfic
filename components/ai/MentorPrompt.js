"use client";
import SparkIcon from '@mui/icons-material/AutoAwesome';

const MentorPrompt = ({ text, onClick }) => (
  <div
    onClick={onClick}
    className="flex items-center justify-center w-full mb-4 cursor-pointer rounded-md bg-pink/20 py-2 px-4 text-white hover:bg-pink/30"
  >
    <SparkIcon fontSize="small" className="mr-2" />
    <span>{text}</span>
  </div>
);

export default MentorPrompt;