import { describe, expect, it } from "vitest";
import { csvToObjects, parseCsv } from "./csv";

describe("csv", () => {
  it("handles quotes, escaped quotes, embedded newlines, CRLF and BOM", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\n"line1\nline2",z\n')).toEqual([
      ["a", "b"],
      ["x, y", 'say "hi"'],
      ["line1\nline2", "z"],
    ]);
  });
  it("maps rows to header keys and skips blank lines", () => {
    expect(csvToObjects("name, age\nAnn,3\n\nBo\n")).toEqual([
      { name: "Ann", age: "3" },
      { name: "Bo", age: "" },
    ]);
  });
});
