# Requirement candidate matching

In the recruiter submission dialog, choose an active requirement and click **Match to requirement**. Candidates from the shared directory are ranked across the full eligible pool, including profiles created by other recruiters. Search text narrows that pool; clear it to match everyone. Profiles already connected to the requirement are excluded. Normal directory search remains available.

The matcher reads the requirement's structured mandatory/preferred skills and minimum experience. Add skills to a requirement before matching; the tool does not invent criteria from its title. It uses candidate primary skills, skills text, technologies and normalized skill relations. It does not read or infer skills from unparsed resume files. Recruiters review details and select the actual resume separately. Changing requirements clears selections; switching search/match modes and result pages preserves them.

## Scoring

The existing Python AI service implements explainable deterministic ranking (`explainable-v1`), not LLM judgment. Mandatory skill coverage has weight 70, preferred skill coverage 20, and minimum experience coverage 10. Missing criterion groups are excluded and the remaining weights normalized to 100. Experience coverage is capped at one; unknown experience contributes zero when minimum experience is specified and is explicitly marked unknown. Duplicate skills do not inflate scores. Case/Unicode normalization and a reviewed alias catalog are applied; C and C++ remain different skills.

Scores reflect recorded criteria coverage, not likelihood of hiring success. The tool does not automatically select, reject, contact or submit candidates. No demographic or identity fields affect ranking. Only candidate IDs, skill labels and experience are sent to the internal matching service; contact information stays in the web application.

## Implementation and operation

- Web endpoint: `POST /api/v1/recruiter/candidate-matching`; session, role, origin and requirement-access checks apply.
- Internal endpoint: `POST /api/v1/match/candidates`; existing AI-service API-key authentication applies. Requests contain up to 500 profiles.
- Web service scans candidates by cursor in batches of 500, validates every returned ID/score, globally sorts, then paginates. It does not silently stop after the first page or first batch. A failed batch fails the request rather than reporting a partial ranking.
- Requirement deletion, closed/on-hold state, candidate deletion, eligibility and resume availability are checked. Source ownership never limits the candidate pool. Submission creation still revalidates assignment, candidate eligibility and exact resume ownership.
- Existing `AI_SERVICE_URL` and `AI_SERVICE_API_KEY` must be set in the web environment, and the updated Python AI service must be running. If unavailable, the UI reports that and leaves normal candidate search available. Do not expose the internal endpoint publicly without its API key.
- No schema migration, new paid model, automatic external data transfer or AI model configuration is required.

## Validation

Python: from `apps/ai`, run `.venv/Scripts/python.exe -m unittest tests.test_candidate_matching tests.test_api.ApiTests.test_candidate_batch_matching`.

Web: from the repository root, run `pnpm submission-candidates:test`. It uses a disposable MySQL database and an injected scorer to verify shared access, criteria requirements, response validation, exclusion of existing submissions, global ranking beyond 500 candidates, and the existing multi-profile submission workflow. The Python tests independently verify scoring and the authenticated internal HTTP contract.

## Maintaining skill aliases

`apps/ai/app/modules/candidate_matching/skill_aliases.py` contains the catalog, grouped by domain: languages, frameworks, cloud/DevOps, databases, data/AI, QA/security, embedded/automotive, SAP and enterprise applications. It currently contains 161 canonical concepts and 315 alternate labels (476 recognized labels including canonical names).

Add equivalent spellings or unambiguous abbreviations under the existing canonical concept. Matching normalizes both requirement and candidate skill labels. Import-time validation rejects any label mapped to two different concepts. Unknown labels are preserved for exact matching; labels are not removed or guessed. Tests verify every catalog entry, idempotence, typography normalization and critical distinctions.

Aliases do not imply related-skill experience. React is separate from React Native; Angular is separate from AngularJS; Java is separate from JavaScript; SQL is separate from SQL Server; SAP HANA is separate from SAP S/4HANA. Version labels and product families are not automatically collapsed. Add hierarchy/transferable-skill handling as a separately documented scoring feature rather than introducing false aliases. Do not automatically teach the catalog from candidate-written claims or let unreviewed model output overwrite it.
