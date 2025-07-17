"use client";
import React, { useState } from 'react';
import { Card, CardMedia, CardContent, CardActions, Typography, Button, IconButton } from '@mui/material';
import { IconFileTypePdf, IconTrash } from '@tabler/icons-react';
import ConfirmDialog from '../ConfirmDialog';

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
        <Typography variant="body2" sx={{ color: 'white', opacity: 0.7 }}>
          {material.file_type.toUpperCase()} • {new Date(material.created_at).toLocaleDateString()}
        </Typography>
      </CardContent>
      <CardActions>
        <Button size="small" href={material.file_url} target="_blank" sx={{ color: '#CEABB1' }}>
          Download
        </Button>
        {onGenerate && (
          <Button size="small" onClick={() => onGenerate(material)} sx={{ color: '#CEABB1' }}>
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