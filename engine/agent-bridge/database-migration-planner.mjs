const DIALECTS = new Set(["postgresql"]);
const OPERATIONS = new Set(["create_table", "add_column", "create_index", "add_foreign_key", "drop_table", "drop_column", "drop_index", "alter_column_type"]);
const DESTRUCTIVE = new Set(["drop_table", "drop_column", "drop_index", "alter_column_type"]);
const IDENT = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;
const SAFE_TYPES = /^(TEXT|INTEGER|BIGINT|BOOLEAN|DATE|TIMESTAMP|UUID|JSONB|VARCHAR\([1-9][0-9]{0,3}\)|DECIMAL\([1-9][0-9]?,[0-9]{1,2}\))$/;

function failed(message) {
  return { status: "NOT TESTED", plan: null, sql: [], rollbackNotes: [], reasons: [message], databaseContacted: false, migrationExecuted: false };
}
function text(value, field, min = 1, max = 200) {
  if (typeof value !== "string") return { error: field + " must be a string" };
  const clean = value.trim();
  if (clean.length < min || clean.length > max) return { error: field + " must contain " + min + " to " + max + " characters" };
  return { value: clean };
}
function identifier(value, field) {
  return typeof value === "string" && IDENT.test(value) ? { value } : { error: field + " is not a safe SQL identifier" };
}
function columnType(value, field) {
  if (typeof value !== "string" || !SAFE_TYPES.test(value.toUpperCase())) return { error: field + " is not in the supported SQL type allow-list" };
  return { value: value.toUpperCase() };
}
function quote(value) { return '"' + value + '"'; }
function validateColumn(column, field) {
  if (!column || typeof column !== "object" || Array.isArray(column)) return { error: field + " must be an object" };
  const name = identifier(column.name, field + ".name"); if (name.error) return name;
  const type = columnType(column.type, field + ".type"); if (type.error) return type;
  if (typeof column.nullable !== "boolean") return { error: field + ".nullable must be a boolean" };
  if (column.primaryKey != null && typeof column.primaryKey !== "boolean") return { error: field + ".primaryKey must be a boolean" };
  return { value: { name: name.value, type: type.value, nullable: column.nullable, primaryKey: column.primaryKey === true } };
}
function validateOperation(item, field) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return { error: field + " must be an object" };
  const id = identifier(item.id, field + ".id"); if (id.error) return id;
  if (!OPERATIONS.has(item.operation)) return { error: field + ".operation is unsupported" };
  const table = identifier(item.table, field + ".table"); if (table.error) return table;
  const result = { id: id.value, operation: item.operation, table: table.value, destructive: DESTRUCTIVE.has(item.operation), reason: null };
  if (DESTRUCTIVE.has(item.operation)) {
    const reason = text(item.reason, field + ".reason", 10, 400); if (reason.error) return reason;
    result.reason = reason.value;
  }
  if (item.operation === "create_table") {
    if (!Array.isArray(item.columns) || item.columns.length < 1 || item.columns.length > 50) return { error: field + ".columns must contain 1 to 50 entries" };
    const columns = [];
    const names = new Set();
    for (const [i, col] of item.columns.entries()) {
      const parsed = validateColumn(col, field + ".columns[" + i + "]"); if (parsed.error) return parsed;
      if (names.has(parsed.value.name)) return { error: field + " contains duplicate column names" };
      names.add(parsed.value.name); columns.push(parsed.value);
    }
    if (columns.filter(x => x.primaryKey).length > 1) return { error: field + " cannot declare multiple primary-key columns" };
    result.columns = columns;
  }
  if (["add_column", "drop_column", "alter_column_type"].includes(item.operation)) {
    const column = identifier(item.column, field + ".column"); if (column.error) return column;
    result.column = column.value;
  }
  if (["add_column", "alter_column_type"].includes(item.operation)) {
    const type = columnType(item.type, field + ".type"); if (type.error) return type;
    result.type = type.value;
  }
  if (item.operation === "add_column") {
    if (typeof item.nullable !== "boolean") return { error: field + ".nullable must be a boolean" };
    result.nullable = item.nullable;
  }
  if (item.operation === "create_index" || item.operation === "drop_index") {
    const indexName = identifier(item.indexName, field + ".indexName"); if (indexName.error) return indexName;
    result.indexName = indexName.value;
    if (item.operation === "create_index") {
      if (!Array.isArray(item.columns) || item.columns.length < 1 || item.columns.length > 20) return { error: field + ".columns must contain 1 to 20 names" };
      const columns = [];
      for (const [i, col] of item.columns.entries()) {
        const parsed = identifier(col, field + ".columns[" + i + "]"); if (parsed.error) return parsed;
        if (columns.includes(parsed.value)) return { error: field + ".columns contains duplicates" };
        columns.push(parsed.value);
      }
      if (typeof item.unique !== "boolean") return { error: field + ".unique must be a boolean" };
      result.columns = columns; result.unique = item.unique;
    }
  }
  if (item.operation === "add_foreign_key") {
    const constraintName = identifier(item.constraintName, field + ".constraintName"); if (constraintName.error) return constraintName;
    const column = identifier(item.column, field + ".column"); if (column.error) return column;
    const referencedTable = identifier(item.referencedTable, field + ".referencedTable"); if (referencedTable.error) return referencedTable;
    const referencedColumn = identifier(item.referencedColumn, field + ".referencedColumn"); if (referencedColumn.error) return referencedColumn;
    if (!["RESTRICT", "CASCADE", "SET NULL", "NO ACTION"].includes(item.onDelete)) return { error: field + ".onDelete is unsupported" };
    result.constraintName = constraintName.value; result.column = column.value; result.referencedTable = referencedTable.value; result.referencedColumn = referencedColumn.value; result.onDelete = item.onDelete;
  }
  return { value: result };
}
function sqlFor(operation) {
  const table = quote(operation.table);
  if (operation.operation === "create_table") {
    const columns = operation.columns.map(c => "  " + quote(c.name) + " " + c.type + (c.nullable ? "" : " NOT NULL") + (c.primaryKey ? " PRIMARY KEY" : "")).join(",\n");
    return "CREATE TABLE " + table + " (\n" + columns + "\n);";
  }
  if (operation.operation === "add_column") return "ALTER TABLE " + table + " ADD COLUMN " + quote(operation.column) + " " + operation.type + (operation.nullable ? "" : " NOT NULL") + ";";
  if (operation.operation === "create_index") return "CREATE " + (operation.unique ? "UNIQUE " : "") + "INDEX " + quote(operation.indexName) + " ON " + table + " (" + operation.columns.map(quote).join(", ") + ");";
  if (operation.operation === "add_foreign_key") return "ALTER TABLE " + table + " ADD CONSTRAINT " + quote(operation.constraintName) + " FOREIGN KEY (" + quote(operation.column) + ") REFERENCES " + quote(operation.referencedTable) + " (" + quote(operation.referencedColumn) + ") ON DELETE " + operation.onDelete + ";";
  return null;
}
function phase(operation) {
  return ({ create_table: 1, add_column: 2, create_index: 3, add_foreign_key: 4, drop_index: 5, drop_column: 6, alter_column_type: 7, drop_table: 8 })[operation.operation];
}
function renderMarkdown(plan) {
  const lines = ["# Database Migration Plan", "", "**Status:** " + plan.status, "**Dialect:** " + plan.dialect, "**Version transition:** " + plan.currentSchemaVersion + " → " + plan.targetSchemaVersion, "", "## Ordered operations", ""];
  for (const op of plan.operations) lines.push("- **" + op.id + " · " + op.operation + " · " + op.table + "** — " + (op.destructive ? "BLOCKED: destructive change requires manual data-loss and rollback review. " + op.reason : "Safe SQL draft generated; human review required."));
  lines.push("", "## SQL draft", "");
  if (!plan.sql.length) lines.push("- No non-destructive SQL statements generated.");
  for (const statement of plan.sql) lines.push("```sql", statement, "```");
  lines.push("", "## Blockers", "");
  if (!plan.blockers.length) lines.push("- No destructive operations were supplied.");
  for (const blocker of plan.blockers) lines.push("- " + blocker);
  lines.push("", "## Rollback notes", ...plan.rollbackNotes.map(x => "- " + x), "", "## Safety boundary", "", "- Planning only: no database connection, schema introspection, SQL execution, transaction, backup, or deployment was performed.", "- Destructive operations are listed as blocked and have no SQL emitted.", "- Validate the target schema, data volume, lock behavior, migration window, backup/restore and rollback procedure in a disposable environment before any execution.", "");
  return lines.join("\n");
}

