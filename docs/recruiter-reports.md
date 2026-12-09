# Recruiter performance workbook

The **Download Excel** button in Reports creates a comprehensive ExcelJS workbook. The first sheet follows the V2 Field/Value format, with recruiter name/email, selected client/requirement/arrival period, export author and time, and performance totals.

## Included sheets

1. Summary — identity, filters, requirements, assignments, distinct connected candidates, recorded submissions, interview rounds/outcomes, offers and onboarding.
2. Report details — filter context, timing definitions, scope and missing-data rules.
3. Submissions — the selected submission table or supporting cohort table.
4. Interview tracking — scheduled rounds and their current outcomes.
5. Requirement timeline — arrival, first assignment, first actual submission, first submitter and elapsed minutes.
6. Recruiter assignment timing — each assignment and that recruiter's first submission after assignment.
7. Submission outcomes — current profile status totals.
8. Interview outcomes — round/status totals.
9. Assigned Requirements — client, positions, status, priority, experience, skills, locations, source salary values, owner and lead.
10. Candidate profiles — unique connected candidates, contact/professional details, experience, skills, availability, recorded CTC, source and profile author.
11. Candidate education — recorded qualifications and institutions.
12. Employment history — recorded employers, designations and dates.
13. Submission detail ledger — full scoped submission state, lead review, client rejection, resubmission and provenance fields.
14. Submitted resume versions — exact attached immutable resume ID, filename and version. No current resume is substituted for unknown historical files.
15. Submission status history — recorded transitions, dates, actors and notes.
16. Interviews — rounds, scheduling, interviewers, cancellations and replacement flags.
17. Interview feedback history — all recorded feedback versions, outcomes, scores, notes, authors and current flags.
18. Offers_Onboarding — all offer versions, current flags, compensation/currency, acceptance/decline, planned and actual joining dates.
19. Offer outcome history — recorded offer-state transitions.
20. Client performance — requirement, position, profile, interview and offer totals for each client in scope.
21. Recruiter performance — per-recruiter assignments, profiles, actual sends, interviews and offers. Individual exports include only the authorized recruiter; manager exports may include the selected recruiter or all authorized recruiters.

22. Sourced Profiles — profiles added by the selected recruiter, plus shared profiles they connected to the cohort, including profiles with no submission draft.
23. Submitted Profiles — candidate/requirement records with an actual send-to-lead/client event, retaining exact resume references.
24. Non-Submitted — sourced profiles with no recorded send within the report cohort, including draft-only and never-connected profiles.

## Sourced and non-submitted scope

Without a client/requirement filter, sourced profiles include profiles created by the selected recruiter in the selected profile-creation period, plus any shared candidate connected through their submissions to the selected requirement-arrival cohort. These are two explicitly different date bases: profile creation for repository additions and requirement arrival for submission activity. With a client or requirement filter, only connected profiles can be attributed to that scope; unconnected repository profiles are excluded. Non-Submitted means no recorded send in this report cohort, not proof of no submission to any other role. These rules are also written into the workbook's Report details sheet.

## Scope and interpretation

- Recruiter reports remain scoped to their requirements and their own candidate submissions. Timeline assignment history can show collaborators on those requirements; it does not grant access to another recruiter's profile ledger.
- Client, requirement, recruiter and requirement-arrival date filters define the cohort. Dates are interpreted/displayed in IST. A date filter describes when requirements arrived, not when candidate profiles were created.
- The selected tab's table follows search/status/round filters. Supporting tabs and comprehensive detail sheets show the full authorized cohort with those table-only refinements cleared. Summary totals describe the cohort, so they may exceed the selected filtered table's row count.
- “Profiles added by selected recruiter in cohort” counts distinct connected candidates whose creator is that recruiter, not the size of the shared candidate repository. Connected profiles count candidate/requirement pairs and may repeat a candidate across different roles.
- Submission totals use recorded send-to-lead/client events. Draft creation is not a send. V2 read-only historical submissions retain their original submitted timestamp semantics.
- Arrival-to-assignment starts at recorded requirement creation. Assignment-to-first-submission uses that submitter's assignment. Missing/negative intervals are not replaced with zero.
- There is no separate NOT_JOINED offer outcome in the current schema. Declined offers and overdue accepted joinings are reported separately. Overdue means a current accepted offer has passed its planned joining date with no actual joining date at export time; it is not proof the candidate did not join.
- Monetary values preserve stored units and currencies; no legacy salary-unit conversion is inferred. Private storage paths, authentication data and password hashes are never exported.

## Implementation and verification

`modules/reports/server/export-data.ts` loads scoped detailed records and complete paginated report tabs. The export route reads them in one Repeatable Read transaction. `modules/reports/server/excel.ts` creates frozen/filterable detail sheets with readable headers, alternating rows and numeric values for counts, durations and recorded amounts. IDs and phone numbers stay text; formula-looking user text stays a string.

Exports reject cohorts above 10,000 parent records per detail section instead of silently truncating them. Narrow the cohort when this occurs. The existing export route uses the default Node runtime without an explicit runtime segment setting, for compatibility with Cache Components.

Run `pnpm reports:test` from the repository root. Tests use a disposable MySQL database and read generated workbooks back through ExcelJS to check scope, summary identity/counts, timing, detailed sheets and safe cell types.
