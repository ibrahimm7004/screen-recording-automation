"use client";
import React, { useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { BoxIcon, GridIcon, TaskIcon, UserCircleIcon } from "../icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path: string;
};

const navItems: NavItem[] = [
  { icon: <GridIcon />, name: "Dashboard", path: "/" },
  { icon: <UserCircleIcon />, name: "Providers", path: "/providers" },
  { icon: <TaskIcon />, name: "Coding Queue", path: "/ai-coding" },
  { icon: <BoxIcon />, name: "RPM & Care Time", path: "/rpm-import" },
  { icon: <TaskIcon />, name: "Audit Log", path: "/audit" },
];

const openemrBase = (process.env.NEXT_PUBLIC_OPENEMR_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");
const openemrLogoDark = `${openemrBase}/sites/default/images/logos/core/login/primary/logo.svg`;
const openemrLogoLight = "/images/logo/openemr-logo-light.svg";

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const normalizePath = useCallback((p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p), []);
  const isActive = useCallback(
    (path: string) => normalizePath(path) === normalizePath(pathname || "/"),
    [pathname, normalizePath]
  );

  const renderMenuItems = (items: NavItem[]) => (
    <ul className="flex flex-col gap-3">
      {items.map((nav) => (
        <li key={nav.name}>
          <Link
            href={nav.path}
            className={`menu-item group ${
              isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
            } ${!isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"}`}
          >
            <span
              className={`${
                isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"
              }`}
            >
              {nav.icon}
            </span>
            {(isExpanded || isHovered || isMobileOpen) && (
              <span className="menu-item-text">{nav.name}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${
          isExpanded || isMobileOpen
            ? "w-[290px]"
            : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex  ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <img className="h-10 w-auto dark:hidden" src={openemrLogoLight} alt="OpenEMR Logo" />
              <img className="hidden h-10 w-auto dark:block" src={openemrLogoDark} alt="OpenEMR Logo" />
            </>
          ) : (
            <>
              <img
                className="h-8 w-8 rounded-full bg-white object-contain p-1 dark:hidden"
                src={openemrLogoLight}
                alt="OpenEMR Logo"
              />
              <img
                className="hidden h-8 w-8 rounded-full bg-gray-900 object-contain p-1 dark:block"
                src={openemrLogoDark}
                alt="OpenEMR Logo"
              />
            </>
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              {renderMenuItems(navItems)}
            </div>
          </div>
        </nav>
        {/* {isExpanded || isHovered || isMobileOpen ? <SidebarWidget /> : null} */}
      </div>
    </aside>
  );
};

export default AppSidebar;
