"use client";

import { IconMedal } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import type { User } from "@supabase/supabase-js";
import CustomTooltip from "@/components/CustomTooltip";
import { createBrowserSupabase } from "@/lib/supabase/browser";

const supabase = createBrowserSupabase();

type BadgeDefinition = {
  id: string;
  label: string;
  description: string;
  icon: ComponentType<{ size?: number; className?: string }>;
};

const BADGE_DEFINITIONS = {
  early_supporter: {
    id: "early_supporter",
    label: "Early Status",
    description:
      "For the learners who helped shape Nyfic from day one, through feedback, early support, or by being among the first to invest in the vision. Early Status unlocks sneak peeks, priority feedback loops, and direct access to personalized help as we grow.",
    icon: IconMedal,
  },
} satisfies Record<string, BadgeDefinition>;

type BadgeKey = keyof typeof BADGE_DEFINITIONS;

const sanitizeBadgeKeys = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map((key) => (typeof key === "string" ? key.trim() : ""))
    .filter((key): key is string => key.length > 0);
};

const extractLegacyBadgeKeys = (user: User | null | undefined): string[] => {
  if (!user) return [];

  const metadata = user.user_metadata || {};
  const legacyKeys = new Set<string>(sanitizeBadgeKeys(metadata.badges));

  if (metadata.early_supporter || metadata.early_status || metadata.early_user) {
    legacyKeys.add("early_supporter");
  }

  return Array.from(legacyKeys);
};

const BadgeWithTooltip = ({ badge }: { badge: BadgeDefinition }) => {
  const BadgeIcon = badge.icon;

  return (
    <CustomTooltip
      placement="bottom"
      content={
        <div className="text-left">
          <p className="text-sm font-semibold text-white">{badge.label}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/80">{badge.description}</p>
        </div>
      }
    >
      <button
        type="button"
        className="flex items-center gap-2 rounded-full border border-theme bg-black px-3 py-1.5 text-white shadow-sm transition-colors duration-200 hover:border-pink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink"
      >
        <BadgeIcon size={18} className="text-pink" />
        <span className="text-sm font-medium leading-none">{badge.label}</span>
      </button>
    </CustomTooltip>
  );
};

type UserBadgesProps = {
  user?: User | null;
  className?: string;
  initialBadges?: string[] | null;
};

const UserBadges = ({ user, className = "", initialBadges }: UserBadgesProps) => {
  const [dbBadgeKeys, setDbBadgeKeys] = useState<string[]>(() => sanitizeBadgeKeys(initialBadges ?? []));
  const hydratedFromPropsRef = useRef<boolean>(Array.isArray(initialBadges));
  const legacyBadgeKeys = useMemo(() => extractLegacyBadgeKeys(user), [user]);
  const userId = user?.id ?? null;

  useEffect(() => {
    const hasInitial = Array.isArray(initialBadges);
    hydratedFromPropsRef.current = hasInitial;
    if (hasInitial) {
      setDbBadgeKeys(sanitizeBadgeKeys(initialBadges));
    }
  }, [initialBadges]);

  useEffect(() => {
    let isActive = true;

    const fetchBadges = async () => {
      if (!userId) {
        if (isActive) {
          setDbBadgeKeys([]);
        }
        return;
      }

      if (isActive) {
        setDbBadgeKeys([]);
      }

      try {
        const { data, error } = await supabase
          .from("user_settings")
          .select("badges")
          .eq("user_id", userId)
          .maybeSingle();

        if (!isActive) return;

        if (error && (error as { code?: string })?.code !== "PGRST116") {
          console.error("Error fetching user badges:", error);
        }

        setDbBadgeKeys(sanitizeBadgeKeys(data?.badges));
      } catch (err) {
        if (isActive) {
          console.error("Unexpected error fetching user badges:", err);
          setDbBadgeKeys([]);
        }
      }
    };

    if (!userId) {
      setDbBadgeKeys([]);
      hydratedFromPropsRef.current = Array.isArray(initialBadges);
      return () => {
        isActive = false;
      };
    }

    if (hydratedFromPropsRef.current) {
      hydratedFromPropsRef.current = false;
      return () => {
        isActive = false;
      };
    }

    void fetchBadges();

    return () => {
      isActive = false;
    };
  }, [userId, initialBadges]);

  const badges = useMemo(() => {
    const keys = new Set([...legacyBadgeKeys, ...dbBadgeKeys]);
    return Array.from(keys)
      .map((key) => BADGE_DEFINITIONS[key as BadgeKey])
      .filter(Boolean) as BadgeDefinition[];
  }, [dbBadgeKeys, legacyBadgeKeys]);


  if (!badges.length) {
    return null;
  }

  return (
    <div className={`flex w-full flex-wrap items-center gap-3 md:w-auto ${className}`}>
      {badges.map((badge) => (
        <BadgeWithTooltip key={badge.id} badge={badge} />
      ))}
    </div>
  );
};

export default UserBadges;
