import assert from "node:assert/strict";
import { test } from "node:test";
import { activeNavigation } from "../app/config/organizer-navigation.ts";
import { tools } from "../app/config/tools.ts";
import { getDashboardData, readDashboardRecords } from "../app/features/organizer/dashboard-data.ts";
import { searchOrganizer, taskSearchProvider } from "../app/features/organizer/search.ts";
import { dateOnly, greetingFor, instant, localDateKey } from "../app/lib/organizer/dates.ts";
import { indexedDbStorage } from "../app/lib/organizer/indexed-db.ts";
import { emptyFilters, queryTasks } from "../app/features/organizer/tasks/task-queries.ts";
import { nextOccurrence, nextStartDate } from "../app/features/organizer/tasks/task-recurrence.ts";
import { createOrganizerRepositories } from "../app/lib/organizer/repositories.ts";

const now = new Date(2026, 11, 1, 12);
const hour = (value, day = 1) => new Date(2026, 11, day, value).toISOString();
const empty = { tasks: [], subtasks: [], taskCategories: [], notes: [], reminders: [], events: [] };

test("empty repositories return zero summaries and empty dashboard lists", () => {
  assert.deepEqual(getDashboardData(empty, now), {
    counts: { pendingTasks: 0, overdueTasks: 0, completedToday: 0, upcomingReminders: 0, eventsToday: 0 },
    todaysTasks: [], upcomingTasks: [], completionProgress: { completed: 0, total: 0 }, recentNotes: [], reminders: [], schedule: [],
  });
});

