import mark from "@/assets/scale-r-mark.png";
import { cn } from "@/lib/utils";

export const LOGO_URL = mark;
export function BrandMark({ className }: { className?: string }) {
  return (
    <img src={mark} alt="Scale-R" className={cn("size-7 rounded-md object-contain", className)} />
  );
}
export function BrandLockup({ sub = "WorkOSystem" }: { sub?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      <div className="min-w-0 leading-tight">
        <div className="font-display text-[15px] font-semibold tracking-tight">Scale-R</div>
        <div className="truncate text-[11px] text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}
