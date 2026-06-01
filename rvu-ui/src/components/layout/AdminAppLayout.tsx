"use client";

import Footer from "@/components/footer/Footer";
import AdminShellGate from "@/components/rvu/AdminShellGate";
import ToastLayer from "@/components/rvu/ToastLayer";
import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React from "react";

/** Shared admin chrome (sidebar, header). Used by / and (admin)/* routes. */
export default function AdminAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isExpanded, isHovered, isMobileOpen } = useSidebar();

  const mainContentMargin = isMobileOpen
    ? "ml-0"
    : isExpanded || isHovered
      ? "lg:ml-[290px]"
      : "lg:ml-[90px]";

  return (
    <AdminShellGate>
      <ToastLayer />
      <div className="min-h-screen xl:flex overflow-x-hidden">
        <AppSidebar />
        <Backdrop />
        <div
          className={`min-w-0 flex-1 transition-all duration-300 ease-in-out ${mainContentMargin}`}
        >
          <AppHeader />
          <div className="p-4 mx-auto max-w-(--breakpoint-2xl) md:p-6">
            {children}
            <Footer />
          </div>
        </div>
      </div>
    </AdminShellGate>
  );
}
