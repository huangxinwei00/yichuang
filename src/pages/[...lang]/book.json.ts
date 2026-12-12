import { book, convert } from "../../lib/book";
import readings from "../../../data/readings.json";
export function getStaticPaths() {
  return [undefined, "hant"].map((lang) => ({ params: { lang } }));
}
export function GET({ params }: { params: { lang?: string } }) {
  return new Response(
    convert(
      JSON.stringify(
        book.map((x, i) => ({
          id: x.id,
          name: x.full,
          b: x.binary,
          url: x.url,
          tr: x.tr,
          lines: x.lines,
          image: x.image,
          j: x.judgment,
          tag: readings[i]?.[0],
          tips: readings[i]?.[5].split("|"),
        })),
      ),
      !!params.lang,
    ),
  );
}
