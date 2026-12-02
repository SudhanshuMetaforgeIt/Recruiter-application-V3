import io
import json
import os
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app.main import app
from app.core.config import settings
from app.modules.resume_parser.service import parse_resume
from app.modules.resume_parser.schemas import ResumeExtraction


class ResumeParserTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, AI_PROVIDER='local', AI_SERVICE_API_KEY='resume-test-key')
        self.env.start()
        settings.cache_clear()
        self.client = TestClient(app)
        self.headers = {'X-API-Key': 'resume-test-key'}

    def tearDown(self):
        self.env.stop()
        settings.cache_clear()

    def test_explicit_fields_and_decimal_experience(self):
        result = parse_resume('Name: Alex Fixture\nEmail: alex@example.test\nMobile: +91 98765 43210\nTotal experience: 5 years 6 months\nCurrent employer: Example Ltd\nCurrent role: Engineer\nSkills: Python, Communication\nNotice period: Immediate')
        self.assertEqual(result['data']['firstName'], 'Alex')
        self.assertEqual(result['data']['lastName'], 'Fixture')
        self.assertEqual(result['data']['experienceYears'], 5.5)
        self.assertEqual(result['data']['noticePeriodDays'], 0)
        self.assertIn('Communication', result['data']['skills'])
        self.assertIn('REVIEW_REQUIRED', result['warnings'])

    def test_project_years_and_date_ranges_are_not_totals(self):
        result = parse_resume('Project: 2 years\nEmployment 2019 - 2024\nReferences\nref@example.test\n9876543210')
        for field in ['experienceYears', 'email', 'phone', 'currentCtc', 'offerInHand']:
            self.assertIsNone(result['data'][field])

    def test_unknown_and_ambiguous_fields(self):
        result = parse_resume('Python\none@example.test\ntwo@example.test')
        self.assertIsNone(result['data']['email'])
        self.assertIsNone(result['data']['name'])
        with self.assertRaises(ValidationError): parse_resume(' ')

    def test_contract(self):
        with self.assertRaises(ValidationError): ResumeExtraction(linkedinUrl='javascript:alert(1)')
        with self.assertRaises(ValidationError): ResumeExtraction(experienceYears=2, relevantExperienceYears=3)
        with self.assertRaises(ValidationError): ResumeExtraction(noticePeriodDays=366)
        self.assertEqual(ResumeExtraction(skills=['Python', 'python']).skills, ['Python'])
        self.assertEqual(ResumeExtraction(linkedinUrl='www.linkedin.com/in/fixture.').linkedinUrl, 'https://www.linkedin.com/in/fixture')
        self.assertEqual(ResumeExtraction(linkedinUrl='https://www.linkedin.com/pub/fixture/1/2').linkedinUrl, 'https://www.linkedin.com/pub/fixture/1/2')

    def test_unlabelled_header(self):
        result = parse_resume('CURRICULUM VITAE\nAlex Fixture\nalex@example.test | +91 98765 43210\nTechnical Skills: Python, SQL')
        self.assertEqual(result['data']['firstName'], 'Alex')
        self.assertEqual(result['data']['phone'], '+91 98765 43210')

    def test_column_reordered_engineering_resume(self):
        text = '''C O N T A C T
91+ 9876543210
Phone
alex@example.test.
Email
linkedin
LinkedIn
E D U C A T I O N
T O O L S  &  S K I L L S
CAD/CAM Software: UG NX, AutoCAD,PD
Tecnomatix.
PLM & Process management:
Teamcenter, vis-mockup, Ebop, Product
structure creation, ECR/ECN
ERP & system : SAP-HANA, Microsoft 365.
Process & Manufacturing: BIW Assembly
Planning, STS/TIS Documentation
Automotive Process Design Engineer with over 3 years of
comprehensive experience in automotive manufacturing.
ALEX FIXTURE G P
Automotive Process Design Engineer
W O R K  E X P E R I E N C E
2024 - PRESENT
Example Automotive
Process Design Engineer
2023-2024
Previous Employer
PPC & SCM:
ME - CAD / CAM (2022 - 2024)
BE Mech (2018 - 2022)
Cross Functional Collaboration
Critical Thinking
S K I L L S'''
        data = parse_resume(text)['data']
        self.assertEqual(data['name'], 'ALEX FIXTURE G P')
        self.assertEqual(data['lastName'], 'FIXTURE G P')
        self.assertEqual(data['phone'], '+91 9876543210')
        self.assertEqual(data['email'], 'alex@example.test')
        self.assertEqual(data['currentCompany'], 'Example Automotive')
        self.assertEqual(data['currentDesignation'], 'Process Design Engineer')
        self.assertEqual(data['highestQualification'], 'ME - CAD / CAM')
        self.assertEqual(data['experienceYears'], 3)
        self.assertIn('PD Tecnomatix', data['technologies'])
        self.assertIn('SAP HANA', data['technologies'])
        self.assertIn('BIW Assembly Planning', data['skills'])
        self.assertIn('Critical Thinking', data['skills'])
        for field in ['linkedinUrl', 'currentCtc', 'expectedCtc', 'noticePeriodDays', 'offerInHand', 'currentLocation', 'relevantExperienceYears', 'source', 'externalReference']:
            self.assertIsNone(data[field])

    def test_explicit_optional_candidate_fields(self):
        data = parse_resume('''Name: Alex Fixture
Total experience: 5 years 6 months
Relevant experience: 3 years 6 months
Current CTC (LPA): 12
Expected CTC: INR 15 LPA
Notice period: 2 months
Current location: Pune
Preferred locations: Bengaluru, Remote
Availability for interview: Weekdays after 5 PM
Offer in hand: No
Reason for job change: Career growth
Alternate contact number: +91 9876543211
Phone: +91 9876543210
Candidate source: Referral
Candidate reference: EXT-42
linkedin.com/in/alex-fixture''')['data']
        self.assertEqual(data['currentCtc'], 1200000)
        self.assertEqual(data['expectedCtc'], 1500000)
        self.assertEqual(data['currency'], 'INR')
        self.assertEqual(data['relevantExperienceYears'], 3.5)
        self.assertEqual(data['noticePeriodDays'], 60)
        self.assertFalse(data['offerInHand'])
        self.assertEqual(data['alternatePhone'], '+91 9876543211')
        self.assertEqual(data['preferredLocation'], 'Bengaluru, Remote')
        self.assertEqual(data['interviewAvailability'], 'Weekdays after 5 PM')
        self.assertEqual(data['source'], 'Referral')
        self.assertEqual(data['externalReference'], 'EXT-42')
        self.assertEqual(data['linkedinUrl'], 'https://linkedin.com/in/alex-fixture')

    def test_ambiguous_compensation_and_unstated_offers(self):
        data = parse_resume('Current CTC: 12\nExpected CTC: 15-18 LPA\nNotice period: negotiable\nOffer in hand: discussing with companies')['data']
        self.assertIsNone(data['currentCtc'])
        self.assertIsNone(data['expectedCtc'])
        self.assertIsNone(data['noticePeriodDays'])
        self.assertIsNone(data['offerInHand'])

    def test_truncated_gemini_response(self):
        response = httpx.Response(200, request=httpx.Request('POST', 'https://example.test'), json={'candidates': [{'finishReason': 'MAX_TOKENS', 'content': {'parts': [{'text': '{}'}]}}]})
        with patch.dict(os.environ, AI_PROVIDER='gemini', GEMINI_API_KEY='fixture-key', GEMINI_MODEL='fixture-model'):
            settings.cache_clear()
            with patch('app.providers.gemini.httpx.Client') as client:
                client.return_value.__enter__.return_value.post.return_value = response
                with self.assertRaisesRegex(RuntimeError, 'INCOMPLETE_PROVIDER_RESPONSE'):
                    parse_resume('Name: Alex')

    def test_docx_tables_and_file_endpoint(self):
        from docx import Document
        doc = Document()
        doc.add_paragraph('Name: Alex Fixture')
        table = doc.add_table(rows=1, cols=2)
        table.cell(0, 0).text = 'Email: alex@example.test'
        table.cell(0, 1).text = 'Skills: Python, Docker'
        buf = io.BytesIO(); doc.save(buf)
        result = self.client.post('/api/v1/resumes/parse-file', headers=self.headers, files={'file': ('resume.docx', buf.getvalue())})
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()['data']['email'], 'alex@example.test')
        self.assertIn('Docker', result.json()['data']['skills'])

    def test_file_validation_and_auth(self):
        for filename, content, status in [('bad.exe', b'MZ', 415), ('bad.pdf', b'%PDF-broken', 422), ('empty.txt', b' ', 422), ('big.txt', b'x' * (10 * 1024 * 1024 + 1), 413)]:
            response = self.client.post('/api/v1/resumes/parse-file', headers=self.headers, files={'file': (filename, content)})
            self.assertEqual(response.status_code, status)
        self.assertEqual(self.client.post('/api/v1/resumes/parse-file', files={'file': ('r.txt', b'Python')}).status_code, 401)

    def test_gemini_structured_response_and_failure_redaction(self):
        response = httpx.Response(200, request=httpx.Request('POST', 'https://example.test'), json={'candidates': [{'finishReason': 'STOP', 'content': {'parts': [{'text': json.dumps({'firstName': 'Alex', 'skills': ['Python']})}]}}]})
        with patch.dict(os.environ, AI_PROVIDER='gemini', GEMINI_API_KEY='fixture-key', GEMINI_MODEL='fixture-model'):
            settings.cache_clear()
            with patch('app.providers.gemini.httpx.Client') as client:
                client.return_value.__enter__.return_value.post.return_value = response
                parsed = parse_resume('Name: Alex')
                self.assertEqual(parsed['extractionMode'], 'gemini')
                sent = client.return_value.__enter__.return_value.post.call_args.kwargs
                self.assertIn('responseJsonSchema', sent['json']['generationConfig'])
                self.assertEqual(sent['headers']['x-goog-api-key'], 'fixture-key')
                client.return_value.__enter__.return_value.post.side_effect = RuntimeError('private document contents')
                failed = self.client.post('/api/v1/resumes/parse', headers=self.headers, json={'text': 'Name: Alex'})
                self.assertEqual(failed.status_code, 502)
                self.assertNotIn('private', failed.text)


if __name__ == '__main__': unittest.main()
