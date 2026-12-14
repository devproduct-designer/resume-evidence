import type { ButtonHTMLAttributes } from "react";

// Two button looks used on S1:
// - "primary": black filled button (Next, Check my resume)
// - "text": plain grey text button (Try a sample)
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "text";
};

const styles = {
  primary:
    "h-9 rounded-lg bg-action px-3 text-sm font-medium text-white hover:bg-action/85",
  text: "h-9 rounded-lg px-1 text-sm text-secondary hover:text-primary",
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
