"use client";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/lib/AuthContext";
import { useSearchParams, useRouter } from "next/navigation";
import SessionEditor from "@/components/sessions/SessionEditor";
import Notification from "@/components/Notification";
import UpgradeNotice from "@/components/UpgradeNotice";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";

function SessionsEditingPage() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialSelected = searchParams.get("select") || searchParams.get("sessionId");

  const [selectedId, setSelectedId] = useState<string | null>(initialSelected);
  const [plan, setPlan] = useState<"free" | "pro" | string>("free");
  const [planLoading, setPlanLoading] = useState<boolean>(true);
  const isPro = plan === "pro";

  useEffect(() => {
    let cancelled = false;

    const fetchPlan = async () => {
      if (!user) {
        if (!cancelled) {
          setPlan("free");
          setPlanLoading(false);
        }
        return;
      }
      setPlanLoading(true);
      try {
        const currentPlan = await getUserPlan(user.id);
        if (!cancelled) {
          setPlan(currentPlan);
        }
      } catch (err) {
        console.error("Failed to load plan", err);
        if (!cancelled) {
          setPlan("free");
        }
      } finally {
        if (!cancelled) {
          setPlanLoading(false);
        }
      }
    };

    fetchPlan();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // keep URL in sync with selection for deep-links
  useEffect(() => {
    const params = new URLSearchParams(Array.from(searchParams.entries()));
    if (selectedId) {
      params.set("select", selectedId);
    } else {
      params.delete("select");
    }
    const q = params.toString();
    router.replace(`/sessions/editing${q ? `?${q}` : ""}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const handleDeleted = useCallback(() => {
    setSelectedId(null);
  }, []);

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-black pt-10">
        <div className="max-w-4xl mx-auto px-4">
          {planLoading ? (
            <div className="border border-theme rounded-md p-8 text-white bg-black-2">Checking your plan...</div>
          ) : !isPro ? (
            <div className="space-y-4">
              <Notification
                text="Session editing is a Nyfic Pro feature. Upgrade to unlock detailed adjustments."
                upgradeButton
                className="border border-pink/50 bg-black-2"
              />
              <UpgradeNotice
                mode="block"
                plan={plan}
                title="Advanced Session Editing"
                message="Fine-tune session times, notes, and Pomodoro details with Nyfic Pro."
                buttonText="Upgrade to Pro"
              />
            </div>
          ) : selectedId ? (
            <SessionEditor
              sessionId={selectedId}
              onSaved={() => {/* noop */ }}
              onDeleted={handleDeleted}
            />
          ) : (
            <div className="border border-theme rounded-md p-8 text-white bg-black-2">
              <p>Open this page with a specific session selected.</p>
              <p className="mt-2">Example: <code className="text-pink">/sessions/editing?select=&lt;session_id&gt;</code></p>
            </div>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black pt-10 text-white">Loading…</div>}>
      <SessionsEditingPage />
    </Suspense>
  );
}
