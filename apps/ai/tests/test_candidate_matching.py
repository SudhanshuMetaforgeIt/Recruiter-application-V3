import unittest
from app.modules.candidate_matching.scoring import score_candidate
from app.modules.candidate_matching.skill_aliases import SKILL_ALIASES, normalize, build_aliases

class CandidateMatchingTest(unittest.TestCase):
    def score(self, skills, experience=4, required=None, preferred=None, minimum=3):
        return score_candidate(required or ['C++', 'Python'], preferred or [], minimum,
                               {'id': '1', 'skills': skills, 'experience': experience})

    def test_exact_match(self):
        self.assertEqual(self.score(['C++', 'Python'])['score'], 100)

    def test_c_is_not_cpp(self):
        self.assertEqual(self.score(['C', 'Python'])['missingSkills'], ['C++'])

    def test_aliases_and_case(self):
        self.assertEqual(self.score(['CPP', ' python '])['score'], 100)

    def test_missing_experience_is_not_invented(self):
        result = self.score(['C++', 'Python'], experience=None)
        self.assertFalse(result['experienceKnown'])
        self.assertIsNone(result['meetsMinimumExperience'])
        self.assertLess(result['score'], 100)

    def test_preferred_does_not_replace_required(self):
        weak = self.score(['AWS'], preferred=['AWS'])
        strong = self.score(['C++', 'Python'], preferred=['AWS'])
        self.assertGreater(strong['score'], weak['score'])

    def test_duplicate_skills_do_not_inflate_score(self):
        self.assertEqual(self.score(['Python'] * 20), self.score(['Python']))

    def test_extra_experience_does_not_exceed_100(self):
        self.assertEqual(self.score(['C++', 'Python'], experience=50)['score'], 100)

    def test_no_criteria_gives_no_score(self):
        self.assertEqual(score_candidate([], [], None, {'id': '1', 'skills': [], 'experience': 4})['score'], 0)

    def test_catalog_aliases_are_consistent_and_idempotent(self):
        for canonical, aliases in SKILL_ALIASES.items():
            for alias in (canonical, *aliases):
                with self.subTest(alias=alias):
                    self.assertEqual(normalize(alias), normalize(canonical))
                    self.assertEqual(normalize(normalize(alias)), normalize(alias))

    def test_related_skills_are_not_equivalent(self):
        for a, b in [('Java', 'JavaScript'), ('C', 'C++'), ('C++', 'C#'),
                     ('React', 'React Native'), ('Angular', 'AngularJS'),
                     ('.NET', '.NET Core'), ('SAP HANA', 'SAP S/4HANA'),
                     ('SQL', 'SQL Server'), ('AWS', 'AWS Lambda'),
                     ('Machine Learning', 'Artificial Intelligence'),
                     ('CAN bus', 'CAN FD'), ('Azure AD', 'Active Directory')]:
            with self.subTest(pair=(a, b)):
                self.assertNotEqual(normalize(a), normalize(b))

    def test_conflicting_aliases_fail_instead_of_overwriting(self):
        with self.assertRaises(ValueError):
            build_aliases({'java': ('shared',), 'javascript': ('shared',)})

    def test_unknown_labels_and_versions_are_preserved(self):
        self.assertEqual(normalize('  Proprietary SDK v2  '), 'proprietary sdk v2')
        self.assertNotEqual(normalize('Python 2'), normalize('Python 3'))
        self.assertNotEqual(normalize('C++17'), normalize('C++'))

    def test_unicode_spacing_and_dash_variants(self):
        self.assertEqual(normalize('  REACT   JS '), 'react')
        self.assertEqual(normalize('I²C'), 'i2c')
        self.assertEqual(normalize('C＃'), 'c#')
        self.assertEqual(normalize('iso–26262'), 'iso 26262')

    def test_aliases_match_both_requirement_and_candidate(self):
        result = score_candidate(['Amazon Web Services', 'React.js'], ['AWS'], None,
                                 {'id': '1', 'skills': ['aws', 'reactjs'], 'experience': None})
        self.assertEqual(result['score'], 100)
        self.assertEqual(result['missingSkills'], [])
        self.assertEqual(result['preferredMatches'], [])

if __name__ == '__main__':
    unittest.main()
