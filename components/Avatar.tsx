import { initials } from "@/lib/format";

export function Avatar({ name, src, className = "" }: { name: string; src?: string | null; className?: string }) {
  return (
    <span className={`avatar ${className}`.trim()}>
      {src ? <img src={src} alt={`${name} profile`} /> : initials(name || "Admin")}
    </span>
  );
}
