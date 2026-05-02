import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { RouteStep } from "@shared/schema";
import { formatDistance, formatDuration, getStepIcon } from "@/lib/routing";
import { Navigation } from "lucide-react";

interface RouteInstructionsProps {
  steps: RouteStep[];
}

const stepTypeColors: Record<number, string> = {
  0: "text-blue-500",
  1: "text-amber-500",
  2: "text-amber-500",
  3: "text-red-500",
  4: "text-red-500",
  5: "text-green-500",
  11: "text-purple-500",
  12: "text-purple-500",
};

export default function RouteInstructions({ steps }: RouteInstructionsProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 px-1">
        <Navigation className="h-3.5 w-3.5 text-primary" />
        <span className="text-xs font-semibold text-foreground uppercase tracking-wide">
          Turn-by-Turn
        </span>
        <Badge variant="secondary" className="text-xs ml-auto">
          {steps.length} steps
        </Badge>
      </div>

      <ScrollArea className="max-h-56">
        <div className="flex flex-col gap-0.5 pr-2">
          {steps.map((step, i) => (
            <div
              key={i}
              data-testid={`step-${i}`}
              className="flex items-start gap-3 px-2 py-2 rounded-md hover-elevate group"
            >
              <div
                className={`flex-shrink-0 w-7 h-7 rounded-full bg-accent flex items-center justify-center text-base font-bold ${
                  stepTypeColors[step.type ?? 0] || "text-foreground"
                }`}
              >
                {getStepIcon(step.type ?? 0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-foreground leading-tight">
                  {step.instruction}
                </p>
                {step.name && step.name !== "-" && (
                  <p className="text-xs text-muted-foreground mt-0.5 truncate font-medium">
                    {step.name}
                  </p>
                )}
              </div>
              <div className="flex-shrink-0 text-right">
                <p className="text-xs font-semibold text-foreground">
                  {formatDistance(step.distance)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDuration(step.duration)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
