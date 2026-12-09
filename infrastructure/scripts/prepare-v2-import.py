"""Read-only source preparation. Requires pymongo's bson; never restores Mongo admin data."""
import datetime
import gzip
import hashlib
import json
import pathlib
import shutil
import tarfile

import bson

ROOT = pathlib.Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'mongo data backup MRA_V2/backups/full_backup_20261123_145602.tar.gz'
DEST = pathlib.Path.home() / '.codex/backups/mra-v3/v2-import-source'
DEST.mkdir(parents=True, exist_ok=True)


def encode(value):
    if isinstance(value, bson.ObjectId):
        return str(value)
    if isinstance(value, datetime.datetime):
        return value.replace(tzinfo=datetime.timezone.utc).isoformat(timespec='milliseconds')
    raise TypeError(type(value).__name__)


manifest = {'source': str(SOURCE), 'collections': {}, 'files': []}
with tarfile.open(SOURCE, 'r|gz') as archive:
    for member in archive:
        if not member.isfile():
            continue
        if '/metaforge_recruiter_v2/' in member.name and member.name.endswith('.bson.gz'):
            name = pathlib.PurePosixPath(member.name).name.removesuffix('.bson.gz')
            with gzip.GzipFile(fileobj=archive.extractfile(member)) as stream:
                documents = list(bson.decode_file_iter(stream))
            data = json.dumps(documents, default=encode, ensure_ascii=True).encode()
            (DEST / (name + '.json')).write_bytes(data)
            manifest['collections'][name] = {'documents': len(documents), 'sha256': hashlib.sha256(data).hexdigest()}
        elif member.name.endswith('/storage/backend_storage.tar'):
            with (DEST / 'backend_storage.tar').open('wb') as output:
                shutil.copyfileobj(archive.extractfile(member), output)

# Extract regular files only into a new, isolated directory. Reject archive links,
# devices, traversal, Windows drive paths, and colliding case-insensitive paths.
storage = DEST / 'storage'
storage.mkdir(exist_ok=True)
seen = set()
with tarfile.open(DEST / 'backend_storage.tar', 'r:') as archive:
    for member in archive:
        if member.isdir():
            continue
        if not member.isfile():
            raise ValueError('Non-regular storage entry')
        name = member.name.replace('\\', '/')
        pure = pathlib.PurePosixPath(name)
        if pure.is_absolute() or '..' in pure.parts or ':' in name:
            raise ValueError('Unsafe storage path')
        normalized = pure.as_posix()
        if normalized.casefold() in seen:
            raise ValueError('Duplicate storage path')
        seen.add(normalized.casefold())
        target = storage.joinpath(*pure.parts)
        if not target.resolve().is_relative_to(storage.resolve()):
            raise ValueError('Storage path escaped staging')
        target.parent.mkdir(parents=True, exist_ok=True)
        digest = hashlib.sha256()
        with archive.extractfile(member) as source, target.open('wb') as output:
            while chunk := source.read(1024 * 1024):
                digest.update(chunk)
                output.write(chunk)
        manifest['files'].append({'path': normalized, 'bytes': member.size, 'sha256': digest.hexdigest()})

manifest['archiveSha256'] = hashlib.file_digest(SOURCE.open('rb'), 'sha256').hexdigest()
(DEST / 'manifest.json').write_text(json.dumps(manifest, indent=2))
print(json.dumps({'stagingDirectory': str(DEST), 'collections': len(manifest['collections']), 'documents': sum(c['documents'] for c in manifest['collections'].values()), 'storageFiles': len(manifest['files'])}))
