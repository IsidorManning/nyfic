"use client";
import { useState, useEffect } from 'react';
import { CustomTextField, CustomButton } from '@/components/ui';
import SessionPanelContainer from '@/components/sessions/SessionPanelContainer';

const SessionNotesSidebar = ({
  isOpen,
  onClose,
  initialNotes = '',
  onSave,
  variant = 'sidebar',
}) => {
  const [notes, setNotes] = useState(initialNotes);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  const handleSave = () => {
    if (onSave) onSave(notes);
    onClose();
  };

  return (
    <SessionPanelContainer
      isOpen={isOpen}
      onClose={onClose}
      title="Session Notes"
      variant={variant}
      width="w-full md:w-[380px]"
    >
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
    </SessionPanelContainer>
  );
};

export default SessionNotesSidebar;
