import type { Metadata } from "next";
import { OrganizerShell } from "../components/organizer/layout/organizer-shell";

export const metadata: Metadata = {
  title: "Organizer | iUseDaily",
  description: "Plan your day and keep your tasks and notes together in the iUseDaily organizer.",
};

export default function OrganizerLayout({ children }: { children: React.ReactNode }) {
  return <OrganizerShell>{children}</OrganizerShell>;
}
