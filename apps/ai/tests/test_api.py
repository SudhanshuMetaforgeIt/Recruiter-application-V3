import os
import unittest
from unittest.mock import patch
os.environ['AI_SERVICE_API_KEY'] = 'fixture-service-key'
os.environ['AI_PROVIDER'] = 'local'
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

class ApiTests(unittest.TestCase):
    def setUp(self):
        settings.cache_clear()
        self.client = TestClient(app)
        self.headers = {'X-API-Key': 'fixture-service-key'}
    def test_auth_and_health(self):
        self.assertEqual(self.client.get('/health/live').status_code, 200)
        self.assertEqual(self.client.post('/api/v1/resumes/parse', json={'text': 'Python'}).status_code, 401)
        with patch.dict(os.environ, {'AI_SERVICE_API_KEY': ''}):
            settings.cache_clear()
            self.assertEqual(self.client.post('/api/v1/resumes/parse', json={'text': 'Python'}, headers=self.headers).status_code, 503)
    def test_extract(self):
        result = self.client.post('/api/v1/resumes/parse', json={'text': 'Alex Fixture\nalex@example.test\nPython React\nTotal experience: 5 years'}, headers=self.headers)
        self.assertEqual(result.status_code, 200)
        data = result.json()
        self.assertEqual(data['extractionMode'], 'deterministic')
        self.assertEqual(data['data']['email'], 'alex@example.test')
        self.assertEqual(data['data']['experienceYears'], 5)
        self.assertEqual(data['data']['name'], 'Alex Fixture')
        self.assertIn('Python', data['data']['skills'])
        self.assertEqual(self.client.post('/api/v1/jd/parse', json={'text': ''}, headers=self.headers).status_code, 422)
    def test_matching(self):
        result = self.client.post('/api/v1/match', json={'requiredSkills': ['Python', 'React'], 'candidateSkills': ['python'], 'minimumExperience': 4, 'candidateExperience': 2}, headers=self.headers)
        self.assertEqual(result.json()['score'], 50)
        self.assertEqual(self.client.post('/api/v1/match', json={'requiredSkills': [], 'candidateSkills': []}, headers=self.headers).status_code, 422)
    def test_upload(self):
        result = self.client.post('/api/v1/documents/extract', files={'file': ('resume.txt', b'Alex Fixture\nPython', 'text/plain')}, headers=self.headers)
        self.assertEqual(result.status_code, 200)
        self.assertIn('Python', result.json()['text'])
        self.assertEqual(self.client.post('/api/v1/documents/extract', files={'file': ('malware.exe', b'MZ', 'application/octet-stream')}, headers=self.headers).status_code, 415)
    def test_queue_failure(self):
        with patch('app.main.queue_ready', side_effect=__import__('fastapi').HTTPException(503, 'REDIS_UNAVAILABLE')):
            self.assertEqual(self.client.post('/api/v1/jobs', json={'type': 'jd', 'input': {'text': 'Engineer'}}, headers=self.headers).status_code, 503)
        with patch('app.main.mail_configured', return_value=False):
            self.assertEqual(self.client.post('/api/v1/email/sync', headers=self.headers).status_code, 503)
    def test_spec(self):
        from openapi_spec_validator import validate
        validate(self.client.get('/openapi.json').json())

if __name__ == '__main__': unittest.main()
