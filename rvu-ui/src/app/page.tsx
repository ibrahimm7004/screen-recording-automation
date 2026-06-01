import type { Metadata } from "next";
import AdminAppLayout from "@/components/layout/AdminAppLayout";
import RvuHandoffDashboard from "@/components/rvu/RvuHandoffDashboard";

export const metadata: Metadata = {
  title: "RVU Dashboard | TailAdmin",
  description: "RVU Dashboard with OpenEMR handoff login",
};

/** Dashboard at / — outside (admin) route group so chunk path has no parentheses. */
export default function RvuDashboardPage() {
  return (
    <AdminAppLayout>
      <RvuHandoffDashboard />
    </AdminAppLayout>
  );
}
