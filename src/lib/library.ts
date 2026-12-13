import terms from "../../data/terms.json";
import courses from "../../data/courses.json";
import experts from "../../data/experts.json";
export { terms, courses, experts };
export const termURL = (name: string) =>
  "wiki/" + terms.find((x) => x.name === name)!.slug + "/";
export const library = [
  ...terms.map((t) => ({
    url: "wiki/" + t.slug + "/",
    title: t.name,
    description: t.body,
  })),
  ...courses.map((t) => ({
    url: "learn/" + t.slug + "/",
    title: t.name,
    description: t.body,
  })),
  ...experts.flatMap((t) => [
    { url: "scholars/" + t.slug + "/", title: t.name, description: t.body },
    {
      url: "scholars/" + t.slug + "/work/",
      title: "《" + t.work + "》",
      description: t.task,
    },
  ]),
];
