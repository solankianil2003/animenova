import { cn } from "@/lib/utils";
import "./Skeleton.css";

function Skeleton({ className, animation = true, ...props }) {
  return (
    <div
      className={cn(
        "anime-skeleton rounded-xl",
        animation ? "shimmer-effect" : "",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
