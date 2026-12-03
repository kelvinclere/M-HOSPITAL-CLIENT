import { alpha, createTheme } from "@mui/material";

/**
 * Design tokens.
 * A calm, clinical palette derived from the brand logo (navy + teal).
 * Surfaces are light, borders are hairline, and colour is reserved for meaning.
 */
export const tokens = {
  brand: "#0B7A74",
  brandDark: "#08625D",
  brandSoft: "#E8F4F3",
  navy: "#0E1B3D",
  text: "#101828",
  textSecondary: "#526079",
  textMuted: "#7A859C",
  bg: "#F6F8FA",
  surface: "#FFFFFF",
  surfaceMuted: "#F9FAFB",
  border: "#E4E8EE",
  borderStrong: "#D0D6DF",
  radius: 10,
  radiusLg: 12,
  shadowSm: "0 1px 2px rgba(16, 24, 40, 0.04)",
  shadowLg: "0 12px 32px -8px rgba(16, 24, 40, 0.14), 0 4px 8px -4px rgba(16, 24, 40, 0.06)",
} as const;

export const fontStack = 'var(--font-body), Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const appTheme = createTheme({
  palette: {
    mode: "light",
    primary: {
      main: tokens.brand,
      dark: tokens.brandDark,
      light: tokens.brandSoft,
      contrastText: "#FFFFFF",
    },
    secondary: {
      main: tokens.navy,
      dark: "#08122B",
      light: "#E9ECF5",
      contrastText: "#FFFFFF",
    },
    success: { main: "#067647", light: "#ECFDF3", contrastText: "#FFFFFF" },
    warning: { main: "#B54708", light: "#FFFAEB", contrastText: "#FFFFFF" },
    error: { main: "#B42318", light: "#FEF3F2", contrastText: "#FFFFFF" },
    info: { main: "#175CD3", light: "#EFF8FF", contrastText: "#FFFFFF" },
    background: {
      default: tokens.bg,
      paper: tokens.surface,
    },
    text: {
      primary: tokens.text,
      secondary: tokens.textSecondary,
      disabled: "#98A2B3",
    },
    divider: tokens.border,
  },
  typography: {
    fontFamily: fontStack,
    fontSize: 14,
    h1: { fontSize: "2.5rem", lineHeight: 1.15, fontWeight: 600, letterSpacing: "-0.025em" },
    h2: { fontSize: "1.875rem", lineHeight: 1.2, fontWeight: 600, letterSpacing: "-0.02em" },
    h3: { fontSize: "1.5rem", lineHeight: 1.25, fontWeight: 600, letterSpacing: "-0.015em" },
    h4: { fontSize: "1.25rem", lineHeight: 1.3, fontWeight: 600, letterSpacing: "-0.01em" },
    h5: { fontSize: "1.0625rem", lineHeight: 1.4, fontWeight: 600, letterSpacing: "-0.005em" },
    h6: { fontSize: "0.9375rem", lineHeight: 1.45, fontWeight: 600 },
    subtitle1: { fontSize: "0.9375rem", fontWeight: 500 },
    subtitle2: { fontSize: "0.875rem", fontWeight: 600 },
    body1: { fontSize: "0.9375rem", lineHeight: 1.6 },
    body2: { fontSize: "0.875rem", lineHeight: 1.55 },
    caption: { fontSize: "0.75rem", lineHeight: 1.5 },
    overline: { fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.08em", lineHeight: 1.6 },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
          fontFeatureSettings: '"cv11", "ss01"',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 40,
          paddingInline: 16,
          borderRadius: 8,
          boxShadow: "none",
          transition: "background-color 120ms ease, border-color 120ms ease, color 120ms ease",
          "&:hover": { boxShadow: "none" },
        },
        sizeSmall: { minHeight: 32, paddingInline: 12, fontSize: "0.8125rem" },
        sizeLarge: { minHeight: 46, paddingInline: 22, fontSize: "0.9375rem" },
        contained: {
          "&.Mui-disabled": { backgroundColor: "#EAECF0", color: "#98A2B3" },
        },
        outlined: {
          backgroundColor: tokens.surface,
        },
      },
      variants: [
        {
          props: { variant: "outlined", color: "primary" },
          style: {
            color: "#344054",
            borderColor: tokens.borderStrong,
            "&:hover": { backgroundColor: tokens.surfaceMuted, borderColor: tokens.borderStrong },
          },
        },
        {
          props: { variant: "outlined", color: "inherit" },
          style: {
            color: "#344054",
            borderColor: tokens.borderStrong,
            "&:hover": { backgroundColor: tokens.surfaceMuted },
          },
        },
        {
          props: { variant: "text", color: "inherit" },
          style: { color: tokens.textSecondary, "&:hover": { backgroundColor: tokens.surfaceMuted, color: tokens.text } },
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: {
        root: { borderRadius: 8, color: tokens.textSecondary },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { backgroundImage: "none" },
        rounded: { borderRadius: tokens.radiusLg },
        outlined: { borderColor: tokens.border },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: { borderRadius: tokens.radiusLg, borderColor: tokens.border, boxShadow: tokens.shadowSm },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: "inherit" },
      styleOverrides: {
        root: { backgroundColor: tokens.surface, borderBottom: `1px solid ${tokens.border}` },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 14, boxShadow: tokens.shadowLg },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: { fontSize: "1.0625rem", fontWeight: 600, padding: "20px 24px 4px" },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: { backgroundColor: "rgba(16, 24, 40, 0.4)" },
        invisible: { backgroundColor: "transparent" },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: { border: `1px solid ${tokens.border}`, boxShadow: tokens.shadowLg, borderRadius: 10 },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: { border: `1px solid ${tokens.border}`, boxShadow: tokens.shadowLg, borderRadius: 10 },
        list: { padding: 4 },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: { borderRadius: 6, fontSize: "0.875rem", minHeight: 36 },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 6, fontWeight: 500, fontSize: "0.8125rem" },
        sizeSmall: { height: 24, fontSize: "0.75rem" },
        outlined: { borderColor: tokens.border, backgroundColor: tokens.surface },
        icon: { fontSize: 16, marginLeft: 6 },
      },
      variants: [
        {
          props: { variant: "filled", color: "default" },
          style: { backgroundColor: "#F2F4F7", color: "#344054" },
        },
      ],
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: tokens.surface,
          transition: "box-shadow 120ms ease",
          "& .MuiOutlinedInput-notchedOutline": { borderColor: tokens.borderStrong },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#98A2B3" },
          "&.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(tokens.brand, 0.14)}` },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: tokens.brand, borderWidth: 1 },
          "&.Mui-error.Mui-focused": { boxShadow: "0 0 0 3px rgba(180, 35, 24, 0.12)" },
        },
        input: {
          "&::placeholder": { color: "#98A2B3", opacity: 1 },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { fontSize: "0.875rem", color: tokens.textSecondary },
      },
    },
    MuiFormHelperText: {
      styleOverrides: {
        root: { marginLeft: 2, marginTop: 6 },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 42 },
        indicator: { height: 2, borderRadius: 2 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 42,
          minWidth: 0,
          paddingInline: 4,
          marginRight: 20,
          fontWeight: 500,
          fontSize: "0.875rem",
          color: tokens.textSecondary,
          "&.Mui-selected": { fontWeight: 600 },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 10, alignItems: "flex-start", fontSize: "0.875rem" },
        standardSuccess: { border: "1px solid #ABEFC6" },
        standardInfo: { border: "1px solid #B2DDFF" },
        standardWarning: { border: "1px solid #FEDF89" },
        standardError: { border: "1px solid #FECDCA" },
        icon: { paddingTop: 8 },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: { fontWeight: 600, fontSize: "0.875rem" },
        colorDefault: { backgroundColor: tokens.brandSoft, color: tokens.brandDark },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 6, borderRadius: 99, backgroundColor: "#EEF1F4" },
        bar: { borderRadius: 99 },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: { borderColor: tokens.border },
      },
    },
    MuiSwitch: {
      defaultProps: { color: "primary" },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: tokens.text, fontSize: "0.75rem", borderRadius: 6 },
      },
    },
  },
});
