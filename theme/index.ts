import {
  createTheme,
  type PaletteMode,
  type PaletteOptions,
  type Components,
  type Theme,
  type TypographyVariantsOptions
} from "@mui/material/styles";
import "@mui/x-date-pickers/themeAugmentation";

const baseColors = {
  pink: '#CEABB1',
  black: '#0a0a0a',
  white: '#F8F8F8',
  grey1: '#E5E5E5',
  grey2: '#CCCCCC',
  grey3: '#999999',
  grey4: '#666666',
};

const buildPalette = (mode: PaletteMode): PaletteOptions => {
  if (mode === "dark") {
    return {
      mode,
      primary: {
        main: baseColors.pink,
        contrastText: baseColors.black,
      },
      secondary: {
        main: baseColors.grey2,
      },
      background: {
        default: baseColors.black,
        paper: "#151515",
      },
      text: {
        primary: "#fff3f3",
        secondary: baseColors.grey3,
      },
      divider: "rgba(255,255,255,0.18)",
    };
  }

  return {
    mode,
    primary: {
      main: baseColors.pink,
      contrastText: baseColors.white,
    },
    secondary: {
      main: baseColors.grey4,
    },
    background: {
      default: baseColors.white,
      paper: baseColors.grey1,
    },
    text: {
      primary: baseColors.black,
      secondary: baseColors.grey4,
    },
    divider: "rgba(0,0,0,0.12)",
  };
};

const typography: TypographyVariantsOptions = {
  fontFamily: '"Space Grotesk", "Inter", "Roboto", sans-serif',
  h1: {
    fontSize: 'clamp(2.5rem, 3vw, 3.5rem)',
    fontWeight: 600,
    lineHeight: 1.1,
  },
  h2: {
    fontSize: 'clamp(2rem, 2.5vw, 3rem)',
    fontWeight: 600,
    lineHeight: 1.15,
  },
  h3: {
    fontSize: 'clamp(1.75rem, 2vw, 2.5rem)',
    fontWeight: 600,
    lineHeight: 1.2,
  },
  h4: {
    fontSize: 'clamp(1.5rem, 1.5vw, 2rem)',
    fontWeight: 600,
    lineHeight: 1.25,
  },
  h5: {
    fontSize: 'clamp(1.25rem, 1.25vw, 1.75rem)',
    fontWeight: 500,
    lineHeight: 1.35,
  },
  h6: {
    fontSize: 'clamp(1.125rem, 1vw, 1.5rem)',
    fontWeight: 500,
    lineHeight: 1.4,
  },
  body1: {
    fontSize: '1rem',
    lineHeight: 1.6,
  },
  body2: {
    fontSize: '0.95rem',
    lineHeight: 1.55,
  },
  subtitle1: {
    fontSize: '0.9rem',
    lineHeight: 1.4,
    letterSpacing: '0.2rem',
    textTransform: 'uppercase',
  },
  button: {
    textTransform: 'none',
    fontWeight: 600,
    letterSpacing: '0.04em',
  },
};
const components: Components<Omit<Theme, "components">> = {
  // we'll fix the pickers bit below
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 999,
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: {
        borderRadius: 20,
        backgroundImage: "none",
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        borderRadius: 24,
        backgroundImage: "none",
      },
    },
  },
  MuiBackdrop: {
    styleOverrides: {
      root: {
        backdropFilter: "brightness(0.9)",
      },
    },
  },
  MuiPickersCalendarHeader: {
    styleOverrides: {
      root: {
        "& .MuiIconButton-root": {
          color: baseColors.pink,
        },
        "& .MuiPickersCalendarHeader-switchViewButton": {
          color: baseColors.pink,
        },
      },
    },
  },
};

type BaseThemeOptions = {
  palette: PaletteOptions;
  typography: TypographyVariantsOptions;
  shape: { borderRadius: number };
  components: Components<Omit<Theme, "components">>;
};

const baseThemeOptions = (mode: PaletteMode): BaseThemeOptions => ({
  palette: buildPalette(mode),
  typography,
  shape: { borderRadius: 10 },
  components,
});

export const darkTheme = createTheme(baseThemeOptions('dark'));
export const lightTheme = createTheme(baseThemeOptions('light'));
