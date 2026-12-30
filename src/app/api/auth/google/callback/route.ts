import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { generateNextId, ID_PREFIXES } from "@/lib/idGenerator";
import { sendLoginAlertEmail, sendWelcomeEmail } from "@/lib/mailer";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  name?: string;
  picture?: string;
}

function parseRedirectFromState(stateParam: string | null): string {
  if (!stateParam) return "/profile";
  try {
    const decoded = JSON.parse(
      Buffer.from(stateParam, "base64url").toString("utf8")
    ) as { redirect?: unknown };
    if (
      typeof decoded.redirect === "string" &&
      decoded.redirect.startsWith("/") &&
      !decoded.redirect.startsWith("//")
    ) {
      return decoded.redirect;
    }
  } catch {
    // Fall back to default redirect
  }
  return "/profile";
}

export async function GET(req: NextRequest) {
  const baseUrl = req.nextUrl.origin;
  const { searchParams } = req.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");
  const redirectPath = parseRedirectFromState(searchParams.get("state"));

  if (oauthError || !code) {
    return NextResponse.redirect(
      new URL("/login?error=google_auth_failed", baseUrl)
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL("/login?error=google_not_configured", baseUrl)
    );
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(
        new URL("/login?error=google_auth_failed", baseUrl)
      );
    }

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenData.access_token) {
      return NextResponse.redirect(
        new URL("/login?error=google_auth_failed", baseUrl)
      );
    }

    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    if (!userInfoRes.ok) {
      return NextResponse.redirect(
        new URL("/login?error=google_auth_failed", baseUrl)
      );
    }

    const profile = (await userInfoRes.json()) as GoogleUserInfo;
    const googleId = profile.sub?.trim();
    const email = profile.email?.trim().toLowerCase();

    if (!googleId || !email) {
      return NextResponse.redirect(
        new URL("/login?error=google_auth_failed", baseUrl)
      );
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId }, { email }],
      },
      include: { role: true, status: true },
    });

    let isNewUser = false;
    let isFirstGoogleLink = false;

    if (user) {
      if (user.status.code !== "ACTIVE") {
        return NextResponse.redirect(
          new URL("/login?error=google_auth_failed", baseUrl)
        );
      }

      isFirstGoogleLink = !user.googleId;

      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId,
          avatar: profile.picture || user.avatar,
          name: user.name.trim() ? user.name : profile.name || email.split("@")[0],
          lastLoginAt: new Date(),
        },
        include: { role: true, status: true },
      });
    } else {
      isNewUser = true;
      const [customerRole, activeStatus] = await Promise.all([
        prisma.role.findFirst({ where: { code: "CUSTOMER" } }),
        prisma.generalStatus.findFirst({ where: { code: "ACTIVE" } }),
      ]);

      if (!customerRole || !activeStatus) {
        return NextResponse.redirect(
          new URL("/login?error=google_auth_failed", baseUrl)
        );
      }

      const userId = await generateNextId(prisma, ID_PREFIXES.USER);
      user = await prisma.user.create({
        data: {
          id: userId,
          email,
          name: profile.name?.trim() || email.split("@")[0],
          phone: "",
          googleId,
          avatar: profile.picture || null,
          roleId: customerRole.id,
          statusId: activeStatus.id,
          lastLoginAt: new Date(),
        },
        include: { role: true, status: true },
      });
    }

    const token = createSessionToken({
      id: user.id,
      email: user.email,
      role: user.role.code,
      name: user.name,
    });

    const res = NextResponse.redirect(new URL(redirectPath, baseUrl));
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    const userAgent = req.headers.get("user-agent") || "Unknown Device";
    const userEmail = user.email;
    const userName = user.name || "Athlete";
    const userId = user.id;
    const userWhatsapp = user.whatsapp;
    const shouldSendWelcome = isNewUser || isFirstGoogleLink;

    after(async () => {
      const tasks: Promise<unknown>[] = [
        sendLoginAlertEmail({
          to: userEmail,
          name: userName,
          userAgent,
        }),
      ];
      if (shouldSendWelcome) {
        tasks.push(
          sendWelcomeEmail({
            to: userEmail,
            name: userName,
            memberId: userId,
            whatsapp: userWhatsapp,
          })
        );
      }
      const results = await Promise.allSettled(tasks);
      results.forEach((r, idx) => {
        if (r.status === "rejected") {
          console.error(`[Google OAuth] Background email #${idx} failed:`, r.reason);
        }
      });
    });

    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(
      new URL("/login?error=google_auth_failed", baseUrl)
    );
  }
}
