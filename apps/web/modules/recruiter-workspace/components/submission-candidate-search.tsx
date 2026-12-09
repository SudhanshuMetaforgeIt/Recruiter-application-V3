'use client';
import { useEffect, useState } from 'react';
import { CandidateProfile } from './candidate-profile';
import styles from './submission-candidate-search.module.css';

type Candidate = { id: string; name: string; code: string; email: string; phone: string; skill: string | null; location: string | null; experience: string | null; company: string | null; match?: { score: number; matchedSkills: string[]; missingSkills: string[]; preferredMatches: string[]; experienceKnown: boolean; meetsMinimumExperience: boolean | null } };
type Results = { candidates: Candidate[]; total: number; pages: number; page: number; criteria?: { title: string; requiredSkills: string[]; preferredSkills: string[]; minimumExperience: number | null } };

export function SubmissionCandidateSearch({ disabled, requirementId }: { disabled: boolean; requirementId: string }) {
  const [query, setQuery] = useState({ search: '', page: 1, mode: 'search' });
  const [result, setResult] = useState<Results | null>(null);
  const [selected, setSelected] = useState<Candidate[]>([]);
  const [error, setError] = useState('');
  const [loadedQuery, setLoadedQuery] = useState<typeof query | null>(null);
  const [retry, setRetry] = useState(0);
  const loading = loadedQuery !== query;
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = query.mode === 'match'
          ? await fetch('/api/v1/recruiter/candidate-matching', { method: 'POST', signal: controller.signal, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requirementId, search: query.search, page: query.page }) })
          : await fetch(`/api/v1/recruiter/submission-candidates?${new URLSearchParams({ search: query.search, page: String(query.page) })}`, { signal: controller.signal, credentials: 'same-origin', cache: 'no-store' });
        if (!response.ok) {
          const code = (await response.json()).error?.code;
          const messages: Record<string, string> = { MATCHING_REQUIREMENT_SKILLS_REQUIRED: 'Add mandatory or preferred skills to this requirement before matching.', AI_SERVICE_NOT_CONFIGURED: 'The AI matching service is not configured. You can continue using candidate search.', AI_SERVICE_UNAVAILABLE: 'The AI matching service is unavailable. Retry or switch to candidate search.', REQUIREMENT_NOT_FOUND: 'This requirement is no longer available to you.', REQUIREMENT_NOT_ACTIVE: 'Matching is unavailable for a closed or on-hold requirement.' };
          throw new Error(response.status === 401 ? 'Your session expired. Please sign in again.' : messages[code] ?? 'Could not load candidates. Please retry.');
        }
        const data = (await response.json()).data as Results;
        if (!controller.signal.aborted) { setResult(data); setError(''); setLoadedQuery(query); }
      } catch (reason) {
        if (!controller.signal.aborted) { setError(reason instanceof Error ? reason.message : 'Search failed.'); setLoadedQuery(query); }
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, retry, requirementId]);

  return <fieldset className={styles.search} disabled={disabled}>
    <legend>Choose candidates from the shared directory</legend>
    <div className={styles.matchTools}><button type="button" aria-pressed={query.mode === 'search'} onClick={() => setQuery(q => ({ ...q, mode: 'search', page: 1 }))}>Search directory</button><button type="button" disabled={!requirementId} aria-pressed={query.mode === 'match'} onClick={() => setQuery(q => ({ ...q, mode: 'match', page: 1 }))}>Match to requirement</button></div>
    {!requirementId && <p>Choose a requirement above to find matching candidates.</p>}
    <label htmlFor="submission-candidate-search">Search candidates</label>
    <input id="submission-candidate-search" type="search" maxLength={100} value={query.search} placeholder="Name, email, phone, skills, company, location or 3–5 years" onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} onChange={event => setQuery(q => ({ ...q, search: event.target.value, page: 1 }))} />
    <p>Search all eligible candidates, including profiles added by other recruiters. Select up to 50 profiles, then choose a resume for each. Your selections stay selected across searches and pages.</p>
    <div aria-live="polite" role="status">{loading ? query.mode === 'match' ? <div className={styles.matchLoading}><span className={styles.progressRing} role="progressbar" aria-label="Matching candidates" aria-valuetext="Matching in progress"><svg viewBox="0 0 48 48" aria-hidden="true"><circle className={styles.ringTrack} cx="24" cy="24" r="19" /><circle className={styles.ringArc} cx="24" cy="24" r="19" /></svg></span><div><strong>Finding matching profiles…</strong><p>Reviewing skills and experience across eligible candidates.</p></div></div> : 'Searching candidates…' : null}</div>
    {error && <p role="alert">{error} <button type="button" onClick={() => { setLoadedQuery(null); setRetry(n => n + 1); }}>Retry search</button></p>}
    {!loading && !error && <>
      {query.mode === 'match' && result?.criteria && <div className={styles.matchCriteria}><strong>Matches for {result.criteria.title}</strong><p>Required: {result.criteria.requiredSkills.join(', ') || 'Not specified'}. Preferred: {result.criteria.preferredSkills.join(', ') || 'Not specified'}. Minimum experience: {result.criteria.minimumExperience ?? 'Not specified'} years.</p><p>Explainable skill and experience ranking from the AI service. Scores support your review; they do not predict job performance. Profiles already connected to this requirement are excluded.</p></div>}
      <div className={styles.results}>{result?.candidates.map(candidate => <button type="button" key={candidate.id} aria-pressed={selected.some(c => c.id === candidate.id)} disabled={selected.length >= 50 && !selected.some(c => c.id === candidate.id)} onClick={() => setSelected(current => current.some(c => c.id === candidate.id) ? current.filter(c => c.id !== candidate.id) : [...current, candidate])}>
        <strong>{candidate.name}</strong>
        {query.mode === 'match' && candidate.match && <><b className={styles.matchScore}>{candidate.match.score}% criteria match</b><span>Matched: {candidate.match.matchedSkills.join(', ') || 'No required skills confirmed'}</span><span>Missing required: {candidate.match.missingSkills.join(', ') || 'None'}</span>{candidate.match.preferredMatches.length > 0 && <span>Preferred: {candidate.match.preferredMatches.join(', ')}</span>}{!candidate.match.experienceKnown && <span>Experience not provided — verify with candidate</span>}{candidate.match.meetsMinimumExperience === false && <span>Minimum experience not confirmed</span>}</>}<span>{candidate.code} · {candidate.email} · {candidate.phone}</span>
        <span>{[candidate.skill, candidate.experience !== null ? `${candidate.experience} years` : null, candidate.location, candidate.company].filter(Boolean).join(' · ') || 'Additional details not provided'}</span>
      </button>)}</div>
      {!result?.candidates.length && <p>No eligible candidates found. Try fewer keywords or add a candidate and resume from Candidates.</p>}
      {!!result?.pages && <div className={styles.pagination}><button type="button" disabled={query.page <= 1} onClick={() => setQuery(q => ({ ...q, page: q.page - 1 }))}>Previous</button><span>Page {query.page} of {result.pages}</span><button type="button" disabled={query.page >= result.pages} onClick={() => setQuery(q => ({ ...q, page: q.page + 1 }))}>Next</button></div>}
    </>}
    <p role="status">{selected.length} candidates selected. Choose one resume version for every selected profile.</p>
    {selected.map(candidate => <section key={candidate.id} className={styles.selected} aria-label={`Selected candidate ${candidate.name}`}><div className={styles.selectionHeading}><h3>{candidate.name}</h3><button type="button" onClick={() => setSelected(current => current.filter(c => c.id !== candidate.id))}>Remove selection</button></div><input type="hidden" name="candidateIds" value={candidate.id} /><details open><summary>Review profile and choose resume</summary><CandidateProfile id={candidate.id} selectResume resumeFieldName={`resumeId:${candidate.id}`} /></details></section>)}
  </fieldset>;
}
