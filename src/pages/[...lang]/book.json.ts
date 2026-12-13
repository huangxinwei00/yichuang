import { book, toHans, toHant } from "../../lib/book";
import readings from "../../../data/readings.json";
export function getStaticPaths() {
  return [undefined, "hant"].map((lang) => ({ params: { lang } }));
}
export function GET({ params }: { params: { lang?: string } }) {
  const hant = !!params.lang;
  const orig = (s: string) => (hant ? s : toHans(s));
  const note = (s: string) => (hant ? toHant(s) : s);
  return new Response(
    JSON.stringify(
      book.map((x, i) => ({
        id: x.id,
        name: orig(x.full),
        b: x.binary,
        url: x.url,
        tr: orig(x.tr),
        lines: x.lines.map(orig),
        image: orig(x.image),
        j: orig(x.judgment),
        tag: readings[i]?.[0] ? note(readings[i][0]) : undefined,
        translation:note(readings[i][2]),idea:note(readings[i][8]),action:note(readings[i][9]),
        tips: readings[i]?.[5]?.split("|").map(note),
      })),
    ),
    { headers: { "Content-Type": "application/json;charset=utf-8" } },
  );
}
