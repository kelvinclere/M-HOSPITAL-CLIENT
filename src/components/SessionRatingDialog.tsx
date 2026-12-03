"use client";

import { useState } from "react";
import { Alert, Box, Button, Dialog, DialogContent, Rating, Stack, TextField, Typography } from "@mui/material";
import { tokens } from "@/src/theme/appTheme";

type RatingAppointment = {
  id: string;
  professionalName: string;
  completedAt?: string | null;
};

type SessionRatingDialogProps = {
  appointment: RatingAppointment | null;
  open: boolean;
  submitting?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => Promise<void> | void;
};

const ratingLabels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function SessionRatingDialog({
  appointment,
  open,
  submitting = false,
  error,
  onClose,
  onSubmit,
}: SessionRatingDialogProps) {
  const [rating, setRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      fullWidth
      maxWidth="xs"
    >
      <DialogContent sx={{ p: 3 }}>
        <Stack spacing={2.5}>
          <Box>
            <Typography variant="h5">How was your session?</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Rate your experience with{" "}
              <Box component="span" sx={{ color: "text.primary", fontWeight: 600 }}>
                {appointment?.professionalName}
              </Box>
              . Your feedback helps others choose care confidently.
            </Typography>
          </Box>

          <Stack spacing={0.5} sx={{ alignItems: "center", py: 2, borderRadius: 2, bgcolor: tokens.surfaceMuted, border: `1px solid ${tokens.border}` }}>
            <Rating
              value={rating}
              onChange={(_, value) => setRating(value)}
              size="large"
              disabled={submitting}
              sx={{ fontSize: "2.1rem", color: "#F5A524" }}
            />
            <Typography variant="caption" color="text.secondary">
              {rating ? ratingLabels[rating] : "Select a rating"}
            </Typography>
          </Stack>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Comment (optional)"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            disabled={submitting}
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ justifyContent: "flex-end" }}>
            <Button variant="outlined" color="inherit" disabled={submitting} onClick={onClose}>
              Maybe later
            </Button>
            <Button
              variant="contained"
              disabled={submitting || !rating}
              onClick={() => {
                if (rating) void onSubmit(rating, comment.trim());
              }}
            >
              {submitting ? "Submitting…" : "Submit rating"}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
