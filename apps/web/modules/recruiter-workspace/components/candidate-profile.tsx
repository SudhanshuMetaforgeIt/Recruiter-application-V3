"use client";
import { useEffect, useState } from 'react';
import styles from './candidate-profile.module.css';
type Profile = Record<string, string | number | boolean | null>;
type Resume = { id: string; fileName: string; version: number; isCurrent: boolean };
const sections = [
 ['Contact & basic information', [['candidateCode','Reference'],['email','Email'],['phone','Phone'],['alternatePhone','Alternate phone'],['source','Source'],['linkedinUrl','LinkedIn'],['highestQualification','Highest qualification'],['currentCompany','Current company'],['currentDesignation','Current designation'],['externalReference','External reference'],['profileDate','Profile date']]],
 ['Skills & experience', [['primarySkill','Primary skill'],['skillsText','Skills'],['technologies','Technologies'],['totalExperienceYears','Total experience · years'],['relevantExperienceYears','Relevant experience · years']]],
 ['Compensation & availability', [['currentCtc','Current annual CTC'],['expectedCtc','Expected annual CTC'],['currency','Currency'],['noticePeriodDays','Notice period · days'],['currentLocation','Current location'],['preferredLocation','Preferred location'],['interviewAvailability','Interview availability'],['offerInHand','Offer in hand'],['reasonForChange','Reason for change']]],
 ['Notes', [['summary','Candidate notes']]],
] as const;
export function CandidateProfile({ id, selectResume = false, resumeFieldName = 'resumeId' }: { id: string; selectResume?: boolean; resumeFieldName?: string }) {
 const [profile, setProfile] = useState<Profile | null>(null); const [resumes, setResumes] = useState<Resume[]>([]); const [error, setError] = useState(''); const [resumeError, setResumeError] = useState(false); const [resumesLoaded, setResumesLoaded] = useState(false); const [retry, setRetry] = useState(0);
 useEffect(() => { const controller = new AbortController();
  const read = async (path: string) => { const response = await fetch(`/api/v1/${path}`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal }); if (!response.ok) throw new Error(response.status === 401 ? 'Your session expired. Please sign in again.' : response.status === 404 ? 'This candidate is no longer available.' : 'Could not load candidate details.'); return (await response.json()).data; };
  read(`candidates/${id}`).then(setProfile).catch(reason => { if (reason.name !== 'AbortError') setError(reason.message); });
  read(`candidates/${id}/resumes`).then(data => { setResumes(data); setResumesLoaded(true); }).catch(reason => { if (reason.name !== 'AbortError') { setResumeError(true); setResumesLoaded(true); } });
  return () => controller.abort();
 }, [id, retry]);
 return <div className={styles.profile}>{error ? <p role="alert">{error}<button type="button" onClick={() => { setError(''); setResumeError(false); setRetry(n => n + 1); }}>Retry</button></p> : !profile ? <p role="status">Loading candidate details…</p> : <>
  {sections.map(([title, fields]) => <section key={title} className={title === 'Notes' ? styles.notes : undefined}><h3>{title}</h3><dl>{fields.map(([key, label]) => { const value = profile[key]; const text = value === null || value === undefined || value === '' ? 'Not provided' : typeof value === 'boolean' ? value ? 'Yes' : 'No' : key === 'profileDate' ? String(value).slice(0,10) : String(value); return <div key={key} className={['skillsText', 'technologies', 'summary', 'reasonForChange', 'interviewAvailability'].includes(key) ? styles.wide : undefined}><dt>{label}</dt><dd className={text === 'Not provided' ? styles.empty : undefined}>{['skillsText', 'technologies'].includes(key) && text !== 'Not provided' ? <span className={styles.tags}>{text.split(',').map((skill, index) => <span key={index}>{skill.trim()}</span>)}</span> : text}</dd></div>; })}</dl></section>)}
  <section><h3>Resume versions</h3>{resumeError ? <p>Resume versions could not be loaded.<button type="button" onClick={() => { setResumeError(false); setResumesLoaded(false); setRetry(n => n + 1); }}>Retry resumes</button></p> : !resumesLoaded ? <p role="status">Loading resume versions…</p> : resumes.length ? <ul>{resumes.map(r => <li key={r.id}>{selectResume && <label className={styles.resumeChoice}><input type="radio" name={resumeFieldName} value={r.id} required={resumeFieldName === 'resumeId'} />Use version {r.version}{r.isCurrent ? ' (current)' : ''}</label>}<a href={`/api/v1/candidates/${id}/resumes/${r.id}/download`} target="_blank" rel="noopener noreferrer">{r.fileName}</a><span>Version {r.version}{r.isCurrent ? ' · Current' : ''}</span></li>)}</ul> : <p>No resumes uploaded.</p>}</section>
 </>}</div>;
}
