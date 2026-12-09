from pydantic import Field
from ...schemas import Strict, Skill

class MatchingCandidate(Strict):
    id: str = Field(pattern=r'^[1-9][0-9]{0,18}$')
    skills: list[Skill] = Field(max_length=1000)
    experience: float | None = Field(default=None, ge=0, le=99)

class CandidateBatch(Strict):
    requiredSkills: list[Skill] = Field(max_length=200)
    preferredSkills: list[Skill] = Field(max_length=200)
    minimumExperience: float | None = Field(default=None, ge=0, le=99)
    candidates: list[MatchingCandidate] = Field(min_length=1, max_length=500)
