'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { gsap } from 'gsap';
import { AlertTriangle, ArrowLeft, ArrowRight, Bookmark, Check, CheckCircle2, ClipboardList, FileText, LoaderCircle, Save, ShieldCheck, Sparkles, Upload, X } from 'lucide-react';
import { candidateProfileSchema, validateExperience } from '../schema';
import type { DuplicateCandidateMatch, DuplicateCheckResult } from '../duplicate';
import { BulkQueueList, BulkSummary, type BulkQueueItem } from './bulk-queue';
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
    { key: 'technologies', label: 'Technologies', wide: true, max: 2000, placeholder: 'e.g. QA Automation Engineer, Senior Data Engineer', help: 'Candidate role/headline extracted from the top or summary of the resume.' },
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
type ApiError = Error & { code?: string; matches?: DuplicateCandidateMatch[] };
async function sha256Hex(file: File): Promise<string | null> {
  try {
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}
async function request(path: string, options?: RequestInit) {
  const response = await fetch(`/api/v1/candidate-entry${path}`, { ...options, credentials: 'same-origin', cache: 'no-store' }); const result = await response.json();
  if (!response.ok) {
    const messages: Record<string, string> = { DUPLICATE_CANDIDATE: result.error?.message || 'This candidate already exists in the database.', DUPLICATE_RECORD: 'A candidate with this email already exists. Check the repository before creating another profile.', STALE_DRAFT: 'This draft changed in another tab. Load the latest saved version before updating it.', DRAFT_NOT_FOUND: 'This draft is no longer available.', AUTHENTICATION_REQUIRED: 'Your session expired. Sign in again.', AI_SERVICE_UNAVAILABLE: 'Resume parsing is unavailable right now. You can still enter all details manually.', AI_SERVICE_NOT_CONFIGURED: 'Resume parsing is not configured. Manual entry is available.', AI_SERVICE_REQUEST_FAILED: 'This resume could not be parsed. Try a text-based PDF, DOCX or TXT file, or enter the details manually.', FILE_SIGNATURE_MISMATCH: 'The file content does not match its format. Choose a valid PDF, DOCX or TXT file.', RELEVANT_EXPERIENCE_EXCEEDS_TOTAL: 'Relevant experience cannot exceed total experience.' };
    const err = new Error(messages[result.error?.code] ?? result.error?.issues?.[0]?.message ?? 'The request could not be completed. Please try again.') as ApiError;
    err.code = result.error?.code;
    err.matches = Array.isArray(result.error?.matches) ? result.error.matches : undefined;
    throw err;
  }
  return result;
}
const MAX_BULK_RESUMES = 5;
let nextQueueFallback = 1;
const makeQueueId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `q-${nextQueueFallback++}`);
function normalizePhoneQuick(raw: string | undefined) {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  if (digits.length < 7 || /^0+$/.test(digits)) return null;
  return digits.length >= 10 ? digits.slice(-10) : digits;
}
function mapExtractedFields(extracted: Record<string, unknown>): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const key of ['firstName', 'lastName', 'email', 'phone', 'alternatePhone', 'currentCompany', 'currentDesignation', 'linkedinUrl', 'highestQualification', 'currentLocation', 'preferredLocation', 'interviewAvailability', 'reasonForChange', 'summary', 'externalReference', 'source']) if (typeof extracted[key] === 'string') mapped[key] = extracted[key] as string;
  if (typeof extracted.name === 'string' && !mapped.firstName) { const parts = extracted.name.trim().split(/\s+/); mapped.firstName = parts[0]; if (parts.length > 1) mapped.lastName = parts.slice(1).join(' '); }
  if (typeof extracted.experienceYears === 'number' && Number.isFinite(extracted.experienceYears)) mapped.totalExperienceYears = String(extracted.experienceYears);
  for (const key of ['relevantExperienceYears', 'currentCtc', 'expectedCtc', 'noticePeriodDays']) if (typeof extracted[key] === 'number' && Number.isFinite(extracted[key])) mapped[key] = String(extracted[key]);
  if (typeof extracted.offerInHand === 'boolean') mapped.offerInHand = String(extracted.offerInHand);
  if (typeof extracted.currency === 'string') mapped.currency = extracted.currency;
  if (Array.isArray(extracted.skills) || Array.isArray(extracted.technologies)) {
    const mergedSkills: string[] = [];
    const seen = new Set<string>();
    for (const item of [...(Array.isArray(extracted.skills) ? extracted.skills : []), ...(Array.isArray(extracted.technologies) ? extracted.technologies : [])]) {
      if (typeof item !== 'string') continue;
      const clean = item.trim();
      if (clean && !seen.has(clean.toLowerCase())) { seen.add(clean.toLowerCase()); mergedSkills.push(clean); }
    }
    if (mergedSkills.length) mapped.skillsText = mergedSkills.join(', ').slice(0, 2000);
  }
  const roleHeadline = typeof extracted.headlineRole === 'string' && extracted.headlineRole.trim()
    ? extracted.headlineRole.trim()
    : typeof extracted.currentDesignation === 'string' && extracted.currentDesignation.trim()
      ? extracted.currentDesignation.trim()
      : '';
  if (roleHeadline) mapped.technologies = roleHeadline.slice(0, 2000);
  else if (Array.isArray(extracted.technologies)) mapped.technologies = extracted.technologies.filter(s => typeof s === 'string').join(', ').slice(0, 2000);
  return mapped;
}
function duplicateSummary(matches: DuplicateCandidateMatch[]) {
  const first = matches[0];
  if (!first) return '';
  const name = [first.firstName, first.lastName].filter(Boolean).join(' ') || first.email;
  const reasons = first.matchedBy.map(r => r === 'resume' ? 'resume file' : r).join(', ');
  return `Duplicate candidate detected: ${name} (${first.candidateCode}) already exists in the database — matched by ${reasons}.`;
}
export function CandidateEntry({ dashboard, today, onBack, onDirtyChange }: { dashboard: string; today: string; onBack: () => void; onDirtyChange: (dirty: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null); const fileInput = useRef<HTMLInputElement>(null); const draftsDialog = useRef<HTMLDialogElement>(null);
  const lastParsedKeyRef = useRef<string | null>(null);
  const defaults = { profileDate: today, currency: 'INR' };
  const [values, setValues] = useState<Record<string, string>>(defaults); const [file, setFile] = useState<File | null>(null); const [draft, setDraft] = useState<Draft | null>(null); const [removeResume, setRemoveResume] = useState(false);
  const [stage, setStage] = useState<'entry' | 'review'>('entry'); const [mode, setMode] = useState<'single' | 'bulk'>('single'); const [saving, setSaving] = useState(false); const [parsing, setParsing] = useState(false); const [dragging, setDragging] = useState(false); const [dirty, setDirty] = useState(false);
  const [bulkQueue, setBulkQueue] = useState<BulkQueueItem[]>([]);
  const [activeQueueId, setActiveQueueId] = useState<string | null>(null);
  const bulkQueueRef = useRef<BulkQueueItem[]>([]);
  const updateQueue = (updater: (prev: BulkQueueItem[]) => BulkQueueItem[]) => {
    setBulkQueue(prev => {
      const next = updater(prev);
      bulkQueueRef.current = next;
      return next;
    });
  };
  const activeQueueCount = bulkQueue.filter(q => q.status !== 'submitted').length;
  const isQueueFull = mode === 'bulk' && activeQueueCount >= MAX_BULK_RESUMES;
  const parsedFileName = lastParsedKeyRef.current && file ? file.name : null;
  const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [created, setCreated] = useState<{ candidateCode: string; firstName: string; lastName: string } | null>(null);
  const [fileHash, setFileHash] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateCandidateMatch[]>([]);
  const [checkingDup, setCheckingDup] = useState(false);
  const [drafts, setDrafts] = useState<DraftItem[]>([]); const [draftPage, setDraftPage] = useState(1); const [draftPages, setDraftPages] = useState(1); const [draftTotal, setDraftTotal] = useState<number | null>(null); const [draftsBusy, setDraftsBusy] = useState(false);
  const hasResume = !!file || !!draft?.resumeFileName && !removeResume;
  const completed = ['firstName', 'lastName', 'email', 'phone'].filter(key => values[key]?.trim()).length;
  useEffect(() => { const media = gsap.matchMedia(); media.add('(prefers-reduced-motion: no-preference)', () => { const ctx = gsap.context(() => gsap.from('[data-entry-enter]', { y: 12, opacity: 0, duration: .5, stagger: .05, ease: 'power2.out', clearProps: 'all' }), root); return () => ctx.revert(); }); return () => media.revert(); }, []);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  useEffect(() => {
    const email = values.email?.trim() ?? '';
    const phone = values.phone?.trim() ?? '';
    const hasEmail = email.includes('@') && email.includes('.');
    const hasPhone = phone.replace(/\D+/g, '').length >= 7;
    if (!hasEmail && !hasPhone && !fileHash) {
      const clearTimer = setTimeout(() => { setDuplicates([]); setCheckingDup(false); }, 0);
      return () => clearTimeout(clearTimer);
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCheckingDup(true);
      try {
        const params = new URLSearchParams();
        if (hasEmail) params.set('email', email);
        if (hasPhone) params.set('phone', phone);
        if (fileHash) params.set('fileHash', fileHash);
        const res = await fetch(`/api/v1/candidate-entry/check-duplicate?${params}`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
        if (!res.ok) return;
        const json = await res.json() as { data?: DuplicateCheckResult };
        if (!controller.signal.aborted) {
          setDuplicates(json.data?.matches ?? []);
        }
      } catch (e) {
        if ((e as Error)?.name !== 'AbortError') { /* silent background check; server still enforces on submit */ }
      } finally {
        if (!controller.signal.aborted) setCheckingDup(false);
      }
    }, fileHash && !hasEmail && !hasPhone ? 0 : 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [values.email, values.phone, fileHash]);
  function resetActiveForm(clearNotice = true) {
    setActiveQueueId(null);
    setFile(null);
    setFileHash(null);
    setDuplicates([]);
    lastParsedKeyRef.current = null;
    setRemoveResume(false);
    setValues({ ...defaults, profileDate: today });
    setStage('entry');
    setError('');
    if (clearNotice) setMessage('');
    if (fileInput.current) fileInput.current.value = '';
  }
  function profileFrom(vals: Record<string, string>) {
    const output: Record<string, unknown> = {};
    for (const field of sections.flatMap(s => s.fields)) {
      const value = vals[field.key]?.trim();
      if (value) output[field.key] = numeric.has(field.key) ? Number(value) : field.key === 'offerInHand' ? value === 'true' : value;
    }
    return output;
  }
  function isItemReady(item: BulkQueueItem) {
    if (item.status === 'submitted' || item.duplicates.length > 0 || item.batchDuplicateOf) return false;
    const parsed = candidateProfileSchema.safeParse(profileFrom(item.values));
    return parsed.success && validateExperience(parsed.data);
  }
  function itemValidationError(item: BulkQueueItem): string | null {
    if (item.duplicates.length > 0) return duplicateSummary(item.duplicates);
    if (item.batchDuplicateOf) return `Duplicate of another resume in this batch (${item.batchDuplicateOf}).`;
    const parsed = candidateProfileSchema.safeParse(profileFrom(item.values));
    if (!parsed.success) return parsed.error.issues.map(i => `${sections.flatMap(s => s.fields).find(f => f.key === i.path[0])?.label ?? i.path.join('.')}: ${i.message}`).slice(0, 3).join(' · ');
    if (!validateExperience(parsed.data)) return 'Relevant experience cannot exceed total experience.';
    return null;
  }
  function update(key: string, value: string) {
    setValues(old => {
      const next = { ...old, [key]: value };
      if (activeQueueId) {
        updateQueue(prev => prev.map(q => (q.id === activeQueueId ? { ...q, values: next } : q)));
      }
      return next;
    });
    setDirty(true);
    setMessage('');
  }
  function batchDuplicateFor(targetId: string, fileHashVal: string | null, vals: Record<string, string>) {
    const email = vals.email?.trim().toLowerCase() || '';
    const phone = normalizePhoneQuick(vals.phone);
    for (const other of bulkQueueRef.current) {
      if (other.id === targetId || other.status === 'submitted') continue;
      if (fileHashVal && other.fileHash && fileHashVal === other.fileHash) return other.file.name;
      if (email && other.values.email?.trim().toLowerCase() === email) return other.file.name;
      const otherPhone = normalizePhoneQuick(other.values.phone);
      if (phone && otherPhone && phone === otherPhone) return other.file.name;
    }
    return null;
  }
  async function parseBulkSequentially(itemsToParse: BulkQueueItem[]) {
    for (const target of itemsToParse) {
      if (!bulkQueueRef.current.some(q => q.id === target.id)) continue;
      updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, status: 'parsing', error: undefined } : q)));
      try {
        // 1. Check resume hash immediately before parsing
        if (target.fileHash) {
          const dupRes = await fetch(`/api/v1/candidate-entry/check-duplicate?fileHash=${encodeURIComponent(target.fileHash)}`, { credentials: 'same-origin', cache: 'no-store' });
          if (dupRes.ok) {
            const dupJson = await dupRes.json() as { data?: DuplicateCheckResult };
            if (dupJson.data?.duplicate && dupJson.data.matches.length) {
              updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, status: 'duplicate', duplicates: dupJson.data!.matches, error: duplicateSummary(dupJson.data!.matches) } : q)));
              continue;
            }
          }
        }
        // 2. Parse via existing endpoint (includes duplicateCheck on email/phone/hash)
        const form = new FormData();
        form.set('file', target.file);
        const result = await request('/parse', { method: 'POST', body: form });
        const extracted = result.data.data as Record<string, unknown>;
        const mapped = { ...defaults, profileDate: today, ...mapExtractedFields(extracted) };
        const serverHash = typeof result.data.fileHash === 'string' ? result.data.fileHash : target.fileHash;
        const dupCheck = result.data.duplicateCheck as DuplicateCheckResult | undefined;
        const dbMatches = dupCheck?.matches ?? [];
        const batchDup = batchDuplicateFor(target.id, serverHash, mapped);
        if (dbMatches.length > 0) {
          updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, fileHash: serverHash, values: mapped, duplicates: dbMatches, batchDuplicateOf: batchDup, status: 'duplicate', error: duplicateSummary(dbMatches) } : q)));
        } else if (batchDup) {
          updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, fileHash: serverHash, values: mapped, duplicates: [], batchDuplicateOf: batchDup, status: 'duplicate', error: `Duplicate of another resume in this batch (${batchDup}).` } : q)));
        } else {
          updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, fileHash: serverHash, values: mapped, duplicates: [], batchDuplicateOf: null, status: 'parsed', error: undefined } : q)));
        }
      } catch (reason) {
        updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, status: 'failed', error: reason instanceof Error ? reason.message : 'Could not parse this resume.' } : q)));
      }
    }
  }
  async function addBulkFiles(fileList: FileList | File[]) {
    setError('');
    setMessage('');
    const incoming = Array.from(fileList);
    if (!incoming.length) return;
    const activeItems = bulkQueueRef.current.filter(q => q.status !== 'submitted');
    const slots = Math.max(0, MAX_BULK_RESUMES - activeItems.length);
    if (slots <= 0) {
      setError(`Limit reached: Maximum ${MAX_BULK_RESUMES} resumes allowed at a time. Review, submit, or clear resumes first.`);
      return;
    }
    const chosen = incoming.slice(0, slots);
    if (incoming.length > slots) setError(`Bulk import limit is ${MAX_BULK_RESUMES} resumes. Taking the first ${slots} file(s).`);
    const accepted: BulkQueueItem[] = [];
    const skipped: string[] = [];
    const seenHashes = new Set(bulkQueueRef.current.filter(q => q.status !== 'submitted').map(q => q.fileHash).filter(Boolean));
    for (const raw of chosen) {
      if (!/\.(pdf|docx|txt)$/i.test(raw.name) || !raw.size || raw.size > 10 * 1024 * 1024) { skipped.push(raw.name); continue; }
      const mime = /\.pdf$/i.test(raw.name) ? 'application/pdf' : /\.docx$/i.test(raw.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/plain';
      const normalized = new File([raw], raw.name, { type: mime });
      const h = await sha256Hex(normalized);
      if (h && seenHashes.has(h)) { skipped.push(`${raw.name} (duplicate file)`); continue; }
      if (h) seenHashes.add(h);
      accepted.push({ id: makeQueueId(), file: normalized, fileHash: h, status: 'queued', values: { ...defaults, profileDate: today }, duplicates: [], batchDuplicateOf: null });
    }
    if (skipped.length) setError(`Skipped: ${skipped.join(', ')}`);
    if (!accepted.length) return;
    updateQueue(prev => [...prev, ...accepted]);
    void parseBulkSequentially(accepted);
  }
  function reviewQueueItem(id: string) {
    const item = bulkQueueRef.current.find(q => q.id === id);
    if (!item) return;
    setActiveQueueId(id);
    setFile(item.file);
    setFileHash(item.fileHash);
    setRemoveResume(false);
    setDraft(null);
    setValues({ ...defaults, profileDate: today, ...item.values });
    setDuplicates(item.duplicates);
    setStage('entry');
    setDirty(true);
    lastParsedKeyRef.current = item.fileHash || item.file.name;
    if (item.duplicates.length) {
      setError(duplicateSummary(item.duplicates));
    } else if (item.batchDuplicateOf) {
      setError(`Duplicate of another resume in this batch (${item.batchDuplicateOf}).`);
    } else {
      setError('');
      setMessage(`Loaded "${item.file.name}" into the form below. Review details and submit.`);
    }
  }
  function retryQueueItem(id: string) {
    const item = bulkQueueRef.current.find(q => q.id === id);
    if (item) void parseBulkSequentially([item]);
  }
  function removeQueueItem(id: string) {
    const remaining = bulkQueueRef.current.filter(q => q.id !== id);
    updateQueue(() => remaining);
    if (activeQueueId === id) {
      resetActiveForm(false);
      setMessage('Resume removed and form fields cleared.');
      setDirty(remaining.some(q => q.status !== 'submitted'));
    } else if (!remaining.some(q => q.status !== 'submitted')) {
      setDirty(false);
    }
  }
  function clearSubmittedQueue() { updateQueue(prev => prev.filter(q => q.status !== 'submitted')); }
  function clearAllQueue() {
    updateQueue(() => []);
    if (activeQueueId !== null || file !== null) {
      resetActiveForm(false);
      setMessage('Queue cleared and form fields reset.');
    }
    setDirty(false);
  }
  async function uploadAllReadyFromReview() {
    if (saving || parsing) return;
    const targets = bulkQueueRef.current.filter(q => isItemReady(q));
    if (!targets.length) {
      setError('No valid non-duplicate candidates are ready to upload yet.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    let added = 0;
    let skipped = 0;
    for (const target of targets) {
      try {
        const form = new FormData();
        form.set('profile', JSON.stringify(profileFrom(target.values)));
        form.set('file', target.file);
        const result = await request('', { method: 'POST', body: form });
        updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, status: 'submitted', createdCode: result.data.candidateCode, error: undefined } : q)));
        added++;
      } catch (reason) {
        const err = reason as ApiError;
        if (err?.matches?.length) {
          updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, status: 'duplicate', duplicates: err.matches!, error: err.message } : q)));
        } else {
          updateQueue(prev => prev.map(q => (q.id === target.id ? { ...q, error: err instanceof Error ? err.message : 'Upload failed.' } : q)));
        }
        skipped++;
      }
    }
    setSaving(false);
    resetActiveForm(false);
    setStage('review');
    setDirty(bulkQueueRef.current.some(q => q.status !== 'submitted'));
    const dupsTotal = bulkQueueRef.current.filter(q => q.status === 'duplicate').length;
    setMessage(`Uploaded ${added} candidate${added === 1 ? '' : 's'} to the repository${skipped ? ` · ${skipped} skipped/failed` : ''}${dupsTotal ? ` · ${dupsTotal} duplicate${dupsTotal === 1 ? '' : 's'} blocked` : ''}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const reviewableQueue = mode === 'bulk'
    ? bulkQueue.filter(q => q.status === 'parsed' || q.status === 'duplicate' || q.status === 'submitted')
    : [];
  const readyBatchCount = reviewableQueue.filter(q => isItemReady(q)).length;
  const activeReviewItem = activeQueueId ? bulkQueue.find(q => q.id === activeQueueId) ?? null : null;
  const activeReviewIdx = activeQueueId ? reviewableQueue.findIndex(q => q.id === activeQueueId) : -1;
  const reviewValues = stage === 'review' && activeReviewItem ? activeReviewItem.values : values;
  const reviewHasResume = stage === 'review' && activeReviewItem ? true : hasResume;
  const reviewDupMatches = stage === 'review' && activeReviewItem ? activeReviewItem.duplicates : duplicates;
  const reviewErrMsg = stage === 'review' && activeReviewItem && activeReviewItem.status !== 'submitted' ? itemValidationError(activeReviewItem) : null;
  function selectReviewCandidate(id: string) {
    const item = bulkQueueRef.current.find(q => q.id === id);
    if (!item) return;
    setActiveQueueId(id);
    setFile(item.file);
    setFileHash(item.fileHash);
    setRemoveResume(false);
    setDraft(null);
    setValues({ ...defaults, profileDate: today, ...item.values });
    setDuplicates(item.duplicates);
    lastParsedKeyRef.current = item.fileHash || item.file.name;
    setError('');
    setMessage('');
  }
  function openBulkBatchReview() {
    setError('');
    const list = bulkQueueRef.current.filter(q => q.status === 'parsed' || q.status === 'duplicate' || q.status === 'submitted');
    if (!list.length) {
      setError('Wait for at least one resume to finish parsing before reviewing.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const preferred = (activeQueueId && list.find(q => q.id === activeQueueId)) || list.find(q => isItemReady(q)) || list[0];
    selectReviewCandidate(preferred.id);
    setStage('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function chooseFile(next: File | undefined) {
    if (!next) return; setError('');
    if (!/\.(pdf|docx|txt)$/i.test(next.name) || !next.size || next.size > 10 * 1024 * 1024) { setError('Choose a PDF, DOCX or TXT resume, up to 10 MiB.'); return; }
    const mime = /\.pdf$/i.test(next.name) ? 'application/pdf' : /\.docx$/i.test(next.name) ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'text/plain';
    const normalized = new File([next], next.name, { type: mime });
    const isReplacing = Boolean(file || (draft?.resumeFileName && !removeResume));
    if (isReplacing && lastParsedKeyRef.current !== null) {
      setValues(old => ({ ...defaults, profileDate: old.profileDate || today }));
      setStage('entry');
      lastParsedKeyRef.current = null;
    }
    setFile(normalized); setFileHash(null); setDuplicates([]); setRemoveResume(false); setDirty(true);
    setMessage(isReplacing ? 'Resume replaced. Click "Parse resume" to extract the new candidate details.' : '');
    void sha256Hex(normalized).then(h => { if (h) setFileHash(h); });
  }
  function profile() { const output: Record<string, unknown> = {}; for (const field of sections.flatMap(s => s.fields)) { const value = values[field.key]?.trim(); if (value) output[field.key] = numeric.has(field.key) ? Number(value) : field.key === 'offerInHand' ? value === 'true' : value; } return output; }
  function formData(includeProfile = true) { const form = new FormData(); if (includeProfile) form.set('profile', JSON.stringify(profile())); if (file) form.set('file', file); if (draft) { form.set('draftId', draft.id); form.set('expectedUpdatedAt', draft.updatedAt); } if (removeResume) form.set('removeResume', 'true'); return form; }
  async function save(later: boolean) {
    if (saving || parsing) return; setError(''); setMessage('');
    if (!later) {
      if (duplicates.length > 0) { setError(duplicateSummary(duplicates)); setStage('entry'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const parsed = candidateProfileSchema.safeParse(profile());
      if (!parsed.success) { setError(parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).slice(0, 3).join(' · ')); setStage('entry'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
      if (!validateExperience(parsed.data)) { setError('Relevant experience cannot exceed total experience.'); setStage('entry'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    }
    setSaving(true);
    try {
      const result = await request(later ? '/drafts' : '', { method: 'POST', body: formData() }); setDirty(false);
      if (later) { setDraft(result.data); setFile(null); if (fileInput.current) fileInput.current.value = ''; setRemoveResume(false); setDraftTotal(old => old === null ? null : old + (draft ? 0 : 1)); setMessage('Draft saved securely to your account, including any attached resume. You can continue later.'); }
      else if (activeQueueId) {
        const submittedId = activeQueueId;
        updateQueue(prev => prev.map(q => (q.id === submittedId ? { ...q, status: 'submitted', createdCode: result.data.candidateCode } : q)));
        setActiveQueueId(null);
        setDraft(null); setFile(null); setFileHash(null); setDuplicates([]); lastParsedKeyRef.current = null;
        setValues({ ...defaults, profileDate: today });
        setStage('entry');
        setMessage(`Added ${result.data.firstName} ${result.data.lastName} (${result.data.candidateCode}). Click "Review" on the next resume in the queue.`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else { setCreated(result.data); setDraft(null); setFileHash(null); setDuplicates([]); lastParsedKeyRef.current = null; window.scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch (reason) {
      const err = reason as ApiError;
      if (err?.matches?.length) setDuplicates(err.matches);
      setError(err instanceof Error ? err.message : 'Please try again.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setSaving(false); }
  }
  async function parseResume() {
    if (!hasResume || parsing || saving) return; setParsing(true); setError(''); setMessage('');
    try {
      const result = await request('/parse', { method: 'POST', body: formData(false) }); const extracted = result.data.data as Record<string, unknown>;
      const mapped = mapExtractedFields(extracted);
      const serverHash = typeof result.data.fileHash === 'string' ? result.data.fileHash : null;
      const currentKey = serverHash || fileHash || file?.name || draft?.resumeFileName || 'current';
      const replaceExisting = lastParsedKeyRef.current !== currentKey;
      setValues(old => {
        if (replaceExisting) {
          return { ...defaults, profileDate: old.profileDate || today, ...mapped };
        }
        const next = { ...old };
        for (const [key, value] of Object.entries(mapped)) {
          if (!old[key]?.trim() || (key === 'currency' && !old.currentCtc && !old.expectedCtc)) next[key] = value;
        }
        return next;
      });
      lastParsedKeyRef.current = currentKey;
      setDirty(true);
      if (serverHash) setFileHash(serverHash);
      const dupCheck = result.data.duplicateCheck as DuplicateCheckResult | undefined;
      if (dupCheck?.duplicate && dupCheck.matches.length) {
        setDuplicates(dupCheck.matches);
        setError(duplicateSummary(dupCheck.matches));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setMessage(`${result.data.extractionMode === 'deterministic' ? 'Basic resume extraction complete. Local extraction may miss details in unlabelled sections' : 'AI-assisted extraction complete'}. ${replaceExisting ? 'Form fields have been updated with this resume.' : 'Empty fields have been filled where details were found.'} Review everything before saving.`);
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Parsing failed. Manual entry is available.'); } finally { setParsing(false); }
  }
  async function loadDrafts(page = 1) {
    draftsDialog.current?.showModal(); setDraftsBusy(true); setError('');
    try { const result = await request(`/drafts?page=${page}`); setDrafts(result.data); setDraftPage(page); setDraftPages(Math.max(1, result.pagination.pages)); setDraftTotal(result.pagination.total); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Drafts could not be loaded.'); } finally { setDraftsBusy(false); }
  }
  async function loadDraft(id: string) {
    setDraftsBusy(true);
    try { const result = await request(`/drafts/${id}`); const next: Record<string, string> = {}; for (const field of sections.flatMap(s => s.fields)) { const value = result.data.profile[field.key]; if (value != null) next[field.key] = String(value); } setValues(next); setDraft(result.data); setFile(null); setFileHash(null); setDuplicates([]); lastParsedKeyRef.current = null; setRemoveResume(false); setDirty(false); setStage('entry'); setCreated(null); setError(''); setMessage('Saved draft loaded. Continue where you left off.'); draftsDialog.current?.close(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Draft could not be loaded.'); } finally { setDraftsBusy(false); }
  }
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (mode === 'bulk' && reviewableQueue.length > 0) {
      openBulkBatchReview();
      return;
    }
    if (duplicates.length > 0) { setError(duplicateSummary(duplicates)); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const parsed = candidateProfileSchema.safeParse(profile());
    if (!parsed.success) { setError(parsed.error.issues.map(issue => `${sections.flatMap(s => s.fields).find(f => f.key === issue.path[0])?.label ?? issue.path.join('.')}: ${issue.message}`).slice(0, 3).join(' · ')); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (!validateExperience(parsed.data)) { setError('Relevant experience cannot exceed total experience.'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setStage('review'); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function viewFile() { if (!file) return; const url = URL.createObjectURL(file); window.open(url, '_blank', 'noopener,noreferrer'); setTimeout(() => URL.revokeObjectURL(url), 60000); }
  function removeAttachmentAndDetails() {
    if (saving || parsing) return;
    setFile(null); setFileHash(null); setDuplicates([]); lastParsedKeyRef.current = null; setRemoveResume(true); setValues({ ...defaults, profileDate: values.profileDate || today }); setDirty(true); setError('');
    setMessage('Attachment and candidate details removed. You can upload another resume or enter details manually.');
    if (fileInput.current) fileInput.current.value = '';
  }
  function goBack() { if (saving || parsing || dirty && !window.confirm('Discard unsaved candidate changes? Save for later first if you want to keep them.')) return; onBack(); }
  return <div ref={root} className={`${styles.embedded} ${dashboard === '/admin' ? styles.superEntry : ''}`}>
      <main id="candidate-entry-main" className={`${ui.main} ${styles.main}`}>
        <button type="button" className={styles.backButton} disabled={saving || parsing} onClick={goBack}><ArrowLeft size={15} />{dashboard === '/dashboard/recruiter' || dashboard === '/dashboard/admin' || dashboard === '/admin' || dashboard === '/dashboard/lead' ? 'Candidate Repository' : 'Back to candidates'}</button>
        {created ? <section className={styles.complete}><span><CheckCircle2 size={39} /></span><p className={ui.eyebrow}>A NEW POSSIBILITY, CONNECTED</p><h1>Candidate added successfully.</h1><p>{created.firstName} {created.lastName} is now in your candidate repository.</p><strong>{created.candidateCode}</strong><div><button type="button" className={ui.primary} onClick={goBack}>Back to candidates<ArrowRight size={16} /></button><button className={ui.secondaryButton} onClick={() => { setCreated(null); setValues(defaults); setFile(null); setFileHash(null); setDuplicates([]); lastParsedKeyRef.current = null; setDraft(null); setRemoveResume(false); setStage('entry'); setMessage(''); setError(''); }}>Add another candidate</button></div></section> : <>
          <section className={ui.heading} data-entry-enter><div><span className={ui.eyebrow}>THE COMPLETE PICTURE. A BETTER CONNECTION.</span><div className={ui.titleLine}><h1>{stage === 'review' ? 'Review your candidate' : 'Candidate search & entry'}</h1></div><p>{stage === 'review' ? 'One final look before this profile joins your repository.' : 'Drop a resume to auto-fill details, or enter manually. Single or bulk import (max 5) supported — review before submitting.'}</p></div><button className={styles.draftButton} onClick={() => loadDrafts()} disabled={saving || parsing}><Save size={15} />Saved for later{draftTotal !== null && <span>{draftTotal}</span>}</button></section>
          {reviewDupMatches.length > 0 && <div className={styles.duplicateAlert} role="alert" aria-live="assertive"><AlertTriangle size={22} /><div><strong>Candidate already exists in the database</strong><p>This profile cannot be added again. Remove the duplicate resume or update the email/phone to continue.</p><ul>{reviewDupMatches.map(m => <li key={m.id}><strong>{[m.firstName, m.lastName].filter(Boolean).join(' ') || 'Existing candidate'}</strong><code>{m.candidateCode}</code><span>{m.email}</span><span>{m.phone}</span><em>Matched by: {m.matchedBy.map(r => r === 'resume' ? 'Resume file' : r === 'email' ? 'Email' : 'Phone').join(' + ')}</em></li>)}</ul></div></div>}
          {error && reviewDupMatches.length === 0 && <div className={ui.error} role="alert">{error}<button aria-label="Dismiss error" onClick={() => setError('')}><X size={16} /></button></div>}{message && <div className={ui.success} role="status"><Check size={16} />{message}<button aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button></div>}
          {stage === 'entry' ? <form id="candidate-full-form" onSubmit={review} className={styles.form}>
            <section className={styles.parser} data-entry-enter>
              <div className={styles.parserHeader}>
                <div>
                  <h2>
                    <Sparkles size={16} />
                    Resume Parser
                    {parsedFileName && mode === 'single' && <span className={styles.v2ParsedPill}><CheckCircle2 size={11} />Parsed: {parsedFileName}</span>}
                  </h2>
                  <p>Drop resumes (PDF, DOCX, TXT) to auto-fill candidate details. In bulk mode, you can upload and parse up to 5 resumes at a time for fast AI processing and review.</p>
                </div>
                <div className={styles.v2ModeBar} role="tablist" aria-label="Resume import mode">
                  <button type="button" role="tab" aria-selected={mode === 'single'} className={mode === 'single' ? styles.v2ModeActive : ''} onClick={() => setMode('single')}>Single candidate</button>
                  <button type="button" role="tab" aria-selected={mode === 'bulk'} className={mode === 'bulk' ? styles.v2ModeActive : ''} onClick={() => setMode('bulk')}>Bulk import (Max 5)</button>
                  <button type="button" className={styles.v2DraftPill} onClick={() => loadDrafts()} disabled={saving || parsing}>
                    <Bookmark size={13} />
                    <span>Saved for Later ({draftTotal ?? 0})</span>
                  </button>
                </div>
              </div>
              <div className={styles.parserBody}>
                <label
                  htmlFor="candidate-resume"
                  className={`${styles.dropzone} ${dragging ? styles.dragging : ''} ${isQueueFull ? styles.dropzoneFull : ''}`}
                  onDragOver={e => { e.preventDefault(); if (!saving && !parsing) setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => {
                    e.preventDefault(); setDragging(false);
                    if (saving || parsing || !e.dataTransfer.files.length) return;
                    if (mode === 'bulk') void addBulkFiles(e.dataTransfer.files);
                    else chooseFile(e.dataTransfer.files[0]);
                  }}
                >
                  {mode === 'bulk' ? (
                    isQueueFull ? (
                      <>
                        <span className={styles.dropzoneIconAmber}><Upload size={20} /></span>
                        <strong>Bulk queue limit reached (5/5)</strong>
                        <small>Review, submit, or clear resumes to add more</small>
                      </>
                    ) : (
                      <>
                        <span className={styles.dropzoneIconBlue}><Upload size={20} /></span>
                        <strong>Drop up to 5 resumes or <u>browse</u></strong>
                        <small>PDF, DOCX, TXT • Max 5 resumes • Max 10 MiB each • Parsed automatically</small>
                      </>
                    )
                  ) : file ? (
                    <>
                      <span className={styles.dropzoneIconGreen}><FileText size={20} /></span>
                      <strong>{file.name}</strong>
                      <small>{(file.size / 1024).toFixed(0)} KB · Ready to parse or replace</small>
                    </>
                  ) : (
                    <>
                      <span className={styles.dropzoneIconBlue}><Upload size={20} /></span>
                      <strong>{draft?.resumeFileName && !removeResume ? draft.resumeFileName : <>Drop a file here or <u>browse</u></>}</strong>
                      <small>PDF, DOCX, TXT · Up to 10 MiB</small>
                    </>
                  )}
                  <input
                    id="candidate-resume"
                    ref={fileInput}
                    className={styles.fileInput}
                    type="file"
                    multiple={mode === 'bulk'}
                    accept=".pdf,.docx,.txt"
                    disabled={saving || parsing || isQueueFull}
                    onChange={e => {
                      if (!e.target.files?.length) return;
                      if (mode === 'bulk') void addBulkFiles(e.target.files);
                      else chooseFile(e.target.files[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {mode === 'bulk' ? (
                  <BulkSummary queue={bulkQueue} />
                ) : (
                  <div className={styles.parserActions}><p>Replacing a resume clears the old parsed details<br />and fills in the new candidate&apos;s information.</p><div>{file && <button type="button" className={ui.secondaryButton} onClick={viewFile}>View resume</button>}{!file && draft?.resumeFileName && !removeResume && <a className={ui.secondaryButton} href={`/api/v1/candidate-entry/drafts/${draft.id}/resume`} target="_blank" rel="noopener noreferrer">Download resume</a>}<button type="button" className={styles.parseButton} onClick={parseResume} disabled={!hasResume || saving || parsing}>{parsing ? <LoaderCircle size={14} className={ui.spin} /> : <Sparkles size={14} />}{parsing ? 'Parsing resume…' : 'Parse resume'}</button></div>{hasResume && <button type="button" className={styles.removeFile} disabled={saving || parsing} onClick={removeAttachmentAndDetails}>Remove attachment and details</button>}</div>
                )}
              </div>
              {mode === 'bulk' && bulkQueue.length > 0 && (
                <BulkQueueList
                  queue={bulkQueue}
                  activeId={activeQueueId}
                  onReview={reviewQueueItem}
                  onRetry={retryQueueItem}
                  onRemove={removeQueueItem}
                  onClearSubmitted={clearSubmittedQueue}
                  onClearAll={clearAllQueue}
                />
              )}
            </section>
            {sections.map(section => <section className={styles.section} key={section.id} id={section.id} data-entry-enter><header><span>{String(sections.indexOf(section) + 1).padStart(2, '0')}</span><div><h2>{section.title}</h2><p>{section.description}</p></div></header><div className={styles.fields}>{section.fields.map(field => <label key={field.key} className={field.wide ? styles.wide : ''}><span>{field.label}{field.required ? <b aria-label="required">*</b> : <small>Optional</small>}</span>{field.choices ? <select name={field.key} value={values[field.key] ?? ''} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing}>{field.choices.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select> : field.rows ? <textarea name={field.key} rows={field.rows} maxLength={field.max} value={values[field.key] ?? ''} placeholder={field.placeholder} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing} /> : <input name={field.key} type={field.type ?? 'text'} required={field.required} maxLength={field.type !== 'number' ? field.max : undefined} max={field.type === 'number' ? field.max : undefined} min={field.type === 'number' ? 0 : undefined} step={field.step} value={values[field.key] ?? ''} placeholder={field.placeholder} onChange={e => update(field.key, e.target.value)} disabled={saving || parsing} />}{field.help && <em>{field.help}</em>}</label>)}</div></section>)}
          </form> : <div className={styles.review}>
            {mode === 'bulk' && reviewableQueue.length > 0 && (
              <div className={styles.reviewBoxesWrap} role="tablist" aria-label="Parsed candidates to review">
                <p className={styles.reviewBoxesLabel}>Parsed candidates ({reviewableQueue.length}) — click each box to review details, then upload ready profiles:</p>
                <div className={styles.reviewBoxes}>
                  {reviewableQueue.map((item, idx) => {
                    const isCurrent = item.id === activeQueueId;
                    const ready = isItemReady(item);
                    const isAdded = item.status === 'submitted';
                    const isDup = item.status === 'duplicate' || item.duplicates.length > 0 || Boolean(item.batchDuplicateOf);
                    const fullName = [item.values.firstName, item.values.lastName].filter(Boolean).join(' ') || item.file.name;
                    const tone = isAdded ? styles.reviewBoxAdded : isDup ? styles.reviewBoxDup : ready ? styles.reviewBoxReady : styles.reviewBoxInc;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        className={`${styles.reviewBox} ${tone} ${isCurrent ? styles.reviewBoxActive : ''}`}
                        onClick={() => selectReviewCandidate(item.id)}
                      >
                        <span className={styles.reviewBoxTop}>
                          <b>{idx + 1}</b>
                          <small>{isAdded ? (item.createdCode || 'Added') : isDup ? 'Duplicate' : ready ? 'Ready' : 'Needs details'}</small>
                        </span>
                        <strong>{fullName}</strong>
                        <span>{item.values.technologies || item.values.email || item.file.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <section className={styles.reviewIntro}><CheckCircle2 size={25} /><div><strong>{activeReviewItem?.status === 'submitted' ? `Already added (${activeReviewItem.createdCode ?? 'Saved'})` : 'Ready for a final check'}</strong><p>{reviewHasResume ? 'A resume will be attached to this profile.' : 'No resume attached. You can add one from the repository later.'} {reviewErrMsg ? reviewErrMsg : 'Edit any field before you create the candidate.'}</p></div><button className={ui.secondaryButton} disabled={saving} onClick={() => setStage('entry')}>Edit details</button></section>
            {sections.map(section => <section className={styles.section} key={section.id}><header><ClipboardList size={18} /><div><h2>{section.title}</h2></div></header><dl className={styles.reviewGrid}>{section.fields.filter(f => reviewValues[f.key]?.trim()).map(field => <div key={field.key} className={field.wide ? styles.wide : ''}><dt>{field.label}</dt><dd>{field.key === 'offerInHand' ? reviewValues[field.key] === 'true' ? 'Yes' : 'No' : reviewValues[field.key]}</dd></div>)}{!section.fields.some(f => reviewValues[f.key]?.trim()) && <p className={styles.notAdded}>No optional details added.</p>}</dl></section>)}
          </div>}
          <div className={styles.stickyBar}>
            <div>
              <span>
                <ShieldCheck size={15} />
                {stage === 'review' && mode === 'bulk' && reviewableQueue.length > 0
                  ? `${readyBatchCount} ready to upload · ${reviewableQueue.filter(q => q.status === 'submitted').length} added`
                  : checkingDup ? 'Checking for duplicates…' : duplicates.length > 0 ? 'Duplicate detected — cannot add' : draft ? 'Working on a saved draft' : `${completed} of 4 essential details added`}
              </span>
              <p>
                {stage === 'review' && mode === 'bulk' && reviewableQueue.length > 0
                  ? 'Review each candidate box above, then upload all ready profiles directly to the repository.'
                  : duplicates.length > 0 ? 'This candidate already exists in your repository.' : 'Fill what you know. Save a draft anytime, or review the complete profile.'}
              </p>
            </div>
            <div>
              {stage === 'review' && <button className={ui.secondaryButton} disabled={saving} onClick={() => setStage('entry')}><ArrowLeft size={14} />Back to edit</button>}
              {stage === 'entry' && <button type="button" className={styles.saveLater} disabled={saving || parsing} onClick={() => save(true)}><Save size={14} />{saving ? 'Saving…' : 'Save for later'}</button>}
              {stage === 'entry' ? (
                mode === 'bulk' && reviewableQueue.length > 0 ? (
                  <button type="button" className={ui.primary} disabled={saving || parsing} onClick={openBulkBatchReview}>
                    Review &amp; continue ({reviewableQueue.length})<ArrowRight size={15} />
                  </button>
                ) : (
                  <button className={`${ui.primary} ${duplicates.length > 0 ? styles.duplicateDisabled : ''}`} type="submit" form="candidate-full-form" disabled={saving || parsing || duplicates.length > 0}>Review &amp; continue<ArrowRight size={15} /></button>
                )
              ) : mode === 'bulk' && reviewableQueue.length > 0 ? (
                <>
                  {activeReviewIdx >= 0 && activeReviewIdx < reviewableQueue.length - 1 && (
                    <button type="button" className={ui.secondaryButton} disabled={saving} onClick={() => selectReviewCandidate(reviewableQueue[activeReviewIdx + 1].id)}>
                      Next candidate<ArrowRight size={14} />
                    </button>
                  )}
                  <button type="button" className={`${ui.primary} ${readyBatchCount === 0 ? styles.duplicateDisabled : ''}`} disabled={saving || readyBatchCount === 0} onClick={() => void uploadAllReadyFromReview()}>
                    {saving ? <LoaderCircle size={14} className={ui.spin} /> : <Check size={15} />}
                    {saving ? 'Uploading candidates…' : `Upload all ready (${readyBatchCount})`}
                  </button>
                </>
              ) : (
                <button className={`${ui.primary} ${duplicates.length > 0 ? styles.duplicateDisabled : ''}`} disabled={saving || duplicates.length > 0} onClick={() => save(false)}>{saving ? 'Creating profile…' : 'Create candidate'}<Check size={15} /></button>
              )}
            </div>
          </div>
        </>}
      </main>
    <dialog ref={draftsDialog} className={ui.dialog}><div className={ui.dialogInner}><button className={ui.close} aria-label="Close saved drafts" onClick={() => draftsDialog.current?.close()}><X size={20} /></button><span className={ui.dialogIcon}><Save size={23} /></span><h2>Saved for later</h2><p className={styles.draftHint}>Drafts belong to your account. Loading a draft replaces the entries currently in this form.</p>{draftsBusy ? <p>Loading saved drafts…</p> : drafts.length ? <div className={styles.drafts}>{drafts.map(item => <button key={item.id} onClick={() => loadDraft(item.id)}><FileText size={19} /><span><strong>{[item.profile.firstName, item.profile.lastName].filter(Boolean).join(' ') || 'Unnamed candidate'}</strong><small>{String(item.profile.email || item.resumeFileName || 'Incomplete profile')}</small><em>{new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(item.updatedAt))}</em></span><ArrowRight size={15} /></button>)}</div> : <p>No saved drafts yet. Save any incomplete profile to come back to it later.</p>}{error && <p className={ui.formError} role="alert">{error}</p>}<div className={styles.draftPages}><button disabled={draftsBusy || draftPage <= 1} onClick={() => loadDrafts(draftPage - 1)}>Previous</button><span>Page {draftPage} of {draftPages}</span><button disabled={draftsBusy || draftPage >= draftPages} onClick={() => loadDrafts(draftPage + 1)}>Next</button></div></div></dialog>
  </div>;
}
