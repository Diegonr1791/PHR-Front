import { useState } from "react";

import type { UserMe } from "@/features/auth/types";
import { cn } from "@/lib/utils";

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part?.[0]?.toUpperCase() ?? "").join("") || "?";
}

type UserAvatarProps = {
  user: Pick<UserMe, "full_name" | "avatar_url">;
  size?: "sm" | "lg";
};

/** Foto del usuario o, si no tiene o no carga, sus iniciales. */
export function UserAvatar({ user, size = "sm" }: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const box = size === "lg" ? "size-16 text-2xl" : "size-8 text-[13px]";

  if (user.avatar_url && user.avatar_url !== failedUrl) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(user.avatar_url)}
        className={cn("shrink-0 rounded-full object-cover", box)}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary-tint font-bold text-primary",
        box,
      )}
    >
      {initials(user.full_name)}
    </span>
  );
}
