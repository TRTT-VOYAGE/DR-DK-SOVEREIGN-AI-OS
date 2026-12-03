/**
 * Versioned, rights-aware creator template catalog.
 *
 * Templates describe edit decisions, never bundle third-party media. Every
 * referenced asset must be supplied by the creator or pass a separate rights
 * review before commercial publication.
 */
export const TEMPLATE_CATALOG_VERSION = 1;
export const TEMPLATE_LIMITS = Object.freeze({
  maxTemplates: 100,
  maxScenes: 24,
  maxDurationSeconds: 180,
  maxTextCharacters: 500,
});

const RATIOS = new Set(['9:16', '16:9', '1:1']);
const LANGUAGES = new Set(['bn', 'en', 'mixed']);
const RIGHTS_STATES = new Set(['review-required', 'approved', 'blocked']);
const finite = (value, label, min, max) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new RangeError(label + ' must be between ' + min + ' and ' + max + '.');
  }
  return number;
};
const text = (value, label, max = TEMPLATE_LIMITS.maxTextCharacters) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new TypeError(label + ' must be non-empty text (max ' + max + ' characters).');
  }
  return value.trim();
};

export function validateTemplate(template) {
  if (!template || typeof template !== 'object' || Array.isArray(template)) {
    throw new TypeError('A template object is required.');
  }
  text(template.id, 'Template id', 80);
  text(template.title, 'Template title', 120);
  text(template.description, 'Template description', 500);
  if (template.version !== 1) throw new RangeError('Unsupported template version.');
  if (!RATIOS.has(template.aspectRatio)) throw new RangeError('Unsupported template aspect ratio.');
  if (!LANGUAGES.has(template.language)) throw new RangeError('Unsupported template language.');
  finite(template.durationSeconds, 'Template duration', 1, TEMPLATE_LIMITS.maxDurationSeconds);
  if (!Array.isArray(template.scenes) || template.scenes.length < 1 ||
      template.scenes.length > TEMPLATE_LIMITS.maxScenes) {
    throw new RangeError('Template must contain between 1 and ' + TEMPLATE_LIMITS.maxScenes + ' scenes.');
  }
  let previousEnd = 0;
  const sceneIds = new Set();
  for (const [index, scene] of template.scenes.entries()) {
    text(scene.id, 'Scene ' + (index + 1) + ' id', 80);
    if (sceneIds.has(scene.id)) throw new RangeError('Template scene ids must be unique.');
    sceneIds.add(scene.id);
    const start = finite(scene.startSeconds, 'Scene start', 0, template.durationSeconds);
    const end = finite(scene.endSeconds, 'Scene end', 0, template.durationSeconds);
    if (end <= start || start < previousEnd) {
      throw new RangeError('Template scenes must be positive-duration and non-overlapping in order.');
    }
    text(scene.role, 'Scene role', 80);
    text(scene.captionPrompt, 'Scene caption prompt', TEMPLATE_LIMITS.maxTextCharacters);
    previousEnd = end;
  }
  if (!template.rights || typeof template.rights !== 'object') {
    throw new TypeError('Template rights metadata is required.');
  }
  if (!RIGHTS_STATES.has(template.rights.status)) throw new RangeError('Unknown template rights status.');
  text(template.rights.provenance, 'Rights provenance', 160);
  if (!Array.isArray(template.rights.mediaAssetIds) || template.rights.mediaAssetIds.length !== 0) {
    throw new RangeError('Catalog blueprints cannot embed unreviewed media assets.');
  }
  text(template.rights.termsReview, 'Rights terms review note', 240);
  return template;
}

