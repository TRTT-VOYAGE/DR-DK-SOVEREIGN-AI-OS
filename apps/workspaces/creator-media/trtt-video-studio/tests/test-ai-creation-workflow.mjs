import test from 'node:test';
import assert from 'node:assert/strict';
import { CREATION_WORKFLOW_VERSION, createCreationPlan, formatCreationTimestamp } from '../prototype/ai-creation-workflow.mjs';

test('creation workflow builds a bounded Bengali cooking starter plan offline', () => {
  const plan=createCreationPlan({prompt:'একটি বাংলা রান্নার রেসিপি ভিডিও',language:'bn',platform:'short-vertical',durationSeconds:30});
  assert.equal(plan.version,CREATION_WORKFLOW_VERSION);
  assert.equal(plan.mode,'local-template-scaffold');
  assert.equal(plan.requiresHumanReview,true);
  assert.equal(plan.category,'cooking');
  assert.equal(plan.aspectRatio,'9:16');
  assert.equal(plan.scenes.length,3);
  assert.equal(plan.scenes[0].startMs,0);
  assert.equal(plan.scenes.at(-1).endMs,30000);
  assert.ok(plan.scenes.every(scene=>scene.caption.length>0&&scene.endMs>scene.startMs));
});

test('creation workflow detects supported categories and output layouts', () => {
  assert.equal(createCreationPlan({prompt:'Plan a trip to Coxs Bazar',language:'en',platform:'landscape',durationSeconds:45}).category,'travel');
  assert.equal(createCreationPlan({prompt:'শিক্ষামূলক টিউটোরিয়াল',durationSeconds:15}).category,'education');
  assert.equal(createCreationPlan({prompt:'product review and unboxing',language:'mixed',platform:'square',durationSeconds:60}).category,'product');
  assert.equal(createCreationPlan({prompt:'একটি ভিডিও',durationSeconds:30}).category,'general');
});

test('creation workflow rejects empty, oversized and unsupported inputs', () => {
  assert.throws(()=>createCreationPlan({prompt:'   '}),/brief/i);
  assert.throws(()=>createCreationPlan({prompt:'x'.repeat(2001)}),/2,000/i);
  assert.throws(()=>createCreationPlan({prompt:'hello',language:'fr'}),/language/i);
  assert.throws(()=>createCreationPlan({prompt:'hello',platform:'cinema'}),/platform/i);
  assert.throws(()=>createCreationPlan({prompt:'hello',durationSeconds:90}),/duration/i);
});

test('creation timestamp formatting validates integer milliseconds', () => {
  assert.equal(formatCreationTimestamp(61234),'00:01:01.234');
  assert.equal(formatCreationTimestamp(0),'00:00:00.000');
  assert.throws(()=>formatCreationTimestamp(-1),/safe integer/i);
  assert.throws(()=>formatCreationTimestamp(1.5),/safe integer/i);
});
