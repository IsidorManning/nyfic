'use client';

import createCache from '@emotion/cache';
import { useServerInsertedHTML } from 'next/navigation';
import { CacheProvider } from '@emotion/react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { createTheme } from '@mui/material/styles';
import { useState } from 'react';

// Create a theme instance
const theme = createTheme({
  palette: {
    primary: {
      main: '#0a0a0a', // Your indigo color
      pink: "#CEABB1",
    },
    background: {
      default: '#0a0a0a', // Your dark background
      paper: '#0a0a0a', // Match login and signup backgrounds
      pink: "#CEABB1",
    },
    text: {
      primary: '#fff3f3', // Your light text color
      secondary: '#94a3b8', // Your secondary text color
      pink: "#CEABB1",
      black: "#0a0a0a",
    },
  },
  components: {
    MuiPickersCalendarHeader: {
      styleOverrides: {
        switchViewButton: {
          color: '#CEABB1', // color for the switch view icon (month/year)
        },
        iconButton: {
          color: '#CEABB1', // left/right arrows
        },
      },
    },
  },
});

export default function ThemeRegistry({ children }) {
  const [{ cache, flush }] = useState(() => {
    const cache = createCache({
      key: 'mui',
    });
    cache.compat = true;
    const prevInsert = cache.insert;
    let inserted = [];
    cache.insert = (...args) => {
      const serialized = args[1];
      if (cache.inserted[serialized.name] === undefined) {
        inserted.push(serialized.name);
      }
      return prevInsert(...args);
    };
    const flush = () => {
      const prevInserted = inserted;
      inserted = [];
      return prevInserted;
    };
    return { cache, flush };
  });

  useServerInsertedHTML(() => {
    const names = flush();
    if (names.length === 0) {
      return null;
    }
    let styles = '';
    for (const name of names) {
      styles += cache.inserted[name];
    }
    return (
      <style
        key={cache.key}
        data-emotion={`${cache.key} ${names.join(' ')}`}
        dangerouslySetInnerHTML={{
          __html: styles,
        }}
      />
    );
  });

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
} 