"""Gemini JSON extraction with bounded retries and model fallback.

Adapted from the reference parser's Gemini model chain. Application validation
remains strict even where generation-time constraints must be simplified.
"""
import re
import time
import httpx
from ..core.config import settings


def generation_schema(schema):
    # Large finite string/array bounds explode the provider's grammar state space.
    # Keep structure and types; the full Pydantic schema validates the response.
    omitted = {'title', 'default', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'minLength', 'maxLength', 'minItems', 'maxItems', 'pattern', 'format'}
    if isinstance(schema, dict):
        return {key: ({name: generation_schema(field) for name, field in value.items()} if key in ('properties', '$defs') else generation_schema(value)) for key, value in schema.items() if key not in omitted}
    if isinstance(schema, list): return [generation_schema(value) for value in schema]
    return schema


def generate_json(text, prompt, schema, model=None):
    config = settings()
    if not config.gemini_api_key or not (model or config.gemini_model):
        raise RuntimeError('GEMINI_NOT_CONFIGURED')
    models = [model] if model else list(dict.fromkeys(value.strip() for value in [config.gemini_model, *config.gemini_fallback_models.split(',')] if value.strip()))[:4]
    if any(not re.fullmatch(r'[A-Za-z0-9._-]+', model) for model in models):
        raise RuntimeError('INVALID_GEMINI_MODEL')
    payload = {
        'systemInstruction': {'parts': [{'text': prompt}]},
        'contents': [{'parts': [{'text': text}]}],
        'generationConfig': {'responseMimeType': 'application/json', 'responseJsonSchema': generation_schema(schema), 'temperature': 0, 'maxOutputTokens': 4096},
    }
    deadline = time.monotonic() + 90
    with httpx.Client(timeout=30, follow_redirects=False) as client:
        for model in models:
            for attempt in range(2):
                remaining = deadline - time.monotonic()
                if remaining < 1: raise RuntimeError('GEMINI_UNAVAILABLE')
                try:
                    response = client.post(
                        f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
                        headers={'x-goog-api-key': config.gemini_api_key}, json=payload, timeout=min(30, remaining))
                except (httpx.TimeoutException, httpx.NetworkError):
                    break
                if response.status_code == 404: break
                if response.status_code in (429, 500, 502, 503, 504):
                    if attempt == 0 and deadline - time.monotonic() > 1:
                        time.sleep(.5)
                        continue
                    break
                # Never propagate provider messages, credentials or document text.
                if not response.is_success: raise RuntimeError('GEMINI_REQUEST_FAILED')
                body = response.json()
                candidates = body.get('candidates') or []
                if not candidates or candidates[0].get('finishReason') != 'STOP':
                    raise RuntimeError('INCOMPLETE_PROVIDER_RESPONSE')
                raw = ''.join(part.get('text', '') for part in candidates[0].get('content', {}).get('parts', []) if not part.get('thought'))
                if not raw: raise RuntimeError('EMPTY_PROVIDER_RESPONSE')
                return raw
    raise RuntimeError('GEMINI_UNAVAILABLE')

