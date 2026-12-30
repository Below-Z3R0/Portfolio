import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Pasa el idioma de la URL (`?lang=`) al layout como header `x-lang`,
 * para que el `<html lang>` salga correcto ya en el SSR.
 */
export function proxy(request: NextRequest) {
  const lang = request.nextUrl.searchParams.get("lang") === "en" ? "en" : "es";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-lang", lang);

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: "/",
};
