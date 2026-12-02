import json
import os
import unittest
from unittest.mock import patch
import httpx
from pydantic import ValidationError
from app.core.config import settings
from app.providers.gemini import generate_json, generation_schema
from app.modules.resume_parser.schemas import ResumeExtraction


class GeminiTests(unittest.TestCase):
    def setUp(self):
        self.env = patch.dict(os.environ, GEMINI_API_KEY='fixture-key', GEMINI_MODEL='fixture-primary', GEMINI_FALLBACK_MODELS='fixture-fallback')
        self.env.start(); settings.cache_clear()

    def tearDown(self):
        self.env.stop(); settings.cache_clear()

    def response(self, status, body=None):
        return httpx.Response(status, request=httpx.Request('POST', 'https://example.test'), json=body or {})

    def success(self):
        return self.response(200, {'candidates': [{'finishReason': 'STOP', 'content': {'parts': [{'text': '{"firstName":"Alex"}'}]}}]})

    def test_provider_schema_preserves_fields_and_application_bounds(self):
        schema = generation_schema(ResumeExtraction.model_json_schema())
        self.assertIn('title', schema['properties'])
        self.assertNotIn('maxItems', json.dumps(schema))
        self.assertNotIn('maxLength', json.dumps(schema))
        self.assertNotIn('maximum', json.dumps(schema))
        with self.assertRaises(ValidationError): ResumeExtraction.model_validate({'noticePeriodDays': 500})

    def test_unavailable_model_falls_back(self):
        with patch('app.providers.gemini.httpx.Client') as client:
            post = client.return_value.__enter__.return_value.post
            post.side_effect = [self.response(404), self.success()]
            self.assertIn('Alex', generate_json('Fixture', 'Extract', ResumeExtraction.model_json_schema()))
            self.assertEqual(post.call_count, 2)
            self.assertIn('fixture-fallback', post.call_args.args[0])

    def test_transient_errors_retry_and_fall_back(self):
        with patch('app.providers.gemini.httpx.Client') as client, patch('app.providers.gemini.time.sleep'):
            post = client.return_value.__enter__.return_value.post
            post.side_effect = [self.response(429), self.response(503), self.success()]
            self.assertIn('Alex', generate_json('Fixture', 'Extract', {}))
            self.assertEqual(post.call_count, 3)

    def test_bad_key_does_not_retry_or_leak_provider_response(self):
        with patch('app.providers.gemini.httpx.Client') as client:
            post = client.return_value.__enter__.return_value.post
            post.return_value = self.response(403, {'error': {'message': 'private prompt fixture-key'}})
            with self.assertRaisesRegex(RuntimeError, '^GEMINI_REQUEST_FAILED$'):
                generate_json('Fixture', 'Extract', {})
            self.assertEqual(post.call_count, 1)


if __name__ == '__main__': unittest.main()
