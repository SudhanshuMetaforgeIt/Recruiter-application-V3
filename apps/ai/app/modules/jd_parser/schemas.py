from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

class JdExtraction(BaseModel):
    model_config = ConfigDict(extra='forbid')
    title: str | None = Field(default=None, max_length=255)
    clientName: str | None = Field(default=None, max_length=150)
    clientLead: str | None = Field(default=None, max_length=255)
    clientPoc: str | None = Field(default=None, max_length=255)
    internalPoc: str | None = Field(default=None, max_length=255)
    emailFrom: str | None = Field(default=None, max_length=254)
    emailTo: str | None = Field(default=None, max_length=2000)
    emailCc: str | None = Field(default=None, max_length=2000)
    positions: int | None = Field(default=None, ge=1, le=10000)
    minExperience: float | None = Field(default=None, ge=0, le=99)
    maxExperience: float | None = Field(default=None, ge=0, le=99)
    workMode: Literal['ONSITE', 'HYBRID', 'REMOTE'] | None = None
    priority: Literal['LOW', 'MEDIUM', 'HIGH', 'URGENT'] | None = None
    qualification: str | None = Field(default=None, max_length=255)
    employment: Literal['Full-time', 'Contract'] | None = None
    currency: Literal['INR', 'USD', 'GBP', 'EUR', 'AED'] | None = None
    budget: str | None = Field(default=None, max_length=100)
    location: str | None = Field(default=None, max_length=200)
    notice: str | None = Field(default=None, max_length=255)
    responsibilities: str | None = Field(default=None, max_length=20000)
    mandatorySkills: list[str] = Field(default_factory=list, max_length=100)
    skills: list[str] = Field(default_factory=list, max_length=100)
