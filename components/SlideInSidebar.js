"use client";

import { useEffect, useRef } from 'react';
import { IconX } from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button, Typography } from '@mui/material';

const SlideInSidebar = ({
  isOpen,
  onClose,
  title,
  children,
  width = "w-full md:w-[480px]",
  position = "right"
}) => {
  const sidebarRef = useRef(null);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when sidebar is open and compensate for scrollbar width
  useEffect(() => {
    const bodyStyle = document.body.style;
    if (isOpen) {
      const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
      bodyStyle.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        bodyStyle.paddingRight = `${scrollbarWidth}px`;
      }
    } else {
      bodyStyle.overflow = '';
      bodyStyle.paddingRight = '';
    }
    return () => {
      bodyStyle.overflow = '';
      bodyStyle.paddingRight = '';
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-[100]"
            onClick={onClose}
          />

          {/* Sidebar */}
          <motion.div
            ref={sidebarRef}
            initial={{ x: position === "right" ? "100%" : "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: position === "right" ? "100%" : "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className={`fixed top-0 ${position}-0 h-full ${width} bg-black border-l border-theme p-4 md:p-6 overflow-y-auto z-[105]`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-4 md:mb-6">
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold', fontSize: { xs: '1.25rem', md: '1.5rem' } }}>{title}</Typography>
              <Button
                onClick={onClose}
                sx={{
                  color: 'white',
                  '&:hover': { color: '#CEABB1' },
                  minWidth: 'auto',
                  p: 0.5
                }}
              >
                <IconX size={24} />
              </Button>
            </div>

            {/* Content */}
            <div className="h-[calc(100%-80px)] overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default SlideInSidebar; 