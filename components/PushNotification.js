"use client";
import SparkIcon from '@mui/icons-material/AutoAwesome';

const PushNotification = ({ text, onClick }) => (
  <div
    onClick={onClick}
    className="flex items-center justify-between w-full mb-4 cursor-pointer rounded-md border border-pink bg-black-2 p-4 text-white hover:bg-black-3"
  >
    <div className="flex items-center">
      <SparkIcon fontSize="small" className="mr-2 text-pink" />
      <span>{text}</span>
    </div>
    <span className="text-pink text-sm">Open</span>
  </div>
);

export default PushNotification;