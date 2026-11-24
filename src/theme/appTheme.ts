import { createTheme } from "@mui/material";

export const appTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: "#115E59",
      dark: "#0B4642",
      light: "#D5EFEC",
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: "#F09537",
      dark: "#C96D13",
      contrastText: "#FFFFFF",
    },
    success: {
      main: "#2F855A",
      contrastText: "#FFFFFF",
    },
    warning: {
      main: "#B7791F",
      contrastText: "#FFFFFF",
    },
    background: {
      default: "#F6F8FA",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#14213D",
      secondary: "#526173",
    },
  },
  typography: {
    fontFamily: 'var(--font-body), Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: {
      fontSize: "clamp(2.35rem, 5vw, 4.8rem)",
      lineHeight: 1,
      fontWeight: 800,
      letterSpacing: 0,
    },
    h2: {
      fontWeight: 760,
      letterSpacing: 0,
    },
    h3: {
      fontWeight: 740,
      letterSpacing: 0,
    },
    h5: {
      fontWeight: 720,
      letterSpacing: 0,
    },
    h6: {
      fontWeight: 700,
      letterSpacing: 0,
    },
    button: {
      textTransform: "none",
      fontWeight: 700,
      letterSpacing: 0,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 44,
          boxShadow: "none",
        },
        contained: {
          color: "#FFFFFF",
          "&:hover": {
            color: "#FFFFFF",
          },
          "&.Mui-disabled": {
            color: "rgba(255, 255, 255, 0.72)",
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: "1px solid rgba(20, 33, 61, 0.08)",
          boxShadow: "0 18px 45px rgba(20, 33, 61, 0.08)",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 650,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: "none",
        },
      },
    },
  },
});
