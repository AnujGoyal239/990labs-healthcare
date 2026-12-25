"use client";
import { CalendarDays, ChartColumn, LayoutDashboard, List, UserCog, Users } from "lucide-react";
import { AdminShell, type AdminLink } from "@990labs/core/admin/shell";

const links: AdminLink[] = [
  ["Today", "/admin", LayoutDashboard], ["Bookings", "/admin/bookings", List], ["Calendar", "/admin/calendar", CalendarDays], ["Patients", "/admin/patients", Users],
  ["Insights", "/admin/insights", ChartColumn], ["Staff", "/admin/staff", UserCog],
];
export const AdminFrame = (p: { siteId: string; name: string; email: string; children: React.ReactNode }) => <AdminShell {...p} links={links} add="New booking" />;
