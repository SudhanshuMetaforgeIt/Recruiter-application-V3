"""Conservative offline resume extraction, including column-reordered PDF text."""
import re
import unicodedata
from decimal import Decimal, InvalidOperation

from .schemas import ResumeExtraction

HEADINGS = {
    'contact': 'Contact', 'education': 'Education', 'tools&skills': 'Tools & Skills',
    'workexperience': 'Work Experience', 'professionalexperience': 'Professional Experience',
    'employmenthistory': 'Employment History', 'skills': 'Skills', 'technicalskills': 'Technical Skills',
    'achievements': 'Achievements', 'summary': 'Summary', 'profilesummary': 'Profile Summary',
    'projects': 'Projects', 'certifications': 'Certifications', 'references': 'References',
}
ROLE = re.compile(r'\b(?:engineer|developer|consultant|manager|analyst|architect|specialist|designer|lead|director|officer|executive|intern|administrator|scientist|technician)\b', re.I)
NON_NAME = re.compile(r'\b(?:resume|curriculum|vitae|profile|summary|contact|personal|details|experience|skills|education|professional|objective|address|location|technical|mobile|phone|email|page|confidential|career|software|tools|management|planning|quality|analysis|university|college|institute|technology|technologies|solutions|services|limited|ltd|pvt|inc|corporation|company|motors|linkedin|achievements|certifications|production|manufacturing|communication|collaboration|thinking|change|adaptability|problem|solving|reference|references|qualification|qualifications|bachelor|master|graduate|engineering|present|current|permanent|preferred)\b', re.I)
TECHNOLOGIES = [
    'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'SQL',
    'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Azure',
    'Git', 'C++', 'C#', '.NET', 'FastAPI', 'Django', 'HTML', 'CSS', 'Excel', 'Linux',
    'AutoCAD', 'UG NX', 'Teamcenter', 'vis-mockup', 'PD Tecnomatix', 'SAP HANA',
    'Microsoft 365', 'SolidWorks', 'CATIA', 'ANSYS', 'MATLAB', 'Simulink', 'Power BI',
    'Tableau', 'Jira', 'Jenkins', 'Terraform', 'Spring Boot', 'Angular', 'Vue',
    'Oracle', 'SQL Server', 'SAP', 'Salesforce', 'ServiceNow', 'Figma',
]
TECH_ALIASES = {'Node.js': r'Node\.?\s*JS', 'React': r'React(?:\.?js)?', 'SAP HANA': r'SAP[ -]HANA', 'PD Tecnomatix': r'PD\s+Tecnomatix', 'UG NX': r'(?:UG\s+NX|Siemens\s+NX)', 'Microsoft 365': r'(?:Microsoft|MS)\s*365'}


def normalize(text):
    text = unicodedata.normalize('NFKC', text).replace('\u00ad', '').replace('\u200b', '')
    text = re.sub('[\u2010-\u2015\u2212]', '-', text)
    lines = []
    for line in text.splitlines():
        line = line.strip().lstrip('•●▪').strip()
        key = re.sub(r'\s+', '', line).casefold().rstrip(':')
        lines.append(HEADINGS.get(key, line))
    return '\n'.join(lines)


def labelled(text, labels, limit=2000):
    # A label may use a colon/dash, or occupy its own line above the value.
    found = re.search(r'(?im)^[ \t]*(?:' + '|'.join(labels) + r')[ \t]*(?:[:：][ \t]*|[ \t]+-[ \t]+|\n[ \t]*)([^\n]+)', text)
    return found[1].strip()[:limit] if found else None


def unique(values):
    output, seen = [], set()
    for value in values:
        value = re.sub(r'\s+', ' ', value).strip(' \t.;•')[:100]
        for canonical, pattern in TECH_ALIASES.items():
            if re.fullmatch(pattern, value, re.I):
                value = canonical
                break
        if value and value.casefold() not in seen:
            seen.add(value.casefold()); output.append(value)
    return output[:200]


