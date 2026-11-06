-- OneBuildSolution database schema (generated — do not edit by hand).
-- Regenerate with: python scripts/export_supabase_sql.py
-- Paste into the Supabase SQL editor and run once, on an empty project.

BEGIN;

CREATE TABLE alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001_initial

CREATE TABLE services (
    id SERIAL NOT NULL, 
    name VARCHAR(120) NOT NULL, 
    slug VARCHAR(140) NOT NULL, 
    tagline VARCHAR(200), 
    description TEXT DEFAULT '' NOT NULL, 
    image_url VARCHAR(500), 
    icon VARCHAR(40), 
    "order" INTEGER DEFAULT '0' NOT NULL, 
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_services_slug ON services (slug);

CREATE INDEX ix_services_order ON services ("order");

CREATE TYPE projectcategory AS ENUM ('construction', 'interior-design', 'renovation');

CREATE TABLE projects (
    id SERIAL NOT NULL, 
    title VARCHAR(160) NOT NULL, 
    slug VARCHAR(180) NOT NULL, 
    category projectcategory NOT NULL, 
    location VARCHAR(160), 
    year VARCHAR(12), 
    summary VARCHAR(280), 
    description TEXT DEFAULT '' NOT NULL, 
    before_image_url VARCHAR(500), 
    after_image_url VARCHAR(500), 
    gallery_urls TEXT, 
    testimonial TEXT, 
    testimonial_author VARCHAR(160), 
    is_featured BOOLEAN DEFAULT false NOT NULL, 
    "order" INTEGER DEFAULT '0' NOT NULL, 
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_projects_slug ON projects (slug);

CREATE INDEX ix_projects_category ON projects (category);

CREATE INDEX ix_projects_is_featured ON projects (is_featured);

CREATE INDEX ix_projects_order ON projects ("order");

CREATE TABLE team_members (
    id SERIAL NOT NULL, 
    name VARCHAR(160) NOT NULL, 
    role VARCHAR(160), 
    bio TEXT, 
    photo_url VARCHAR(500), 
    "order" INTEGER DEFAULT '0' NOT NULL, 
    PRIMARY KEY (id)
);

CREATE INDEX ix_team_members_order ON team_members ("order");

CREATE TABLE contact_submissions (
    id SERIAL NOT NULL, 
    name VARCHAR(160) NOT NULL, 
    email VARCHAR(200) NOT NULL, 
    phone VARCHAR(60), 
    project_type VARCHAR(60) NOT NULL, 
    message TEXT NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
    PRIMARY KEY (id)
);

CREATE INDEX ix_contact_submissions_created_at ON contact_submissions (created_at);

INSERT INTO alembic_version (version_num) VALUES ('0001_initial') RETURNING alembic_version.version_num;

-- Running upgrade 0001_initial -> 0002_posts

CREATE TABLE posts (
    id SERIAL NOT NULL, 
    title VARCHAR(200) NOT NULL, 
    slug VARCHAR(220) NOT NULL, 
    excerpt VARCHAR(300), 
    body TEXT DEFAULT '' NOT NULL, 
    cover_image_url VARCHAR(500), 
    author VARCHAR(160), 
    is_published BOOLEAN DEFAULT true NOT NULL, 
    published_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
    PRIMARY KEY (id)
);

CREATE UNIQUE INDEX ix_posts_slug ON posts (slug);

CREATE INDEX ix_posts_is_published ON posts (is_published);

CREATE INDEX ix_posts_published_at ON posts (published_at);

UPDATE alembic_version SET version_num='0002_posts' WHERE alembic_version.version_num = '0001_initial';

-- Running upgrade 0002_posts -> 0003_quote_requests

CREATE TABLE quote_requests (
    id SERIAL NOT NULL, 
    category projectcategory NOT NULL, 
    size_label VARCHAR(80) NOT NULL, 
    scope_labels TEXT DEFAULT '' NOT NULL, 
    package_label VARCHAR(40) NOT NULL, 
    timeline_label VARCHAR(60), 
    estimate_low INTEGER DEFAULT '0' NOT NULL, 
    estimate_high INTEGER DEFAULT '0' NOT NULL, 
    name VARCHAR(160) NOT NULL, 
    email VARCHAR(200) NOT NULL, 
    phone VARCHAR(60), 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
    PRIMARY KEY (id)
);

CREATE INDEX ix_quote_requests_category ON quote_requests (category);

CREATE INDEX ix_quote_requests_created_at ON quote_requests (created_at);

UPDATE alembic_version SET version_num='0003_quote_requests' WHERE alembic_version.version_num = '0002_posts';

-- Running upgrade 0003_quote_requests -> 0004_require_phone

UPDATE contact_submissions SET phone = '' WHERE phone IS NULL;

UPDATE quote_requests SET phone = '' WHERE phone IS NULL;

ALTER TABLE contact_submissions ALTER COLUMN phone SET NOT NULL;

ALTER TABLE quote_requests ALTER COLUMN phone SET NOT NULL;

UPDATE alembic_version SET version_num='0004_require_phone' WHERE alembic_version.version_num = '0003_quote_requests';

-- Running upgrade 0004_require_phone -> 0005_enable_rls

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE services FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE projects FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE team_members FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE posts FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE contact_submissions ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE contact_submissions FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE quote_requests ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE quote_requests FROM anon, authenticated;
                END IF;
            END $$;

ALTER TABLE alembic_version ENABLE ROW LEVEL SECURITY;

DO $$
            BEGIN
                IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
                    REVOKE ALL ON TABLE alembic_version FROM anon, authenticated;
                END IF;
            END $$;

UPDATE alembic_version SET version_num='0005_enable_rls' WHERE alembic_version.version_num = '0004_require_phone';

COMMIT;

