# Vendor source provenance

## seeder
- **Forked From:** https://github.com/TRTT-VOYAGE/seeder
- **Upstream lineage:** WP ERP / weDevs; plugin header identifies Tareq Hasan.
- **Source ref:** master @ 005458284a3460077b4793ebcd8f11647237d310
- **License evidence:** plugin.php declares GPL2.
- **Safety:** upstream README warns dummy-data generation can delete existing employees, departments and designations. Never run against production data.

## erp-cleaner
- **Forked From:** https://github.com/TRTT-VOYAGE/erp-cleaner
- **Upstream lineage:** WP ERP / weDevs.
- **Source ref:** master @ e461db1cc360485eb88429a6a04c923b13bd9ce0
- **License evidence:** cleaner.php declares GPL2.
- **Safety:** activation deletes WP ERP-created database tables, roles and options. Do not activate on production; inspect and test only in an isolated disposable environment.

These are unmodified source snapshots, not claims of integration, security approval, or production readiness.
