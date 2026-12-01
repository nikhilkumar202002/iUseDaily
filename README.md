This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The public homepage lives at `app/(marketing)/page.tsx`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Phase 1 release

Everyday Tools are available at `/tools`. The public `/organizer` and `/ai-assistant` routes are product previews. Early access stays informational until a subscription service is connected.

Use `pnpm dev` to open the Organizer at `/organizer/workspace`. The workspace and all other Organizer subroutes return 404 in production, including note links. Set `IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE=false` to test the closed workspace in development. The flag cannot open it in production.

Set `IUSEDAILY_SITE_URL` to the public site origin before building if it differs from `https://iusedaily.com`. Set `IUSEDAILY_CONTACT_EMAIL` to the published support inbox to enable the contact link.

Run `pnpm build` for production. If the host blocks Turbopack’s CSS worker, run `pnpm exec next build --webpack`. Both builders use the project’s Tailwind loader.

## Organizer tasks

In development, open `/organizer/tasks` for the list and board. You can move cards with desktop drag-and-drop or use the status and ordering controls in each card’s actions. Undo restores the most recent task deletion while the task workspace remains open.

Guest tasks, subtasks, and categories are saved in IndexedDB on the current browser. The version 2 upgrade keeps existing task IDs and timestamps, maps `pending` to `todo`, and adds tags, manual ordering, and stores for subtasks and categories. Clearing browser data removes these records.

A recurring task creates its next occurrence when you complete it, using its scheduled due date. Only one successor is created per occurrence, even if you reopen and complete it again. Late completion advances one interval at a time. Weekly rules with selected weekdays use Monday-based weeks. Monthly and yearly rules use the original day when possible and the target month’s last day when needed. End dates are inclusive, and the occurrence limit includes the first task. Due dates and times stay the same on the local calendar when the browser’s time zone changes. The board and task lists reflect changes from the Organizer repository. Other modules can query it for tasks in an inclusive due-date range.

## Organizer notes

In development, open `/organizer/notes` to browse notes, filter by folder and tag, or start with a template. Each note has a direct link that works in the browser where its data is stored. Type `/` at the start of an editor paragraph to insert a block. Select text in the editor to prefill the existing task form.

The version 3 IndexedDB upgrade converts legacy note bodies to structured documents and adds folder and tag stores. Guest records stay in this browser. Autosave checks each note’s revision, keeps unsaved drafts in the open Organizer session, and lets you retry or resolve conflicts. Wait for **Saved** before closing the browser. Notes in trash remain there until you delete them permanently.

Export supports text, Markdown, HTML, and a structured JSON backup. Markdown can lose text alignment, highlights, and merged table cells. JSON backups can be saved as files.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
