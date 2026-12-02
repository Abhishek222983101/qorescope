import { describe, expect, it } from "vitest";
import { formatQor, short, span, utc } from "../src/lib/format";

describe("formatQor (exact, rounds half up)", () => {
  it.each([
    ["0", "0"],
    ["8450000", "8.45"],
    ["686000000", "686"],
    ["3473080000", "3,473.08"],
    ["30900000", "30.9"],
    ["8450", "0.0085"],
    ["1", "<0.0001"],
    ["50", "0.0001"],
    ["999999", "1"],
    ["999995000", "1,000"],
    ["1000000", "1"],
    ["1005000", "1.01"],
  ])("%s uqor → %s", (uqor, out) => expect(formatQor(uqor)).toBe(out));
  it("handles very large amounts without losing precision", () => {
    expect(formatQor("123456789000000")).toBe("123,456,789");
    expect(formatQor("9007199254740993000000")).toBe("9,007,199,254,740,993");
  });
});

describe("time helpers", () => {
  it("utc is stable and zero-padded", () => {
    expect(utc(1796216998)).toBe("2 Dec 13:09 UTC");
    expect(utc(null)).toBe("never");
  });
  it("span picks a readable unit", () => {
    expect(span(40)).toBe("40 s");
    expect(span(600)).toBe("10 min");
    expect(span(3 * 3600)).toBe("3 h");
    expect(span(5 * 86400)).toBe("5 days");
  });
  it("short keeps head and tail and leaves short strings alone", () => {
    expect(short("qor1v5npuskzymabcdefghijklmnopq4k", 10, 4)).toBe("qor1v5npus…pq4k");
    expect(short("abc", 10, 4)).toBe("abc");
  });
});
