import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATE_CATALOG, listTemplates, getTemplateById, validateTemplate,
  instantiateTemplate, validateAssetRights, TEMPLATE_CATALOG_VERSION
} from '../prototype/creator-template-catalog.mjs';

test('catalog contains unique, versioned templates with rights metadata', () => {
  assert.equal(TEMPLATE_CATALOG_VERSION, 1);
  assert.ok(TEMPLATE_CATALOG.length >= 3);
  assert.equal(new Set(TEMPLATE_CATALOG.map(item => item.id)).size, TEMPLATE_CATALOG.length);
  for (const template of TEMPLATE_CATALOG) assert.equal(validateTemplate(template), template);
});

test('catalog filters by aspect ratio and language without exposing blocked entries', () => {
  assert.ok(listTemplates({ aspectRatio: '9:16' }).every(item => item.aspectRatio === '9:16'));
  assert.ok(listTemplates({ language: 'bn' }).every(item => item.language === 'bn' || item.language === 'mixed'));
  assert.throws(() => listTemplates({ aspectRatio: '4:3' }), () => true);
});

test('template validation rejects overlapping scenes, unknown ratios and embedded media', () => {
  const base = structuredClone(TEMPLATE_CATALOG[0]);
  base.scenes[1].startSeconds = 2;
  assert.throws(() => validateTemplate(base), /non-overlapping/);
  const ratio = structuredClone(TEMPLATE_CATALOG[0]);
  ratio.aspectRatio = '4:3';
  assert.throws(() => validateTemplate(ratio), /aspect ratio/);
  const media = structuredClone(TEMPLATE_CATALOG[0]);
  media.rights.mediaAssetIds = ['unreviewed-stock-photo'];
  assert.throws(() => validateTemplate(media), /cannot embed/);
});

test('unapproved templates can create private drafts but remain blocked for publication', () => {
  const plan = instantiateTemplate(TEMPLATE_CATALOG[0].id, { durationSeconds: 30 });
  assert.equal(plan.durationSeconds, 30);
  assert.equal(plan.scenes.length, 4);
  assert.ok(plan.scenes.every(scene => scene.reviewRequired && scene.mediaAssetId === null));
  assert.equal(plan.provenance.publicationAllowed, false);
  assert.equal(plan.provenance.rightsStatus, 'review-required');
});

test('asset publication requires explicit approved rights metadata', () => {
  const pending = validateAssetRights({ id: 'a1', source: 'user upload', creator: 'creator', licenseId: 'unknown', status: 'review-required' });
  assert.equal(pending.accepted, false);
  assert.equal(pending.publicationAllowed, false);
  const approved = validateAssetRights({ id: 'a2', source: 'creator-owned', creator: 'creator', licenseId: 'creator-owned', status: 'approved' });
  assert.equal(approved.accepted, true);
  assert.equal(approved.publicationAllowed, true);
  assert.throws(() => validateAssetRights({ id: 'a3', source: 'x', creator: 'y', licenseId: 'z', status: 'maybe' }), /status/);
});

test('catalog records do not contain media bytes or remote asset URLs', () => {
  for (const template of TEMPLATE_CATALOG) {
    assert.equal(template.rights.mediaAssetIds.length, 0);
    assert.equal('url' in template, false);
    assert.equal('media' in template, false);
  }
});
