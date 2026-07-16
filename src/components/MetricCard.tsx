import { Avatar, Card, CardContent, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

type MetricCardProps = {
  icon: ReactNode;
  label: string;
  value: string;
  helper: string;
};

export function MetricCard({ icon, label, value, helper }: MetricCardProps) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack spacing={2}>
          <Avatar sx={{ bgcolor: "primary.light", color: "primary.dark" }}>{icon}</Avatar>
          <Stack spacing={0.5}>
            <Typography variant="h5">{value}</Typography>
            <Typography color="text.secondary">{label}</Typography>
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
            {helper}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}
