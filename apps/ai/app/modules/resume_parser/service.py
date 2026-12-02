from ...core.config import settings
from ...schemas import TextInput
from ...providers.gemini import generate_json
from .prompts import SYSTEM_PROMPT
from .schemas import ResumeExtraction, ResumeResult
from .local import extract_local


def parse_resume(text: str) -> dict:
    text = TextInput(text=text).text
    config = settings()
    if config.ai_provider == 'local':
        data = extract_local(text)
        mode = 'deterministic'
    elif config.ai_provider == 'gemini':
        raw = generate_json(text, SYSTEM_PROMPT, ResumeExtraction.model_json_schema())
        data = ResumeExtraction.model_validate_json(raw)
        mode = 'gemini'
    else:
        raise RuntimeError('UNKNOWN_AI_PROVIDER')
    warnings = ['REVIEW_REQUIRED']
    if mode == 'deterministic': warnings.append('LOCAL_EXTRACTION_LIMITED')
    if not data.firstName: warnings.append('NAME_NOT_FOUND')
    if not data.email: warnings.append('EMAIL_NOT_FOUND')
    if not data.phone: warnings.append('PHONE_NOT_FOUND')
    return ResumeResult(extractionMode=mode, data=data, warnings=warnings).model_dump()
