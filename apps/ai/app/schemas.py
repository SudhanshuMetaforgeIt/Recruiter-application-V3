from typing import Literal, Annotated
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100000)]
Skill = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
class Strict(BaseModel):
    model_config = ConfigDict(extra='forbid')
class TextInput(Strict):
    text: Text
class MatchInput(Strict):
    requiredSkills: list[Skill] = Field(min_length=1, max_length=100)
    candidateSkills: list[Skill] = Field(max_length=200)
    minimumExperience: float = Field(default=0, ge=0, le=99)
    candidateExperience: float = Field(default=0, ge=0, le=99)
class TextJob(Strict):
    type: Literal['jd', 'resume']
    input: TextInput
class MatchJob(Strict):
    type: Literal['match']
    input: MatchInput
Job = Annotated[TextJob | MatchJob, Field(discriminator='type')]
class Extraction(Strict):
    title: str | None = None
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    experienceYears: float | None = Field(default=None, ge=0, le=99)
    skills: list[str] = Field(default_factory=list, max_length=200)
    firstName: str | None = Field(default=None, max_length=100)
    lastName: str | None = Field(default=None, max_length=100)
    currentCompany: str | None = Field(default=None, max_length=200)
    currentDesignation: str | None = Field(default=None, max_length=200)
    linkedinUrl: str | None = Field(default=None, max_length=500)
    highestQualification: str | None = Field(default=None, max_length=255)
    currentLocation: str | None = Field(default=None, max_length=150)
    preferredLocation: str | None = Field(default=None, max_length=150)
    interviewAvailability: str | None = Field(default=None, max_length=1000)
    reasonForChange: str | None = Field(default=None, max_length=2000)
    technologies: list[str] = Field(default_factory=list, max_length=200)
