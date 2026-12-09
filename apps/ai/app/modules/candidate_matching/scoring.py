"""Explainable job-related matching; scores assist recruiter review, not decisions."""
from .skill_aliases import normalize

def score_candidate(required, preferred, minimum, candidate):
    skills = {normalize(s) for s in candidate['skills'] if normalize(s)}
    required = {normalize(s): s for s in required if normalize(s)}
    preferred = {normalize(s): s for s in preferred if normalize(s) not in required}
    matched = [label for key, label in required.items() if key in skills]
    missing = [label for key, label in required.items() if key not in skills]
    preferred_matches = [label for key, label in preferred.items() if key in skills]
    components = []
    if required: components.append((70, len(matched) / len(required)))
    if preferred: components.append((20, len(preferred_matches) / len(preferred)))
    experience = candidate.get('experience')
    if minimum is not None and minimum > 0:
        components.append((10, min(1, experience / minimum) if experience is not None else 0))
    denominator = sum(weight for weight, _ in components)
    score = round(100 * sum(weight * value for weight, value in components) / denominator, 2) if denominator else 0
    return {'id': candidate['id'], 'score': score, 'matchedSkills': matched, 'missingSkills': missing,
            'preferredMatches': preferred_matches, 'experienceKnown': experience is not None,
            'meetsMinimumExperience': experience >= minimum if experience is not None and minimum is not None else None}
