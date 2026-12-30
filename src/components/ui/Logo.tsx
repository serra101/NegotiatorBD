import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizes = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-14 w-14" };

export function Logo({ className, size = "md" }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-lg bg-primary font-bold text-white",
          sizes[size]
        )}
      >
        <span className={size === "sm" ? "text-sm" : size === "lg" ? "text-2xl" : "text-lg"}>
          N
        </span>
      </div>
      <span className="font-semibold tracking-tight">
        Negotiator<span className="text-primary"> BD</span>
      </span>
    </div>
  );
}
