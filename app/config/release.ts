export const organizerWorkspaceHref = "/organizer/workspace";

/**
 * Launch ships light theme only. Set to true to bring back dark mode:
 * the site then follows the visitor's system setting and the theme toggle
 * reappears in the header and organizer.
 */
export const darkModeEnabled = false;

export function getReleaseFeatures(environment: { NODE_ENV?: string; IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE?: string }) {
  const workspaceSwitch = environment.IUSEDAILY_ENABLE_ORGANIZER_WORKSPACE;
  return {
    everydayTools: true,
    organizerWorkspace: environment.NODE_ENV === "development" && (workspaceSwitch === undefined || workspaceSwitch === "true"),
    aiAssistant: false,
    dailyFlows: false,
  };
}

export function isOrganizerWorkspacePath(pathname: string) {
  // Next normalizes the path before routing. Treat backslashes and encoded
  // separators as separators too, so aliases cannot fall through the gate.
  let path: string;
  try { path = decodeURIComponent(pathname); } catch { path = pathname; }
  path = path.replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return path.startsWith("/organizer/");
}
