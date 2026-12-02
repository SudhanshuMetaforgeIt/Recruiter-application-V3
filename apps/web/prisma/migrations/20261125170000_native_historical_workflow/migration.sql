ALTER TABLE submissions DROP FOREIGN KEY submissions_resume_id_candidate_id_fkey;
ALTER TABLE submissions ADD CONSTRAINT submissions_resume_id_candidate_id_fkey FOREIGN KEY (resume_id, candidate_id) REFERENCES candidate_resume_versions(id, candidate_id) ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE submissions
 MODIFY resume_id BIGINT NULL,
 MODIFY status ENUM('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED','LEGACY_SUBMITTED','LEGACY_REJECTED','LEGACY_OFFERED') NOT NULL DEFAULT 'DRAFT',
 ADD origin VARCHAR(20) NOT NULL DEFAULT 'V3',
 ADD legacy_source_id CHAR(24) NULL,
 ADD legacy_source_hash CHAR(64) NULL,
 ADD legacy_stage VARCHAR(100) NULL,
 ADD legacy_metadata JSON NULL,
 ADD historical_read_only BOOLEAN NOT NULL DEFAULT FALSE,
 ADD UNIQUE INDEX submissions_legacy_source_id_key (legacy_source_id),
 ADD CONSTRAINT ck_submission_resume_provenance CHECK (
   (origin = 'V3' AND resume_id IS NOT NULL AND legacy_source_id IS NULL AND legacy_source_hash IS NULL AND historical_read_only = FALSE)
   OR (origin = 'V2' AND legacy_source_id IS NOT NULL AND legacy_source_hash IS NOT NULL AND historical_read_only = TRUE)
 );
ALTER TABLE submission_status_history
 MODIFY from_status ENUM('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED','LEGACY_SUBMITTED','LEGACY_REJECTED','LEGACY_OFFERED') NULL,
 MODIFY to_status ENUM('DRAFT','SUBMITTED_TO_LEAD','LEAD_REJECTED','APPROVED','SUBMITTED_TO_CLIENT','CLIENT_REJECTED','INTERVIEW_L1','INTERVIEW_L2','INTERVIEW_FINAL','SELECTED','CLOSED_NOT_PLACED','JOINED','LEGACY_SUBMITTED','LEGACY_REJECTED','LEGACY_OFFERED') NOT NULL,
 ADD legacy_source_id CHAR(24) NULL, ADD legacy_metadata JSON NULL,
 ADD UNIQUE INDEX submission_status_history_legacy_source_id_key (legacy_source_id);
ALTER TABLE interview_rounds ADD legacy_source_id CHAR(24) NULL, ADD legacy_metadata JSON NULL,
 ADD UNIQUE INDEX interview_rounds_legacy_source_id_key (legacy_source_id);
ALTER TABLE interview_feedback ADD legacy_source_id CHAR(24) NULL, ADD legacy_metadata JSON NULL,
 ADD UNIQUE INDEX interview_feedback_legacy_source_id_key (legacy_source_id);

ALTER TABLE interview_feedback DROP CHECK ck_fail_notes, ADD CONSTRAINT ck_fail_notes CHECK (outcome <> 'FAIL' OR (notes IS NOT NULL AND CHAR_LENGTH(TRIM(notes)) > 0) OR (legacy_source_id IS NOT NULL AND legacy_metadata IS NOT NULL));
