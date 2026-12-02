from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from urllib.parse import quote
import httpx
from .core.config import settings

class PlainText(HTMLParser):
    def __init__(self):
        super().__init__(); self.parts = []
    def handle_data(self, data): self.parts.append(data)

def configured():
    c = settings()
    return all([c.ms_graph_tenant_id, c.ms_graph_client_id, c.ms_graph_client_secret, c.ms_graph_mailbox, c.ingestion_api_key])

def sync():
    c = settings()
    if not configured(): raise RuntimeError('MAIL_NOT_CONFIGURED')
    since = (datetime.now(timezone.utc) - timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%SZ')
    imported = skipped = duplicates = 0
    with httpx.Client(timeout=60, follow_redirects=False) as client:
        auth = client.post(f'https://login.microsoftonline.com/{quote(c.ms_graph_tenant_id, safe="")}/oauth2/v2.0/token', data={'client_id': c.ms_graph_client_id, 'client_secret': c.ms_graph_client_secret, 'scope': 'https://graph.microsoft.com/.default', 'grant_type': 'client_credentials'})
        auth.raise_for_status(); token = auth.json()['access_token']
        response = client.get(f'https://graph.microsoft.com/v1.0/users/{quote(c.ms_graph_mailbox, safe="")}/mailFolders/inbox/messages', headers={'Authorization': f'Bearer {token}', 'Prefer': 'outlook.body-content-type="text"'}, params={'$top': 100, '$filter': f'receivedDateTime ge {since}', '$orderby': 'receivedDateTime desc', '$select': 'id,subject,from,body,receivedDateTime'})
        response.raise_for_status()
        # Bounded manual sync: newest 100 inbox messages in the last seven days.
        for message in response.json().get('value', []):
            content = message.get('body', {}).get('content', '')
            if message.get('body', {}).get('contentType', '').lower() == 'html':
                parser = PlainText(); parser.feed(content); content = '\n'.join(parser.parts)
            if not content.strip(): skipped += 1; continue
            title = (message.get('subject') or content.splitlines()[0])[:255]
            payload = {'mailbox': c.ms_graph_mailbox, 'messageId': message['id'], 'sender': message.get('from', {}).get('emailAddress', {}).get('address', ''), 'subject': title, 'receivedAt': message['receivedDateTime'], 'requirements': [{'title': title, 'description': content[:10000]}]}
            result = client.post(c.web_api_url.rstrip('/') + '/api/v1/requirements/ingest-email', headers={'X-Ingestion-Key': c.ingestion_api_key}, json=payload)
            if result.status_code in (413, 422): skipped += 1; continue
            result.raise_for_status()
            if result.json().get('duplicate'): duplicates += 1
            else: imported += 1
    return {'imported': imported, 'duplicates': duplicates, 'skipped': skipped, 'limit': 100, 'lookbackDays': 7}
