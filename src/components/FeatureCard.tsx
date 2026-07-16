import { Avatar, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import type { FeatureItem } from "@/src/types/platform";

type FeatureCardProps = {
  feature: FeatureItem;
  icon: ReactNode;
};

export function FeatureCard({ feature, icon }: FeatureCardProps) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack spacing={2}>
          <Avatar sx={{ bgcolor: "rgba(0, 109, 119, 0.12)", color: "primary.main" }}>{icon}</Avatar>
          <Stack spacing={1}>
            <Typography variant="h5">{feature.title}</Typography>
            <Typography color="text.secondary" sx={{ lineHeight: 1.65 }}>
              {feature.description}
            </Typography>
          </Stack>
          <Chip label={feature.endpoint} variant="outlined" sx={{ alignSelf: "flex-start" }} />
        </Stack>
      </CardContent>
    </Card>
  );
}
