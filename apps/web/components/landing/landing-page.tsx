"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BarChart3, BriefcaseBusiness, CalendarDays, Check, CheckCheck, ChevronRight, CircleCheck, FileSearch, Fingerprint, GitBranch, Layers3, LockKeyhole, Menu, Network, Play, Search, Send, ShieldCheck, Sparkles, Target, Users, X } from "lucide-react";
import styles from "./landing-page.module.css";

const links = [["Platform", "platform"], ["AI Intelligence", "ai-intelligence"], ["Workflow", "workflow"], ["Capabilities", "capabilities"], ["Governance", "governance"]];
const stages = [
  { title: "Requirement intake", icon: BriefcaseBusiness, description: "Start with a clear brief.", detail: "Bring client requirements, open positions, priorities, and SLA deadlines together in one structured brief.", tags: ["Client requirements", "Priority & SLA", "Open positions"] },
  { title: "Recruiter assignment", icon: Users, description: "Give every role an owner.", detail: "Route requirements to team leads and recruiters, with clear ownership across every recruitment pod.", tags: ["Team allocation", "Role ownership", "Workload visibility"] },
  { title: "Source & match", icon: Sparkles, description: "Find the right fit, faster.", detail: "Structure candidate profiles and compare skills with job requirements to help recruiters focus their review.", tags: ["Resume parsing", "Semantic matching", "Skill analysis"] },
  { title: "Submit & review", icon: Send, description: "Move quality profiles forward.", detail: "Review candidate submissions with your team lead before sharing a consistent, complete profile with the client.", tags: ["Lead approval", "Candidate profiles", "Client delivery"] },
  { title: "Interview & feedback", icon: CalendarDays, description: "Keep every round connected.", detail: "Coordinate interview rounds, collect feedback, and follow candidate progress from the first conversation to final selection.", tags: ["Interview rounds", "Feedback", "Selection status"] },
  { title: "Offer & placement", icon: CircleCheck, description: "Close the loop with confidence.", detail: "Track offers, sign-offs, and placement milestones so your team has a shared view of the final outcome.", tags: ["Offer tracking", "Sign-off", "Placement milestones"] },
];
const capabilities = [
  { icon: BriefcaseBusiness, title: "Requirements, organized.", text: "A shared view of client requirements, priorities, open positions, and delivery deadlines." },
  { icon: Users, title: "People, connected.", text: "One candidate repository, clear team ownership, and coordinated recruiter assignments." },
  { icon: GitBranch, title: "Pipelines, in motion.", text: "Follow submissions, interview rounds, feedback, and offers through every stage." },
  { icon: BarChart3, title: "Performance, visible.", text: "Understand recruiter activity, SLA turnaround, and client delivery gaps in context." },
];

function Brand() {
  return <a href="#platform" className={styles.brand} aria-label="MetaForge home"><Image src="/metaforge-logo.png" alt="MetaForge" width={154} height={35} priority /><span>RECRUITER INTELLIGENCE</span></a>;
}

