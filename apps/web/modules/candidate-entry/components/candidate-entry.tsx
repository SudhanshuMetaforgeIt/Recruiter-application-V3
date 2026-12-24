'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { gsap } from 'gsap';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardList, FileText, LoaderCircle, Save, ShieldCheck, Sparkles, Upload, X } from 'lucide-react';
import { candidateProfileSchema, validateExperience } from '../schema';
import ui from '../../admin-workspace/components/admin-dashboard.module.css';
import styles from './candidate-entry.module.css';

type Field = { key: string; label: string; type?: string; required?: boolean; max?: number; step?: string; placeholder?: string; help?: string; wide?: boolean; rows?: number; choices?: [string, string][] };
const sections: { id: string; title: string; description: string; fields: Field[] }[] = [
  { id: 'basic', title: 'Basic information', description: 'Contact details and a little context about your candidate.', fields: [
    { key: 'externalReference', label: 'Candidate reference', max: 100, placeholder: 'Optional external ID', help: 'A MetaForge candidate ID is generated when you create the profile.' }, { key: 'profileDate', label: 'Submission date', type: 'date' },
    { key: 'firstName', label: 'First name', required: true, max: 100, placeholder: 'First name' }, { key: 'lastName', label: 'Last name', required: true, max: 100, placeholder: 'Last name' },
    { key: 'currentCompany', label: 'Current company', max: 200, placeholder: 'Company name' }, { key: 'currentDesignation', label: 'Current designation', max: 200, placeholder: 'Current role' },
    { key: 'phone', label: 'Contact number', type: 'tel', required: true, max: 50, placeholder: '+91 …' }, { key: 'alternatePhone', label: 'Alternate contact number', type: 'tel', max: 50, placeholder: 'Optional alternate number' },
    { key: 'email', label: 'Email address', type: 'email', required: true, max: 254, placeholder: 'candidate@example.com' }, { key: 'linkedinUrl', label: 'LinkedIn URL', type: 'url', max: 500, placeholder: 'https://www.linkedin.com/in/…' },
    { key: 'highestQualification', label: 'Highest qualification', max: 255, placeholder: 'e.g. B.Tech, MCA, MBA' }, { key: 'source', label: 'Candidate source', max: 100, placeholder: 'e.g. Referral, LinkedIn, Job portal' },
  ] },
  { id: 'skills', title: 'Skills & technologies', description: 'Keep core skills and the tools they work with in separate fields.', fields: [
    { key: 'skillsText', label: 'Skills', wide: true, max: 2000, placeholder: 'e.g. Communication, Python, project management', help: 'Separate skills with commas. The first skill becomes the primary skill.' },
    { key: 'technologies', label: 'Technologies', wide: true, max: 2000, placeholder: 'e.g. SQL Server, Docker, Jira, FastAPI' },
  ] },
  { id: 'experience', title: 'Experience & compensation', description: 'Capture experience and annual compensation, with clear units.', fields: [
    { key: 'totalExperienceYears', label: 'Total years of experience', type: 'number', max: 99.99, step: '0.01', placeholder: 'e.g. 5.5', help: 'Use decimal years: 5.5 means 5 years and 6 months.' }, { key: 'relevantExperienceYears', label: 'Relevant experience', type: 'number', max: 99.99, step: '0.01', placeholder: 'e.g. 3.5' },
    { key: 'currentCtc', label: 'Current CTC · annual', type: 'number', max: 9999999999.99, step: '0.01', placeholder: 'e.g. 1200000', help: 'Enter the full annual amount, not a value in lakhs.' }, { key: 'expectedCtc', label: 'Expected CTC · annual', type: 'number', max: 9999999999.99, step: '0.01', placeholder: 'e.g. 1500000' },
    { key: 'currency', label: 'Currency', choices: [['INR', 'INR · Indian rupee'], ['USD', 'USD · US dollar'], ['GBP', 'GBP · Pound sterling'], ['EUR', 'EUR · Euro'], ['AED', 'AED · UAE dirham']] }, { key: 'noticePeriodDays', label: 'Notice period · days', type: 'number', max: 365, step: '1', placeholder: 'e.g. 30', help: 'Enter 0 if available immediately.' },
  ] },
  { id: 'availability', title: 'Location & availability', description: 'Preferences, availability, and the details that help you find a better match.', fields: [
    { key: 'currentLocation', label: 'Current location', max: 150, placeholder: 'e.g. Bengaluru' }, { key: 'preferredLocation', label: 'Preferred location', max: 150, placeholder: 'e.g. Bengaluru, Pune, Remote' },
    { key: 'interviewAvailability', label: 'Availability for interview', max: 1000, placeholder: 'e.g. Weekdays after 5 PM IST' }, { key: 'offerInHand', label: 'Offer in hand', choices: [['', 'Not specified'], ['true', 'Yes'], ['false', 'No']] },
    { key: 'reasonForChange', label: 'Reason for job change', max: 2000, wide: true, placeholder: 'e.g. Career growth, new opportunities' }, { key: 'summary', label: 'Notes', max: 10000, wide: true, rows: 4, placeholder: 'Additional context for your team…' },
  ] },
];
const numeric = new Set(['totalExperienceYears', 'relevantExperienceYears', 'currentCtc', 'expectedCtc', 'noticePeriodDays']);
type Draft = { id: string; updatedAt: string; resumeFileName: string | null };
type DraftItem = Draft & { profile: Record<string, unknown> };
async function request(path: string, options?: RequestInit) {
  const response = await fetch(`/api/v1/candidate-entry${path}`, { ...options, credentials: 'same-origin', cache: 'no-store' }); const result = await response.json();
  if (!response.ok) { const messages: Record<string, string> = { DUPLICATE_RECORD: 'A candidate with this email already exists. Check the repository before creating another profile.', STALE_DRAFT: 'This draft changed in another tab. Load the latest saved version before updating it.', DRAFT_NOT_FOUND: 'This draft is no longer available.', AUTHENTICATION_REQUIRED: 'Your session expired. Sign in again.', AI_SERVICE_UNAVAILABLE: 'Resume parsing is unavailable right now. You can still enter all details manually.', AI_SERVICE_NOT_CONFIGURED: 'Resume parsing is not configured. Manual entry is available.', AI_SERVICE_REQUEST_FAILED: 'This resume could not be parsed. Try a text-based PDF, DOCX or TXT file, or enter the details manually.', FILE_SIGNATURE_MISMATCH: 'The file content does not match its format. Choose a valid PDF, DOCX or TXT file.', RELEVANT_EXPERIENCE_EXCEEDS_TOTAL: 'Relevant experience cannot exceed total experience.' }; throw new Error(messages[result.error?.code] ?? result.error?.issues?.[0]?.message ?? 'The request could not be completed. Please try again.'); }
  return result;
}
export function CandidateEntry({ dashboard, today, onBack, onDirtyChange }: { dashboard: string; today: string; onBack: () => void; onDirtyChange: (dirty: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null); const fileInput = useRef<HTMLInputElement>(null); const draftsDialog = useRef<HTMLDialogElement>(null);
  const defaults = { profileDate: today, currency: 'INR' };
  const [values, setValues] = useState<Record<string, string>>(defaults); const [file, setFile] = useState<File | null>(null); const [draft, setDraft] = useState<Draft | null>(null); const [removeResume, setRemoveResume] = useState(false);
  const [stage, setStage] = useState<'entry' | 'review'>('entry'); const [saving, setSaving] = useState(false); const [parsing, setParsing] = useState(false); const [dragging, setDragging] = useState(false); const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [created, setCreated] = useState<{ candidateCode: string; firstName: string; lastName: string } | null>(null);
  const [drafts, setDrafts] = useState<DraftItem[]>([]); const [draftPage, setDraftPage] = useState(1); const [draftPages, setDraftPages] = useState(1); const [draftTotal, setDraftTotal] = useState<number | null>(null); const [draftsBusy, setDraftsBusy] = useState(false);
  const hasResume = !!file || !!draft?.resumeFileName && !removeResume;
  const completed = ['firstName', 'lastName', 'email', 'phone'].filter(key => values[key]?.trim()).length;
  useEffect(() => { const media = gsap.matchMedia(); media.add('(prefers-reduced-motion: no-preference)', () => { const ctx = gsap.context(() => gsap.from('[data-entry-enter]', { y: 12, opacity: 0, duration: .5, stagger: .05, ease: 'power2.out', clearProps: 'all' }), root); return () => ctx.revert(); }); return () => media.revert(); }, []);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  function update(key: string, value: string) { setValues(old => ({ ...old, [key]: value })); setDirty(true); setMessage(''); }
  function chooseFile(next: File | undefined) {
    if (!next) return; setError('');
    if (!/\.(pdf|docx|txt)$/i.test(next.name) || !next.size || next.size > 10 * 1024 * 1024) { setError('Choose a PDF, DOCX or TXT resume, up to 10 MiB.'); return; }
    const mime = /\.pdf$/i.test(next.name) ? 'application/pdf' : /\.docx$/i.test(next.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/plain';
    setFile(new File([next], next.name, { type: mime })); setRemoveResume(false); setDirty(true); setMessage('');
  }
  function profile() { const output: Record<string, unknown> = {}; for (const field of sections.flatMap(s => s.fields)) { const value = values[field.key]?.trim(); if (value) output[field.key] = numeric.has(field.key) ? Number(value) : field.key === 'offerInHand' ? value === 'true' : value; } return output; }
  function formData(includeProfile = true) { const form = new FormData(); if (includeProfile) form.set('profile', JSON.stringify(profile())); if (file) form.set('file', file); if (draft) { form.set('draftId', draft.id); form.set('expectedUpdatedAt', draft.updatedAt); } if (removeResume) form.set('removeResume', 'true'); return form; }
  async function save(later: boolean) {
    if (saving || parsing) return; setError(''); setMessage('');
    if (!later) { const parsed = candidateProfileSchema.safeParse(profile()); if (!parsed.success) { setError(parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).slice(0, 3).join(' · ')); setStage('entry'); return; } if (!validateExperience(parsed.data)) { setError('Relevant experience cannot exceed total experience.'); setStage('entry'); return; } }
    setSaving(true);
    try {
      const result = await request(later ? '/drafts' : '', { method: 'POST', body: formData() }); setDirty(false);
      if (later) { setDraft(result.data); setFile(null); if (fileInput.current) fileInput.current.value = ''; setRemoveResume(false); setDraftTotal(old => old === null ? null : old + (draft ? 0 : 1)); setMessage('Draft saved securely to your account, including any attached resume. You can continue later.'); }
      else { setCreated(result.data); setDraft(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Please try again.'); } finally { setSaving(false); }
  }
  async function parseResume() {
    if (!hasResume || parsing || saving) return; setParsing(true); setError(''); setMessage('');
    try {
      const result = await request('/parse', { method: 'POST', body: formData(false) }); const extracted = result.data.data as Record<string, unknown>;
      const mapped: Record<string, string> = {};
      for (const key of ['firstName', 'lastName', 'email', 'phone', 'alternatePhone', 'currentCompany', 'currentDesignation', 'linkedinUrl', 'highestQualification', 'currentLocation', 'preferredLocation', 'interviewAvailability', 'reasonForChange', 'summary', 'externalReference', 'source']) if (typeof extracted[key] === 'string') mapped[key] = extracted[key] as string;
      if (typeof extracted.name === 'string' && !mapped.firstName) { const parts = extracted.name.trim().split(/\s+/); mapped.firstName = parts[0]; if (parts.length > 1) mapped.lastName = parts.slice(1).join(' '); }
      if (typeof extracted.experienceYears === 'number' && Number.isFinite(extracted.experienceYears)) mapped.totalExperienceYears = String(extracted.experienceYears);
      for (const key of ['relevantExperienceYears', 'currentCtc', 'expectedCtc', 'noticePeriodDays']) if (typeof extracted[key] === 'number' && Number.isFinite(extracted[key])) mapped[key] = String(extracted[key]);
      if (typeof extracted.offerInHand === 'boolean') mapped.offerInHand = String(extracted.offerInHand);
      if (typeof extracted.currency === 'string') mapped.currency = extracted.currency;
      if (Array.isArray(extracted.skills)) mapped.skillsText = extracted.skills.filter(s => typeof s === 'string').join(', ').slice(0, 2000);
      if (Array.isArray(extracted.technologies)) mapped.technologies = extracted.technologies.filter(s => typeof s === 'string').join(', ').slice(0, 2000);
      setValues(old => { const next = { ...old }; for (const [key, value] of Object.entries(mapped)) if (!old[key]?.trim() || key === 'currency' && !old.currentCtc && !old.expectedCtc) next[key] = value; return next; }); setDirty(true);
      setMessage(`${result.data.extractionMode === 'deterministic' ? 'Basic resume extraction complete. Local extraction may miss details in unlabelled sections' : 'AI-assisted extraction complete'}. Empty fields have been filled where details were found. Review everything before saving.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Parsing failed. Manual entry is available.'); } finally { setParsing(false); }
  }
  async function loadDrafts(page = 1) {
    draftsDialog.current?.showModal(); setDraftsBusy(true); setError('');
    try { const result = await request(`/drafts?page=${page}`); setDrafts(result.data); setDraftPage(page); setDraftPages(Math.max(1, result.pagination.pages)); setDraftTotal(result.pagination.total); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Drafts could not be loaded.'); } finally { setDraftsBusy(false); }
  }
  async function loadDraft(id: string) {
    setDraftsBusy(true);
    try { const result = await request(`/drafts/${id}`); const next: Record<string, string> = {}; for (const field of sections.flatMap(s => s.fields)) { const value = result.data.profile[field.key]; if (value != null) next[field.key] = String(value); } setValues(next); setDraft(result.data); setFile(null); setRemoveResume(false); setDirty(false); setStage('entry'); setCreated(null); setError(''); setMessage('Saved draft loaded. Continue where you left off.'); draftsDialog.current?.close(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Draft could not be loaded.'); } finally { setDraftsBusy(false); }
  }
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); const parsed = candidateProfileSchema.safeParse(profile());
    if (!parsed.success) { setError(parsed.error.issues.map(issue => `${sections.flatMap(s => s.fields).find(f => f.key === issue.path[0])?.label ?? issue.path.join('.')}: ${issue.message}`).slice(0, 3).join(' · ')); return; }
    if (!validateExperience(parsed.data)) { setError('Relevant experience cannot exceed total experience.'); return; }
    setStage('review'); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function viewFile() { if (!file) return; const url = URL.createObjectURL(file); window.open(url, '_blank', 'noopener,noreferrer'); setTimeout(() => URL.revokeObjectURL(url), 60000); }
  function removeAttachmentAndDetails() {
    if (saving || parsing) return;
    setFile(null); setRemoveResume(true); setValues({ ...defaults, profileDate: values.profileDate || today }); setDirty(true); setError('');
    setMessage('Attachment and candidate details removed. You can upload another resume or enter details manually.');
    if (fileInput.current) fileInput.current.value = '';
  }
  function goBack() { if (saving || parsing || dirty && !window.confirm('Discard unsaved candidate changes? Save for later first if you want to keep them.')) return; onBack(); }
  return <div ref={root} className={`${styles.embedded} ${dashboard === '/admin' ? styles.superEntry : ''}`}>
      <main id="candidate-entry-main" className={`${ui.main} ${styles.main}`}>
        <button type="button" className={styles.backButton} disabled={saving || parsing} onClick={goBack}><ArrowLeft size={15} />{dashboard === '/dashboard/recruiter' || dashboard === '/dashboard/admin' || dashboard === '/admin' || dashboard === '/dashboard/lead' ? 'Candidate Repository' : 'Back to candidates'}</button>
        {created ? <section className={styles.complete}><span><CheckCircle2 size={39} /></span><p className={ui.eyebrow}>A NEW POSSIBILITY, CONNECTED</p><h1>Candidate added successfully.</h1><p>{created.firstName} {created.lastName} is now in your candidate repository.</p><strong>{created.candidateCode}</strong><div><button type="button" className={ui.primary} onClick={goBack}>Back to candidates<ArrowRight size={16} /></button><button className={ui.secondaryButton} onClick={() => { setCreated(null); setValues(defaults); setFile(null); setDraft(null); setRemoveResume(false); setStage('entry'); setMessage(''); setError(''); }}>Add another candidate</button></div></section> : <>
          <section className={ui.heading} data-entry-enter><div><span className={ui.eyebrow}>THE COMPLETE PICTURE. A BETTER CONNECTION.</span><div className={ui.titleLine}><h1>{stage === 'review' ? 'Review your candidate' : 'Candidate search & entry'}</h1></div><p>{stage === 'review' ? 'One final look before this profile joins your repository.' : 'Drop a resume to fill available details, or enter everything manually in one place.'}</p></div><button className={styles.draftButton} onClick={() => loadDrafts()} disabled={saving || parsing}><Save size={15} />Saved for later{draftTotal !== null && <span>{draftTotal}</span>}</button></section>
          {error && <div className={ui.error} role="alert">{error}<button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}{message && <div className={ui.success} role="status"><Check size={16} />{message}<button aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button></div>}
          {stage === 'entry' ? <form id="candidate-full-form" onSubmit={review} className={styles.form}>
            <section className={styles.parser} data-entry-enter><div className={styles.parserHeader}><div><h2><Sparkles size={16} />Resume parser</h2><p>Upload a PDF, DOCX or TXT resume to fill the details we can find.</p></div><span>Single candidate</span></div><div className={styles.parserBody}><label htmlFor="candidate-resume" className={`${styles.dropzone} ${dragging ? styles.dragging : ''}`} onDragOver={e => { e.preventDefault(); if (!saving && !parsing) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={e => { e.preventDefault(); setDragging(false); if (!saving && !parsing) chooseFile(e.dataTransfer.files[0]); }}><Upload size={22} /><strong>{file ? file.name : draft?.resumeFileName && !removeResume ? draft.resumeFileName : <>Drop a file here or <u>browse</u></>}</strong><small>{file ? `${(file.size / 1024).toFixed(0)} KB · Ready to review` : 'PDF, DOCX, TXT · Up to 10 MiB'}</small><input id="candidate-resume" ref={fileInput} className={styles.fileInput} type="file" accept=".pdf,.docx,.txt" disabled={saving || parsing} onChange={e => chooseFile(e.target.files?.[0])} /></label><div className={styles.parserActions}><p>Only empty fields are filled.<br />Review extracted information before saving.</p><div>{file && <button type="button" className={ui.secondaryButton} onClick={viewFile}>View resume</button>}{!file && draft?.resumeFileName && !removeResume && <a className={ui.secondaryButton} href={`/api/v1/candidate-entry/drafts/${draft.id}/resume`} target="_blank" rel="noopener noreferrer">Download resume</a>}<button type="button" className={styles.parseButton} onClick={parseResume} disabled={!hasResume || saving || parsing}>{parsing ? <LoaderCircle size={14} className={ui.spin} /> : <Sparkles size={14} />}{parsing ? 'Parsing resume…' : 'Parse resume'}</button></div>{hasResume && <button type="button" className={styles.removeFile} disabled={saving || parsing} onClick={removeAttachmentAndDetails}>Remove attachment and details</button>}</div></div></section>
            {sections.map(section => <section className={styles.section} key={section.id} id={section.id} data-entry-enter><header><span>{String(sections.indexOf(section) + 1).padStart(2, '0')}</span><div><h2>{section.title}</h2><p>{section.description}</p></div></header><div className={styles.fields}>{section.fields.map(field => <label key={field.key} className={field.wide ? styles.wide : ''}><span>{field.label}{field.required ? <b aria-label="required">*</b> : <small>Optional</small>}</span>{field.choices ? <select name={field.key} value={values[field.key] ?? ''} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing}>{field.choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select> : field.rows ? <textarea name={field.key} rows={field.rows} maxLength={field.max} value={values[field.key] ?? ''} placeholder={field.placeholder} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing} /> : <input name={field.key} type={field.type ?? 'text'} required={field.required} maxLength={field.type !== 'number' ? field.max : undefined} max={field.type === 'number' ? field.max : undefined} min={field.type === 'number' ? 0 : undefined} step={field.step} value={values[field.key] ?? ''} placeholder={field.placeholder} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing} />}{field.help && <em>{field.help}</em>}</label>)}</div></section>)}
          </form> : <div className={styles.review}><section className={styles.reviewIntro}><CheckCircle2 size={25} /><div><strong>Ready for a final check</strong><p>{hasResume ? 'A resume will be attached to this profile.' : 'No resume attached. You can add one from the repository later.'} Edit any field before you create the candidate.</p></div><button className={ui.secondaryButton} disabled={saving} onClick={() => setStage('entry')}>Edit details</button></section>{sections.map(section => <section className={styles.section} key={section.id}><header><ClipboardList size={18} /><div><h2>{section.title}</h2></div></header><dl className={styles.reviewGrid}>{section.fields.filter(f => values[f.key]?.trim()).map(field => <div key={field.key} className={field.wide ? styles.wide : ''}><dt>{field.label}</dt><dd>{field.key === 'offerInHand' ? values[field.key] === 'true' ? 'Yes' : 'No' : values[field.key]}</dd></div>)}{!section.fields.some(f => values[f.key]?.trim()) && <p className={styles.notAdded}>No optional details added.</p>}</dl></section>)}</div>}
          <div className={styles.stickyBar}><div><span><ShieldCheck size={15} />{draft ? 'Working on a saved draft' : `${completed} of 4 essential details added`}</span><p>Fill what you know. Save a draft anytime, or review the complete profile.</p></div><div>{stage === 'review' && <button className={ui.secondaryButton} disabled={saving} onClick={() => setStage('entry')}><ArrowLeft size={14} />Back to edit</button>}<button type="button" className={styles.saveLater} disabled={saving || parsing} onClick={() => save(true)}><Save size={14} />{saving ? 'Saving…' : 'Save for later'}</button>{stage === 'entry' ? <button className={ui.primary} type="submit" form="candidate-full-form" disabled={saving || parsing}>Review & continue<ArrowRight size={15} /></button> : <button className={ui.primary} disabled={saving} onClick={() => save(false)}>{saving ? 'Creating profile…' : 'Create candidate'}<Check size={15} /></button>}</div></div>
        </>}
      </main>
    <dialog ref={draftsDialog} className={ui.dialog}><div className={ui.dialogInner}><button className={ui.close} aria-label="Close saved drafts" onClick={() => draftsDialog.current?.close()}><X size={20} /></button><span className={ui.dialogIcon}><Save size={23} /></span><h2>Saved for later</h2><p className={styles.draftHint}>Drafts belong to your account. Loading a draft replaces the entries currently in this form.</p>{draftsBusy ? <p>Loading saved drafts…</p> : drafts.length ? <div className={styles.drafts}>{drafts.map(item => <button key={item.id} onClick={() => loadDraft(item.id)}><FileText size={19} /><span><strong>{[item.profile.firstName, item.profile.lastName].filter(Boolean).join(' ') || 'Unnamed candidate'}</strong><small>{String(item.profile.email || item.resumeFileName || 'Incomplete profile')}</small><em>{new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(item.updatedAt))}</em></span><ArrowRight size={15} /></button>)}</div> : <p>No saved drafts yet. Save any incomplete profile to come back to it later.</p>}{error && <p className={ui.formError} role="alert">{error}</p>}<div className={styles.draftPages}><button disabled={draftsBusy || draftPage <= 1} onClick={() => loadDrafts(draftPage - 1)}>Previous</button><span>Page {draftPage} of {draftPages}</span><button disabled={draftsBusy || draftPage >= draftPages} onClick={() => loadDrafts(draftPage + 1)}>Next</button></div></div></dialog>
  </div>;
}