def candidate_name(text, lines):
    explicit = labelled(text, [r'(?:full\s+|candidate\s+)?name'], 200)
    if explicit:
        explicit = re.sub(r'^(?:Mr|Mrs|Ms|Dr)\.?\s+', '', explicit, flags=re.I)
        if re.fullmatch(r"[^\W\d_][^\d@:/|]{0,199}", explicit): return explicit
    candidates = []
    for index, line in enumerate(lines[:100]):
        if not re.fullmatch(r"[^\W\d_][^\W\d_.'’-]*(?:[ \t]+[^\W\d_][^\W\d_.'’-]*){0,4}", line): continue
        if NON_NAME.search(line) or ROLE.search(line) or line in TECHNOLOGIES: continue
        words = line.split()
        if len(words) == 1 and (len(line) < 3 or index > 12): continue
        # A real name may occur after a sidebar and summary in PDF reading order.
        following = lines[index + 1:index + 3]
        title_follows = any(ROLE.search(value) and len(value.split()) <= 9 for value in following)
        initials = any(len(word.strip('.')) == 1 for word in words)
        score = (4 if title_follows else 0) + (3 if index < 6 and len(words) > 1 else 0) + (2 if initials else 0) + (1 if line.isupper() and len(words) > 1 else 0)
        if score >= 3: candidates.append((score, -index, line))
    return max(candidates)[2] if candidates else None


def contact_numbers(text):
    text = re.split(r'(?im)^\s*(?:references?|referees?)(?:\s*[:：]|\s*$)', text)[0]
    text = re.sub(r'(?<!\d)(\d{1,3})\s*\+\s*(?=\d)', r'+\1 ', text)
    pattern = r'(?<![\w\d])(?:\+\d{1,3}[ ()-]*)?\d(?:[ ()-]*\d){9}(?!\d)'
    primary = labelled(text, [r'(?:primary\s+)?(?:mobile|phone|contact)(?:\s+(?:number|no\.?))?'], 80)
    alternate = labelled(text, [r'(?:alternate|alternative|secondary|other)\s+(?:mobile|phone|contact)(?:\s+(?:number|no\.?))?'], 80)
    def number(value):
        found = re.search(pattern, value or '')
        return found[0].strip() if found else None
    phones = []
    for match in re.finditer(pattern, '\n'.join(text.splitlines()[:30])):
        value = match[0].strip()
        if re.sub(r'\D', '', value) not in [re.sub(r'\D', '', p) for p in phones]: phones.append(value)
    first = number(primary) or (phones[0] if len(phones) <= 2 and phones else None)
    other = number(alternate) or next((p for p in phones if p != first), None)
    return first, other


def experience(value):
    if not value: return None
    years = re.search(r'(\d{1,2}(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b', value, re.I)
    months = re.search(r'(\d{1,2})\s*(?:months?|mos?)\b', value, re.I)
    if not years and not months: return None
    result = round((float(years[1]) if years else 0) + (int(months[1]) / 12 if months else 0), 2)
    return result if result <= 99 else None


def total_experience(text):
    explicit = labelled(text, [r'(?:total|overall)\s+(?:(?:professional|work)\s+)?experience'], 150)
    if explicit: return experience(explicit)
    match = re.search(r'(?i)(?:(?:over|overall|total|around|more\s+than)\s+)?\d{1,2}(?:\.\d+)?\s*\+?\s*(?:years?|yrs?)(?:\s*(?:and\s*)?\d{1,2}\s*(?:months?|mos?))?\s*(?:of\s+)?(?:(?:comprehensive|professional|work|industry|overall|total|hands-on)\s+){0,3}experience\b', text)
    return experience(match[0]) if match else None