function IntelligenceGraphic() {
  return <div className={styles.graphic} aria-label="Illustration of AI connecting requirements and candidate profiles. Example match score: 94 percent.">
    <div className={styles.graphicTop}><span><i /> INTELLIGENCE IN MOTION</span><span>MRAP / 03</span></div>
    <div className={styles.orbitStage}>
      <svg className={styles.connections} viewBox="0 0 580 410" fill="none" aria-hidden="true"><ellipse cx="290" cy="205" rx="205" ry="138" stroke="#d8d6ed" strokeDasharray="4 7" /><ellipse cx="290" cy="205" rx="145" ry="99" stroke="#e1dff1" /><path data-flow d="M100 110 Q290 100 290 205 T482 303 M100 300 Q150 205 290 205 T485 110" stroke="#a595e8" strokeWidth="1.5" strokeDasharray="5 8" /></svg>
      <div className={styles.core}><div><Network size={44} strokeWidth={1.4} /><Image src="/metaforge-white-logo.png" alt="MetaForge" width={90} height={30} /><strong><span>INTELLIGENCE ENGINE</span></strong></div></div>
      <div className={`${styles.graphNode} ${styles.nodeJd}`} data-float><span className={styles.nodeIcon}><FileSearch size={20} /></span><div><small>THE REQUIREMENT</small><strong>Senior Product Designer</strong><span>Design systems · Figma · UX</span></div><span className={styles.miniCheck}><Check size={12} /></span></div>
      <div className={`${styles.graphNode} ${styles.nodeProfile}`} data-float><span className={styles.avatar}>AK</span><div><small>THE CANDIDATE</small><strong>Alex Kim</strong><span>Product Designer · 6 yrs</span></div><span className={styles.profileDot} /></div>
      <div className={`${styles.graphNode} ${styles.nodeMatch}`} data-float><span className={styles.matchRing}>94<span>%</span></span><div><small>SEMANTIC MATCH</small><strong>A stronger connection.</strong><span><Sparkles size={11} /> Skills aligned with the role</span></div></div>
      <span className={`${styles.satellite} ${styles.satelliteOne}`}><Users size={18} /></span><span className={`${styles.satellite} ${styles.satelliteTwo}`}><BriefcaseBusiness size={18} /></span><span className={styles.orbitDot} data-float />
    </div>
    <div className={styles.graphicBottom}><span><ShieldCheck size={14} /> Human decisions. AI assisted.</span><span>ILLUSTRATIVE PREVIEW</span></div>
  </div>;
}

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [dialogType, setDialogType] = useState<"access" | "signin">("access");
  const stage = stages[activeStage];

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        gsap.from("[data-hero]", { y: 26, opacity: 0, duration: 0.85, stagger: 0.11, ease: "power3.out", clearProps: "all" });
        gsap.from(`.${styles.graphic}`, { y: 25, opacity: 0, duration: 1.1, delay: 0.25, clearProps: "transform,opacity" });
        gsap.utils.toArray<HTMLElement>("[data-float]").forEach((node, index) => gsap.to(node, { y: index % 2 ? 7 : -7, duration: 2.8 + index * 0.35, repeat: -1, yoyo: true, ease: "sine.inOut" }));
        gsap.to("[data-flow]", { strokeDashoffset: -104, repeat: -1, duration: 8, ease: "none" });
        gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => gsap.from(element, { y: 28, opacity: 0, duration: 0.75, ease: "power2.out", scrollTrigger: { trigger: element, start: "top 92%", once: true }, clearProps: "all" }));
      }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  function openDialog(type: "access" | "signin") {
    setMenuOpen(false); setDialogType(type); dialog.current?.showModal();
  }

  return <div ref={root} className={styles.page}>
    <a className={styles.skipLink} href="#main">Skip to content</a>
    <header className={styles.header}><div className={styles.navInner}><Brand /><nav className={styles.desktopNav} aria-label="Main navigation">{links.map(([label, id]) => <a href={`#${id}`} key={id}>{label}</a>)}</nav><div className={styles.navActions}><Link className={styles.signIn} href="/sign-in">Sign in <ArrowUpRight size={14} /></Link><button className={styles.navCta} onClick={() => openDialog("access")}>Request access <ArrowRight size={14} /></button><button className={styles.menuToggle} aria-expanded={menuOpen} aria-controls="mobile-navigation" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button></div></div>
      {menuOpen && <nav id="mobile-navigation" className={styles.mobileNav} aria-label="Mobile navigation">{links.map(([label, id]) => <a href={`#${id}`} key={id} onClick={() => setMenuOpen(false)}>{label}<ArrowUpRight size={15} /></a>)}<button onClick={() => openDialog("access")}>Request workspace access <ArrowRight size={16} /></button></nav>}
    </header>
    <main id="main">
      <section id="platform" className={styles.hero}><div className={`${styles.container} ${styles.heroGrid}`}><div className={styles.heroCopy}>
        <div className={styles.eyebrow} data-hero><span className={styles.smallSpark}><Sparkles size={13} /></span> THE NEXT CHAPTER OF RECRUITMENT <span className={styles.version}>V3</span></div>
        <h1 data-hero>Great people.<br />Smarter connections.<br /><span>Better hiring.</span></h1>
        <p data-hero>Turn recruitment complexity into a connected workflow. Bring your people, pipelines, and AI intelligence together in one purposeful workspace.</p>
        <div className={styles.heroActions} data-hero><button className={styles.primaryButton} onClick={() => openDialog("access")}>Request workspace access <ArrowUpRight size={18} /></button><a className={styles.textButton} href="#workflow"><span className={styles.playIcon}><Play size={11} fill="currentColor" /></span> See how it works</a></div>
        <div className={styles.heroFootnote} data-hero><ShieldCheck size={15} /><span>Enterprise governed.</span><span className={styles.separator} /><span>Human centered.</span></div>
      </div><IntelligenceGraphic /></div><div className={`${styles.container} ${styles.heroBase}`}><span>LESS FRICTION. MORE FORWARD.</span><a href="#ai-intelligence">Explore the platform <ArrowDown size={14} /></a></div></section>
      <div className={styles.principleStrip}><div className={styles.container}>{[{ icon: Layers3, text: "One connected workspace" }, { icon: Sparkles, text: "Intelligence at every step" }, { icon: ShieldCheck, text: "Governed by design" }, { icon: Activity, text: "Visibility from start to hire" }].map(item => <span key={item.text}><item.icon size={18} />{item.text}</span>)}</div></div>
      <section id="ai-intelligence" className={`${styles.section} ${styles.container}`}>
        <div className={styles.sectionHeading} data-reveal><div><span className={styles.kicker}><span /> BUILT AROUND YOUR NEXT GREAT HIRE</span><h2>A little less busywork.<br />A lot more <em>intelligence.</em></h2></div><p>Give your team the clarity to make better decisions, with AI that supports the recruiter at every step.</p></div>
        <div className={styles.aiGrid}>
          <article className={`${styles.aiCard} ${styles.parseCard}`} data-reveal><div className={styles.cardLabel}><FileSearch size={17} /> UNDERSTAND THE REQUIREMENT <span>01</span></div><div className={styles.documentPreview} aria-hidden="true"><div className={styles.documentTitle}><FileSearch size={20} /><div>Senior Product Designer<small>Job description.pdf</small></div><span className={styles.parsed}><CheckCheck size={12} /> Parsed</span></div><div className={styles.documentLines}><i /><i /><i /></div><div className={styles.skillTags}><span>Product design</span><span>5+ years</span><span>Figma</span><span>Design systems</span></div></div><h3>From unstructured to understood.</h3><p>Turn job descriptions and resumes into clear, structured requirements and candidate profiles.</p></article>
          <article className={`${styles.aiCard} ${styles.matchCard}`} data-reveal><div className={styles.cardLabel}><Target size={17} /> DISCOVER THE ALIGNMENT <span>02</span></div><div className={styles.matchPreview} aria-hidden="true"><span className={styles.largeAvatar}>AK</span><div className={styles.matchConnector}><span /><Sparkles size={18} /><span /></div><div className={styles.score}>94<small>%</small><span>EXAMPLE MATCH</span></div><div className={styles.previewSkills}><span><Check size={12} /> Core skills</span><span><Check size={12} /> Experience</span></div></div><h3>See the fit beyond the keywords.</h3><p>Connect candidate skills with role requirements through semantic matching and competency analysis.</p></article>
          <article className={`${styles.aiCard} ${styles.duplicateCard}`} data-reveal><div className={styles.cardLabel}><Fingerprint size={17} /> KEEP YOUR DATA CLEAR <span>03</span></div><div className={styles.duplicatePreview} aria-hidden="true"><div><span className={styles.tinyAvatar}>AK</span><span>alex.kim@example.com<small>Candidate repository</small></span><Check size={15} /></div><div><ShieldCheck size={17} /><span>One person. One profile.</span></div></div><h3>More signal. Less duplication.</h3><p>Identify duplicate profiles before submission and keep your candidate repository consistent.</p></article>
        </div>
      </section>
      <section id="workflow" className={styles.workflowSection}><div className={styles.container}><div className={styles.sectionHeading} data-reveal><div><span className={styles.kicker}><span /> ONE JOURNEY. EVERY STEP CONNECTED.</span><h2>From a new requirement<br />to a <em>new beginning.</em></h2></div><p>No handoff left behind. A clear, traceable path from the first brief to the final placement.</p></div>
        <div className={styles.workflowLayout} data-reveal><div className={styles.stageList} role="tablist" aria-label="Recruitment workflow" aria-orientation="vertical">{stages.map((item, index) => <button key={item.title} id={`stage-tab-${index}`} role="tab" aria-selected={index === activeStage} aria-controls="workflow-panel" tabIndex={index === activeStage ? 0 : -1} className={index === activeStage ? styles.activeStage : ""} onClick={() => setActiveStage(index)} onKeyDown={event => { const next = event.key === "ArrowDown" ? (index + 1) % stages.length : event.key === "ArrowUp" ? (index + stages.length - 1) % stages.length : event.key === "Home" ? 0 : event.key === "End" ? stages.length - 1 : null; if (next !== null) { event.preventDefault(); setActiveStage(next); document.getElementById(`stage-tab-${next}`)?.focus(); } }}><span>0{index + 1}</span><item.icon size={17} /><strong>{item.title}</strong><ChevronRight size={16} /></button>)}</div><div id="workflow-panel" role="tabpanel" aria-labelledby={`stage-tab-${activeStage}`} tabIndex={0} className={styles.workflowPanel}><div className={styles.panelTop}><span>THE RECRUITMENT LIFECYCLE</span><span>0{activeStage + 1} / 06</span></div><div className={styles.stageIllustration}><div className={styles.stageHalo}><stage.icon size={45} strokeWidth={1.2} /></div><span className={styles.stageBadge}><Check size={12} /> Connected by design</span></div><h3>{stage.description}</h3><p>{stage.detail}</p><div className={styles.panelTags}>{stage.tags.map(tag => <span key={tag}><Check size={12} />{tag}</span>)}</div></div></div>
      </div></section>
      <section id="capabilities" className={`${styles.section} ${styles.container}`}><div className={styles.sectionHeading} data-reveal><div><span className={styles.kicker}><span /> THE BIG PICTURE. THE SMALL DETAILS.</span><h2>Everything your team needs.<br /><em>Room to do their best work.</em></h2></div><a className={styles.textButton} href="#governance">Built for your whole team <ArrowDown size={16} /></a></div><div className={styles.capabilityGrid}>{capabilities.map((item, index) => <article key={item.title} data-reveal><div className={styles.capabilityTop}><item.icon size={24} strokeWidth={1.5} /><span>0{index + 1}</span></div><h3>{item.title}</h3><p>{item.text}</p></article>)}</div></section>
      <section id="governance" className={`${styles.container} ${styles.governance}`} data-reveal><div className={styles.governanceVisual} aria-hidden="true"><div className={styles.shieldOrbit}><ShieldCheck size={65} strokeWidth={1.1} /></div><span className={styles.lockBadge}><LockKeyhole size={14} /> ACCESS WITH INTENTION</span></div><div><span className={styles.kicker}><span /> TRUST IS PART OF THE FOUNDATION</span><h2>Intelligent by nature.<br /><em>Governed by design.</em></h2><p>Keep the right information with the right people. Role-scoped access and a traceable activity history bring accountability to every stage.</p><div className={styles.governancePoints}><span><ShieldCheck size={17} /> Role-based permissions</span><span><Activity size={17} /> Complete audit trail</span><span><Users size={17} /> Team & client boundaries</span><span><Search size={17} /> Operational visibility</span></div></div></section>
      <section className={`${styles.container} ${styles.ctaSection}`} data-reveal><span className={styles.kicker}><span /> BETTER CONNECTIONS START HERE</span><h2>Your next great hire<br />starts with a <em>smarter workspace.</em></h2><p>Bring your recruitment operations together with MetaForge.</p><div className={styles.ctaActions}><button className={styles.primaryButton} onClick={() => openDialog("access")}>Request workspace access <ArrowUpRight size={18} /></button><Link className={styles.textButton} href="/sign-in">Already part of the team? Sign in <ArrowRight size={16} /></Link></div></section>
    </main>
    <footer className={styles.footer}><div className={`${styles.container} ${styles.footerTop}`}><Brand /><p>Better connections. Better possibilities.</p><a href="#platform">Back to top <ArrowUpRight size={15} /></a></div><div className={`${styles.container} ${styles.footerBottom}`}><span>© 2026 MetaForge. All rights reserved.</span><span><ShieldCheck size={13} /> Recruiter Intelligence Platform <span className={styles.footerVersion}>V3.0</span></span></div></footer>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="access-title" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}><div className={styles.dialogContent}><button className={styles.dialogClose} aria-label="Close dialog" onClick={() => dialog.current?.close()}><X size={21} /></button><span className={styles.dialogIcon}>{dialogType === "signin" ? <LockKeyhole /> : <Users />}</span><span className={styles.kicker}>YOUR METAFORGE WORKSPACE</span><h2 id="access-title">{dialogType === "signin" ? "Your workspace is taking shape." : "Great connections start with your team."}</h2><p>{dialogType === "signin" ? "Sign-in is not available in this frontend preview yet. Your existing account and recruitment data will connect when authentication is ready." : "Workspace access is provisioned by your organization’s administrator. Contact your team lead or administrator to request your role and workspace invitation."}</p><div className={styles.dialogNote}><ShieldCheck size={19} /><span>{dialogType === "signin" ? "This preview does not collect passwords." : "This preview does not send an access request."}</span></div><button className={styles.primaryButton} onClick={() => dialog.current?.close()}>Back to the platform <ArrowRight size={16} /></button></div></dialog>
  </div>;
}



