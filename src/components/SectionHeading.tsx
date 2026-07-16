import { Box, Button, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action?: ReactNode;
};

export function SectionHeading({ eyebrow, title, description, action }: SectionHeadingProps) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={2}
      sx={{ alignItems: { xs: "flex-start", md: "flex-end" }, justifyContent: "space-between" }}
    >
      <Box sx={{ maxWidth: 780 }}>
        {eyebrow ? (
          <Typography color="secondary.main" sx={{ fontWeight: 800, mb: 1 }}>
            {eyebrow}
          </Typography>
        ) : null}
        <Typography variant="h2">{title}</Typography>
        <Typography color="text.secondary" sx={{ mt: 1, fontSize: 18, lineHeight: 1.65 }}>
          {description}
        </Typography>
      </Box>
      {typeof action === "string" ? <Button variant="outlined">{action}</Button> : action}
    </Stack>
  );
}