def current_employment(lines):
    for index, line in enumerate(lines):
        if not re.search(r'\b(?:19|20)\d{2}\s*(?:-|to)\s*(?:present|current|till\s+date|ongoing)\b', line, re.I): continue
        # Handle both date-first PDF text and company/title/date text.
        after = lines[index + 1:index + 4]
        before = lines[max(0, index - 2):index]
        for window in (after, before):
            role = next((s for s in window if ROLE.search(s) and len(s.split()) <= 12 and ':' not in s), None)
            company = next((s for s in window if s != role and not ROLE.search(s) and not re.search(r'\d|[:@]', s) and s.casefold() not in {v.casefold() for v in HEADINGS.values()} and 1 <= len(s.split()) <= 8), None)
            if role and company: return company[:200], role[:200]
    return None, None


def headline_role(lines, text, current_designation=None):
    # 1. Look near the top of the resume (first 12 non-empty lines) for a clean role headline
    heading_values = {v.casefold() for v in HEADINGS.values()}
    for line in lines[:12]:
        if line.casefold() in heading_values or '@' in line or 'linkedin' in line.lower():
            continue
        # Strip trailing "— 4 years' experience", "| 5 yrs", etc.
        cleaned = re.split(r'\s*(?:[|•]|(?:\s[-–—]\s))\s*(?:over\s+)?\d', line, maxsplit=1)[0].strip(' -–—|,.:')
        cleaned = re.sub(r'\s+with\s+\d.*$', '', cleaned, flags=re.I).strip(' -–—|,.:')
        cleaned = re.sub(r'^(?:(?:a|an|the|results[- ]driven|experienced|dedicated|skilled|passionate|dynamic|detail[- ]oriented|seasoned|highly|motivated|accomplished|certified|proactive)\s+)+', '', cleaned, flags=re.I).strip()
        if cleaned and ROLE.search(cleaned) and 1 <= len(cleaned.split()) <= 8 and not re.search(r'\d{4}', cleaned):
            return cleaned[:200]
    # 2. Opening phrase of summary ("Results-driven QA Automation Engineer with 4 years...")
    summary_match = re.search(r'(?i)\b(?:summary|profile\s+summary)\s*\n([^\n]+)', text)
    if summary_match:
        first_line = summary_match[1]
        m = re.search(r'(?i)\b([A-Za-z][A-Za-z0-9+.#/& -]{2,70}?\b(?:engineer|developer|consultant|manager|analyst|architect|specialist|designer|lead|administrator|scientist|technician))\b(?:\s+with\b|\s*[-–—|,.])', first_line)
        if m:
            role_txt = re.sub(r'^(?:(?:a|an|the|results[- ]driven|experienced|dedicated|skilled|passionate|dynamic|detail[- ]oriented|seasoned|highly|motivated|accomplished|certified|proactive)\s+)+', '', m[1].strip(), flags=re.I)
            if role_txt and len(role_txt.split()) <= 8:
                return role_txt[:200]
    return current_designation


def qualification(lines):
    ranks = [
        (5, r'(?:Ph\.?\s*D\.?|Doctor(?:ate)?)'),
        (4, r'(?:M\.?\s*Tech\.?|M\.?\s*E\.?|M\.?\s*Sc\.?|MCA|MBA|Master(?:s|\x27s)?(?:\s+of\s+\w+)?)'),
        (3, r'(?:B\.?\s*Tech\.?|B\.?\s*E\.?|B\.?\s*Sc\.?|BCA|BBA|Bachelor(?:s|\x27s)?(?:\s+of\s+\w+)?)'),
        (2, r'(?:Diploma|Associate(?:\x27s)?)'),
    ]
    candidates = []
    for line in lines:
        for rank, pattern in ranks:
            if re.match(r'^' + pattern + r'(?!\w)', line, re.I) and len(line) <= 180 and not re.match(r'(?i)^me\s+(?:at|on|for|to|with)\b', line):
                value = re.split(r'\s*\((?:19|20)\d{2}|\s+(?:19|20)\d{2}\s*-', line)[0].strip(' ,-')
                candidates.append((rank, value[:255]))
    return max(candidates)[1] if candidates else None


