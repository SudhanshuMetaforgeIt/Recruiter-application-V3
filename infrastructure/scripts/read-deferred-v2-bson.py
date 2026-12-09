"""Read the approved deferred records as original BSON bytes."""
import base64
import collections
import gzip
import hashlib
import json
import pathlib
import tarfile

import bson
from bson.raw_bson import RawBSONDocument

ROOT = pathlib.Path(__file__).resolve().parents[2]
STAGING = pathlib.Path.home() / '.codex/backups/mra-v3/v2-import-source'
EXPECTED = {
    'requirements': 810,
    'requirement_assignments': 340,
    'submissions': 1180,
    'submission_histories': 371,
    'interviews': 51,
    'interview_feedbacks': 9,
    'client_submit_approvals': 51,
}

manifest = json.loads((STAGING / 'manifest.json').read_text(encoding='utf8'))
review = json.loads((STAGING / 'review-records.json').read_text(encoding='utf8'))
assert review['sourceSha256'] == manifest['archiveSha256']
selected = {}
for row in review['records']:
    if row['collection'] in EXPECTED and row['outcome'] == 'REVIEW':
        key = (row['collection'], row['sourceId'])
        assert key not in selected
        selected[key] = row
assert collections.Counter(collection for collection, _ in selected) == EXPECTED

archive_path = ROOT / 'mongo data backup MRA_V2/backups/full_backup_20261123_145602.tar.gz'
with archive_path.open('rb') as source:
    assert hashlib.file_digest(source, 'sha256').hexdigest() == manifest['archiveSha256']
    source.seek(0)
    with tarfile.open(fileobj=source, mode='r|gz') as archive:
        for member in archive:
            if not member.isfile() or '/mongodb/metaforge_recruiter_v2/' not in member.name:
                continue
            if not member.name.endswith('.bson.gz'):
                continue
            collection = pathlib.PurePosixPath(member.name).name.removesuffix('.bson.gz')
            if collection not in EXPECTED:
                continue
            with gzip.GzipFile(fileobj=archive.extractfile(member)) as stream:
                options = bson.CodecOptions(document_class=RawBSONDocument)
                for document in bson.decode_file_iter(stream, codec_options=options):
                    source_id = str(document['_id'])
                    row = selected.pop((collection, source_id), None)
                    if row is not None:
                        print(json.dumps({
                            'sourceCollection': collection,
                            'sourceObjectId': source_id,
                            'sourceArchiveHash': manifest['archiveSha256'],
                            'reviewReason': row['reason'],
                            'reviewField': row.get('field'),
                            'sourceDocument': base64.b64encode(document.raw).decode('ascii'),
                        }))
assert not selected, 'Deferred records missing from archive'
