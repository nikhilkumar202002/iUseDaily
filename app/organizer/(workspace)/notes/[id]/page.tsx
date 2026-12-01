import { Suspense } from "react";
import { NotesLoading, NotesWorkspace } from "@/app/features/organizer/notes/components/notes-workspace";

export default function NotePage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<NotesLoading />}><NoteRoute params={params} /></Suspense>;
}

async function NoteRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NotesWorkspace id={id} />;
}
