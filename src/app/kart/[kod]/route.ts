import type { NextRequest } from "next/server";
import { isSignedIn } from "@/lib/auth";
import { cardRoute } from "@/lib/card-image";
import { hasDatabase } from "@/lib/db";
import { CARD_LOOK, cardImageText, cardLook, readIg, ruleByCode } from "@/lib/instagram";

// The picture of the card a comment's DM carries: Instagram fetches it from here when the card is sent. Public (no
// sign-in), so the address carries a signed code, not a bare rule number.
export async function GET(req: NextRequest, { params }: { params: Promise<{ kod: string }> }) {
  const { kod } = await params;
  const p = req.nextUrl.searchParams;
  const hex = (name: "bg" | "accent") => (/^[0-9a-f]{6}$/i.test(p.get(name) ?? "") ? `#${p.get(name)}` : CARD_LOOK[name]);
  const sample = () => ({ text: (p.get("t") ?? "").slice(0, 60) || "ÖRNEK", look: { bg: hex("bg"), accent: hex("accent") } });
  // on a development machine without a database: a sample, so the drawing can be looked at (/kart/x?t=Any text)
  if (!hasDatabase()) return process.env.NODE_ENV !== "production" ? cardRoute({ ...sample(), username: "hesabin" }) : new Response("Not found", { status: 404 });
  // the panel's preview of colours not saved yet: any text and colours, so only for the signed-in owner
  if (kod === "onizleme") {
    if (!(await isSignedIn())) return new Response("Not found", { status: 404 });
    const res = await cardRoute({ ...sample(), username: (await readIg()).username });
    res.headers.set("cache-control", "private, no-store");
    return res;
  }
  const rule = await ruleByCode(kod).catch(() => null);
  if (!rule) return new Response("Not found", { status: 404 });
  const s = await readIg();
  return cardRoute({ text: cardImageText(rule), username: s.username, look: cardLook(s) });
}
