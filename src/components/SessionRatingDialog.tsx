"use client";

import { useState } from "react";
import { CheckCircle, Star } from "@mui/icons-material";
import { Avatar, Box, Button, Dialog, DialogContent, Paper, Rating, Stack, TextField, Typography } from "@mui/material";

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
      PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
    >
      <Box sx={{ height: 6, background: "linear-gradient(90deg, #115E59 0%, #1A8D85 58%, #F09537 100%)" }} />
      <DialogContent sx={{ p: { xs: 2.5, sm: 3.25 } }}>
        <Stack spacing={2.4} sx={{ alignItems: "center", textAlign: "center" }}>
          <Avatar sx={{ width: 64, height: 64, bgcolor: "rgba(240,149,55,0.14)", color: "secondary.dark" }}>
            <Star sx={{ fontSize: 34 }} />
          </Avatar>
          <Box>
            <Typography variant="h5">How was your session?</Typography>
            <Typography color="text.secondary" sx={{ mt: 0.7, lineHeight: 1.65 }}>
              Rate your experience with{" "}
              <Box component="span" sx={{ color: "text.primary", fontWeight: 850 }}>
                {appointment?.professionalName}
              </Box>
              . Your feedback helps other clients choose care confidently.
            </Typography>
          </Box>

          <Paper variant="outlined" sx={{ width: "100%", p: 2, bgcolor: "#FFFAF3", borderColor: "rgba(240,149,55,0.2)", boxShadow: "none" }}>
            <Stack spacing={0.7} sx={{ alignItems: "center" }}>
              <Typography variant="overline" sx={{ color: "secondary.dark", fontWeight: 900 }}>YOUR RATING</Typography>
              <Rating
                value={rating}
                onChange={(_, value) => setRating(value)}
                size="large"
                disabled={submitting}
                sx={{ fontSize: "2.35rem" }}
              />
              <Typography variant="caption" color="text.secondary">
                {rating ? `${rating} out of 5 stars` : "Select between 1 and 5 stars"}
              </Typography>
            </Stack>
          </Paper>

          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Share a comment (optional)"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            disabled={submitting}
            inputProps={{ maxLength: 2000 }}
          />

          {error ? <Typography color="error" variant="body2">{error}</Typography> : null}

          <Stack direction={{ xs: "column-reverse", sm: "row" }} spacing={1} sx={{ width: "100%", justifyContent: "flex-end" }}>
            <Button variant="outlined" color="inherit" disabled={submitting} onClick={onClose}>Maybe later</Button>
            <Button
              variant="contained"
              startIcon={<CheckCircle />}
              disabled={submitting || !rating}
              onClick={() => {
                if (rating) void onSubmit(rating, comment.trim());
              }}
            >
              {submitting ? "Submitting..." : "Submit rating"}
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
    </Dialog>
  );
}
