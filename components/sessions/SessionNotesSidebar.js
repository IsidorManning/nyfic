"use client";
import { useState, useEffect } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { CustomTextField, CustomButton } from '@/components/ui';

const SessionNotesSidebar = ({ isOpen, onClose, initialNotes = '', onSave }) => {
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  const handleSave = () => {
    if (onSave) onSave(notes);
    onClose();
  };

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="Session Notes">
      <div className="p-2 space-y-4">
        <CustomTextField
          label="Notes"
          multiline
          minRows={6}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <CustomButton
          onClick={handleSave}
          sx={{ marginTop: 2 }}
        >
          Save
        </CustomButton>
      </div>
    </SlideInSidebar>
  );
};

export default SessionNotesSidebar;