# Resume parser

The candidate entry screen now uses the resume module in `apps/ai/app/modules/resume_parser` through the authenticated web API. Parsing returns suggestions for review and does not create or update candidate records. Existing manually entered values are retained. An extracted currency may replace the default currency when no compensation has been entered.

## Endpoints

- Web: `POST /api/v1/candidate-entry/parse`, multipart `file` or an owned `draftId`.
- Internal AI: `POST /api/v1/resumes/parse-file`, multipart `file`.
- Internal AI: `POST /api/v1/resumes/parse`, JSON `{ "text": "..." }`.

Internal endpoints require `X-API-Key`. The web layer retains session, role, origin, upload and draft ownership checks. Synchronous parsing works without Redis; existing queued resume jobs use the same module.

Responses contain `extractionMode`, validated `data`, and `warnings`. Fields include candidate name and contacts, skills and technologies, current employer/designation, qualification, experience, location, and explicitly stated compensation and availability. Missing values remain null or empty lists. Every result includes `REVIEW_REQUIRED`.

PDF, DOCX and UTF-8 TXT are supported, up to 10 MiB. PDF extraction is limited to 100 pages, DOCX archives to 25 MiB uncompressed, and extracted text to 100,000 characters. DOCX paragraphs and nested table cells are read in document order. Scanned image-only PDFs require OCR, which is not implemented; empty extraction returns 422. Legacy `.doc` files are unsupported.

## Configuration

`apps/web/.env` needs `AI_SERVICE_URL` and `AI_SERVICE_API_KEY`. Use the same service key in `apps/ai/.env`.

`AI_PROVIDER=local` performs local heuristic extraction without cloud calls. It normalizes letter-spaced section headings and finds names beyond the first header lines in column-reordered PDFs. It recognizes contacts, explicit experience totals, current dated employment, degree qualifications, technical/domain/interpersonal skills and engineering/software tools. Explicitly labelled compensation, notice, locations, interview availability, offer status, source and external reference are supported. It avoids treating project durations as total experience and leaves unstated facts empty. Name and employment heuristics can still be wrong; review is required. It does not reconstruct an inferred employment timeline.

For structured AI extraction, set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in `apps/ai/.env`, then restart the AI service. The provider receives extracted document text. The prompt separates document data from instructions and requests factual extraction only. Responses are schema validated; incomplete, blocked, malformed, or invalid output fails rather than silently switching modes. Errors returned to clients and queue consumers exclude document text and provider responses. No automatic multi-provider cascade is enabled.

Run the service from `apps/ai` using `.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000` on Windows. Redis is required only for queue operations, not direct parsing.

## Verification (26 November 2026)

From `apps/ai`:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
.\.venv\Scripts\python.exe -m tests.check_stored_resumes
```

The stored-resume check reads an evenly spaced sample of 12 existing PDFs and 12 existing DOCX files locally. It writes no candidate records, prints only aggregate counts, and makes no cloud calls.

All 24 sampled resumes passed document extraction and the resume output schema. Latest field presence after the column-layout improvement: name 22/24, email 24/24, phone 24/24, skills 24/24, technologies 24/24, explicit experience 14/24, current company/designation 2/24. These counts measure presence, not accuracy against human-labelled ground truth. Current employer/designation extraction requires explicit labels or a recognizable current employment date/company/title group; other layouts can still need manual review.

Gemini request construction, output validation, truncation handling, and error redaction are tested with mocked responses. Live Gemini extraction was verified on 26 November 2026 using the configured server-side key and `GEMINI_MODEL=gemini-3.1-flash-lite`. The supplied PDF returned HTTP 200 and `extractionMode=gemini`, with name, initials, current employer/designation, highest qualification, skills and technologies present. Unstated CTC, notice period and offer status remained null. The Redis worker round-trip test is opt-in.

Validation completed: 22 Python tests passed, one Redis integration test skipped; web TypeScript checking and lint on the changed candidate files passed. The candidate-entry integration suite passed against a disposable MySQL database, covering parsing without candidate creation, owned drafts, full profile persistence, resume attachment, validation, and duplicate prevention. Its provider response is mocked; the separate stored-resume check exercises real document extraction locally.

### Local/LAN origin regression

Development requests from `127.0.0.1` and `localhost` are accepted alongside the configured LAN origin. An alias must match the request Host, scheme and configured application port; additional development hostnames come from `DEV_ALLOWED_ORIGINS`. Cross-site requests and arbitrary hosts remain rejected. Production continues to require the configured canonical origin.

With the AI service running, execute `node scripts/test-resume-origin.mjs` from `apps/web`. It checks loopback/LAN parsing and login validation, rejects foreign origins and incorrect ports, verifies production strictness, and parses existing PDF/DOCX resumes through the actual AI service. Only session lookup is replaced by an in-memory fixture; it does not create production sessions or modify candidates.

The updated reference is [Resume-And-Jd-Parsing](https://github.com/SudhanshuMetaforgeIt/Resume-And-Jd-Parsing/tree/main/resume-parser-module-ready_SUBMISSION). Its actual `src/ai/config.py` defaults to `gemini-3.1-flash-lite`; README model examples differ. The V3 integration uses the same Gemini REST endpoint, server-side header credential, source-grounded prompts, bounded retries and Gemini model fallback, adapted to the full candidate form. V3 extracts current designation from current employment and populates technologies, as requested for this form. It retains all evidenced skills rather than imposing the reference module's ten-skill cap. It does not silently switch to local mode when Gemini fails.


### Field extraction coverage

The reviewed column-layout PDF was tested through the running file endpoint and the web handler: full name and initials, normalized contact number, email, current company/designation, highest qualification, stated experience, domain skills and engineering technologies were verified. The permanent regression fixture uses sanitized candidate and employer values. The real source document is not copied into the repository.

Candidate IDs remain generated on profile creation. Submission date remains the user-selected/default workflow date. External references and candidate source require explicit resume labels. Compensation in LPA/lakhs is converted to full annual values; month/week notice durations convert to days. Ambiguous compensation ranges remain empty. A LinkedIn label without a URL does not become a guessed profile link. Fields absent from the resume, including relevant experience, CTC, locations, interview availability, offer status and reason for change, remain null.

To check the supplied PDF through the web handler and live AI service, run the origin regression script with an additional PDF path argument. It prints pass/fail results only.


### Gemini integration checks

Set `TEST_AI_MODE=gemini` and run `node scripts/test-resume-origin.mjs <review-pdf-path>` from `apps/web` to assert Gemini mode throughout local/LAN web-handler tests and real stored PDF/DOCX parsing. This performs live provider calls. The AI service private `.env` selects `AI_PROVIDER=gemini`; the API key is not sent to the browser or committed. `GEMINI_FALLBACK_MODELS` is a comma-separated Gemini model list. Generation uses a simplified schema to avoid provider grammar size limits; the complete application schema still validates every result.

Live Gemini integration result (26 November 2026): all six parsing calls passed with `TEST_AI_MODE=gemini`, including three localhost/LAN text uploads, an existing PDF, an existing DOCX and the supplied review PDF. Cross-site/foreign-origin rejection and production origin strictness also passed. The initial stored-PDF check exposed LinkedIn URL formatting validation; explicit profile addresses now normalize a missing scheme and support legacy `/pub/` URLs. Provider output is capped at 4096 tokens and incomplete responses remain rejected. The regression suite finished with 22 passing tests and one optional Redis test skipped.
