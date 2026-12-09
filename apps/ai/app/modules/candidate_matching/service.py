from .schemas import CandidateBatch
from .scoring import score_candidate

def match_candidates(data: CandidateBatch):
    return {'mode': 'explainable-v1', 'candidates': [score_candidate(data.requiredSkills, data.preferredSkills,
            data.minimumExperience, candidate.model_dump()) for candidate in data.candidates]}
