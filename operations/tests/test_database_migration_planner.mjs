import test from "node:test";
import assert from "node:assert/strict";
import { planDatabaseMigration } from "../../engine/agent-bridge/database-migration-planner.mjs";

const valid = {
  dialect: "postgresql",
  currentSchemaVersion: "1.0.0",
  targetSchemaVersion: "1.1.0",
  existingTables: ["users"],
  operations: [
    { id: "OP1", operation: "create_table", table: "projects", columns: [{ name: "id", type: "UUID", nullable: false, primaryKey: true }, { name: "name", type: "VARCHAR(120)", nullable: false }, { name: "owner_id", type: "UUID", nullable: false }] },
    { id: "OP2", operation: "add_column", table: "users", column: "display_name", type: "TEXT", nullable: true },
    { id: "OP3", operation: "create_index", table: "users", indexName: "users_display_name_idx", columns: ["display_name"], unique: false },
    { id: "OP4", operation: "add_foreign_key", table: "projects", constraintName: "projects_owner_fk", column: "owner_id", referencedTable: "users", referencedColumn: "id", onDelete: "RESTRICT" }
  ]
};

test("creates ordered PostgreSQL SQL drafts without executing migrations", () => {
  const result = planDatabaseMigration(valid);
  assert.equal(result.status, "PASS");
  assert.equal(result.plan.operations[0].operation, "create_table");
  assert.equal(result.plan.operations[1].operation, "add_column");
  assert.equal(result.plan.sql.length, 4);
  assert.match(result.plan.sql[0], /CREATE TABLE "projects"/);
  assert.equal(result.databaseContacted, false);
  assert.equal(result.migrationExecuted, false);
  assert.equal(result.backupPerformed, false);
});

test("blocks destructive operations and emits no destructive SQL", () => {
  const result = planDatabaseMigration({ ...valid, operations: [...valid.operations, { id: "OP5", operation: "drop_column", table: "users", column: "legacy", reason: "Column contains obsolete personal data and requires retention review." }] });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.plan.blockers.length, 1);
  assert.equal(result.plan.sql.some(x => /DROP COLUMN/.test(x)), false);
  assert.match(result.markdown, /BLOCKED: destructive change/);
});

test("rejects unsafe identifiers, SQL types and operation IDs", () => {
  assert.equal(planDatabaseMigration({ ...valid, existingTables: ["users;DROP"] }).status, "NOT TESTED");
  const type = structuredClone(valid); type.operations[0].columns[0].type = "UUID); DROP TABLE users; --";
  assert.equal(planDatabaseMigration(type).status, "NOT TESTED");
  const id = structuredClone(valid); id.operations[0].id = "bad-id";
  assert.equal(planDatabaseMigration(id).status, "NOT TESTED");
});

test("rejects unknown tables and foreign-key references", () => {
  const unknown = structuredClone(valid); unknown.operations[1].table = "ghost";
  assert.equal(planDatabaseMigration(unknown).status, "NOT TESTED");
  const fk = structuredClone(valid); fk.operations[3].referencedTable = "ghost";
  assert.equal(planDatabaseMigration(fk).status, "NOT TESTED");
});

test("rejects duplicate operation IDs, duplicate columns and invalid versions", () => {
  const duplicate = structuredClone(valid); duplicate.operations[1].id = "OP1";
  assert.equal(planDatabaseMigration(duplicate).status, "NOT TESTED");
  const columns = structuredClone(valid); columns.operations[0].columns[1].name = "id";
  assert.equal(planDatabaseMigration(columns).status, "NOT TESTED");
  assert.equal(planDatabaseMigration({ ...valid, targetSchemaVersion: "1.0.0" }).status, "NOT TESTED");
});

test("supports index removal and table deletion only as blocked operations", () => {
  const result = planDatabaseMigration({ ...valid, operations: [{ id: "OP9", operation: "drop_table", table: "users", reason: "Table removal requires owner-approved archival and restore plan." }] });
  assert.equal(result.status, "BLOCKED");
  assert.equal(result.plan.sql.length, 0);
});

test("rejects unsupported dialects and malformed nullability", () => {
  assert.equal(planDatabaseMigration({ ...valid, dialect: "mysql" }).status, "NOT TESTED");
  const nullable = structuredClone(valid); nullable.operations[1].nullable = "yes";
  assert.equal(planDatabaseMigration(nullable).status, "NOT TESTED");
});


test("rejects foreign keys whose source column is absent from a newly created table", () => {
  const missingSource = structuredClone(valid);
  missingSource.operations[0].columns = missingSource.operations[0].columns.filter(column => column.name !== "owner_id");
  assert.equal(planDatabaseMigration(missingSource).status, "NOT TESTED");
});

test("rejects foreign keys whose target column is absent from a newly created table", () => {
  const missingTarget = structuredClone(valid);
  missingTarget.operations[3].referencedTable = "projects";
  missingTarget.operations[3].referencedColumn = "missing_id";
  assert.equal(planDatabaseMigration(missingTarget).status, "NOT TESTED");
});

test("rejects indexes that reference absent columns on newly created tables", () => {
  const missingIndexColumn = structuredClone(valid);
  missingIndexColumn.operations.push({
    id: "OP5", operation: "create_index", table: "projects",
    indexName: "projects_missing_idx", columns: ["missing_column"], unique: false
  });
  assert.equal(planDatabaseMigration(missingIndexColumn).status, "NOT TESTED");
});
