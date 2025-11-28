import { SxProps, Theme } from '@mui/material/styles';

export const mergeSx = (
  ...styles: Array<SxProps<Theme> | undefined>
): SxProps<Theme> => {
  return styles.filter(Boolean) as SxProps<Theme>;
};
