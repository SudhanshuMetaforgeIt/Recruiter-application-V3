"use client";
import styles from './requirement-brief.module.css';

type Value = string | number | null | undefined;
export function readRequirementBrief(raw: string | null | undefined) {
 const marker='Extracted job details:';const text=raw??'';const position=text.lastIndexOf(marker);
 let fields:Record<string,unknown>={};
 if(position>=0){try{const parsed:unknown=JSON.parse(text.slice(position+marker.length).trim());if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))fields=parsed as Record<string,unknown>;}catch{/* Preserve legacy descriptions when they do not contain valid extraction data. */}}
 const value=(key:string):Value=>typeof fields[key]==='string'||typeof fields[key]==='number'?fields[key] as string|number:null;
 const list=(key:string)=>Array.isArray(fields[key])?(fields[key] as unknown[]).filter((v):v is string=>typeof v==='string'&&!!v.trim()):[];
 return {hasExtraction:Object.keys(fields).length>0,value,list,source:position>=0&&Object.keys(fields).length?text.slice(0,position).trim():text};
}
export function RequirementBrief({description}:{description:string|null|undefined}){
 const brief=readRequirementBrief(description);const v=brief.value;
 if(!brief.hasExtraction)return <section className={styles.section}><h3>Job description</h3><p className={styles.copy}>{description||'No job description added yet.'}</p></section>;
 const experience=v('minExperience')!=null||v('maxExperience')!=null?`${v('minExperience')??0}${v('maxExperience')!=null?` – ${v('maxExperience')}`:'+'} years`:null;
 const groups:[string,[string,Value][]][]=[['Role & eligibility',[['Work location',v('location')],['Work mode',v('workMode')?.toString().replaceAll('_',' ')],['Experience',experience],['Qualification',v('qualification')],['Employment type',v('employment')],['Open positions',v('positions')]]],['Compensation & availability',[['Annual budget',v('budget')?`${v('currency')??''} ${v('budget')}`:null],['Notice period',v('notice')],['Priority',v('priority')]]],['Client contacts',[['Client lead POC',v('clientLead')],['Client POC',v('clientPoc')],['Internal POC',v('internalPoc')],['From',v('emailFrom')],['To',v('emailTo')],['CC',v('emailCc')]]]];
 return <div className={styles.brief}><p className={styles.note}>Details extracted from the source email. Review the requirements before sharing candidates.</p><div className={styles.grid}>{groups.map(([heading,rows])=><section className={styles.section} key={heading}><h3>{heading}</h3><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value??'Not specified'}</dd></div>)}</dl></section>)}</div><section className={styles.section}><h3>Mandatory skills</h3><div className={styles.tags}>{brief.list('mandatorySkills').length?brief.list('mandatorySkills').map(skill=><span key={skill}>{skill}</span>):<p>Not specified</p>}</div><h3>Additional skills</h3><div className={styles.tags}>{brief.list('skills').length?brief.list('skills').map(skill=><span key={skill}>{skill}</span>):<p>Not specified</p>}</div></section><section className={styles.section}><h3>Roles & responsibilities</h3>{v('responsibilities')?<ul className={styles.duties}>{String(v('responsibilities')).split(/\n+/).filter(Boolean).map((line,i)=><li key={i}>{line.replace(/^\s*[-•*]\s*/,'')}</li>)}</ul>:<p>Not specified in the extraction. See the source email for context.</p>}</section><details className={styles.source}><summary>View original email & attachment text</summary><p className={styles.copy}>{brief.source}</p></details></div>;
}
