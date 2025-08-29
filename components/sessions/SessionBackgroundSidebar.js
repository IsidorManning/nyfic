"use client";

import { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useAuth } from '@/lib/AuthContext';
import { useTimerContext } from '@/lib/TimerContext';
import {
  fetchBackgrounds,
  uploadBackgroundFile,
  insertBackground,
  deleteBackground,
} from '@/lib/utils/backgroundUtils';
import { Typography } from '@mui/material';
import { IconCheck, IconTrash } from '@tabler/icons-react';

const SessionBackgroundSidebar = ({ isOpen, onClose, onSelect }) => {
  const { user } = useAuth();
  const [backgrounds, setBackgrounds] = useState([]);
  const [uploadedFile, setUploadedFile] = useState(null);
  const { selectedBackground, timerFontColor, setTimerFontColor, timerBgColor, setTimerBgColor } = useTimerContext();

  useEffect(() => {
    const loadBackgrounds = async () => {
      if (!user) return;
      const { data } = await fetchBackgrounds(user.id);
      setBackgrounds(data || []);
    };
    loadBackgrounds();
  }, [user, isOpen]);

  const onDrop = async (accepted) => {
    if (!user || accepted.length === 0) return;
    const file = accepted[0];
    const { path, type, error } = await uploadBackgroundFile(user.id, file);
    if (!error) {
      await insertBackground({
        user_id: user.id,
        type,
        src: path,
        path,
      });
      const { data } = await fetchBackgrounds(user.id);
      setBackgrounds(data || []);
      setUploadedFile(file.name);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
      'video/*': ['.mp4', '.webm', '.ogg'],
    },
  });

  const handleDelete = async (e, bg) => {
    e.stopPropagation();
    await deleteBackground(bg.id, bg.path);
    setBackgrounds((prev) => prev.filter((b) => b.id !== bg.id));
    if (selectedBackground?.path === bg.path) {
      onSelect?.(null);
    }
  };

  const renderBackground = (bg) => {
    const fileName = bg.path?.split('/').pop();
    const created = bg.created_at
      ? new Date(bg.created_at).toLocaleDateString()
      : '';
    return (
      <div
        key={bg.id}
        className="relative cursor-pointer"
        onClick={() => {
          onSelect?.(bg);
          onClose();
        }}
      >
        {bg.type === 'video' ? (
          <video src={bg.src} className="w-full h-24 object-cover" muted loop />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg.src} alt="background" className="w-full h-24 object-cover" />
        )}
        <button
          type="button"
          onClick={(e) => handleDelete(e, bg)}
          className="absolute top-1 right-1 bg-black/50 rounded-full p-1 text-white hover:bg-black/80"
          aria-label="Delete background"
        >
          <IconTrash size={14} />
        </button>
        {selectedBackground?.path === bg.path && (
          <div className="absolute top-1 left-1 bg-black/50 rounded-full p-1">
            <IconCheck size={14} className="text-green-500" />
          </div>
        )}
        <div className="mt-1 text-white text-xs">
          <p className="truncate">{fileName}</p>
          {created && <p className="opacity-70">{created}</p>}
        </div>
      </div>
    );
  };

  const images = backgrounds.filter((b) => b.type === 'image');
  const videos = backgrounds.filter((b) => b.type === 'video');

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="Session Backgrounds">
      <div className="p-2 space-y-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-md p-6 text-center cursor-pointer ${isDragActive ? 'border-pink' : 'border-theme'}`}
        >
          <input {...getInputProps()} />
          {isDragActive ? <p>Drop the file here...</p> : <p>Upload image/video/GIF</p>}
        </div>
        {uploadedFile && (
          <div className="flex items-center gap-2 text-green-500">
            <IconCheck size={20} />
            <Typography sx={{ color: 'white' }}>{uploadedFile}</Typography>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4">
          <div>
            <Typography sx={{ color: 'white', fontWeight: 'bold' }}>Font Color</Typography>
            <input
              type="color"
              value={timerFontColor}
              onChange={(e) => setTimerFontColor(e.target.value)}
              className="w-full h-10 cursor-pointer"
            />
          </div>
          <div>
            <Typography sx={{ color: 'white', fontWeight: 'bold' }}>Timer Background</Typography>
            <input
              type="color"
              value={timerBgColor}
              onChange={(e) => setTimerBgColor(e.target.value)}
              className="w-full h-10 cursor-pointer"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onSelect?.(null);
            onClose();
          }}
          className="w-full border border-theme text-white rounded-md py-2 text-sm hover:bg-white/10"
        >
          Use default background
        </button>
        <div className="space-y-2">
          {images.length > 0 && (
            <>
              <Typography sx={{ color: 'white', fontWeight: 'bold' }}>Images & GIFs</Typography>
              <div className="grid grid-cols-2 gap-2">
                {images.map(renderBackground)}
              </div>
            </>
          )}
          {videos.length > 0 && (
            <>
              <Typography sx={{ color: 'white', fontWeight: 'bold', mt: 2 }}>Videos</Typography>
              <div className="grid grid-cols-2 gap-2">
                {videos.map(renderBackground)}
              </div>
            </>
          )}
          {images.length === 0 && videos.length === 0 && (
            <Typography sx={{ color: 'white', opacity: 0.7 }}>No backgrounds uploaded.</Typography>
          )}
        </div>
      </div>
    </SlideInSidebar>
  );
};

export default SessionBackgroundSidebar;