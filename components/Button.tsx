import type { ComponentProps } from "react";

// Button looks:
// - "primary": black filled (Next, Check my resume, Hide while checking)
// - "confirm": green filled, finishing actions only (Build my resume, I'm done…)
// - "text": plain grey text (Try a sample, Keep as is)
// - "outline": white with a grey border (Start over, Stop)
// Sizes: "md" 36px high (default), "sm" 32px (actions inside a card on the board).
// ComponentProps<"button"> = every normal <button> prop, including ref (React 19).
type ButtonProps = ComponentProps<"button"> & {
  variant?: "primary" | "confirm" | "text" | "outline";
  size?: "md" | "sm";
};

const styles = {
  primary: "rounded-lg bg-action px-3 font-medium text-white hover:bg-action/85",
  confirm: "rounded-lg bg-confirm px-3 font-medium text-white hover:bg-confirm/90",
  text: "rounded-lg px-1 text-secondary hover:text-primary",
  outline: "rounded-lg border border-default bg-surface px-4 text-primary hover:bg-subtle",
};

const sizes = {
  md: "h-9 text-sm",
  sm: "h-8 text-sm",
};

export default function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={`${styles[variant]} ${sizes[size]} ${className}`} {...rest} />
  );
}