def skills_and_tools(text, lines):
    tools = [value for value in TECHNOLOGIES if re.search(r'(?<!\w)(?:' + TECH_ALIASES.get(value, re.escape(value)) + r')(?!\w)', text, re.I)]
    skills = list(tools)
    category = re.compile(r'(?i)^(?:(?:technical|key|core|professional|soft)\s+)?skills$|^(?:technologies|tools|programming languages|frameworks|databases|platforms|CAD/CAM software|PLM & process management|ERP & system|process & manufacturing|quality & analysis)$')
    heading_values = {v.casefold() for v in HEADINGS.values()}
    for index, line in enumerate(lines):
        label, separator, value = line.partition(':')
        if not category.fullmatch(label.strip()): continue
        parts = [value.strip()] if separator and value.strip() else []
        for following in lines[index + 1:index + 16]:
            if ':' in following or following.casefold() in heading_values or len(following.split()) > 12 or re.search(r'(?i)\b(?:experience|years?|present|university|college)\b', following) or ROLE.search(following): break
            if re.match(r'^\d{4}\b', following): break
            parts.append(following)
        joined = ' '.join(parts)
        skills.extend(re.split(r'[,;|]', joined))
        if re.fullmatch(r'(?i)(?:technologies|tools|programming languages|frameworks|databases|platforms|CAD/CAM software|ERP & system)', label.strip()): tools.extend(re.split(r'[,;|]', joined))
    for soft in ['Cross Functional Collaboration', 'Stakeholder & Vendor Communication', 'Analytical Problem Solving', 'Critical Thinking', 'Adaptability & change management']:
        if re.search(re.escape(soft).replace(r'\ ', r'\s+'), text, re.I): skills.append(soft)
    return unique(skills), unique(tools)


def compensation(value):
    if not value: return None, None
    currencies = [('INR', r'\bINR\b|\bRs\.?\b|₹|\brupees?\b|\bLPA\b'), ('USD', r'\bUSD\b|\$'), ('GBP', r'\bGBP\b|£'), ('EUR', r'\bEUR\b|€'), ('AED', r'\bAED\b')]
    currency = next((code for code, pattern in currencies if re.search(pattern, value, re.I)), None)
    # Ambiguous ranges and small amounts without a unit cannot become annual CTC.
    if re.search(r'\d\s*(?:-|to)\s*\d', value, re.I): return None, currency
    match = re.search(r'(?<!\w)(\d[\d,]*(?:\.\d+)?)\s*(LPA|lakhs?|lacs?|crores?|[kK])?\b', value, re.I)
    if not match: return None, currency
    try:
        amount = Decimal(match[1].replace(',', ''))
        unit = (match[2] or '').casefold()
        if unit in ('lpa', 'lakh', 'lakhs', 'lac', 'lacs'): amount *= 100000
        elif unit.startswith('crore'): amount *= 10000000
        elif unit == 'k': amount *= 1000
        elif amount < 1000: return None, currency
        if re.search(r'(?i)(?:per\s+month|/\s*month|monthly|p\.?m\.?)', value) and unit != 'lpa': amount *= 12
        return (float(amount.quantize(Decimal('.01'))) if amount <= Decimal('9999999999.99') else None), currency
    except InvalidOperation:
        return None, currency


def compensation_field(text, labels):
    found = re.search(r'(?im)^[ \t]*(?:' + '|'.join(labels) + r')[ \t]*(?:\(([^)\n]+)\)|[·-][ \t]*(annual|monthly))?[ \t]*[:：][ \t]*([^\n]+)', text)
    if found:
        return compensation(found[3] + ' ' + (found[1] or found[2] or ''))
    return compensation(labelled(text, labels, 150))


