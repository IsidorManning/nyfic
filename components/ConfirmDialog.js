"use client";
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CustomButton from '@/components/ui/CustomButton';

const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm',
  message = 'Are you sure?',
  confirmText = 'Delete',
  cancelText = 'Cancel'
}) => (
  <AnimatePresence>
    {isOpen && (
      <>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 z-50"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="fixed left-1/2 bg-black top-1/2 -translate-x-1/2 -translate-y-1/2 bg-mbg-2 p-6 rounded-lg shadow-xl z-50 w-full max-w-md"
        >
          <h3 className="text-xl font-semibold text-white mb-4">{title}</h3>
          <p className="text-acc-2 mb-6">{message}</p>
          <div className="flex justify-end gap-4">
            <CustomButton
              onClick={onClose}
              className="hover:cursor-pointer px-4 py-2 text-acc-2 hover:text-white transition-colors"
            >
              {cancelText}
            </CustomButton>
            <CustomButton
              onClick={onConfirm}
              sx={{
                color: "red",
                borderColor: "red",
                '&:hover': {
                  bgcolor: 'rgba(255, 0, 0, 0.1)',
                  borderColor: 'red',
                },
              }}
            >
              {confirmText}
            </CustomButton>
          </div>
        </motion.div>
      </>
    )}
  </AnimatePresence>
);

export default ConfirmDialog;