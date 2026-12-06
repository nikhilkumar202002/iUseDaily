export const organizerWorkspaceHref = "/organizer/workspace";

/**
 * The site always opens in the light theme (the visitor's system setting is
 * ignored). Visitors can switch to dark with the header toggle, and that
 * choice is remembered. Set to false to ship light only and hide the toggle.
 */
export const darkModeEnabled = true;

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
