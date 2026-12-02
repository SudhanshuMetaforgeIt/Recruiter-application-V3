'''Read-only local smoke test. Reports counts only; never writes resume text or contacts.'''
import asyncio
import json
import os
import logging
from collections import Counter
from pathlib import Path

os.environ['AI_PROVIDER'] = 'local'
from fastapi import HTTPException, UploadFile
from app.core.config import settings
from app.main import document
from app.modules.resume_parser.service import parse_resume


async def main():
    logging.getLogger('pypdf').setLevel(logging.ERROR)
    settings.cache_clear()
    root = Path(__file__).resolve().parents[2] / 'web/storage/uploads/mra-v2/resumes'
    counts = Counter()
    coverage = Counter()
    # Exercise both supported binary formats, using an evenly spaced sample.
    for extension in ('.pdf', '.docx'):
        paths = sorted(root.rglob('*' + extension))
        sample = paths[::max(1, len(paths) // 12)][:12]
        for path in sample:
            counts[extension] += 1
            with path.open('rb') as file:
                try:
                    extracted = await document(UploadFile(file=file, filename=path.name))
                    result = parse_resume(extracted['text'])
                    counts['parsed'] += 1
                    for key in ('firstName', 'email', 'phone', 'experienceYears', 'skills', 'technologies', 'currentCompany', 'currentDesignation'):
                        if result['data'][key] is not None and result['data'][key] != []:
                            coverage[key] += 1
                except HTTPException as error:
                    counts[str(error.detail)] += 1
                except Exception:
                    counts['PARSER_FAILED'] += 1
    report = {'mode': 'local', 'readOnly': True, 'counts': dict(counts), 'fieldPresence': dict(coverage), 'note': 'Field presence is not a ground-truth accuracy score. No cloud requests or candidate changes.'}
    print(json.dumps(report, indent=2))
    if not counts['parsed'] or counts['PARSER_FAILED']:
        raise SystemExit(1)


if __name__ == '__main__': asyncio.run(main())
