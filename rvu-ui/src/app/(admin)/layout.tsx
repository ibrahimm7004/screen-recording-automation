import AdminAppLayout from "@/components/layout/AdminAppLayout";
import React from "react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminAppLayout>{children}</AdminAppLayout>;
}
