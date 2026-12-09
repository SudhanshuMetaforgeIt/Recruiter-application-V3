from io import BytesIO
from secrets import compare_digest
from uuid import UUID
from zipfile import ZipFile, BadZipFile
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.security import APIKeyHeader
from redis import Redis
from .core.config import settings
from .schemas import TextInput, MatchInput, Job
from .processing import extract, match
from .worker import celery, process, email_sync
from .mail import configured as mail_configured
from .modules.resume_parser.schemas import ResumeResult
from .modules.candidate_matching.schemas import CandidateBatch
from .modules.candidate_matching.service import match_candidates

app = FastAPI(title='MetaForge V3 AI service', version='1.0.0', description='Internal service. Use the V3 web API for user sessions and record authorization. Local extraction is deterministic; Gemini is opt-in.')
key_header = APIKeyHeader(name='X-API-Key', auto_error=False)
def authorize(key: str | None = Depends(key_header)):
    configured = settings().ai_service_api_key
    if not configured: raise HTTPException(503, 'SERVICE_KEY_NOT_CONFIGURED')
    if not key or not compare_digest(key.encode(), configured.encode()): raise HTTPException(401, 'INVALID_SERVICE_KEY')

def queue_ready():
    try:
        with Redis.from_url(settings().redis_url, socket_connect_timeout=2, socket_timeout=2) as redis:
            redis.ping()
    except Exception: raise HTTPException(503, 'REDIS_UNAVAILABLE') from None

@app.get('/health/live', tags=['Health'])
def live(): return {'status': 'ok'}

@app.get('/health/ready', tags=['Health'], dependencies=[Depends(authorize)])
def ready():
    queue_ready(); return {'status': 'ready', 'redis': 'connected'}

def parse(kind: str, data: TextInput):
    try: return extract(kind, data.text)
    except Exception: raise HTTPException(502, 'EXTRACTION_FAILED') from None

@app.post('/api/v1/jd/parse', tags=['Extraction'], dependencies=[Depends(authorize)])
def jd(data: TextInput): return parse('jd', data)

@app.post('/api/v1/resumes/parse', response_model=ResumeResult, tags=['Extraction'], dependencies=[Depends(authorize)])
def resume(data: TextInput): return parse('resume', data)

@app.post('/api/v1/match', tags=['Matching'], dependencies=[Depends(authorize)])
def matching(data: MatchInput): return match(data)

@app.post('/api/v1/match/candidates', tags=['Matching'], dependencies=[Depends(authorize)])
def candidate_matching(data: CandidateBatch): return match_candidates(data)

@app.post('/api/v1/documents/extract', tags=['Extraction'], dependencies=[Depends(authorize)])
async def document(file: UploadFile = File(...)):
    raw = await file.read(10 * 1024 * 1024 + 1)
    if len(raw) > 10 * 1024 * 1024: raise HTTPException(413, 'FILE_TOO_LARGE')
    name = (file.filename or '').lower()
    try:
        if name.endswith('.pdf') and raw.startswith(b'%PDF-'):
            from pypdf import PdfReader
            pdf = PdfReader(BytesIO(raw))
            if len(pdf.pages) > 100: raise ValueError('TOO_MANY_PAGES')
            text = '\n'.join(page.extract_text() or '' for page in pdf.pages)
        elif name.endswith('.docx') and raw.startswith(b'PK'):
            with ZipFile(BytesIO(raw)) as archive:
                if sum(f.file_size for f in archive.infolist()) > 25 * 1024 * 1024: raise ValueError('ARCHIVE_TOO_LARGE')
            from docx import Document
            doc = Document(BytesIO(raw))
            # Resumes commonly put contact and employment details in tables.
            from docx.table import Table
            from docx.text.paragraph import Paragraph
            def blocks(parent):
                for block in parent.iter_inner_content():
                    if isinstance(block, Paragraph):
                        yield block.text
                    elif isinstance(block, Table):
                        for row in block.rows:
                            for cell in row.cells:
                                yield from blocks(cell)
            text = '\n'.join(blocks(doc))
        elif name.endswith('.txt'):
            text = raw.decode('utf-8')
            if '\0' in text: raise ValueError('INVALID_TEXT')
        else: raise HTTPException(415, 'UNSUPPORTED_DOCUMENT')
    except HTTPException: raise
    except (Exception, BadZipFile): raise HTTPException(422, 'DOCUMENT_EXTRACTION_FAILED') from None
    if not text.strip(): raise HTTPException(422, 'NO_EXTRACTABLE_TEXT')
    if len(text) > 100000: raise HTTPException(413, 'EXTRACTED_TEXT_TOO_LARGE')
    return {'text': text, 'characters': len(text)}

@app.post('/api/v1/resumes/parse-file', response_model=ResumeResult, tags=['Extraction'], dependencies=[Depends(authorize)])
async def resume_file(file: UploadFile = File(...)):
    extracted = await document(file)
    return parse('resume', TextInput(text=extracted['text']))

@app.post('/api/v1/jobs', status_code=202, tags=['Jobs'], dependencies=[Depends(authorize)])
def submit(data: Job):
    queue_ready()
    try: task = process.delay(data.type, data.input.model_dump())
    except Exception: raise HTTPException(503, 'QUEUE_UNAVAILABLE') from None
    return {'taskId': task.id, 'status': 'PENDING'}

@app.get('/api/v1/jobs/{task_id}', tags=['Jobs'], dependencies=[Depends(authorize)])
def job(task_id: UUID):
    queue_ready()
    try:
        result = celery.AsyncResult(str(task_id))
        state = result.state
        return {'status': {'SUCCESS': 'COMPLETED', 'FAILURE': 'FAILED', 'STARTED': 'RUNNING', 'REVOKED': 'FAILED'}.get(state, 'PENDING'), 'result': result.result if state == 'SUCCESS' else None}
    except Exception: raise HTTPException(503, 'RESULT_BACKEND_UNAVAILABLE') from None

@app.post('/api/v1/email/sync', status_code=202, tags=['Email'], dependencies=[Depends(authorize)])
def sync():
    if not mail_configured(): raise HTTPException(503, 'MAIL_NOT_CONFIGURED')
    queue_ready()
    try: task = email_sync.delay()
    except Exception: raise HTTPException(503, 'QUEUE_UNAVAILABLE') from None
    return {'taskId': task.id, 'status': 'PENDING'}

@app.post('/api/v1/jd/parse-file', tags=['Extraction'], dependencies=[Depends(authorize)])
async def jd_file(file: UploadFile = File(...)):
    extracted = await document(file)
    return parse('jd', TextInput(text=extracted['text']))


@app.post('/api/v1/jd/parse-email', tags=['Extraction'], dependencies=[Depends(authorize)])
def jd_email(data: TextInput):
    from .modules.jd_parser.service import parse_email
    try: return parse_email(data.text)
    except Exception: raise HTTPException(502, 'EMAIL_EXTRACTION_FAILED') from None
