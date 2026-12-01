import assert from "node:assert/strict";
import { test } from "node:test";
import { activeNavigation } from "../app/config/organizer-navigation.ts";
import { tools } from "../app/config/tools.ts";
import { getDashboardData, readDashboardRecords } from "../app/features/organizer/dashboard-data.ts";
import { searchOrganizer } from "../app/features/organizer/search.ts";
import { dateOnly, greetingFor, instant, localDateKey } from "../app/lib/organizer/dates.ts";
import { indexedDbStorage } from "../app/lib/organizer/indexed-db.ts";
import { createOrganizerRepositories } from "../app/lib/organizer/repositories.ts";

const now = new Date(2026, 11, 1, 12);
const hour = (value, day = 1) => new Date(2026, 11, day, value).toISOString();
const empty = { tasks: [], notes: [], reminders: [], events: [] };

test("empty repositories return zero summaries and empty dashboard lists", () => {
  assert.deepEqual(getDashboardData(empty, now), {
    counts: { pendingTasks: 0, completedToday: 0, upcomingReminders: 0, eventsToday: 0 },
    todaysTasks: [], recentNotes: [], reminders: [], schedule: [],
  });
});

test("dashboard derives counts, grouping, order, and date eligibility from repositories", async () => {
  const tasks = [
    { id: "due", status: "pending", dueDate: "2026-12-01" },
    { id: "future", status: "pending", dueDate: "2026-12-02" },
    { id: "unscheduled", status: "pending" },
    { id: "invalid", status: "pending", dueDate: "2026-11-31" },
    { id: "done", status: "completed", completedAt: hour(9) },
    { id: "old", status: "completed", completedAt: new Date(2026, 10, 30, 9).toISOString() },
    { id: "unknown", status: "completed", completedAt: "invalid" },
  ];
  const events = [
    { id: "tomorrow", status: "scheduled", startsAt: hour(8, 2) },
    { id: "afternoon", status: "scheduled", startsAt: hour(16) },
    { id: "morning", status: "scheduled", startsAt: hour(9) },
    { id: "first", status: "scheduled", startsAt: hour(13) },
    { id: "cancelled", status: "cancelled", startsAt: hour(15) },
    { id: "invalid", status: "scheduled", startsAt: "2026-11-31T15:00:00Z" },
  ];
  const reminders = [
    { id: "later", status: "pending", remindAt: hour(15) },
    { id: "next", status: "pending", remindAt: hour(13) },
    { id: "expired", status: "pending", remindAt: hour(10) },
    { id: "dismissed", status: "dismissed", remindAt: hour(17) },
    { id: "missing", status: "pending" },
  ];
  const notes = [
    { id: "missing" },
    { id: "older", updatedAt: hour(9) },
    { id: "new", updatedAt: hour(11) },
    { id: "middle", updatedAt: hour(10) },
  ];
  const records = await readDashboardRecords(Object.fromEntries(
    Object.entries({ tasks, notes, events, reminders }).map(([name, values]) => [name, { list: async () => values }]),
  ));
  const data = getDashboardData(records, now);
  assert.deepEqual(data.counts, { pendingTasks: 4, completedToday: 1, upcomingReminders: 2, eventsToday: 3 });
  assert.deepEqual(data.todaysTasks.map(({ id }) => id), ["due", "done"]);
  assert.deepEqual(data.recentNotes.map(({ id }) => id), ["new", "middle", "older"]);
  assert.deepEqual(data.reminders.map(({ reminder }) => reminder.id), ["next", "later"]);
  assert.deepEqual(data.schedule.map((group) => group.map(({ event }) => event.id)), [["first", "afternoon"], ["tomorrow"]]);
});

test("date-only values use local calendar days and reject invalid input", () => {
  assert.equal(localDateKey(dateOnly("2026-12-01")), "2026-12-01");
  assert.equal(dateOnly("2026-11-31"), undefined);
  assert.equal(dateOnly("invalid"), undefined);
  assert.equal(instant("2026-02-30T12:00:00Z"), undefined);
  assert.equal(instant("2026-12-01T12:00:00+05:30")?.toISOString(), "2026-12-01T06:30:00.000Z");
  assert.equal(greetingFor(new Date(2026, 11, 1, 8)), "Good morning");
  assert.equal(greetingFor(now), "Good afternoon");
  assert.equal(greetingFor(new Date(2026, 11, 1, 20)), "Good evening");
});

test("task and note writes use repositories, with persistent identifiers and idempotent completion", async () => {
  const records = { tasks: new Map(), notes: new Map() };
  const repositories = createOrganizerRepositories({
    list: async (store) => Array.from(records[store].values()),
    insert: async (store, record) => records[store].set(record.id, record),
    update: async (store, id, change) => records[store].set(id, change(records[store].get(id))),
  });

  await assert.rejects(repositories.tasks.create({ title: "    ", priority: "low" }), /title/);
  await assert.rejects(repositories.tasks.create({ title: "Plan", priority: "low", dueDate: "2026-12-32" }), /date/);
  await repositories.tasks.create({ title: " Plan ", priority: "high", dueDate: "2026-12-01" });
  await repositories.notes.create({ title: " Ideas ", body: " Draft " });
  const [task] = await repositories.tasks.list();
  const [note] = await repositories.notes.list();
  assert.equal(task.title, "Plan");
  assert.equal(note.title, "Ideas");
  assert.equal(note.body, "Draft");
  assert.notEqual(task.id, note.id);
  await repositories.tasks.setCompleted(task.id, true);
  const [completed] = await repositories.tasks.list();
  assert.equal(completed.status, "completed");
  assert.ok(completed.completedAt);
  await repositories.tasks.setCompleted(task.id, true);
  assert.deepEqual(await repositories.tasks.list(), [completed]);
  await repositories.tasks.setCompleted(task.id, false);
  const [reopened] = await repositories.tasks.list();
  assert.equal(reopened.id, task.id);
  assert.equal(reopened.status, "pending");
  assert.equal(reopened.completedAt, undefined);
});

test("unavailable browser storage and repository failures remain explicit", async () => {
  await assert.rejects(indexedDbStorage.list("tasks"), /IndexedDB is unavailable/);
  await assert.rejects(
    readDashboardRecords({
      tasks: { list: async () => { throw new Error("storage denied"); } },
      notes: { list: async () => [] },
      events: { list: async () => [] },
      reminders: { list: async () => [] },
    }),
    /storage denied/,
  );
});

test("search covers the existing Tools catalog, organizer navigation, and available quick actions", async () => {
  const all = await searchOrganizer("");
  assert.deepEqual(
    all.filter(({ group }) => group === "Everyday Tools").map(({ href }) => href),
    tools.map(({ href }) => href),
  );
  assert.equal((await searchOrganizer(" MeRge   PDF "))[0].href, "/tools/pdf/merge");
  assert.ok((await searchOrganizer("shopping lists")).some(({ href }) => href === "/organizer/shopping-lists"));
  assert.deepEqual(all.filter(({ action }) => action).map(({ action }) => action), ["task", "note"]);
  assert.deepEqual(await searchOrganizer("nothing-matches-123"), []);
  const [future] = await searchOrganizer("demo", [{ search: async (query) => [{ id: query }] }]);
  assert.equal(future.id, "demo");
});

test("active matching leaves the overview inactive on child routes", () => {
  assert.equal(activeNavigation("/organizer")?.label, "Overview");
  assert.equal(activeNavigation("/organizer/tasks")?.label, "My Tasks");
  assert.equal(activeNavigation("/organizer/tasks/example")?.label, "My Tasks");
  assert.equal(activeNavigation("/organizer/tasksmith"), undefined);
});
