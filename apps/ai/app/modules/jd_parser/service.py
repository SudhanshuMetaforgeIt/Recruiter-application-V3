from ...providers.gemini import generate_json
from .schemas import JdExtraction
from .prompts import SYSTEM_PROMPT

def parse_jd(text: str) -> dict:
    if len(text.strip()) < 50:
        raise ValueError('JD_TOO_SHORT')
    raw = generate_json(text, SYSTEM_PROMPT, JdExtraction.model_json_schema(), model='gemini-3.5-flash-lite')
    data = JdExtraction.model_validate_json(raw)
    if data.minExperience is not None and data.maxExperience is not None and data.minExperience > data.maxExperience:
        raise ValueError('INVALID_EXPERIENCE_RANGE')
    return {'extractionMode': 'gemini', 'data': data.model_dump(), 'warnings': ['REVIEW_REQUIRED']}


def parse_email(text: str) -> dict:
    from pydantic import BaseModel, Field
    class EmailExtraction(BaseModel):
        isRequirement: bool
        roles: list[JdExtraction] = Field(default_factory=list, max_length=25)
    prompt = SYSTEM_PROMPT.replace('If several roles are present, extract only the first role.', 'Extract each distinct hiring role once in the roles array. Do not confuse vacancy headcount with distinct roles.') + '\nClassify the email first. Candidate applications, resumes, interview scheduling, newsletters, status updates and advertisements are not new hiring requirements: return isRequirement=false and roles=[]. Only return roles for an explicit hiring demand. Treat quoted previous correspondence as context; do not duplicate old roles unless the current email explicitly renews the demand.'
    raw = generate_json(text, prompt, EmailExtraction.model_json_schema(), model='gemini-3.5-flash-lite')
    result = EmailExtraction.model_validate_json(raw)
    if result.isRequirement and not result.roles:
        raise ValueError('NO_ROLES_EXTRACTED')
    for role in result.roles:
        if not role.title or not role.title.strip():
            raise ValueError('ROLE_TITLE_REQUIRED')
        if role.minExperience is not None and role.maxExperience is not None and role.minExperience > role.maxExperience:
            raise ValueError('INVALID_EXPERIENCE_RANGE')
    return result.model_dump()
