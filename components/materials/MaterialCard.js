"use client";
import React, { useState } from 'react';
import { Card, CardMedia, CardContent, CardActions, Typography, Button, IconButton, Icon } from '@mui/material';
import { IconFileTypePdf, IconTrash } from '@tabler/icons-react';
import ConfirmDialog from '../ConfirmDialog';
import { IconSparkles, IconDownload } from '@tabler/icons-react';
import { formatDate } from '@/lib/utils/time';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const MaterialCard = ({ material, onDelete, onGenerate }) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const isImage = material.file_type === 'image';

  const handleDeleteMaterial = async () => {
    setShowDeleteDialog(true);
  }

  const handleDeleteConfirm = async () => {
    console.log(material.file_url)
    if (onDelete) {
      await onDelete(material.id, material.file_url);
    }
    setShowDeleteDialog(false);
  };

  const handleDownload = async () => {
    try {
      const match = /\/materials\/(.+)$/.exec(new URL(material.file_url).pathname);
      const path = match ? match[1] : null;
      if (path) {
        const { data } = await supabase.storage
          .from('materials')
          .createSignedUrl(path, 60);
        const url = data?.signedUrl || material.file_url;
        window.open(url, '_blank');
      } else {
        window.open(material.file_url, '_blank');
      }
    } catch (e) {
      window.open(material.file_url, '_blank');
    }
  };

  return (
    <Card sx={{ bgcolor: 'black', border: '1px solid #2a2a2a' }}>
      {isImage ? (
        <CardMedia component="img" height="140" image={material.file_url} alt={material.title} />
      ) : (
        <div className="flex items-center justify-center h-[140px] bg-black border-b border-theme">
          <IconFileTypePdf size={48} className="text-white" />
        </div>
      )}
      <CardContent>
        <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 'bold' }}>
          {material.title}
        </Typography>
        <Typography variant="body2" sx={{ color: 'grey' }}>
          {material.file_type.toUpperCase()} • {formatDate(new Date(material.created_at))}
          <Button size="small" onClick={handleDownload} sx={{ color: '#CEABB1', width: 'fit-content', marginLeft: '8px' }}>
            <IconDownload size={18} />
          </Button>
        </Typography>

      </CardContent>
      <CardActions>
        {onGenerate && (
          <Button size="small" onClick={() => onGenerate(material)} sx={{ color: '#CEABB1' }}>
            <IconSparkles size={18} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
            Generate Flashcards

          </Button>
        )}
        {onDelete && (
          <IconButton onClick={handleDeleteMaterial} sx={{ color: 'red', marginLeft: 'auto' }}>
            <IconTrash size={18} />
          </IconButton>
        )}
      </CardActions>
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        message={'Are you sure?'}
        confirmText='Delete Material'
        cancelText='Cancel'
      />
    </Card>
  );
};

export default MaterialCard;