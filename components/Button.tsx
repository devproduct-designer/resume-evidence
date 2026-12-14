import type { ComponentProps } from "react";

// Button looks:
// - "primary": black filled (Next, Check my resume, Hide while checking)
// - "text": plain grey text (Try a sample, Keep as is)
// - "outline": white with a grey border (Start over in the header, Cancel)
// - "danger": red filled, only for confirming something destructive
// ComponentProps<"button"> = every normal <button> prop, including ref (React 19).
type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "text" | "outline" | "danger";
};

const styles = {
  primary:
    "h-9 rounded-lg bg-action px-3 text-sm font-medium text-white hover:bg-action/85",
  text: "h-9 rounded-lg px-1 text-sm text-secondary hover:text-primary",
  outline:
    "h-9 rounded-lg border border-default bg-surface px-4 text-sm text-primary hover:bg-subtle",
  danger:
    "h-9 rounded-lg bg-blocker px-4 text-sm font-medium text-white hover:bg-blocker/85",
};

export default function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={`${styles[variant]} ${className}`} {...rest} />
  );
}
