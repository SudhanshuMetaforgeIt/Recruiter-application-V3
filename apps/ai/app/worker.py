from celery import Celery
from .core.config import settings
from .schemas import MatchInput
from .processing import extract, match

config = settings()
celery = Celery('metaforge', broker=config.redis_url, backend=config.celery_result_backend)
celery.conf.update(task_serializer='json', result_serializer='json', accept_content=['json'], task_track_started=True, task_time_limit=1200, result_expires=86400, broker_connection_retry_on_startup=True, task_default_queue='metaforge_v3', task_default_exchange='metaforge_v3', task_default_routing_key='metaforge_v3')
if config.mail_poll_enabled:
    celery.conf.beat_schedule = {'mail-inbox': {'task': 'metaforge.email_sync', 'schedule': max(30, config.mail_poll_seconds)}}

@celery.task(name='metaforge.process', autoretry_for=(), ignore_result=False)
def process(kind: str, data: dict):
    try:
        return match(MatchInput.model_validate(data)) if kind == 'match' else extract(kind, data['text'])
    except Exception:
        # Do not put provider responses or document text in Redis error messages.
        raise RuntimeError('PROCESSING_FAILED') from None

@celery.task(name='metaforge.email_sync')
def email_sync():
    from .mail import sync
    try:
        return sync()
    except Exception:
        raise RuntimeError('EMAIL_SYNC_FAILED') from None
