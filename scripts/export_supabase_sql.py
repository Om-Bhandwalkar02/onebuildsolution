"""Regenerate the SQL files that set up a Supabase project.

    python scripts/export_supabase_sql.py

Writes ``supabase/schema.sql`` (every Alembic migration, rendered as SQL and
ending with the ``alembic_version`` stamp so Alembic stays in sync) and
``supabase/seed.sql`` (the starter content from ``app/seed_data.py``). Paste
each into the Supabase SQL editor once. Nothing here connects to a database.
Re-run after adding a migration or changing the starter content.
"""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "supabase"

SCHEMA_HEADER = """\
-- OneBuildSolution database schema (generated — do not edit by hand).
-- Regenerate with: python scripts/export_supabase_sql.py
-- Paste into the Supabase SQL editor and run once, on an empty project.

"""

SEED_HEADER = """\
-- OneBuildSolution starter content (generated — do not edit by hand).
-- Regenerate with: python scripts/export_supabase_sql.py
-- Run AFTER schema.sql. Safe to re-run: does nothing if services already exist.

"""


def export_schema() -> str:
    from alembic.config import Config

    from alembic import command

    # Offline mode only needs the dialect; force Postgres whatever .env says.
    os.environ["DATABASE_URL"] = "postgresql://offline:offline@localhost/offline"
    os.chdir(ROOT)
    config = Config(str(ROOT / "alembic.ini"))
    buffer = io.StringIO()
    config.output_buffer = buffer
    command.upgrade(config, "head", sql=True)
    return SCHEMA_HEADER + buffer.getvalue()


def export_seed() -> str:
    from sqlalchemy import insert
    from sqlalchemy.dialects import postgresql

    from app.seed_data import seed_rows

    statements = []
    for model, values in seed_rows():
        statement = insert(model.__table__).values(**values).inline()  # inline: no RETURNING
        compiled = statement.compile(
            dialect=postgresql.dialect(), compile_kwargs={"literal_binds": True}
        )
        statements.append(f"{compiled};")

    body = "\n".join(statements)
    return (
        SEED_HEADER
        + "DO $seed$\nBEGIN\n"
        + "  IF EXISTS (SELECT 1 FROM services LIMIT 1) THEN\n"
        + "    RAISE NOTICE 'Starter content already present - skipping.';\n"
        + "    RETURN;\n"
        + "  END IF;\n\n"
        + body
        + "\nEND\n$seed$;\n"
    )


def main() -> None:
    sys.path.insert(0, str(ROOT))
    OUT.mkdir(exist_ok=True)
    (OUT / "schema.sql").write_text(export_schema(), encoding="utf-8", newline="\n")
    (OUT / "seed.sql").write_text(export_seed(), encoding="utf-8", newline="\n")
    print(f"Wrote {OUT / 'schema.sql'} and {OUT / 'seed.sql'}")


if __name__ == "__main__":
    main()
