"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Timer from "@/components/sessions/Timer";
import { useAuth } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useSessionEngine } from "@/lib/timer/context/SessionEngineProvider";
import { useSessionData } from "@/lib/timer/context/hooks/useSessionData";
import { useTodoNotes } from "@/lib/timer/context/hooks/useTodoNotes";
import { useNotificationComponent } from "@/lib/TimerContext";
import UpgradeNotice from "@/components/UpgradeNotice";
import { getSessionQuota } from "@/lib/utils/quota/sessionQuota";
import { parseSessionParams } from "@/lib/sessions/sessionParams";
import { useCustomizationSurface } from "@/lib/CustomizationModeContext";
import CustomizationPanel from "@/components/customization/CustomizationPanel";
import TimerInspector from "@/components/customization/timer/TimerInspector";

type Topic = {
  topicId?: string | null;
  name?: string | null;
  [key: string]: unknown;
};

type SessionQuota = {
  plan: string;
  limit: number;
  remaining: number;
};

const supabase = createBrowserSupabase();

const SessionsPageInner: React.FC = () => {
  const { user } = useAuth();
  const { activeSessionId } = useSessionEngine();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [initialDuration, setInitialDuration] = useState<number>(0);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topicError, setTopicError] = useState<string>("");
  const [autostart, setAutostart] = useState<boolean>(false);
  const [quota, setQuota] = useState<SessionQuota | null>(null);
  const [quotaLoading, setQuotaLoading] = useState<boolean>(false);
  const [sessionIntentKey, setSessionIntentKey] = useState<number>(0);
  const [pendingTopicId, setPendingTopicId] = useState<string | null>(null);
  const [pendingTopicName, setPendingTopicName] = useState<string | null>(null);
  const { sessionNotes, setSessionNotes, sessionTodos, setSessionTodos } = useSessionData(
    activeSessionId,
  );
  const { handleNotesSave, handleTodosChange } = useTodoNotes(
    activeSessionId,
    setSessionNotes,
    setSessionTodos,
  );
  const NotificationComponent = useNotificationComponent();
  const surfaceConfig = useMemo(
    () => ({
      id: "sessions",
      title: "Timer customization",
      surfaceLabel: "Sessions",
      description: "Preview layouts inline and keep focus on the timer.",
    }),
    [],
  );
  useCustomizationSurface(surfaceConfig);

  useEffect(() => {
    if (!searchParams) return;
    let isMounted = true;
    const parsedParams = parseSessionParams(searchParams);
    const hasDuration = Number.isFinite(parsedParams.durationMin);
    const hasTopicParam = Boolean(parsedParams.topicId || parsedParams.topicName);
    if (!hasDuration && !hasTopicParam) return;
    const shouldClearParams = parsedParams.autostart === true;

    if (hasDuration) {
      const durationMinutes = Number.isFinite(parsedParams.durationMin)
        ? Math.max(1, Math.floor(parsedParams.durationMin ?? 0))
        : 0;
      setInitialDuration(durationMinutes * 60);
    }
    setAutostart(Boolean(parsedParams.autostart));

    if (parsedParams.topicId) {
      if (parsedParams.topicName) {
        setSelectedTopic({ topicId: parsedParams.topicId, name: parsedParams.topicName });
      } else {
        setSelectedTopic(null);
      }
      setPendingTopicId(parsedParams.topicId);
      setPendingTopicName(parsedParams.topicName ?? null);
      setTopicError("");
    } else if (parsedParams.topicName) {
      setPendingTopicId(null);
      setPendingTopicName(null);
      setSelectedTopic({ name: parsedParams.topicName });
      setTopicError("");
    } else if (isMounted) {
      setPendingTopicId(null);
      setPendingTopicName(null);
      setSelectedTopic(null);
      setTopicError("");
    }

    setSessionIntentKey((key) => key + 1);

    if (shouldClearParams && searchParams.toString()) {
      router.replace("/sessions", { scroll: false });
    }

    return () => {
      isMounted = false;
    };
  }, [searchParams, user, router]);

  useEffect(() => {
    if (!pendingTopicId || !user) return;
    let cancelled = false;

    const fetchTopic = async () => {
      try {
        const { data, error } = await supabase
          .from("topics")
          .select("*")
          .eq("id", pendingTopicId)
          .eq("user_id", user.id)
          .single();
        if (cancelled) return;
        if (error) {
          console.error("Error fetching topic:", error);
          setTopicError("We could not load the selected topic. Please try again.");
          if (pendingTopicName) {
            setSelectedTopic({ topicId: pendingTopicId, name: pendingTopicName });
          }
        } else {
          setSelectedTopic(data as Topic);
          setTopicError("");
        }
      } catch (err) {
        if (cancelled) return;
        console.error("Error fetching topic:", err);
        setTopicError("We could not load the selected topic. Please try again.");
      } finally {
        if (cancelled) return;
        setPendingTopicId(null);
        setPendingTopicName(null);
      }
    };

    void fetchTopic();

    return () => {
      cancelled = true;
    };
  }, [pendingTopicId, pendingTopicName, user]);

  useEffect(() => {
    let cancelled = false;
    const fetchQuota = async () => {
      if (!user) return;
      setQuotaLoading(true);
      try {
        const q = await getSessionQuota(user.id);
        if (!cancelled) setQuota(q);
      } catch (err) {
        console.error("Failed to load session quota", err);
        if (!cancelled) setQuota(null);
      } finally {
        if (!cancelled) setQuotaLoading(false);
      }
    };
    if (user && !activeSessionId) fetchQuota();
    return () => {
      cancelled = true;
    };
  }, [user, activeSessionId]);

  return (
    <>
      <main
        className="min-h-screen flex flex-col items-center justify-center !m-0 !p-0 !bg-[var(--color-bg-primary)]"
      >
        {topicError && (
          <NotificationComponent
            text={topicError}
            icon="alert"
            openText="Dismiss"
            onClick={() => setTopicError("")}
            className="mb-4 max-w-xl"
          />
        )}
        {!activeSessionId && user && quota && isFinite(quota.limit) && quota.remaining <= 0 ? (
          <div className="w-full max-w-2xl px-4">
            <UpgradeNotice
              mode="block"
              plan={quota.plan}
              title="Daily Session Limit Reached"
              message={`You've reached your daily limit of ${quota.limit} sessions on the Free plan.`}
              buttonText="Upgrade to Pro for unlimited sessions"
              className="mt-6"
            />
          </div>
        ) : (
          <>
            {!activeSessionId &&
              user &&
              quota &&
              isFinite(quota.limit) &&
              quota.remaining <= 1 &&
              quota.remaining > 0 ? (
              <UpgradeNotice
                mode="inline"
                plan={quota.plan}
                message={`Only ${quota.remaining} session left today on Free. Upgrade for unlimited.`}
                buttonText="Upgrade"
                className="mb-4"
              />
            ) : null}
            <Timer
              initialDuration={initialDuration || undefined}
              initialTopic={selectedTopic}
              autostart={autostart}
              sessionIntentKey={sessionIntentKey}
              sessionNotes={sessionNotes}
              onNotesSave={handleNotesSave}
              sessionTodos={sessionTodos}
              onTodosChange={handleTodosChange}
            />
            <CustomizationPanel surfaceId={surfaceConfig.id}>
              <TimerInspector />
            </CustomizationPanel>
          </>
        )}
      </main>
    </>
  );
};

const SessionsPage: React.FC = () => (
  <Suspense fallback={null}>
    <SessionsPageInner />
  </Suspense>
);

export default SessionsPage;