test("dashboard derives counts, grouping, order, and date eligibility from repositories", async () => {
  const tasks = [
    { id: "due", status: "todo", dueDate: "2026-12-01", dueTime: "11:00" },
    { id: "future", status: "in_progress", dueDate: "2026-12-02" },
    { id: "unscheduled", status: "in_progress" },
    { id: "invalid", status: "todo", dueDate: "2026-11-31" },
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
  const records = await readDashboardRecords({
    tasks: { snapshot: async () => ({ tasks, subtasks: [], taskCategories: [] }) },
    notes: { list: async () => notes },
    events: { list: async () => events },
    reminders: { list: async () => reminders },
  });
  const data = getDashboardData(records, now);
  assert.deepEqual(data.counts, { pendingTasks: 4, overdueTasks: 1, completedToday: 1, upcomingReminders: 2, eventsToday: 3 });
  assert.deepEqual(data.completionProgress, { completed: 3, total: 7 });
  assert.deepEqual(data.upcomingTasks.map(({ id }) => id), ["future"]);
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
  const repositories = createTestRepositories();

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
  assert.equal(reopened.status, "todo");
  assert.equal(reopened.completedAt, undefined);
});

test("unavailable browser storage and repository failures remain explicit", async () => {
  await assert.rejects(indexedDbStorage.list("tasks"), /IndexedDB is unavailable/);
  await assert.rejects(
    readDashboardRecords({
      tasks: { snapshot: async () => { throw new Error("storage denied"); } },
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

function createTestRepositories() {
  let taskData = { tasks: new Map(), subtasks: new Map(), taskCategories: new Map() };
  let pending = Promise.resolve();
  const notes = new Map();
  return createOrganizerRepositories({
    list: async (store) => store === "notes" ? Array.from(notes.values()) : [],
    insert: async (_store, record) => notes.set(record.id, record),
    readTaskData: async () => Object.fromEntries(Object.entries(taskData).map(([key, data]) => [key, Array.from(data.values())])),
    changeTaskData(change) {
      const transaction = pending.then(() => {
        const next = structuredClone(taskData);
        const result = change(next);
        taskData = next;
        return result;
      });
      pending = transaction.catch(() => {});
      return transaction;
    },
  });
}

const taskInput = { title: "  Renew registration  ", priority: "medium" };
async function getTask(repository, id) {
  return (await repository.list()).find((task) => task.id === id);
}

test("task editing clears optional fields, checks versions, normalizes tags, and validates dates", async () => {
  const repository = createTestRepositories().tasks;
  const id = await repository.create({
    ...taskInput, dueDate: "2026-12-01", dueTime: "09:00", description: "  Prepare receipt  ",
    tags: ["Home", " home ", "vehicle", ""],
  });
  const created = await getTask(repository, id);
  assert.deepEqual(created.tags, ["home", "vehicle"]);
  assert.equal(created.description, "Prepare receipt");
  await repository.edit(id, { ...taskInput, title: " Renew documents ", priority: "urgent", status: "in_progress", tags: ["vehicle"] }, [], created.updatedAt);
  const edited = await getTask(repository, id);
  assert.equal(edited.title, "Renew documents");
  assert.equal(edited.description, undefined);
  assert.equal(edited.dueDate, undefined);
  assert.equal(edited.dueTime, undefined);
  assert.deepEqual(edited.tags, ["vehicle"]);
  assert.equal(edited.status, "in_progress");
  assert.equal(edited.priority, "urgent");
  assert.equal(edited.createdAt, created.createdAt);
  await assert.rejects(repository.edit(id, taskInput, [], created.updatedAt), /changed/);
  await assert.rejects(repository.patch([id], { dueDate: "2026-02-30" }), /calendar dates/);
  await assert.rejects(repository.create({ ...taskInput, dueTime: "09:00" }), /due time/);
});

test("subtasks are edited, reordered, completed and deleted without completing their parent", async () => {
  const repository = createTestRepositories().tasks;
  const id = await repository.create(taskInput, [
    { title: "Check date", completed: false }, { title: "Pay fee", completed: false }, { title: "Keep receipt", completed: false },
  ]);
  const original = await repository.snapshot();
  const [first, second] = original.subtasks;
  await repository.edit(id, taskInput, [
    { id: second.id, title: "Pay online", completed: true }, { id: first.id, title: first.title, completed: true },
  ], original.tasks[0].updatedAt);
  const { tasks, subtasks } = await repository.snapshot();
  assert.equal(tasks[0].status, "todo");
  assert.deepEqual(subtasks.sort((a, b) => a.sortOrder - b.sortOrder).map(({ id, title, completed }) => [id, title, completed]), [
    [second.id, "Pay online", true], [first.id, "Check date", true],
  ]);
});

test("categories are unique, editable, and detached from tasks when deleted", async () => {
  const repository = createTestRepositories().tasks;
  const categoryId = await repository.saveCategory({ name: " Work ", color: "#2563eb" });
  await assert.rejects(repository.saveCategory({ name: "work", color: "#ffffff" }), /already exists/);
  const id = await repository.create({ ...taskInput, categoryId });
  await repository.saveCategory({ name: "Admin", color: "#197870" }, categoryId);
  assert.equal((await repository.snapshot()).taskCategories[0].name, "Admin");
  assert.equal((await getTask(repository, id)).categoryId, categoryId);
  await repository.deleteCategory(categoryId);
  assert.equal((await getTask(repository, id)).categoryId, undefined);
  await assert.rejects(repository.patch([id], { categoryId }), /no longer available/);
});

test("duplicates are independent, deletion cascades, and undo restores task and subtask IDs", async () => {
  const repository = createTestRepositories().tasks;
  const id = await repository.create(taskInput, [{ title: "Check number", completed: true }]);
  await repository.setCompleted(id, true);
  const copy = await repository.duplicate(id);
  const duplicate = await getTask(repository, copy);
  assert.equal(duplicate.title, "Renew registration (copy)");
  assert.equal(duplicate.status, "todo");
  const snapshot = await repository.snapshot();
  const copiedStep = snapshot.subtasks.find((item) => item.taskId === copy);
  assert.equal(copiedStep.completed, false);
  assert.equal(snapshot.subtasks.length, 2);
  const deleted = await repository.delete([id, copy]);
  assert.equal((await repository.snapshot()).subtasks.length, 0);
  assert.equal((await repository.list()).length, 0);
  await repository.restore(deleted);
  assert.deepEqual(await repository.snapshot(), snapshot);
  await assert.rejects(repository.restore(deleted), /already been restored/);
});

test("bulk mutations are atomic and Kanban and manual moves preserve ordering", async () => {
  const repository = createTestRepositories().tasks;
  const [first, second, third] = await Promise.all(["First", "Second", "Third"].map((title) => repository.create({ ...taskInput, title })));
  const categoryId = await repository.saveCategory({ name: "Bulk", color: "#111111" });
  await repository.patch([first, third], { categoryId, priority: "urgent" });
  assert.equal((await getTask(repository, third)).priority, "urgent");
  assert.equal((await getTask(repository, first)).categoryId, categoryId);
  await assert.rejects(repository.patch([first, "missing"], { status: "completed" }), /no longer available/);
  assert.equal((await getTask(repository, first)).status, "todo");
  await repository.move(second, "in_progress");
  await repository.move(third, "in_progress", second);
  assert.deepEqual((await repository.list()).filter((task) => task.status === "in_progress")
    .sort((a, b) => a.sortOrder - b.sortOrder).map(({ id }) => id), [third, second]);
  await repository.move(first, "todo", second, "after");
  assert.ok((await getTask(repository, first)).sortOrder > (await getTask(repository, second)).sortOrder);
  await repository.patch([first, second], { status: "completed" });
  assert.equal((await repository.list()).filter((task) => task.status === "completed").length, 2);
});

test("recurrence supports weekday intervals, month-end, leap years and inclusive limits", () => {
  const rule = (frequency, interval = 1, fields = {}) => ({ frequency, interval, ...fields });
  assert.equal(nextOccurrence(rule("daily", 3), "2026-12-01", "2026-12-01", 1), "2026-12-04");
  assert.equal(nextOccurrence(rule("weekly"), "2026-12-01", "2026-12-01", 1), "2026-12-08");
  assert.equal(nextOccurrence(rule("weekly", 2, { weekdays: [1, 3] }), "2026-12-02", "2026-11-30", 2), "2026-12-14");
  assert.equal(nextOccurrence(rule("weekly", 2, { weekdays: [1, 3] }), "2026-12-14", "2026-11-30", 3), "2026-12-16");
  assert.equal(nextOccurrence(rule("monthly"), "2027-01-31", "2027-01-31", 1), "2027-02-28");
  assert.equal(nextOccurrence(rule("monthly"), "2027-02-28", "2027-01-31", 2), "2027-03-31");
  assert.equal(nextOccurrence(rule("yearly"), "2024-02-29", "2024-02-29", 1), "2025-02-28");
  assert.equal(nextOccurrence(rule("yearly"), "2027-02-28", "2024-02-29", 4), "2028-02-29");
  assert.equal(nextOccurrence(rule("daily", 1, { endDate: "2026-12-02" }), "2026-12-01", "2026-12-01", 1), "2026-12-02");
  assert.equal(nextOccurrence(rule("daily", 1, { endDate: "2026-12-01" }), "2026-12-01", "2026-12-01", 1), undefined);
  assert.equal(nextOccurrence(rule("daily", 1, { maxOccurrences: 2 }), "2026-12-02", "2026-12-01", 2), undefined);
  assert.equal(nextStartDate("2026-12-01", "2026-12-02", "2026-12-05"), "2026-12-04");
});

test("recurrence creates a single successor and preserves history across concurrent completion, reopening, and deletion", async () => {
  const repository = createTestRepositories().tasks;
  const id = await repository.create({
    ...taskInput, dueDate: "2026-12-01", dueTime: "10:00", startDate: "2026-11-30",
    recurrence: { frequency: "daily", interval: 1, maxOccurrences: 2 },
  }, [{ title: "Repeat step", completed: true }]);
  await Promise.all([repository.setCompleted(id, true), repository.setCompleted(id, true)]);
  const first = await getTask(repository, id);
  const next = await getTask(repository, first.occurrence.nextTaskId);
  assert.equal(next.occurrence.previousTaskId, id);
  assert.equal(next.dueDate, "2026-12-02");
  assert.equal(next.dueTime, "10:00");
  assert.equal(next.startDate, "2026-12-01");
  assert.equal((await repository.snapshot()).subtasks.find(({ taskId }) => taskId === next.id).completed, false);
  assert.equal((await repository.list()).length, 2);
  await repository.setCompleted(id, false);
  await repository.setCompleted(id, true);
  assert.equal((await repository.list()).length, 2);
  await repository.setCompleted(next.id, true);
  assert.equal((await repository.list()).length, 2);
  const deleted = await repository.delete([next.id]);
  await repository.setCompleted(id, false);
  await repository.setCompleted(id, true);
  assert.equal((await repository.list()).length, 1);
  await repository.restore(deleted);
  assert.equal((await repository.list()).length, 2);
});

test("task views, combined filters, ranges, sorting, and palette search use stored task data", async () => {
  const repository = createTestRepositories().tasks;
  const categoryId = await repository.saveCategory({ name: "Vehicle records", color: "#112233" });
  await repository.create({ ...taskInput, title: "Zebra", dueDate: "2026-12-01", dueTime: "08:30", description: "Check eligibility", tags: ["permit"], categoryId });
  await repository.create({ ...taskInput, title: "Alpha", dueDate: "2026-12-01", description: "Check eligibility", tags: ["permit"], categoryId, priority: "urgent" });
  await repository.create({ ...taskInput, title: "Future", dueDate: "2026-12-02" });
  await repository.create({ ...taskInput, title: "Past", dueDate: "2026-11-30" });
  await repository.create({ ...taskInput, title: "Done", status: "completed", dueDate: "2026-11-30" });
  await repository.create({ ...taskInput, title: "Cancelled", status: "cancelled", dueDate: "2026-12-01" });
  const { tasks, taskCategories } = await repository.snapshot();
  const results = (view, filters = emptyFilters, order = "due", clock = now) => queryTasks(tasks, taskCategories, clock, view, filters, order).map(({ title }) => title);
  assert.deepEqual(results("today"), ["Zebra", "Alpha"]);
  assert.deepEqual(results("today", emptyFilters, "priority"), ["Alpha", "Zebra"]);
  assert.deepEqual(results("upcoming"), ["Future"]);
  assert.deepEqual(results("overdue"), ["Past", "Zebra"]);
  assert.deepEqual(results("overdue", emptyFilters, "due", new Date(2026, 11, 1, 8, 30, 0)), ["Past"]);
  assert.deepEqual(results("completed"), ["Done"]);
  assert.deepEqual(results("all", { ...emptyFilters, category: categoryId, tag: "Permit", query: "vehicle eligibility", dueTo: "2026-12-01" }, "title"), ["Alpha", "Zebra"]);
  assert.deepEqual(results("all", { ...emptyFilters, status: "cancelled" }), ["Cancelled"]);
  assert.equal((await repository.dueBetween("2026-12-01", "2026-12-01")).length, 3);
  const query = "vehicle permit eligibility";
  const matches = await searchOrganizer(query, [taskSearchProvider(tasks, taskCategories)]);
  assert.equal(matches.length, 2);
  assert.ok(matches.every(({ href }) => href.startsWith("/organizer/tasks?task=")));
});
