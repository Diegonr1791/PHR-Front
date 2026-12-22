import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  ScrollText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { NavLink } from "react-router";

import type { UserMe } from "@/features/auth/types";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

const MAIN_ITEMS: NavItem[] = [
  { to: "/", label: "Mi historia", icon: ScrollText },
  { to: "/perfil", label: "Mi perfil", icon: UserRound },
];

const ADMIN_ITEMS: NavItem[] = [{ to: "/admin/usuarios", label: "Usuarios", icon: ShieldCheck }];

const ROLE_LABEL: Record<UserMe["role"], string> = {
  admin: "Administrador",
  user: "Usuario",
};

function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters.map((part) => part?.[0]?.toUpperCase() ?? "").join("") || "?";
}

export function UserAvatar({ user, size = "sm" }: { user: UserMe; size?: "sm" | "lg" }) {
  const box = size === "lg" ? "size-16 text-2xl" : "size-8 text-[13px]";
  if (user.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        referrerPolicy="no-referrer"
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

function SidebarLink({ item, expanded }: { item: NavItem; expanded: boolean }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.to === "/"}
      title={expanded ? undefined : item.label}
      className={({ isActive }) =>
        cn(
          "flex h-10 items-center gap-3 rounded-md px-3 text-[15px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
          isActive
            ? "bg-primary-tint font-semibold text-foreground"
            : "text-muted-foreground hover:bg-surface hover:text-foreground",
        )
      }
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden />
      <span className={cn(!expanded && "sr-only")}>{item.label}</span>
    </NavLink>
  );
}

type SidebarProps = {
  user: UserMe;
  expanded: boolean;
  onToggle: () => void;
  onLogout: () => void;
  loggingOut: boolean;
};

export function Sidebar({ user, expanded, onToggle, onLogout, loggingOut }: SidebarProps) {
  return (
    <aside
      className={cn(
        "sticky top-0 flex h-screen shrink-0 flex-col gap-6 border-r border-border-subtle bg-sidebar px-3 py-5",
        "transition-[width] duration-200 motion-reduce:transition-none",
        expanded ? "w-[248px]" : "w-[72px]",
      )}
    >
      <div className="flex min-h-10 items-center justify-between gap-2 pl-3">
        {expanded && (
          <span className="font-serif text-lg font-semibold whitespace-nowrap">
            Mi Historia Clínica
          </span>
        )}
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? "Plegar menú" : "Desplegar menú"}
          aria-expanded={expanded}
          className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-sidebar text-muted-foreground outline-none hover:bg-surface focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {expanded ? (
            <ChevronLeft className="size-[18px]" aria-hidden />
          ) : (
            <ChevronRight className="size-[18px]" aria-hidden />
          )}
        </button>
      </div>

      <nav aria-label="Principal" className="flex flex-col gap-1">
        {MAIN_ITEMS.map((item) => (
          <SidebarLink key={item.to} item={item} expanded={expanded} />
        ))}
      </nav>

      {user.role === "admin" && (
        <nav aria-label="Administración" className="flex flex-col gap-1">
          {expanded && (
            <span className="px-3 text-xs font-semibold tracking-[.06em] text-muted-foreground uppercase">
              Administración
            </span>
          )}
          {ADMIN_ITEMS.map((item) => (
            <SidebarLink key={item.to} item={item} expanded={expanded} />
          ))}
        </nav>
      )}

      <div className="mt-auto flex flex-col gap-2 border-t border-border-subtle pt-4">
        <div className="flex items-center gap-2.5 px-1.5">
          <UserAvatar user={user} />
          <span className={cn("flex min-w-0 flex-col leading-tight", !expanded && "sr-only")}>
            <span className="truncate text-sm font-semibold">{user.full_name}</span>
            <span className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          title={expanded ? undefined : "Salir"}
          className="flex h-10 items-center gap-3 rounded-md px-3 text-[15px] text-muted-foreground outline-none hover:bg-surface hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:opacity-50"
        >
          <LogOut className="size-5 shrink-0" strokeWidth={1.6} aria-hidden />
          <span className={cn(!expanded && "sr-only")}>{loggingOut ? "Saliendo…" : "Salir"}</span>
        </button>
      </div>
    </aside>
  );
}
