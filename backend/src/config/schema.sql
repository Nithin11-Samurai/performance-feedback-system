-- ============================================================================
-- Performance Feedback System — PostgreSQL Schema
-- ============================================================================
-- Run via: npm run migrate  (see src/config/migrate.js)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- USERS
-- ----------------------------------------------------------------------------
-- Single table for all roles (employee/manager/admin). `manager_id` is a
-- self-reference so any user can have a reporting manager. Admins double as
-- HR in this system.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_code   VARCHAR(50) UNIQUE NOT NULL,          -- internal employee ID
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('employee', 'manager', 'admin')),
    job_title       VARCHAR(150),
    department      VARCHAR(150),
    manager_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    date_of_joining DATE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_url      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department);

-- ----------------------------------------------------------------------------
-- REFRESH TOKENS (for JWT refresh flow, supports logout/revocation)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);

-- ----------------------------------------------------------------------------
-- REVIEW CYCLES (managed by Admin/HR)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS review_cycles (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(150) NOT NULL,                 -- e.g. "H1 2026 Review"
    start_date  DATE NOT NULL,
    end_date    DATE NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'closed')),
    created_by  UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_cycle_dates CHECK (end_date >= start_date)
);

-- ----------------------------------------------------------------------------
-- FEEDBACK / REVIEWS (self, manager, peer — unified table with a `type` column)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS feedback (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_cycle_id UUID NOT NULL REFERENCES review_cycles(id) ON DELETE CASCADE,
    subject_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- employee being reviewed
    reviewer_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- who wrote it
    type            VARCHAR(20) NOT NULL CHECK (type IN ('self', 'manager', 'peer')),
    status          VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted')),
    rating          SMALLINT CHECK (rating BETWEEN 1 AND 5),  -- null for self-reviews
    strengths       TEXT,
    improvement_areas TEXT,
    comments        TEXT,
    submitted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- A peer/manager/self can only submit one feedback entry per subject per cycle
    CONSTRAINT uq_feedback_unique UNIQUE (review_cycle_id, subject_id, reviewer_id, type)
);

CREATE INDEX IF NOT EXISTS idx_feedback_subject_id ON feedback(subject_id);
CREATE INDEX IF NOT EXISTS idx_feedback_cycle_id ON feedback(review_cycle_id);
CREATE INDEX IF NOT EXISTS idx_feedback_reviewer_id ON feedback(reviewer_id);

-- ----------------------------------------------------------------------------
-- PEER REVIEW ASSIGNMENTS
-- ----------------------------------------------------------------------------
-- Who has been nominated to give 360 feedback on whom, for a given cycle.
-- Kept separate from `feedback` so admins can assign reviewers before
-- feedback rows exist.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS peer_review_assignments (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_cycle_id UUID NOT NULL REFERENCES review_cycles(id) ON DELETE CASCADE,
    subject_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewer_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_by     UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_peer_assignment UNIQUE (review_cycle_id, subject_id, reviewer_id)
);

-- ----------------------------------------------------------------------------
-- SKILLS (Salesforce & Conga skill tracking, self-updated by employees)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category        VARCHAR(30) NOT NULL CHECK (category IN ('salesforce', 'conga')),
    skill_name      VARCHAR(150) NOT NULL,               -- e.g. "Apex", "Conga Composer"
    proficiency     VARCHAR(20) NOT NULL DEFAULT 'beginner'
                        CHECK (proficiency IN ('beginner', 'intermediate', 'advanced', 'expert')),
    years_experience NUMERIC(4,1) DEFAULT 0,
    notes           TEXT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_user_skill UNIQUE (user_id, category, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_skills_user_id ON skills(user_id);

-- ----------------------------------------------------------------------------
-- CERTIFICATIONS (with uploaded certificate image/PDF)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS certifications (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name                VARCHAR(200) NOT NULL,           -- e.g. "Salesforce Certified Administrator"
    issuing_organization VARCHAR(200),
    issue_date          DATE,
    expiry_date         DATE,
    credential_id       VARCHAR(150),
    file_path           TEXT,                            -- path to uploaded certificate image/PDF
    file_original_name  TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certifications_user_id ON certifications(user_id);

-- ----------------------------------------------------------------------------
-- 1:1 MEETING NOTES ("Internal Notes")
-- ----------------------------------------------------------------------------
-- Visible ONLY to Admin/HR — never to the employee or their manager through
-- the API layer (enforced in the controller, not just the UI).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS one_on_one_notes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    uploaded_by     UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    meeting_date    DATE NOT NULL,
    title           VARCHAR(200),
    note_text       TEXT,                                -- optional typed summary
    file_path       TEXT,                                -- optional uploaded note file (doc/pdf/image)
    file_original_name TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_one_on_one_employee_id ON one_on_one_notes(employee_id);

-- ----------------------------------------------------------------------------
-- NOTIFICATIONS (in-app)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- recipient
    type        VARCHAR(50) NOT NULL,
    title       VARCHAR(200) NOT NULL,
    message     TEXT,
    link        TEXT,                                    -- frontend route to deep-link to
    is_read     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id, is_read);

-- ----------------------------------------------------------------------------
-- AI-GENERATED PERFORMANCE SUMMARIES (Claude)
-- ----------------------------------------------------------------------------
-- Cached per subject + cycle so we don't re-call the AI API on every page
-- load; regenerated on demand.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_summaries (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    review_cycle_id UUID NOT NULL REFERENCES review_cycles(id) ON DELETE CASCADE,
    summary_text    TEXT NOT NULL,
    generated_by    UUID REFERENCES users(id) ON DELETE SET NULL,
    model_used      VARCHAR(100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ai_summary UNIQUE (subject_id, review_cycle_id)
);

-- ----------------------------------------------------------------------------
-- AUDIT LOG (lightweight — who did what, useful for HR compliance)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,      -- e.g. 'CREATE_USER', 'UPLOAD_NOTE'
    entity_type VARCHAR(50),
    entity_id   UUID,
    metadata    JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);

-- ----------------------------------------------------------------------------
-- updated_at auto-touch trigger (reused across tables)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['users', 'review_cycles', 'feedback', 'skills', 'certifications', 'one_on_one_notes']
    LOOP
        EXECUTE format('
            DROP TRIGGER IF EXISTS trg_set_updated_at ON %I;
            CREATE TRIGGER trg_set_updated_at
            BEFORE UPDATE ON %I
            FOR EACH ROW EXECUTE FUNCTION set_updated_at();
        ', t, t);
    END LOOP;
END $$;
