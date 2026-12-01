import { Suspense } from "react";
import { NotesLoading, NotesWorkspace } from "@/app/features/organizer/notes/components/notes-workspace";

export default function NotesPage() {
  return <Suspense fallback={<NotesLoading />}><NotesWorkspace /></Suspense>;
}
