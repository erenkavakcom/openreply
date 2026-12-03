import type { NextRequest } from "next/server";
import { cardRoute } from "@/lib/card-image";
import { hasDatabase } from "@/lib/db";
import { cardImageText, readIg, ruleByCode } from "@/lib/instagram";

// The picture of the card a comment's DM carries: Instagram fetches it from here when the card is sent. Public (no
// sign-in), so the address carries a signed code, not a bare rule number.
export async function GET(req: NextRequest, { params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  // on a development machine without a database: a sample, so the drawing can be looked at (/kart/x?t=Any text)
  if (!hasDatabase() && process.env.NODE_ENV !== "production")
    return cardRoute({ text: req.nextUrl.searchParams.get("t") || kod.toLocaleUpperCase("tr-TR"), username: "hesabin" });
  const rule = hasDatabase() ? await ruleByCode(kod).catch(() => null) : null;
  if (!rule) return new Response("Not found", { status: 404 });
  const { username } = await readIg();
  return cardRoute({ text: cardImageText(rule), username });
}
