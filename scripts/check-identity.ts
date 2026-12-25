import assert from "node:assert/strict";
import {
  ALLOWED_EMAIL_DOMAINS,
  ALLOWED_HD,
} from "../src/config/identity";
import {
  computeYearOfStudy,
  isAllowedHd,
  isAllowedInstituteEmail,
  parseInstituteEmail,
} from "../src/lib/identity";

function yearFor(email: string, at: string) {
  const identity = parseInstituteEmail(email);
  return identity
    ? computeYearOfStudy(identity.admissionYear, identity.programme, new Date(at))
    : null;
}

assert.equal(yearFor("b24043@students.iitmandi.ac.in", "2026-12-21T12:00:00.000Z"), "Y3");
assert.equal(yearFor("b24043@students.iitmandi.ac.in", "2027-01-15T12:00:00.000Z"), "Y3");
assert.equal(yearFor("b24043@students.iitmandi.ac.in", "2027-06-30T18:29:59.000Z"), "Y3");
assert.equal(yearFor("b24043@students.iitmandi.ac.in", "2027-06-30T19:00:00.000Z"), "Y4");
assert.equal(yearFor("b25001@students.iitmandi.ac.in", "2026-07-01T00:00:00.000Z"), "Y2");
assert.equal(yearFor("b26001@students.iitmandi.ac.in", "2026-08-01T00:00:00.000Z"), "Y1");
assert.equal(yearFor("b26001@students.iitmandi.ac.in", "2026-06-30T00:00:00.000Z"), null);
assert.equal(yearFor("b24043@students.iitmandi.ac.in", "2028-07-01T00:00:00.000Z"), null);

assert.deepEqual(
  parseInstituteEmail("  B24043@Students.IITMandi.ac.in  "),
  { rollNumber: "b24043", admissionYear: 2024, programme: "ug" },
);
assert.equal(parseInstituteEmail("m24001@students.iitmandi.ac.in"), null);
assert.equal(
  isAllowedInstituteEmail("b24043@students.iitmandi.ac.in.evil.com"),
  false,
);
assert.equal(isAllowedInstituteEmail("someone@gmail.com"), false);
assert.equal(isAllowedInstituteEmail("someone@iitmandi.ac.in"), true);
assert.deepEqual(ALLOWED_EMAIL_DOMAINS, [
  "students.iitmandi.ac.in",
  "iitmandi.ac.in",
]);
assert.equal(ALLOWED_HD.length, 0);
assert.equal(isAllowedHd("any-workspace.example"), true);
assert.equal(isAllowedHd(undefined), true);
assert.equal(
  isAllowedHd("unlisted.example", ["iitmandi.ac.in"]),
  false,
  "an unlisted hosted domain must be rejected",
);

console.log("Identity assertions passed.");
