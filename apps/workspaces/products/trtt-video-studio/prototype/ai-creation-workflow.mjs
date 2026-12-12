/**
 * TRTT Video Studio — local AI-creation workflow scaffold.
 * Deterministic and offline by design: no model calls, network access or media upload.
 * This module creates an editable starter plan, not generated facts or finished media.
 */
export const CREATION_WORKFLOW_VERSION = '1.0.0';
export const CREATION_WORKFLOW_LIMITS = Object.freeze({ promptCharacters: 2000, maxScenes: 6, maxDurationSeconds: 60 });

const PRESETS = Object.freeze({
  cooking: {
    bn: ['আজকের রেসিপি', 'উপকরণ প্রস্তুত করি', 'ধাপে ধাপে রান্না', 'শেষে পরিবেশন'],
    en: ["Today's recipe", 'Prepare the ingredients', 'Cook step by step', 'Ready to serve'],
    mixed: ['আজকের রেসিপি · Today’s recipe', 'উপকরণ প্রস্তুত · Prep', 'ধাপে ধাপে রান্না · Cook', 'পরিবেশন · Serve']
  },
  travel: {
    bn: ['চলুন ঘুরে দেখি', 'পথের কিছু দৃশ্য', 'জায়গাটির বিশেষ মুহূর্ত', 'ভ্রমণের স্মৃতি'],
    en: ["Let's explore", 'Scenes along the way', 'A special moment here', 'A travel memory'],
    mixed: ['চলুন ঘুরে দেখি · Explore', 'পথের দৃশ্য · Along the way', 'বিশেষ মুহূর্ত · Highlights', 'ভ্রমণের স্মৃতি · Memories']
  },
  education: {
    bn: ['আজকের বিষয়', 'মূল ধারণাটি বুঝি', 'একটি উদাহরণ দেখি', 'সংক্ষেপে মনে রাখুন'],
    en: ["Today's topic", 'Understand the key idea', 'See an example', 'Key takeaway'],
    mixed: ['আজকের বিষয় · Topic', 'মূল ধারণা · Key idea', 'উদাহরণ · Example', 'মনে রাখুন · Takeaway']
  },
  product: {
    bn: ['পণ্যটির পরিচয়', 'গুরুত্বপূর্ণ বৈশিষ্ট্য', 'কীভাবে ব্যবহার করবেন', 'আপনার মতামত জানান'],
    en: ['Meet the product', 'Key features', 'How to use it', 'Share your thoughts'],
    mixed: ['পণ্যের পরিচয় · Meet it', 'বৈশিষ্ট্য · Features', 'ব্যবহার · How to use', 'মতামত · Your thoughts']
  },
  general: {
    bn: ['শুরু করি', 'মূল মুহূর্ত', 'আরও কিছু বিস্তারিত', 'শেষ কথা'],
    en: ['Start here', 'The main moment', 'A little more detail', 'Wrap-up'],
    mixed: ['শুরু করি · Start', 'মূল মুহূর্ত · Main moment', 'বিস্তারিত · More detail', 'শেষ কথা · Wrap-up']
  }
});

const normalizePrompt = value => {
  if (typeof value !== 'string') throw new TypeError('A text prompt is required.');
  const prompt = value.normalize('NFKC').trim();
  if (!prompt) throw new TypeError('Write a short creation brief first.');
  if (prompt.length > CREATION_WORKFLOW_LIMITS.promptCharacters) throw new RangeError('Creation brief exceeds 2,000 characters.');
  return prompt;
};

function detectCategory(prompt) {
  const text = prompt.toLocaleLowerCase();
  if (/(রান্না|রেসিপি|খাবার|রাঁধ|cooking|recipe|food|cook)/u.test(text)) return 'cooking';
  if (/(ভ্রমণ|ঘুর|ট্রাভেল|travel|trip|tour|destination)/u.test(text)) return 'travel';
  if (/(শেখা|শিক্ষা|পড়াশোনা|টিউটোরিয়াল|lesson|education|teach|tutorial|explain)/u.test(text)) return 'education';
  if (/(পণ্য|প্রোডাক্ট|রিভিউ|বিক্রি|product|review|unboxing|showcase)/u.test(text)) return 'product';
  return 'general';
}

export function createCreationPlan({ prompt, language = 'bn', platform = 'short-vertical', durationSeconds = 30 } = {}) {
  const brief = normalizePrompt(prompt);
  if (!Object.hasOwn(PRESETS.cooking, language)) throw new RangeError('Unsupported creation language.');
  const layouts = {
    'short-vertical': { label: 'Short vertical', aspectRatio: '9:16' },
    landscape: { label: 'Landscape video', aspectRatio: '16:9' },
    square: { label: 'Square social video', aspectRatio: '1:1' }
  };
  if (!Object.hasOwn(layouts, platform)) throw new RangeError('Unsupported output platform.');
  const duration = Number(durationSeconds);
  if (![15, 30, 45, 60].includes(duration)) throw new RangeError('Duration must be 15, 30, 45 or 60 seconds.');
  const category = detectCategory(brief);
  const preset = PRESETS[category][language];
  const sceneCount = Math.min(CREATION_WORKFLOW_LIMITS.maxScenes, Math.max(3, Math.ceil(duration / 10)));
  const scenes = Array.from({ length: sceneCount }, (_, index) => {
    const startMs = Math.floor(index * duration * 1000 / sceneCount);
    const endMs = Math.floor((index + 1) * duration * 1000 / sceneCount);
    return Object.freeze({
      id: 'scene-' + (index + 1),
      index: index + 1,
      role: index === 0 ? 'hook' : index === sceneCount - 1 ? 'closing' : 'body',
      title: preset[Math.min(index, preset.length - 1)],
      caption: preset[Math.min(index, preset.length - 1)],
      startMs,
      endMs
    });
  });
  return Object.freeze({
    version: CREATION_WORKFLOW_VERSION,
    mode: 'local-template-scaffold',
    requiresHumanReview: true,
    prompt: brief,
    category,
    language,
    platform,
    platformLabel: layouts[platform].label,
    aspectRatio: layouts[platform].aspectRatio,
    durationSeconds: duration,
    scenes: Object.freeze(scenes)
  });
}

export function formatCreationTimestamp(milliseconds) {
  const value = Number(milliseconds);
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Creation timestamp must be a non-negative safe integer.');
  const hours = Math.floor(value / 3600000);
  const minutes = Math.floor((value % 3600000) / 60000);
  const seconds = Math.floor((value % 60000) / 1000);
  const millis = value % 1000;
  return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' +
    String(seconds).padStart(2, '0') + '.' + String(millis).padStart(3, '0');
}
