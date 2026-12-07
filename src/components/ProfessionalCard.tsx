import type { ReactNode } from "react";
import { Globe, MapPin, Star } from "lucide-react";
import { StatusPill } from "@/src/components/ui-kit";
import { Avatar, AvatarFallback } from "@/src/components/ui/avatar";
import { Button } from "@/src/components/ui/button";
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
    <div className="flex h-full flex-col rounded-xl border bg-card p-5 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar className="size-11">
          <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">{professional.initials}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold">{professional.name}</h3>
          <p className="truncate text-sm text-muted-foreground">{professional.title}</p>
        </div>
        <StatusPill tone={professional.acceptingClients ? "success" : "neutral"} label={professional.acceptingClients ? "Available" : "Unavailable"} />
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <StatusPill tone="brand" label={professional.specialty} />
        <StatusPill label={sessionLabel} />
      </div>

      <div className="mt-4 flex flex-col gap-1.5 text-sm text-muted-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <MapPin className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">{professional.location}</span>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <Globe className="size-4 shrink-0 text-slate-400" />
          <span className="truncate">{professional.languages.join(", ")}</span>
        </div>
      </div>

      {showBookingDetails ? (
        <div className="mt-auto flex items-center justify-between gap-4 pt-5">
          <div>
            <p className="text-[15px] font-semibold">
              {professional.fee}
              <span className="ml-1 text-xs font-normal text-muted-foreground">/ session</span>
            </p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {professional.rating}
              {typeof experience === "number" ? ` · ${experience > 0 ? `${experience} yrs experience` : "New"}` : ""}
            </p>
          </div>
          {action ?? (
            <Button size="sm" disabled={!professional.acceptingClients || requesting || !onRequest} onClick={() => onRequest?.(professional)}>
              {requesting ? "Requesting…" : "Book"}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
