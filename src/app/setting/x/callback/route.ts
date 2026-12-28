import { NextResponse, type NextRequest } from "next/server";
import { connectX } from "@/server/data/settings";
import { X_APP_ORIGIN } from "@/server/service/xApiService";
import { X_AUTH_COOKIE, xAuthCookieOptions } from "../cookie";

const connect = async (request: NextRequest) => {
  const { searchParams } = request.nextUrl;
  const [state, codeVerifier] = (
    request.cookies.get(X_AUTH_COOKIE)?.value ?? ""
  ).split(".");
  const code = searchParams.get("code");
  if (!state || !codeVerifier || !code || searchParams.get("state") !== state)
    return false;

  try {
    const { status } = await connectX({ code, codeVerifier });
    return status === "success";
  } catch (error) {
    console.error("X connect error:", (error as Error)?.name);
    return false;
  }
};

export const GET = async (request: NextRequest) => {
  const result = (await connect(request)) ? "connected" : "failed";
  const response = NextResponse.redirect(`${X_APP_ORIGIN}/setting?x=${result}`);
  response.cookies.set(X_AUTH_COOKIE, "", { ...xAuthCookieOptions, maxAge: 0 });
  return response;
};
