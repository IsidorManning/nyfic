"use client";
import { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  TextField,
  Typography,
  Alert
} from '@mui/material';
import UpgradeNotice from '../UpgradeNotice';
import { IconCheck } from '@tabler/icons-react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { uploadMaterialFile, insertMaterial } from '@/lib/utils/materialUtils';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import {
  canUploadFile,
  getUserStorageUsage,
} from '@/lib/utils/quota/storageQuota';
import { PLAN_TOTAL_LIMITS } from '@/lib/utils/constants';
import { useTopics } from '@/lib/hooks/useTopics';
import { useAuth } from '@/lib/AuthContext';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { CustomButton, CustomDropdown } from '../ui';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const MaterialUploadSidebar = ({ isOpen, onClose, onUploaded }) => {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [usage, setUsage] = useState(0);
  const [totalLimit, setTotalLimit] = useState(0);

  useEffect(() => {
    const fetchUsage = async () => {
      if (!user) return;
      const plan = await getUserPlan(user.id);
      setTotalLimit(PLAN_TOTAL_LIMITS[plan] || PLAN_TOTAL_LIMITS.free);
      const size = await getUserStorageUsage(user.id);
      setUsage(size);
    };
    fetchUsage();
  }, [user, isOpen]);

  const onDrop = async (acceptedFiles) => {
    if (!user || acceptedFiles.length === 0) return;
    setUploading(true);
    const file = acceptedFiles[0];
    const isPdf = file.type === 'application/pdf';
    if (!isPdf) {
      setError('Only PDF files are allowed');
      setUploading(false);
      return;
    }
    const allowed = await canUploadFile(user.id, file.size);
    if (!allowed) {
      setError(
        <UpgradeNotice
          message="Upload limit reached: File too large or total quota (5MB for free users and 500MB for pro) exceeded. Please increase your quota."
        />
      );
      setUploading(false);
      return;
    }
    const { fileUrl, path, error: uploadError } = await uploadMaterialFile(user.id, file);
    if (uploadError) {
      setError('Upload failed');
      setUploading(false);
      return;
    }
    setUploadedFile({
      url: fileUrl,
      path,
      type: isPdf ? 'pdf' : 'image',
      name: file.name,
      size: file.size
    });
    if (!title) setTitle(file.name);
    setUploading(false);
  };

  const handleCreateMaterial = async () => {
    if (!uploadedFile) return;
    setUploading(true);
    const { data } = await insertMaterial({
      user_id: user.id,
      topic_id: selectedTopic || null,
      title: title || uploadedFile.name,
      description,
      file_type: uploadedFile.type,
      file_url: uploadedFile.url,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
    setUploading(false);
    if (data) {
      const { data: sessionData } = await supabase.auth.getSession();
      // New material successfully saved. Generate/update the embedding so the
      // user can later search this material using semantic queries.
      await requestEmbeddingUpdate(
        'materials',
        data,
        'upsert',
        sessionData?.session?.access_token
      );
      onUploaded(data);
      setUsage((u) => u + (uploadedFile.size || 0));
      setUploadedFile(null);
      setTitle('');
      setDescription('');
      setSelectedTopic('');
      onClose();
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false });
  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="Upload Material">
      <div className="space-y-4 p-2">
        <Alert severity="info" sx={{ bgcolor: 'black', color: 'white', borderColor: '#CEABB1' }}>
          Early access: uploads limited to a few files. Only PDFs and images are supported.
        </Alert>
        <CustomDropdown
          label="Topic"
          value={selectedTopic}
          onChange={(e) => setSelectedTopic(e.target.value)}
          options={topics.map((topic) => ({
            value: topic.topic_id,
            label: topic.name,
          }))}
          sx={{
            marginBottom: 2
          }}
        />
        <TextField
          label="Title"
          value={title.split('.')[0]} // Remove file extension if present
          onChange={(e) => setTitle(e.target.value)}
          fullWidth
          sx={{
            marginBottom: 2,
            '& .MuiOutlinedInput-root': {
              '& fieldset': { borderColor: '#CEABB1' },
              '&:hover fieldset': { borderColor: '#CEABB1' },
              '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
              bgcolor: 'black',
            },
            '& .MuiInputLabel-root': {
              color: 'white',
              '&.Mui-focused': { color: '#CEABB1' },
              '&.MuiFormLabel-filled': { color: 'white' },
            },
            '& .MuiInputBase-input': { color: 'white' },
          }}
        />
        <TextField
          label="Description"
          multiline
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          fullWidth
          sx={{
            marginBottom: 2,
            '& .MuiOutlinedInput-root': {
              '& fieldset': { borderColor: '#CEABB1' },
              '&:hover fieldset': { borderColor: '#CEABB1' },
              '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
              bgcolor: 'black',
            },
            '& .MuiInputLabel-root': {
              color: 'white',
              '&.Mui-focused': { color: '#CEABB1' },
              '&.MuiFormLabel-filled': { color: 'white' },
            },
            '& .MuiInputBase-input': { color: 'white' },
          }}
        />
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-md p-6 text-center cursor-pointer ${isDragActive ? 'border-pink' : 'border-theme'}`}
        >
          <input {...getInputProps()} />
          {isDragActive ? <p>Drop the file here...</p> : <p>Drag & drop a file here, or click to select</p>}
        </div>
        <Typography sx={{ color: 'white', fontSize: 12 }}>
          {(usage / (1024 * 1024)).toFixed(2)} MB of {(totalLimit / (1024 * 1024)).toFixed(2)} MB used
        </Typography>
        {uploadedFile && (
          <div className="flex items-center gap-2 text-green-500">
            <IconCheck size={20} />
            <Typography sx={{ color: 'white' }}>{uploadedFile.name}</Typography>
          </div>
        )}
        {error && <Typography color="error">{error}</Typography>}
        <CustomButton
          onClick={handleCreateMaterial}
          disabled={uploading || !uploadedFile}
          sx={{ borderColor: "transparent", bgcolor: '#CEABB1', color: 'white', '&:hover': { bgcolor: '#b88d93' } }}>
          Create Material
        </CustomButton>
      </div>
    </SlideInSidebar>
  );
};

export default MaterialUploadSidebar;