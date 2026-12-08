import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { type Segment, type Separators, serialize, tokenize } from "../../src/index.js";

const strip = (segs: Segment[]) => segs.map(({ tag, elements }) => ({ tag, elements }));

describe("never throws", () => {
  it("on arbitrary bytes", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 400 }), (b) => {
        tokenize(b);
        tokenize(b, { maxSegmentLength: 5, maxSegments: 3, maxDiagnostics: 2 });
      }),
      { numRuns: 500 },
    );
  });

  it("on arbitrary strings", () => {
    fc.assert(fc.property(fc.string({ unit: "binary", maxLength: 400 }), (s) => void tokenize(s)));
  });

  it("on EDIFACT-like noise", () => {
    const piece = fc.constantFrom(
      "UNA",
      "UNB",
      "UNH",
      "UNT",
      "UNZ",
      "UNG",
      "UNE",
      "+",
      ":",
      "'",
      "?",
      "\r\n",
      "\n",
      " ",
      "1",
      "A",
      ".",
      "﻿",
      "UNOY",
    );
    fc.assert(
      fc.property(fc.array(piece, { maxLength: 80 }), (p) => {
        const s = p.join("");
        tokenize(s);
        tokenize(Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff));
      }),
      { numRuns: 1000 },
    );
  });
});

const sepPool = ["+", ":", "'", "?", "*", "!", ";", ">", "|", "#", "@", "$", "%", "^", "~", "/"];
const separators: fc.Arbitrary<Separators> = fc
  .shuffledSubarray(sepPool, { minLength: 4, maxLength: 4 })
  .chain(([component, data, release, terminator]) =>
    fc.constantFrom(".", ",").map((decimal) => ({
      component: component as string,
      data: data as string,
      release: release as string,
      terminator: terminator as string,
      decimal,
      repetition: "",
    })),
  );

const value = fc.string({ unit: fc.constantFrom(..."AB09 .,-+:'?*!;>|#é"), maxLength: 8 });
const segment = fc.record({
  tag: fc.stringMatching(/^[A-Z0-9]{3}$/).filter((t) => t !== "UNA"),
  elements: fc.array(fc.array(value, { minLength: 1, maxLength: 3 }), { maxLength: 4 }),
});

describe("round trip", () => {
  it("tokenize(serialize(x)) = x and serialize(tokenize(t)) = t, with custom separators", () => {
    fc.assert(
      fc.property(
        separators,
        fc.array(segment, { maxLength: 12 }),
        fc.constantFrom("", "\n", "\r\n"),
        (sep, segs, eol) => {
          const text = serialize(segs as Segment[], { separators: sep, una: true, eol });
          const r = tokenize(text);
          expect(r.separators).toEqual(sep);
          expect(strip(r.segments)).toEqual(segs);
          expect(serialize(r.segments, { separators: r.separators, una: r.una, eol })).toBe(text);
        },
      ),
      { numRuns: 500 },
    );
  });

  it("works without UNA using default separators", () => {
    fc.assert(
      fc.property(fc.array(segment, { maxLength: 12 }), (segs) => {
        const text = serialize(segs as Segment[]);
        expect(strip(tokenize(text).segments)).toEqual(segs);
      }),
    );
  });
});
