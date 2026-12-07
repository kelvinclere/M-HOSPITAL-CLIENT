"use client";

import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/src/components/ui/alert";
import { Button } from "@/src/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/src/components/ui/dialog";
import { Label } from "@/src/components/ui/label";
import { StarRating } from "@/src/components/ui/star-rating";
import { Textarea } from "@/src/components/ui/textarea";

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
      onOpenChange={(next) => {
        if (!next && !submitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>How was your session?</DialogTitle>
          <DialogDescription>
            Rate your experience with <span className="font-semibold text-foreground">{appointment?.professionalName}</span>. Your
            feedback helps others choose care confidently.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-1 rounded-lg border bg-muted/60 py-4">
          <StarRating value={rating} onChange={setRating} disabled={submitting} />
          <span className="text-xs text-muted-foreground">{rating ? ratingLabels[rating] : "Select a rating"}</span>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="rating-comment">Comment (optional)</Label>
          <Textarea
            id="rating-comment"
            rows={3}
            maxLength={2000}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            disabled={submitting}
          />
        </div>

        {error ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <DialogFooter>
          <Button variant="outline" disabled={submitting} onClick={onClose}>
            Maybe later
          </Button>
          <Button
            disabled={submitting || !rating}
            onClick={() => {
              if (rating) void onSubmit(rating, comment.trim());
            }}
          >
            {submitting ? "Submitting…" : "Submit rating"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