const builtIns = [
  {
    id: 'bn-recipe-vertical-60',
    version: 1,
    title: 'বাংলা রান্না · ৬০ সেকেন্ড',
    description: 'A vertical cooking-story structure with ingredient, process and serving beats.',
    aspectRatio: '9:16',
    language: 'bn',
    durationSeconds: 60,
    scenes: [
      { id: 'hook', startSeconds: 0, endSeconds: 5, role: 'hook', captionPrompt: 'আজকের রান্নাটি কী এবং কেন দেখবেন?' },
      { id: 'ingredients', startSeconds: 5, endSeconds: 16, role: 'ingredients', captionPrompt: 'প্রয়োজনীয় উপকরণ ও পরিমাণ দেখান।' },
      { id: 'method', startSeconds: 16, endSeconds: 48, role: 'process', captionPrompt: 'প্রতিটি রান্নার ধাপ সংক্ষেপে দেখান।' },
      { id: 'serve', startSeconds: 48, endSeconds: 60, role: 'result', captionPrompt: 'শেষ পরিবেশন ও স্বাদের টিপস দেখান।' },
    ],
    rights: {
      status: 'review-required',
      provenance: 'First-party template structure in this repository; no media included.',
      mediaAssetIds: [],
      termsReview: 'Commercial redistribution terms require owner/legal approval before publication.',
    },
  },
  {
    id: 'bn-travel-story-45',
    version: 1,
    title: 'বাংলা ভ্রমণ গল্প · ৪৫ সেকেন্ড',
    description: 'A short travel narrative with arrival, discovery and closing moments.',
    aspectRatio: '9:16',
    language: 'bn',
    durationSeconds: 45,
    scenes: [
      { id: 'arrival', startSeconds: 0, endSeconds: 7, role: 'arrival', captionPrompt: 'গন্তব্যের নাম ও প্রথম অনুভূতি লিখুন।' },
      { id: 'discover', startSeconds: 7, endSeconds: 32, role: 'discovery', captionPrompt: 'দেখার মতো জায়গা বা অভিজ্ঞতা তুলে ধরুন।' },
      { id: 'memory', startSeconds: 32, endSeconds: 45, role: 'closing', captionPrompt: 'ভ্রমণের স্মরণীয় মুহূর্ত দিয়ে শেষ করুন।' },
    ],
    rights: {
      status: 'review-required',
      provenance: 'First-party template structure in this repository; no media included.',
      mediaAssetIds: [],
      termsReview: 'Commercial redistribution terms require owner/legal approval before publication.',
    },
  },
  {
    id: 'creator-product-landscape-30',
    version: 1,
    title: 'Product Story · 30s',
    description: 'A landscape product explainer structure with problem, detail and call to action.',
    aspectRatio: '16:9',
    language: 'mixed',
    durationSeconds: 30,
    scenes: [
      { id: 'problem', startSeconds: 0, endSeconds: 6, role: 'problem', captionPrompt: 'State the audience problem clearly.' },
      { id: 'benefit', startSeconds: 6, endSeconds: 22, role: 'benefit', captionPrompt: 'Show the product and explain a verifiable benefit.' },
      { id: 'action', startSeconds: 22, endSeconds: 30, role: 'call-to-action', captionPrompt: 'Add a truthful next step for the viewer.' },
    ],
    rights: {
      status: 'review-required',
      provenance: 'First-party template structure in this repository; no media included.',
      mediaAssetIds: [],
      termsReview: 'Commercial redistribution terms require owner/legal approval before publication.',
    },
  },
];

export const TEMPLATE_CATALOG = Object.freeze(builtIns.map(item =>
  Object.freeze({ ...item, scenes: Object.freeze(item.scenes.map(scene => Object.freeze({ ...scene }))),
    rights: Object.freeze({ ...item.rights, mediaAssetIds: Object.freeze([]) }) })
));

export function listTemplates({ aspectRatio, language, includeBlocked = false } = {}) {
  if (aspectRatio != null && !RATIOS.has(aspectRatio)) throw new RangeError('Unsupported template aspect ratio filter.');
  if (language != null && !LANGUAGES.has(language)) throw new RangeError('Unsupported template language filter.');
  return TEMPLATE_CATALOG.filter(template =>
    (!aspectRatio || template.aspectRatio === aspectRatio) &&
    (!language || template.language === language || template.language === 'mixed') &&
    (includeBlocked || template.rights.status !== 'blocked')
  );
}

export function getTemplateById(id) {
  const template = TEMPLATE_CATALOG.find(item => item.id === id);
  if (!template) throw new RangeError('Unknown creator template: ' + id);
  return template;
}

/**
 * Create a reviewable scene plan. This does not claim that media exists,
 * create captions as facts, or grant any asset/license rights.
 */
export function instantiateTemplate(id, { durationSeconds, language } = {}) {
  const template = getTemplateById(id);
  validateTemplate(template);
  if (template.rights.status !== 'approved') {
    throw new Error('Template rights are not approved for publication; owner review is required.');
  }
  const duration = durationSeconds == null
    ? template.durationSeconds
    : finite(durationSeconds, 'Requested duration', 1, TEMPLATE_LIMITS.maxDurationSeconds);
  const targetLanguage = language ?? template.language;
  if (!LANGUAGES.has(targetLanguage)) throw new RangeError('Unsupported requested language.');
  const scale = duration / template.durationSeconds;
  return {
    templateId: template.id,
    templateVersion: template.version,
    aspectRatio: template.aspectRatio,
    language: targetLanguage,
    durationSeconds: duration,
    scenes: template.scenes.map(scene => ({
      id: scene.id,
      role: scene.role,
      startSeconds: Number((scene.startSeconds * scale).toFixed(3)),
      endSeconds: Number((scene.endSeconds * scale).toFixed(3)),
      captionPrompt: scene.captionPrompt,
      mediaAssetId: null,
      reviewRequired: true,
    })),
    provenance: {
      catalogVersion: TEMPLATE_CATALOG_VERSION,
      templateId: template.id,
      rightsStatus: template.rights.status,
      publicationAllowed: false,
    },
  };
}

export function validateAssetRights(asset) {
  if (!asset || typeof asset !== 'object' || Array.isArray(asset)) {
    throw new TypeError('An asset rights record is required.');
  }
  text(asset.id, 'Asset id', 120);
  text(asset.source, 'Asset source', 240);
  text(asset.creator, 'Asset creator or rights holder', 160);
  text(asset.licenseId, 'Asset license identifier', 120);
  if (!RIGHTS_STATES.has(asset.status)) throw new RangeError('Unknown asset rights status.');
  if (asset.status !== 'approved') {
    return { accepted: false, publicationAllowed: false, reason: 'Rights review is required before publication.' };
  }
  return { accepted: true, publicationAllowed: true, reason: null };
}
