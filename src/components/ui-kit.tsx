"use client";

import type { ReactNode } from "react";
import { Box, CircularProgress, Paper, Stack, Typography, type SxProps, type Theme } from "@mui/material";
import { tokens } from "@/src/theme/appTheme";

/* -------------------------------------------------------------------------- */
/* Status tones                                                               */
/* -------------------------------------------------------------------------- */

export type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export const toneColors: Record<Tone, { fg: string; bg: string; dot: string }> = {
  neutral: { fg: "#344054", bg: "#F2F4F7", dot: "#98A2B3" },
  brand: { fg: tokens.brandDark, bg: tokens.brandSoft, dot: tokens.brand },
  success: { fg: "#067647", bg: "#ECFDF3", dot: "#17B26A" },
  warning: { fg: "#B54708", bg: "#FFFAEB", dot: "#F79009" },
  danger: { fg: "#B42318", bg: "#FEF3F2", dot: "#F04438" },
  info: { fg: "#175CD3", bg: "#EFF8FF", dot: "#2E90FA" },
};

export function StatusPill({ tone = "neutral", label, sx }: { tone?: Tone; label: ReactNode; sx?: SxProps<Theme> }) {
  const colors = toneColors[tone];
  return (
    <Box
      component="span"
      sx={[
        {
          display: "inline-flex",
          alignItems: "center",
          gap: 0.75,
          px: 1,
          py: 0.25,
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 500,
          lineHeight: 1.6,
          whiteSpace: "nowrap",
          color: colors.fg,
          bgcolor: colors.bg,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Box component="span" sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: colors.dot, flexShrink: 0 }} />
      {label}
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

export function PageContainer({ children, maxWidth = 1200 }: { children: ReactNode; maxWidth?: number }) {
  return (
    <Box sx={{ width: "100%", maxWidth, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: { xs: 3, md: 4 } }}>
      <Stack spacing={{ xs: 3, md: 4 }}>{children}</Stack>
    </Box>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={2}
      sx={{ justifyContent: "space-between", alignItems: { xs: "flex-start", md: "flex-end" } }}
    >
      <Box sx={{ minWidth: 0 }}>
        {eyebrow ? (
          <Typography variant="body2" sx={{ color: "text.secondary", mb: 0.5 }}>
            {eyebrow}
          </Typography>
        ) : null}
        <Typography component="h1" variant="h3" sx={{ overflowWrap: "anywhere" }}>
          {title}
        </Typography>
        {description ? (
          <Typography color="text.secondary" sx={{ mt: 0.75, maxWidth: 640 }}>
            {description}
          </Typography>
        ) : null}
      </Box>
      {actions ? (
        <Stack direction="row" spacing={1} sx={{ flexShrink: 0, flexWrap: "wrap", rowGap: 1 }}>
          {actions}
        </Stack>
      ) : null}
    </Stack>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  id,
  padded = true,
  sx,
}: {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  id?: string;
  padded?: boolean;
  sx?: SxProps<Theme>;
}) {
  const hasHeader = Boolean(title || action);
  return (
    <Paper
      id={id}
      variant="outlined"
      sx={[{ overflow: "hidden", scrollMarginTop: 88, boxShadow: tokens.shadowSm }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {hasHeader ? (
        <Stack
          direction="row"
          spacing={2}
          sx={{ px: { xs: 2, sm: 2.5 }, pt: 2.25, pb: padded ? 0 : 2, justifyContent: "space-between", alignItems: "flex-start" }}
        >
          <Box sx={{ minWidth: 0 }}>
            {title ? <Typography variant="h5" component="h2">{title}</Typography> : null}
            {description ? (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {description}
              </Typography>
            ) : null}
          </Box>
          {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
        </Stack>
      ) : null}
      {children ? (
        <Box sx={padded ? { px: { xs: 2, sm: 2.5 }, pt: hasHeader ? 2 : 2.25, pb: 2.25 } : undefined}>{children}</Box>
      ) : null}
    </Paper>
  );
}

/* -------------------------------------------------------------------------- */
/* Data display                                                               */
/* -------------------------------------------------------------------------- */

export function StatCard({
  label,
  value,
  hint,
  icon,
  onClick,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Paper
      variant="outlined"
      component={onClick ? "button" : "div"}
      onClick={onClick}
      sx={{
        width: "100%",
        height: "100%",
        p: 2.25,
        textAlign: "left",
        font: "inherit",
        color: "inherit",
        cursor: onClick ? "pointer" : "default",
        boxShadow: tokens.shadowSm,
        transition: "border-color 120ms ease",
        "&:hover": onClick ? { borderColor: tokens.borderStrong } : undefined,
        "&:focus-visible": { outline: `2px solid ${tokens.brand}`, outlineOffset: 2 },
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", color: "text.secondary" }}>
        {icon ? <Box sx={{ display: "flex", color: tokens.textMuted, "& svg": { fontSize: 18 } }}>{icon}</Box> : null}
        <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
          {label}
        </Typography>
      </Stack>
      <Typography sx={{ mt: 1.25, fontSize: 26, fontWeight: 600, lineHeight: 1.15, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
        {value}
      </Typography>
      {hint ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
          {hint}
        </Typography>
      ) : null}
    </Paper>
  );
}

export function KeyValue({ label, value, icon }: { label: string; value?: ReactNode; icon?: ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ minWidth: 0, alignItems: "flex-start" }}>
      {icon ? <Box sx={{ display: "flex", color: tokens.textMuted, pt: 0.25, "& svg": { fontSize: 18 } }}>{icon}</Box> : null}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 500, color: "text.primary", overflowWrap: "anywhere" }}>
          {value || "Not provided"}
        </Typography>
      </Box>
    </Stack>
  );
}

export function IconBadge({ children, tone = "brand", size = 36 }: { children: ReactNode; tone?: Tone; size?: number }) {
  const colors = toneColors[tone];
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        borderRadius: 2,
        color: colors.fg,
        bgcolor: colors.bg,
        "& svg": { fontSize: Math.round(size * 0.5) },
      }}
    >
      {children}
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/* States                                                                     */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  compact = false,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", py: compact ? 3 : 5, px: 2 }}>
      {icon ? (
        <Box sx={{ mb: 0.5 }}>
          <IconBadge tone="neutral" size={40}>
            {icon}
          </IconBadge>
        </Box>
      ) : null}
      <Typography variant="subtitle2">{title}</Typography>
      {description ? (
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 380 }}>
          {description}
        </Typography>
      ) : null}
      {action ? <Box sx={{ pt: 1 }}>{action}</Box> : null}
    </Stack>
  );
}

export function LoadingState({ label, fullPage = false }: { label: string; fullPage?: boolean }) {
  return (
    <Stack
      direction={fullPage ? "column" : "row"}
      spacing={1.5}
      sx={{
        alignItems: "center",
        justifyContent: "center",
        color: "text.secondary",
        py: fullPage ? 0 : 4,
        minHeight: fullPage ? "100dvh" : undefined,
      }}
    >
      <CircularProgress size={fullPage ? 26 : 18} thickness={5} />
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
    </Stack>
  );
}

/** A list row container with consistent spacing and dividers. */
export function RowList({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        "& > *": { py: 1.75 },
        "& > * + *": { borderTop: `1px solid ${tokens.border}` },
        "& > *:first-of-type": { pt: 0.5 },
        "& > *:last-of-type": { pb: 0.25 },
      }}
    >
      {children}
    </Box>
  );
}
