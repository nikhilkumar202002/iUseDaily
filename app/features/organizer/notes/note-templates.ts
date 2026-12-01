import type { NoteDocument, NoteNode } from "../../../types/organizer";

const paragraph = (text: string): NoteNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (text: string): NoteNode => ({ ...paragraph(text), type: "heading", attrs: { level: 2 } });
const checks = (items: string[]): NoteNode => ({
  type: "taskList", content: items.map((text) => ({ type: "taskItem", attrs: { checked: false }, content: [paragraph(text)] })),
});

function template(title: string, sections: [string, string][], checklist?: string[]) {
  const content: NoteDocument = {
    type: "doc",
    content: sections.length ? sections.flatMap(([label, prompt]) => [heading(label), paragraph(prompt)]) : [{ type: "paragraph" }],
  };
  if (checklist?.length) content.content.push(heading("Checklist"), checks(checklist));
  return { title, content };
}

export const noteTemplates = [
  template("Blank Note", []),
  template("Meeting Notes", [["Agenda", "What needs to be discussed?"], ["Decisions", "Record the decisions and why they were made."], ["Follow-up", "List owners and due dates."]]),
  template("Daily Journal", [["Today", "What happened today?"], ["Reflection", "What went well? What would you change?"]]),
  template("Study Notes", [["Key concepts", "Define each concept in your own words."], ["Questions", "What do you want to review next time?"]]),
  template("Project Planning", [["Goal", "Describe the outcome."], ["Milestones", "List milestones and owners."], ["Risks", "What could delay the project?"]]),
  template("Brainstorming", [["Prompt", "What problem are you trying to solve?"], ["Ideas", "Capture possible approaches."], ["Next experiment", "What can you test first?"]]),
  template("Job Interview Preparation", [["Role and company", "Record the role and company research."], ["Examples", "Draft a few examples using situation, task, action, and result."], ["Questions", "What would you like to ask?"]]),
  template("Travel Planning", [["Itinerary", "Add destinations, dates, and bookings."], ["Practical details", "Record transport and accommodation."], ["Budget", "Estimate major expenses."]]),
  template("Weekly Review", [["Wins", "List what went well this week."], ["Open items", "Review unfinished commitments."], ["Next week", "Choose your priorities."]]),
  template("Personal Checklist", [["Purpose", "What is this checklist for?"]], ["Add your first item", "Review what is left"]),
];