def extract_local(text):
    text = normalize(text)
    lines = [line for line in text.splitlines() if line]
    contact = re.split(r'(?im)^\s*(?:references?|referees?)(?:\s*[:：]|\s*$)', text)[0]
    data = {}
    name = candidate_name(contact, [line for line in contact.splitlines() if line])
    if name:
        parts = name.split(); data.update(name=name, firstName=parts[0][:100], lastName=' '.join(parts[1:])[:100] or None)
    emails = list(dict.fromkeys(re.findall(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', contact)))
    explicit_email = labelled(contact, [r'(?:primary\s+)?e-?mail(?:\s+address)?'], 254)
    selected_email = re.search(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', explicit_email or '')
    data['email'] = selected_email[0] if selected_email else emails[0] if len(emails) == 1 else None
    data['phone'], data['alternatePhone'] = contact_numbers(contact)
    linkedin = re.search(r'(?i)(?:https?://)?(?:[\w-]+\.)?linkedin\.com/in/[\w%/-]+', contact)
    if linkedin: data['linkedinUrl'] = (linkedin[0] if linkedin[0].lower().startswith('http') else 'https://' + linkedin[0]).rstrip('/')
    data['experienceYears'] = total_experience(text)
    data['relevantExperienceYears'] = experience(labelled(text, [r'relevant\s+(?:work\s+)?experience'], 150))
    if data['experienceYears'] is not None and data['relevantExperienceYears'] is not None and data['relevantExperienceYears'] > data['experienceYears']: data['relevantExperienceYears'] = None
    company, role = current_employment(lines)
    data['currentCompany'] = labelled(text, [r'current\s+(?:company|employer|organization)'], 200) or company
    data['currentDesignation'] = labelled(text, [r'current\s+(?:designation|role|job\s+title)'], 200) or role
    data['headlineRole'] = headline_role(lines, text, data['currentDesignation'])
    data['highestQualification'] = labelled(text, [r'highest\s+(?:qualification|education)'], 255) or qualification(lines)
    data['skills'], data['technologies'] = skills_and_tools(text, lines)
    for field, labels, limit in [
        ('currentLocation', [r'current\s+(?:location|city)', r'location', r'present\s+(?:location|city)'], 150),
        ('preferredLocation', [r'preferred\s+(?:locations?|city|cities)'], 150),
        ('interviewAvailability', [r'interview\s+availability', r'availability\s+for\s+interview'], 1000),
        ('reasonForChange', [r'reason\s+for\s+(?:change|job\s+change|leaving)'], 2000),
        ('source', [r'candidate\s+source', r'profile\s+source'], 100),
        ('externalReference', [r'candidate\s+(?:reference|ref\.?|id)', r'external\s+reference'], 100),
    ]: data[field] = labelled(text, labels, limit)
    current, current_currency = compensation_field(text, [r'current\s+(?:CTC|salary|compensation)', r'present\s+CTC'])
    expected, expected_currency = compensation_field(text, [r'expected\s+(?:CTC|salary|compensation)', r'desired\s+(?:CTC|salary)'])
    if current_currency and expected_currency and current_currency != expected_currency:
        current = expected = None
    data.update(currentCtc=current, expectedCtc=expected, currency=current_currency or expected_currency)
    notice = labelled(text, [r'notice\s+period'], 150)
    if notice:
        if re.search(r'(?i)\bimmediate(?:ly)?\b', notice): data['noticePeriodDays'] = 0
        else:
            duration = re.search(r'(?i)\b(\d{1,3})\s*(days?|months?|weeks?)\b', notice)
            if duration:
                days = int(duration[1]) * (30 if duration[2].lower().startswith('month') else 7 if duration[2].lower().startswith('week') else 1)
                if days <= 365: data['noticePeriodDays'] = days
    offer = labelled(text, [r'offers?\s+in\s+hand', r'holding\s+(?:an?\s+)?offer'], 100)
    if offer and re.fullmatch(r'(?i)(?:yes|true|no|false)', offer): data['offerInHand'] = offer.lower() in ('yes', 'true')
    return ResumeExtraction.model_validate(data)