/** Plan database schema changes without connecting to or mutating a database. */
export function planDatabaseMigration(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return failed("input must be an object");
  if (!DIALECTS.has(input.dialect)) return failed("dialect must be postgresql");
  const current = text(input.currentSchemaVersion, "currentSchemaVersion", 1, 40); if (current.error) return failed(current.error);
  const target = text(input.targetSchemaVersion, "targetSchemaVersion", 1, 40); if (target.error) return failed(target.error);
  if (current.value === target.value) return failed("targetSchemaVersion must differ from currentSchemaVersion");
  if (!Array.isArray(input.existingTables) || input.existingTables.length > 200) return failed("existingTables must be an array of at most 200 names");
  const existing = new Set();
  for (const [i, table] of input.existingTables.entries()) {
    const parsed = identifier(table, "existingTables[" + i + "]"); if (parsed.error) return failed(parsed.error);
    if (existing.has(parsed.value)) return failed("existingTables contains duplicate names");
    existing.add(parsed.value);
  }
  if (!Array.isArray(input.operations) || input.operations.length < 1 || input.operations.length > 100) return failed("operations must contain 1 to 100 entries");
  const operations = [];
  const ids = new Set();
  const createdTables = new Set();
  for (const [i, item] of input.operations.entries()) {
    const parsed = validateOperation(item, "operations[" + i + "]");
    if (parsed.error) return failed(parsed.error);
    if (ids.has(parsed.value.id)) return failed("operation IDs must be unique");
    ids.add(parsed.value.id);
    if (parsed.value.operation === "create_table") {
      if (existing.has(parsed.value.table) || createdTables.has(parsed.value.table)) return failed("create_table targets an existing or duplicate table");
      createdTables.add(parsed.value.table);
    }
    operations.push(parsed.value);
  }
  const createdColumns = new Map(operations.filter(op => op.operation === "create_table").map(op => [op.table, new Set(op.columns.map(column => column.name))]));
  const addedColumns = new Map();
  for (const op of operations) {
    if (op.operation === "add_column") {
      if (!addedColumns.has(op.table)) addedColumns.set(op.table, new Set());
      if (addedColumns.get(op.table).has(op.column)) return failed("duplicate add_column target " + op.table + "." + op.column);
      addedColumns.get(op.table).add(op.column);
    }
  }
  const knownOnNewTable = (table, column) => !createdColumns.has(table) || createdColumns.get(table).has(column) || Boolean(addedColumns.get(table)?.has(column));
  for (const op of operations) {
    if (["add_column", "create_index", "add_foreign_key", "drop_column", "alter_column_type"].includes(op.operation) && !existing.has(op.table) && !createdTables.has(op.table)) return failed("operation " + op.id + " references a table not declared as existing or created");
    if (op.operation === "add_foreign_key" && !existing.has(op.referencedTable) && !createdTables.has(op.referencedTable)) return failed("foreign key " + op.id + " references an unknown target table");
    if (op.operation === "drop_table" && !existing.has(op.table)) return failed("drop_table " + op.id + " references a table not declared as existing");
    if (op.operation === "create_index" && op.columns.some(column => !knownOnNewTable(op.table, column))) return failed("index " + op.id + " references a column absent from the declared new table");
    if (op.operation === "add_foreign_key" && !knownOnNewTable(op.table, op.column)) return failed("foreign key " + op.id + " references a source column absent from the declared new table");
    if (op.operation === "add_foreign_key" && !knownOnNewTable(op.referencedTable, op.referencedColumn)) return failed("foreign key " + op.id + " references a target column absent from the declared new table");
  }
  const ordered = [...operations].sort((a, b) => phase(a) - phase(b) || a.id.localeCompare(b.id));
  const blockers = ordered.filter(x => x.destructive).map(x => x.id + " (" + x.operation + " on " + x.table + "): " + x.reason);
  const sql = ordered.filter(x => !x.destructive).map(sqlFor);
  const rollbackNotes = ordered.filter(x => !x.destructive).map(x => "Review rollback for " + x.id + "; generated SQL is a draft and reverse operations may destroy data.");
  const plan = {
    dialect: input.dialect,
    currentSchemaVersion: current.value,
    targetSchemaVersion: target.value,
    operations: ordered,
    sql,
    blockers,
    rollbackNotes,
    databaseContacted: false,
    migrationExecuted: false,
    backupPerformed: false,
    deploymentAuthorized: false,
    executionStatus: "NOT_EXECUTED"
  };
  plan.status = blockers.length ? "BLOCKED" : "PASS";
  return { status: plan.status, plan, markdown: renderMarkdown(plan), databaseContacted: false, migrationExecuted: false, backupPerformed: false, deploymentAuthorized: false };
}
