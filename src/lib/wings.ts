import readings from "../../data/readings.json";
import comments from "../../data/commentary.json";
import extra from "../../data/translations.json";
import { chapters } from "./book";
export function translation(slug: string, id: number | undefined, i: number) {
  if (!id) return extra[chapters.findIndex((c) => c.slug === slug) - 5][i];
  if (slug === "wenyan") return comments.wenyan[id - 1][i];
  if (slug.startsWith("xiang"))
    return i === 0 ? readings[id - 1][4] : comments.xiang[id - 1][i - 1];
  return readings[id - 1][3];
}
