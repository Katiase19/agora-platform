import { initials } from "../utils/format";

interface AvatarProps {
  name: string;
  /** Kept for API compatibility (older callers pass the user id). */
  id?: number;
  size?: "sm" | "md" | "lg";
  /** Filled accent background, used on dark surfaces and the profile header. */
  solid?: boolean;
}

const SIZES = {
  sm: "w-6 h-6 text-[10px] rounded-full",
  md: "w-8 h-8 text-xs rounded-full",
  lg: "w-20 h-20 text-2xl font-bold rounded-2xl border-4 border-background shadow-lg",
};

function Avatar({ name, size = "md", solid = false }: AvatarProps) {
  const color = solid || size === "lg" ? "bg-accent text-white" : "bg-accent/15 text-accent";
  return (
    <span
      aria-hidden="true"
      className={`${SIZES[size]} ${color} inline-flex items-center justify-center font-semibold shrink-0`}
    >
      {initials(name)}
    </span>
  );
}

export default Avatar;
