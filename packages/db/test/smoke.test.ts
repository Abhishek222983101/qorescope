import { expect, it } from "vitest";
import { DB_PACKAGE } from "../src";
it("exports", () => expect(DB_PACKAGE).toBe("@qorescope/db"));
