import { NextResponse, type NextRequest } from "next/server";
import { getReleaseFeatures, isOrganizerWorkspacePath } from "./app/config/release";

export function proxy(request: NextRequest) {
  if (!isOrganizerWorkspacePath(request.nextUrl.pathname)) return NextResponse.next();

  if (!getReleaseFeatures(process.env).organizerWorkspace) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const response = NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export const config = { matcher: ["/organizer/:path*"] };
