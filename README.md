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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Organizer tasks

Open `/organizer/tasks` for the list and board. You can move cards with desktop drag-and-drop or use the status and ordering controls in each card’s actions. Undo restores the most recent task deletion while the task workspace remains open.

Guest tasks, subtasks, and categories are saved in IndexedDB on the current browser. The version 2 upgrade keeps existing task IDs and timestamps, maps `pending` to `todo`, and adds tags, manual ordering, and stores for subtasks and categories. Clearing browser data removes these records.

A recurring task creates its next occurrence when you complete it, using its scheduled due date. Only one successor is created per occurrence, even if you reopen and complete it again. Late completion advances one interval at a time. Weekly rules with selected weekdays use Monday-based weeks. Monthly and yearly rules use the original day when possible and the target month’s last day when needed. End dates are inclusive, and the occurrence limit includes the first task. Due dates and times stay the same on the local calendar when the browser’s time zone changes. The board and task lists reflect changes from the Organizer repository. Other modules can query it for tasks in an inclusive due-date range.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
