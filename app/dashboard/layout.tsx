import type { ReactNode } from "react";
import { TimerProvider } from "@/lib/TimerContext";

type DashboardLayoutProps = {
  children: ReactNode;
};

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  return <TimerProvider>{children}</TimerProvider>;
}
