import os
import time
import unittest
from uuid import uuid4

@unittest.skipUnless(os.environ.get('TEST_REDIS_QUEUE') == '1', 'Enable TEST_REDIS_QUEUE=1 for the real Redis/worker round trip')
class QueueTests(unittest.TestCase):
    def test_real_worker(self):
        from celery.contrib.testing.worker import start_worker
        from fastapi.testclient import TestClient
        from redis import Redis
        from app.main import app
        from app.worker import celery
        from app.core.config import settings
        os.environ['AI_SERVICE_API_KEY'] = 'fixture-queue-key'
        os.environ['AI_PROVIDER'] = 'local'
        settings.cache_clear()
        queue = 'metaforge_fixture_' + uuid4().hex
        previous_queue = celery.conf.task_default_queue
        previous_exchange = celery.conf.task_default_exchange
        previous_routing_key = celery.conf.task_default_routing_key
        celery.conf.task_default_queue = queue
        celery.conf.task_default_exchange = queue
        celery.conf.task_default_routing_key = queue
        task_id = None
        try:
            with start_worker(celery, queues=[queue], perform_ping_check=False, pool='solo', concurrency=1, loglevel='CRITICAL'):
                client = TestClient(app)
                headers = {'X-API-Key': 'fixture-queue-key'}
                submitted = client.post('/api/v1/jobs', headers=headers, json={'type': 'jd', 'input': {'text': 'Platform Engineer\nPython Redis 4 years'}})
                self.assertEqual(submitted.status_code, 202)
                task_id = submitted.json()['taskId']
                deadline = time.monotonic() + 20
                while time.monotonic() < deadline:
                    result = client.get('/api/v1/jobs/' + task_id, headers=headers)
                    self.assertEqual(result.status_code, 200)
                    if result.json()['status'] == 'COMPLETED': break
                    time.sleep(.1)
                self.assertEqual(result.json()['status'], 'COMPLETED')
                self.assertIn('Python', result.json()['result']['data']['skills'])
        finally:
            if task_id: celery.AsyncResult(task_id).forget()
            celery.conf.task_default_queue = previous_queue
            celery.conf.task_default_exchange = previous_exchange
            celery.conf.task_default_routing_key = previous_routing_key
            with Redis.from_url(settings().redis_url) as redis:
                # Delete only the two exact keys belonging to this uniquely named queue.
                redis.delete(queue, '_kombu.binding.' + queue)

if __name__ == '__main__': unittest.main()
