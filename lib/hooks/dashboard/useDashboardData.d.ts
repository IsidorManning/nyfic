import type { User } from "@supabase/supabase-js";
import type { DashboardDataPayload } from "@/lib/server/dashboard/loadDashboardData";

export type UseDashboardDataResult = DashboardDataPayload & {
  user: User | null;
};

export declare const EMPTY_DASHBOARD_STATE: DashboardDataPayload;

export declare const useDashboardData: (initialData?: DashboardDataPayload | null) => UseDashboardDataResult;

export default useDashboardData;
