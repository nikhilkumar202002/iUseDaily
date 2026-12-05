import "./organizer-utilities.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrganizerShell } from "@/app/components/organizer/layout/organizer-shell";
import { getReleaseFeatures } from "@/app/config/release";

export const metadata: Metadata = {
  title: "Organizer Workspace",
  robots: { index: false, follow: false },
};

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  if (!getReleaseFeatures(process.env).organizerWorkspace) notFound();
  return <OrganizerShell>{children}</OrganizerShell>;
}
