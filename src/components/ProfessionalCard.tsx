import type { ReactNode } from "react";
import { LanguageOutlined, LocationOnOutlined, Star } from "@mui/icons-material";
import { Avatar, Box, Button, Card, Stack, Typography } from "@mui/material";
import { StatusPill } from "@/src/components/ui-kit";
import { tokens } from "@/src/theme/appTheme";
import type { Professional } from "@/src/types/platform";

type ProfessionalCardProps = {
  professional: Professional;
  showBookingDetails?: boolean;
  onRequest?: (professional: Professional) => void;
  requesting?: boolean;
  /** Overrides the default action (e.g. a link for visitors). */
  action?: ReactNode;
  experience?: number;
};

export function ProfessionalCard({ professional, showBookingDetails = true, onRequest, requesting = false, action, experience }: ProfessionalCardProps) {
  const sessionLabel = professional.sessionMode === "Physical" ? "In person" : professional.sessionMode === "Hybrid" ? "Virtual & in person" : "Virtual";

  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column", p: 2.5 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
        <Avatar sx={{ width: 44, height: 44 }}>{professional.initials}</Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="h6" noWrap>
            {professional.name}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {professional.title}
          </Typography>
        </Box>
        <StatusPill tone={professional.acceptingClients ? "success" : "neutral"} label={professional.acceptingClients ? "Available" : "Unavailable"} />
      </Stack>

      <Stack direction="row" spacing={0.75} useFlexGap sx={{ mt: 2, flexWrap: "wrap" }}>
        <StatusPill tone="brand" label={professional.specialty} />
        <StatusPill label={sessionLabel} />
      </Stack>

      <Stack spacing={0.75} sx={{ mt: 2, color: "text.secondary" }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
          <LocationOnOutlined sx={{ fontSize: 17, color: tokens.textMuted }} />
          <Typography variant="body2" noWrap>{professional.location}</Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
          <LanguageOutlined sx={{ fontSize: 17, color: tokens.textMuted }} />
          <Typography variant="body2" noWrap>{professional.languages.join(", ")}</Typography>
        </Stack>
      </Stack>

      {showBookingDetails ? (
        <Stack
          direction="row"
          spacing={2}
          sx={{ mt: "auto", pt: 2.5, alignItems: "center", justifyContent: "space-between" }}
        >
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: 15 }}>
              {professional.fee}
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                / session
              </Typography>
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: "text.secondary" }}>
              <Star sx={{ fontSize: 15, color: "#F5A524" }} />
              <Typography variant="caption">
                {professional.rating}
                {typeof experience === "number" ? ` · ${experience > 0 ? `${experience} yrs experience` : "New"}` : ""}
              </Typography>
            </Stack>
          </Box>
          {action ?? (
            <Button
              variant="contained"
              size="small"
              disabled={!professional.acceptingClients || requesting || !onRequest}
              onClick={() => onRequest?.(professional)}
            >
              {requesting ? "Requesting…" : "Book"}
            </Button>
          )}
        </Stack>
      ) : null}
    </Card>
  );
}
