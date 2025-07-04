import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconArrowUp, IconArrowDown } from '@tabler/icons-react';

const Popup = ({
    isVisible,
    onClose,
    duration = 0,
    position = 'top',
    offset = 8,
    className = '',
    arrow = 'none', // 'up', 'down', or 'none'
    children,
}) => {
    useEffect(() => {
        if (isVisible && duration) {
            const timer = setTimeout(() => {
                onClose && onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [isVisible, duration, onClose]);

    const style = {};
    if (position === 'top') style.marginBottom = offset;
    if (position === 'bottom') style.marginTop = offset;
    if (position === 'left') style.marginRight = offset;
    if (position === 'right') style.marginLeft = offset;

    const posClass = {
        top: 'bottom-full left-1/2 -translate-x-1/2',
        bottom: 'top-full left-1/2 -translate-x-1/2',
        left: 'right-full top-1/2 -translate-y-1/2',
        right: 'left-full top-1/2 -translate-y-1/2',
    }[position];

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className={`absolute z-50 ${posClass} ${className}`}
                    style={style}
                >
                    <div className="relative bg-black text-white px-2 py-[2px] rounded-lg border border-theme text-sm text-center">
                        {arrow === 'up' && (
                            <IconArrowUp className='w-full text-center mb-2' />
                        )}

                        {children}

                        {arrow === 'down' && (
                            <IconArrowDown className='w-full text-center mt-2' />
                        )}
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default Popup;