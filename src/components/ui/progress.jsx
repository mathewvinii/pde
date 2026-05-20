import * as React from "react"
import { cn } from "@/lib/utils"

const Progress = React.forwardRef(({ className, value = 0, indicatorClassName, style, ...props }, ref) => {
  const progressValue = Math.min(Math.max(value, 0), 100); // Ensure value is between 0 and 100

  return (
    <div
      ref={ref}
      className={cn("relative h-4 w-full overflow-hidden rounded-full bg-slate-200", className)}
      {...props}
    >
      <div
        className={cn(
          "h-full transition-all duration-300 ease-in-out",
          indicatorClassName || "bg-purple-600"
        )}
        style={{
          width: `${progressValue}%`,
          backgroundColor: style?.['--indicator-color'],
        }}
      />
    </div>
  );
});

Progress.displayName = "Progress"

export { Progress }