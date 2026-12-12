# T-68 — Database Migration Planner

## Purpose
Create a deterministic PostgreSQL schema-migration plan and safe SQL draft from explicit operations without connecting to or mutating a database.

## Supported operations
- create_table
- add_column
- create_index
- add_foreign_key
- drop_table, drop_column, drop_index and alter_column_type (listed as destructive blockers only)

## Validation
Uses strict SQL identifier and type allow-lists, validates table references, unique operation IDs, column definitions, foreign-key targets and schema version transitions. Column references on newly created tables are checked for index and foreign-key operations; duplicate add-column targets are rejected. Safe operations are ordered by dependency phase. Destructive operations produce blockers and no SQL.

## Safety and evidence boundary
- No database connection, schema introspection, data reads, backup, SQL execution, transaction or deployment.
- SQL output is a draft requiring DBA/owner review and validation in a disposable environment.
- Destructive operations are never rendered as executable SQL.
- Rollback notes are reminders, not a verified rollback plan.

## Test
node --test tests/test_database_migration_planner.mjs
