import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";

test("reconciliation CLI writes parseable JSON with a real trailing newline", async () => {
  const directory = await mkdtemp(join(tmpdir(), "drdk-reconcile-"));
  try {
    const names = Array.from({length: 9}, (_, index) => "TRTT-VOYAGE/core-" + index);
    const registry = {registry_id:"cli-test",owner:"TRTT-VOYAGE",repositories:names.map(repository=>({repository}))};
    const inventory = {repositories:names.map(full_name=>({full_name,owner:"TRTT-VOYAGE",visibility:"public",default_branch:"main",fork:false,classification:"owner_original"}))};
    const registryPath = join(directory,"registry.json");
    const inventoryPath = join(directory,"inventory.json");
    const outputPath = join(directory,"report.json");
    await writeFile(registryPath,JSON.stringify(registry));
    await writeFile(inventoryPath,JSON.stringify(inventory));
    execFileSync(process.execPath,[resolve("scripts/drdk_desired_state_reconcile.mjs")],{
      cwd:process.cwd(),
      env:{...process.env,DRDK_DESIRED_STATE_PATH:registryPath,DRDK_INVENTORY_INPUT:inventoryPath,DRDK_CORE_RECONCILIATION_OUTPUT:outputPath},
      stdio:"pipe"
    });
    const output = await readFile(outputPath,"utf8");
    assert.equal(output.endsWith("\\n"),false,"output must not end with literal backslash-n characters");
    assert.equal(output.endsWith("\n"),true,"output must end with an actual newline");
    assert.equal(JSON.parse(output).overall,"RECONCILED");
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
});
