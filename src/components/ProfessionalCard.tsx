import { CalendarMonth, Language, LocationOn, Psychology, Star } from "@mui/icons-material";
import { Avatar, Button, Card, CardContent, Chip, Divider, Stack, Typography } from "@mui/material";
import type { Professional } from "@/src/types/platform";

type ProfessionalCardProps = {
  professional: Professional;
  showBookingDetails?: boolean;
  onRequest?: (professional: Professional) => void;
  requesting?: boolean;
};

export function ProfessionalCard({ professional, showBookingDetails = true, onRequest, requesting = false }: ProfessionalCardProps) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Avatar sx={{ bgcolor: "primary.main" }}>{professional.initials}</Avatar>
            <Stack sx={{ minWidth: 0 }}>
              <Typography variant="h6" noWrap>
                {professional.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {professional.title}
              </Typography>
            </Stack>
          </Stack>
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
            <Chip icon={<Psychology />} label={professional.specialty} size="small" />
            <Chip icon={<Language />} label={professional.languages.join(", ")} size="small" />
            <Chip icon={<LocationOn />} label={professional.location} size="small" />
          </Stack>
          {showBookingDetails ? (
            <>
              <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2 }}>
                <Stack spacing={0.25}>
                  <Typography variant="body2" color="text.secondary">
                    Availability
                  </Typography>
                  <Typography sx={{ fontWeight: 750 }}>{professional.nextSlots[0]}</Typography>
                </Stack>
                <Stack spacing={0.25} sx={{ alignItems: "flex-end" }}>
                  <Typography variant="body2" color="text.secondary">
                    From
                  </Typography>
                  <Typography sx={{ fontWeight: 750 }}>{professional.fee}</Typography>
                </Stack>
              </Stack>
              <Divider />
              <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                <Stack direction="row" spacing={1}>
                  <Chip icon={<Star />} label={professional.rating} color="warning" size="small" />
                  <Chip label={professional.sessionMode} size="small" />
                  <Chip label={professional.acceptingClients ? "Available" : "Not available"} color={professional.acceptingClients ? "success" : "default"} size="small" />
                </Stack>
                <Button
                  startIcon={<CalendarMonth />}
                  variant="contained"
                  disabled={!professional.acceptingClients || requesting || !onRequest}
                  onClick={() => onRequest?.(professional)}
                >
                  {requesting ? "Requesting..." : "Request"}
                </Button>
              </Stack>
            </>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
