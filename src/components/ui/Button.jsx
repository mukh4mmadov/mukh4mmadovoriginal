import Link from "next/link";
import clsx from "clsx";

const VARIANTS = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  accent: "btn-accent",
  ghost: "btn-ghost",
};

const SIZES = {
  sm: "!min-h-9 !px-3.5 !py-1.5 text-sm",
  md: "text-sm sm:text-base",
  lg: "!min-h-12 !px-6 text-base",
};

export default function Button({ href, variant = "primary", size = "md", className, children, ...rest }) {
  const classes = clsx(VARIANTS[variant], SIZES[size], className);
  if (href) {
    return (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
