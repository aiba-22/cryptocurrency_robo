import crypto from "crypto";
import { NextResponse } from "next/server";
import { getXClientId } from "@/server/data/settings";
import { buildAuthorizeUrl, X_APP_ORIGIN } from "@/server/service/xApiService";
import { X_AUTH_COOKIE, xAuthCookieOptions } from "../cookie";

export const GET = async () => {
  const clientId = await getXClientId();
  if (!clientId) return NextResponse.redirect(`${X_APP_ORIGIN}/setting`);

  const state = crypto.randomBytes(32).toString("base64url");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  const response = NextResponse.redirect(
    buildAuthorizeUrl({ clientId, state, codeChallenge })
  );
  response.cookies.set(
    X_AUTH_COOKIE,
    `${state}.${codeVerifier}`,
    xAuthCookieOptions
  );
  return response;
};
