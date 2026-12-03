import { ImageResponse } from "next/og";
import { NUNITO } from "@/lib/card-fonts";

// The picture on the card a comment's DM carries (the generic template in lib/instagram), drawn here so a rule needs
// no picture of its own: the rule's text in large letters, the account's @name above it. Square; Instagram may crop it
// to a wide strip, so everything that matters sits in the middle band.

// Only the ExtraBold files (everything on the card is bold). The Latin Extended file carries the Turkish letters (ş, ğ,
// İ) and gets a name of its own: the renderer keeps one font per name and weight, so under the same name it is
// dropped and those letters are drawn thin, in the renderer's built-in font.
const fonts = (["latin-800", "latin-ext-800"] as const).map((f) => ({
  name: f === "latin-800" ? "Nunito" : "Nunito Ext",
  data: Buffer.from(NUNITO[f], "base64"),
  weight: 800 as const,
  style: "normal" as const,
}));

const NAVY = "#071030";
const BRAND = "#D62A0D";
export const CARD_SIZE = { width: 1080, height: 1080 };

/** Large for a word, smaller for a sentence: sized so the longest word fits the width and the lines fit the band. */
const sizeFor = (text: string) => {
  const longest = Math.max(...text.split(/\s+/).map((w) => [...w].length), 1);
  const total = [...text].length;
  const byWord = longest > 14 ? 84 : longest > 12 ? 104 : longest > 9 ? 132 : longest > 6 ? 172 : 224;
  const byLength = total > 44 ? 68 : total > 30 ? 84 : total > 18 ? 104 : total > 12 ? 132 : 224;
  return Math.min(byWord, byLength);
};

function Corner({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  // the image renderer chokes on style keys set to undefined, so only the needed ones are added
  const b = "4px solid rgba(255,255,255,0.85)";
  const style: Record<string, string | number> = { position: "absolute", width: 44, height: 44 };
  style[pos[0] === "t" ? "top" : "bottom"] = 28;
  style[pos[1] === "l" ? "left" : "right"] = 28;
  style[pos[0] === "t" ? "borderTop" : "borderBottom"] = b;
  style[pos[1] === "l" ? "borderLeft" : "borderRight"] = b;
  return <div style={style} />;
}

export async function renderCard({ text, username }: { text: string; username?: string }) {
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
          backgroundColor: NAVY,
          backgroundImage: "radial-gradient(circle at 50% 50%, #1b2a6b 0%, #071030 70%)",
          color: "white",
          fontFamily: "Nunito, Nunito Ext",
          position: "relative",
        }}
      >
        <Corner pos="tl" />
        <Corner pos="tr" />
        <Corner pos="bl" />
        <Corner pos="br" />
        {username ? <div style={{ display: "flex", fontSize: 38, fontWeight: 800, color: "rgba(255,255,255,0.75)", letterSpacing: 1 }}>@{username}</div> : null}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            fontSize: size,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: size > 120 ? -3 : -1,
            marginTop: 12,
            padding: "0 70px",
            textAlign: "center",
          }}
        >
          {text}
        </div>
        <div style={{ display: "flex", marginTop: 34, padding: "16px 38px", borderRadius: 999, backgroundColor: BRAND, fontSize: 36, fontWeight: 800 }}>
          Aşağıdaki butona dokun
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts },
  );
}

/** The card picture as a response; a drawing failure answers 404, and Instagram then shows the card without one. */
export async function cardRoute(props: { text: string; username?: string }) {
  try {
    const png = await (await renderCard(props)).arrayBuffer();
    return new Response(png, { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    console.error("[kart] drawing failed:", e);
    return new Response("Not found", { status: 404 });
  }
}
