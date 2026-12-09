"""Offline helper probes against pinned V2 source; no mailbox, AI or database calls."""
import importlib.util
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CACHE = pathlib.Path.home() / '.codex/reviews/mra-v2-email-53d04ff'
SOURCE = CACHE / 'mail_extraction_fastapi/Mail extraction/devloper/devloper/src/email_extraction'


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module


detector = load('v2_audit_client_detector', SOURCE / 'client_detector.py')
access = load('v2_audit_email_filter', SOURCE / 'email_filter.py')
cases = [
    ('domain_default', 'recruiter@itcinfotech.com', 'Java developer requirement', 'Skills: Java. Experience: 5 years.'),
    ('canonical_alias_split', 'recruiter@itcinfotech.com', 'ITC Infotech Java developer requirement', 'Skills: Java.'),
    ('incidental_customer_mention', 'recruiter@itcinfotech.com', 'Java developer requirement', 'Prior experience with Deloitte projects is desirable. Skills: Java.'),
    ('spec_order_not_mention_order', 'recruiter@iexcel.co.in', 'Java requirement', 'Accenture and KPMG project experience is desirable.'),
    ('janani_no_marker', 'janani.m@idexcel.com', 'Java developer requirement', 'Experience: 5 years. Location: Chennai. Skills: Java.'),
    ('idexcel_explicit_ltts_without_dp_marker', 'janani.m@idexcel.com', 'LTTS Java requirement', 'Client: LTTS. Experience: 5 years.'),
    ('idexcel_d_marker', 'recruiter@idexcel.com', 'D-Client Java requirement', 'Experience: 5 years.'),
    ('idexcel_p_marker', 'recruiter@idexcel.com', 'P-Client Java requirement', 'Experience: 5 years.'),
    ('eximietas_actual_contact_domain', 'vineeth.v@eximietas.design', 'Java developer requirement', 'Skills: Java. Experience: 5 years.'),
    ('eximietas_configured_domain', 'recruiter@eximietas.com', 'Java developer requirement', 'Skills: Java. Experience: 5 years.'),
    ('levitate_actual_contact_domain', 'rajmohan@levitateconsulting.tech', 'Java developer requirement', 'Skills: Java. Experience: 5 years.'),
    ('known_noise_sender', 'noreply@maestrolabs.com', 'Java job update', 'Skills: Java. Experience: 5 years.'),
    ('trusted_subdomain_with_customer_mention', 'recruiter@mail.ltts.com', 'Java developer requirement', 'Previous experience with Deloitte projects is desirable.'),
]
results = []
for name, sender, subject, body in cases:
    match = detector.detect_client(subject, body, sender)
    decision = access.validate_email_access(sender)
    results.append({'case': name, 'sender': sender, 'subject': subject, 'body': body,
                    'senderAllowed': decision['decision'] == 'ALLOWED',
                    'detectedClient': match.display_name if match else None,
                    'detectedKey': match.key if match else None})

# Assertions document observed pinned-code behavior, not desired business policy.
observed = {r['case']: r for r in results}
assert observed['incidental_customer_mention']['detectedClient'] == 'Deloitte'
assert observed['canonical_alias_split']['detectedClient'] == 'ITC'
assert observed['spec_order_not_mention_order']['detectedClient'] == 'KPMG'
assert observed['idexcel_explicit_ltts_without_dp_marker']['detectedKey'] == 'idexcel_unresolved'
assert not observed['eximietas_actual_contact_domain']['senderAllowed']
assert not observed['known_noise_sender']['senderAllowed']
assert observed['idexcel_d_marker']['detectedClient'] == 'Deloitte'
assert observed['idexcel_p_marker']['detectedClient'] == 'PwC'

report = {'repository': 'SudhanshuMetaforgeIt/Recruiter-Application-V2',
          'commit': '53d04ff46345f6e012616f7e86e19de8109f7fe9',
          'scope': 'Deterministic detector/access helpers only; not full-pipeline accuracy or production replay',
          'networkCalls': 0, 'databaseWrites': 0, 'results': results}
(ROOT / 'docs/database/v2-email-client-detector-probes.json').write_text(json.dumps(report, indent=2) + '\n', encoding='utf8')
for row in results:
    print(f"{row['case']}: allowed={row['senderAllowed']}, client={row['detectedClient']}")
