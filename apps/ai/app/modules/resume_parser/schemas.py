from typing import Literal
from pydantic import Field, field_validator, model_validator
from ...schemas import Extraction, Skill, Strict


class ResumeExtraction(Extraction):
    externalReference: str | None = Field(default=None, max_length=100)
    source: str | None = Field(default=None, max_length=100)
    name: str | None = Field(default=None, max_length=200)
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=50)
    alternatePhone: str | None = Field(default=None, max_length=50)
    skills: list[Skill] = Field(default_factory=list, max_length=200)
    technologies: list[Skill] = Field(default_factory=list, max_length=200)
    headlineRole: str | None = Field(default=None, max_length=200)
    relevantExperienceYears: float | None = Field(default=None, ge=0, le=99)
    currentCtc: float | None = Field(default=None, ge=0, le=9999999999.99)
    expectedCtc: float | None = Field(default=None, ge=0, le=9999999999.99)
    currency: Literal['INR', 'USD', 'GBP', 'EUR', 'AED'] | None = None
    noticePeriodDays: int | None = Field(default=None, ge=0, le=365)
    offerInHand: bool | None = None
    summary: str | None = Field(default=None, max_length=10000)

    @field_validator('skills', 'technologies')
    @classmethod
    def unique_skills(cls, values):
        seen = set()
        result = []
        for value in values:
            if value.casefold() not in seen:
                seen.add(value.casefold())
                result.append(value)
        return result

    @field_validator('linkedinUrl', mode='before')
    @classmethod
    def safe_linkedin(cls, value):
        if value:
            import re
            from urllib.parse import urlsplit
            value = value.strip().rstrip('.,;')
            if re.match(r'(?i)^(?:[\w-]+\.)?linkedin\.com/', value):
                value = 'https://' + value
            parsed = urlsplit(value)
            host = (parsed.hostname or '').lower()
            if parsed.scheme not in ('http', 'https') or not (host == 'linkedin.com' or host.endswith('.linkedin.com')) or not parsed.path.startswith(('/in/', '/pub/')) or parsed.username or parsed.password:
                raise ValueError('INVALID_LINKEDIN_URL')
        return value

    @field_validator('email')
    @classmethod
    def email_shape(cls, value):
        if value:
            import re
            if not re.fullmatch(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', value):
                raise ValueError('INVALID_EMAIL')
        return value

    @model_validator(mode='after')
    def experience_consistent(self):
        if self.experienceYears is not None and self.relevantExperienceYears is not None and self.relevantExperienceYears > self.experienceYears:
            raise ValueError('RELEVANT_EXPERIENCE_EXCEEDS_TOTAL')
        return self


class ResumeResult(Strict):
    extractionMode: Literal['deterministic', 'gemini']
    data: ResumeExtraction
    warnings: list[str] = Field(default_factory=list)
