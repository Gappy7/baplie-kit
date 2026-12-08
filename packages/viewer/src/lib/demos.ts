import feeder from "../../../../fixtures/demo/feeder-1000teu.edi?url";
import issues from "../../../../fixtures/demo/feeder-1000teu-issues.edi?url";
import large from "../../../../fixtures/demo/large-20000teu.edi?url";
import medium from "../../../../fixtures/demo/medium-8000teu.edi?url";

export interface Demo {
  id: string;
  file: string;
  url: string;
  title: string;
  detail: string;
}

/** Synthetic plans from `fixtures/demo` (fictional operators, invented owner prefixes). */
export const DEMOS: readonly Demo[] = [
  {
    id: "issues",
    file: "feeder-1000teu-issues.edi",
    url: issues,
    title: "Feeder with issues",
    detail: "587 units, 15 planted defects",
  },
  {
    id: "feeder",
    file: "feeder-1000teu.edi",
    url: feeder,
    title: "Feeder",
    detail: "587 units, clean",
  },
  {
    id: "medium",
    file: "medium-8000teu.edi",
    url: medium,
    title: "Medium",
    detail: "4 791 units, clean",
  },
  {
    id: "large",
    file: "large-20000teu.edi",
    url: large,
    title: "Large",
    detail: "11 971 units, clean",
  },
];
