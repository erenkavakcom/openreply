import { ImageResponse } from "next/og";
import { CARD_FONT } from "@/lib/card-fonts";

// The picture on the card a comment's DM carries (the generic template in lib/instagram), drawn here so a rule needs
// no picture of its own: the rule's text in large letters, the account's @name above it, in the colours set in the
// panel. Square; Instagram may crop it to a wide strip, so everything sits in the middle band.

// The Latin Extended file carries the Turkish letters (ş, ğ, İ) and gets a name of its own: the renderer keeps one
// font per name and weight, so under the same name it is dropped and those letters are drawn thin, in the renderer's
// built-in font.
const fonts = (["latin-700", "latin-ext-700"] as const).map((f) => ({
  name: f === "latin-700" ? "Montserrat" : "Montserrat Ext",
  data: Buffer.from(CARD_FONT[f], "base64"),
  weight: 700 as const,
  style: "normal" as const,
}));

export type CardLook = { bg: string; accent: string };
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** a colour between two, for the glow behind the text */
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};
/** white on a dark colour, near-black on a light one */
const inkOn = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? "#0b1020" : "#ffffff";
};
export const CARD_SIZE = { width: 1080, height: 1080 };

/** Large for a word, smaller for a sentence: sized so the longest word fits the width and the lines fit the band. */
const sizeFor = (text: string) => {
  const longest = Math.max(...text.split(/\s+/).map((w) => [...w].length), 1);
  const total = [...text].length;
  const byWord = longest > 14 ? 72 : longest > 12 ? 88 : longest > 9 ? 112 : longest > 6 ? 146 : 190;
  const byLength = total > 44 ? 58 : total > 30 ? 70 : total > 18 ? 88 : total > 12 ? 112 : 190;
  return Math.min(byWord, byLength);
};

export async function renderCard({ text, username, look }: { text: string; username?: string; look: CardLook }) {
  const size = sizeFor(text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: look.bg,
          backgroundImage: `radial-gradient(circle at 50% 50%, ${mix(look.bg, look.accent, 0.3)} 0%, ${look.bg} 72%)`,
          color: inkOn(look.bg),
          fontFamily: "Montserrat, Montserrat Ext",
          fontWeight: 700,
        }}
      >
        {username ? <div style={{ display: "flex", fontSize: 34, opacity: 0.75, marginBottom: 14 }}>@{username}</div> : null}
        <div style={{ display: "flex", justifyContent: "center", fontSize: size, lineHeight: 1.1, letterSpacing: size > 110 ? -3 : -1, padding: "0 64px", textAlign: "center" }}>
          {text}
        </div>
        <div style={{ display: "flex", marginTop: 30, padding: "15px 36px", borderRadius: 12, backgroundColor: look.accent, color: inkOn(look.accent), fontSize: 32 }}>
          Aşağıdaki butona dokun
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts },
  );
}

/** The card picture as a response; a drawing failure answers 404, and Instagram then shows the card without one. */
export async function cardRoute(props: { text: string; username?: string; look: CardLook }) {
  try {
    const png = await (await renderCard(props)).arrayBuffer();
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    console.error("[kart] drawing failed:", e);
    return new Response("Not found", { status: 404 });
  }
}
