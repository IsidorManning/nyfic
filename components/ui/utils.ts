import { SxProps, Theme } from '@mui/material/styles';

export const mergeSx = (...styles: Array<SxProps<Theme> | undefined>): SxProps<Theme>[] => {
  const merged: SxProps<Theme>[] = [];
  styles.forEach((style) => {
    if (!style) return;
    if (Array.isArray(style)) {
      merged.push(...style);
    } else {
      merged.push(style);
    }
  });
  return merged;
};
