"use client";
import { AdminShell, type AdminLink } from "@990labs/core/admin/shell";
import { CalendarDays, ChartColumn, FlaskConical, LayoutDashboard, List, UserCog, Users } from "lucide-react";

const links: AdminLink[] = [
  ["Today", "/admin", LayoutDashboard], ["Bookings", "/admin/bookings", List], ["Schedule", "/admin/schedule", CalendarDays], ["Patients", "/admin/patients", Users],
  ["Tests and prices", "/admin/tests", FlaskConical], ["Insights", "/admin/insights", ChartColumn], ["Staff", "/admin/staff", UserCog],
];

export const AdminFrame = (p: { siteId: string; name: string; email: string; children: React.ReactNode }) => <AdminShell {...p} links={links} add="New booking" />;
