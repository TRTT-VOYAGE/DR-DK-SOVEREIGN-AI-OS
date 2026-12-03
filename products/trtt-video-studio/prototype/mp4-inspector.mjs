/**
 * Bounded ISO Base Media File Format inspector for TRTT Video Studio.
 *
 * This parser intentionally reads only the structural boxes needed to verify
 * a finalized MP4: ftyp, moov/mvhd, trak/tkhd, mdia/mdhd/hdlr, and stbl/stsd,
 * stts and stsz. It does not decode media payloads.
 */
export const MP4_INSPECTOR_VERSION = '1.0.0';
const MAX_BOXES = 100_000;
const MAX_TRACKS = 32;

function toBytes(input) {
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  throw new TypeError('MP4 inspection requires an ArrayBuffer or typed-array view.');
}

function assertRange(bytes, offset, length, label) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
      offset < 0 || length < 0 || offset + length > bytes.byteLength) {
    throw new RangeError('MP4 ' + label + ' is outside the available byte range.');
  }
}

function readU32(bytes, offset, label = '32-bit field') {
  assertRange(bytes, offset, 4, label);
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, false);
}

function readU64(bytes, offset, label = '64-bit field') {
  const high = readU32(bytes, offset, label);
  const low = readU32(bytes, offset + 4, label);
  const value = (BigInt(high) << 32n) | BigInt(low);
  if (value > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('MP4 ' + label + ' exceeds the safe integer range.');
  return Number(value);
}

function readFourCC(bytes, offset) {
  assertRange(bytes, offset, 4, 'box type');
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function parseBoxes(bytes, start, end) {
  assertRange(bytes, start, end - start, 'box container');
  const boxes = [];
  let offset = start;
  while (offset < end) {
    if (boxes.length >= MAX_BOXES) throw new RangeError('MP4 contains too many boxes.');
    if (end - offset < 8) throw new Error('MP4 contains a truncated box header.');
    const size32 = readU32(bytes, offset, 'box size');
    const type = readFourCC(bytes, offset + 4);
    let headerSize = 8;
    let size;
    if (size32 === 1) {
      size = readU64(bytes, offset + 8, type + ' extended size');
      headerSize = 16;
    } else if (size32 === 0) {
      size = end - offset;
    } else size = size32;
    if (size < headerSize) throw new Error('MP4 ' + type + ' box has an invalid size.');
    if (offset + size > end) throw new Error('MP4 ' + type + ' box extends beyond its parent.');
    boxes.push({
      type,
      start: offset,
      payloadStart: offset + headerSize,
      end: offset + size,
      size,
      headerSize
    });
    offset += size;
  }
  if (offset !== end) throw new Error('MP4 box table does not end at its parent boundary.');
  return boxes;
}

function childrenOf(bytes, box) {
  return parseBoxes(bytes, box.payloadStart, box.end);
}

function findBox(boxes, type) {
  return boxes.find(box => box.type === type) ?? null;
}

function parseMediaHeader(bytes, box, label) {
  if (!box) throw new Error('MP4 is missing ' + label + '.');
  const p = box.payloadStart;
  assertRange(bytes, p, 4, label + ' full-box header');
  const version = bytes[p];
  let timescale;
  let duration;
  if (version === 0) {
    timescale = readU32(bytes, p + 12, label + ' timescale');
    duration = readU32(bytes, p + 16, label + ' duration');
  } else if (version === 1) {
    timescale = readU32(bytes, p + 20, label + ' timescale');
    duration = readU64(bytes, p + 24, label + ' duration');
  } else throw new Error('MP4 ' + label + ' uses an unsupported version.');
  if (timescale <= 0) throw new Error('MP4 ' + label + ' has an invalid timescale.');
  return { version, timescale, duration, durationSeconds: duration / timescale };
}

function parseTrackHeader(bytes, box) {
  if (!box) throw new Error('MP4 track is missing tkhd.');
  const p = box.payloadStart;
  assertRange(bytes, p, 4, 'tkhd full-box header');
  const version = bytes[p];
  const widthOffset = version === 0 ? 76 : version === 1 ? 88 : -1;
  if (widthOffset < 0) throw new Error('MP4 tkhd uses an unsupported version.');
  const width = readU32(bytes, p + widthOffset, 'track width') / 65536;
  const height = readU32(bytes, p + widthOffset + 4, 'track height') / 65536;
  return { version, width, height };
}

function parseHandler(bytes, box) {
  if (!box) throw new Error('MP4 track is missing hdlr.');
  return readFourCC(bytes, box.payloadStart + 8);
}

function parseSampleDescription(bytes, box) {
  if (!box) throw new Error('MP4 track is missing stsd.');
  const p = box.payloadStart;
  const entryCount = readU32(bytes, p + 4, 'stsd entry count');
  if (entryCount < 1 || entryCount > 64) throw new Error('MP4 stsd has an invalid sample-entry count.');
  let offset = p + 8;
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    const size = readU32(bytes, offset, 'sample-entry size');
    const type = readFourCC(bytes, offset + 4);
    if (size < 8 || offset + size > box.end) throw new Error('MP4 sample entry has an invalid size.');
    entries.push(type);
    offset += size;
  }
  if (offset !== box.end) throw new Error('MP4 stsd entries do not fill the sample-description box.');
  return entries;
}

function parseTimeToSample(bytes, box) {
  if (!box) return { sampleCount: null, mediaDurationSeconds: null };
  const p = box.payloadStart;
  const entryCount = readU32(bytes, p + 4, 'stts entry count');
  if (entryCount > 100_000) throw new RangeError('MP4 stts has too many timing entries.');
  assertRange(bytes, p + 8, entryCount * 8, 'stts entries');
  let sampleCount = 0;
  let durationTicks = 0;
  for (let index = 0; index < entryCount; index += 1) {
    const offset = p + 8 + index * 8;
    const count = readU32(bytes, offset, 'stts sample count');
    const delta = readU32(bytes, offset + 4, 'stts sample delta');
    sampleCount += count;
    durationTicks += count * delta;
    if (!Number.isSafeInteger(sampleCount) || !Number.isSafeInteger(durationTicks)) {
      throw new RangeError('MP4 stts totals exceed the safe integer range.');
    }
  }
  return { sampleCount, durationTicks };
}

function parseSampleSizes(bytes, box) {
  if (!box) return null;
  const p = box.payloadStart;
  const fixedSize = readU32(bytes, p + 4, 'stsz fixed sample size');
  const sampleCount = readU32(bytes, p + 8, 'stsz sample count');
  if (sampleCount > 100_000_000) throw new RangeError('MP4 stsz sample count exceeds the inspection limit.');
  if (fixedSize === 0) assertRange(bytes, p + 12, sampleCount * 4, 'stsz sample-size entries');
  return { fixedSampleSize: fixedSize, sampleCount };
}

function parseTrack(bytes, trak) {
  const trakBoxes = childrenOf(bytes, trak);
  const tkhd = parseTrackHeader(bytes, findBox(trakBoxes, 'tkhd'));
  const mdia = findBox(trakBoxes, 'mdia');
  if (!mdia) throw new Error('MP4 track is missing mdia.');
  const mdiaBoxes = childrenOf(bytes, mdia);
  const mediaHeader = parseMediaHeader(bytes, findBox(mdiaBoxes, 'mdhd'), 'mdhd');
  const handler = parseHandler(bytes, findBox(mdiaBoxes, 'hdlr'));
  const minf = findBox(mdiaBoxes, 'minf');
  if (!minf) throw new Error('MP4 track is missing minf.');
  const minfBoxes = childrenOf(bytes, minf);
  const stbl = findBox(minfBoxes, 'stbl');
  if (!stbl) throw new Error('MP4 track is missing stbl.');
  const stblBoxes = childrenOf(bytes, stbl);
  const sampleEntries = parseSampleDescription(bytes, findBox(stblBoxes, 'stsd'));
  const timing = parseTimeToSample(bytes, findBox(stblBoxes, 'stts'));
  const sizes = parseSampleSizes(bytes, findBox(stblBoxes, 'stsz'));
  return {
    handler,
    codec: sampleEntries[0],
    sampleEntries,
    width: tkhd.width,
    height: tkhd.height,
    timescale: mediaHeader.timescale,
    durationTicks: mediaHeader.duration,
    durationSeconds: mediaHeader.durationSeconds,
    sampleCount: sizes?.sampleCount ?? timing.sampleCount,
    timingSampleCount: timing.sampleCount,
    timingDurationSeconds: timing.durationTicks == null ? null : timing.durationTicks / mediaHeader.timescale
  };
}

function parseFileType(bytes, box) {
  if (!box || box.end - box.payloadStart < 8) throw new Error('MP4 is missing a valid ftyp box.');
  const majorBrand = readFourCC(bytes, box.payloadStart);
  const minorVersion = readU32(bytes, box.payloadStart + 4, 'ftyp minor version');
  const compatibleBrands = [];
  if ((box.end - (box.payloadStart + 8)) % 4 !== 0) throw new Error('MP4 ftyp compatible-brand table is malformed.');
  for (let offset = box.payloadStart + 8; offset + 4 <= box.end; offset += 4) {
    compatibleBrands.push(readFourCC(bytes, offset));
  }
  return { majorBrand, minorVersion, compatibleBrands };
}

export function inspectMp4File(input) {
  const bytes = toBytes(input);
  if (bytes.byteLength < 32) throw new Error('MP4 file is too small to contain a valid media structure.');
  const topLevel = parseBoxes(bytes, 0, bytes.byteLength);
  const ftypBox = findBox(topLevel, 'ftyp');
  const moovBox = findBox(topLevel, 'moov');
  const mdatBoxes = topLevel.filter(box => box.type === 'mdat');
  if (!moovBox) throw new Error('MP4 is missing its moov metadata box.');
  if (!mdatBoxes.length || mdatBoxes.every(box => box.end === box.payloadStart)) {
    throw new Error('MP4 is missing a non-empty mdat media-data box.');
  }
  const moovBoxes = childrenOf(bytes, moovBox);
  const movieHeader = parseMediaHeader(bytes, findBox(moovBoxes, 'mvhd'), 'mvhd');
  const trackBoxes = moovBoxes.filter(box => box.type === 'trak');
  if (!trackBoxes.length || trackBoxes.length > MAX_TRACKS) throw new Error('MP4 has an invalid track count.');
  const tracks = trackBoxes.map(box => parseTrack(bytes, box));
  const videoTracks = tracks.filter(track => track.handler === 'vide');
  const audioTracks = tracks.filter(track => track.handler === 'soun');
  return {
    byteLength: bytes.byteLength,
    fileType: parseFileType(bytes, ftypBox),
    movieDurationSeconds: movieHeader.durationSeconds,
    mediaDataBytes: mdatBoxes.reduce((sum, box) => sum + box.end - box.payloadStart, 0),
    tracks,
    videoTracks,
    audioTracks
  };
}

export function assertMp4Structure(input, {
  expectedDurationSeconds,
  expectedFrameCount,
  expectedWidth = 1280,
  expectedHeight = 720,
  requireH264 = true,
  requireAac = true
} = {}) {
  const inspection = inspectMp4File(input);
  if (inspection.videoTracks.length !== 1) throw new Error('Finalized MP4 must contain exactly one video track.');
  if (inspection.audioTracks.length !== 1) throw new Error('Finalized MP4 must contain exactly one audio track.');
  const video = inspection.videoTracks[0];
  const audio = inspection.audioTracks[0];
  if (requireH264 && !['avc1', 'avc3'].includes(video.codec)) {
    throw new Error('Finalized MP4 video sample entry is not H.264/AVC.');
  }
  if (requireAac && audio.codec !== 'mp4a') {
    throw new Error('Finalized MP4 audio sample entry is not AAC.');
  }
  if (expectedWidth != null && video.width !== expectedWidth) {
    throw new Error('Finalized MP4 video width does not match the requested output width.');
  }
  if (expectedHeight != null && video.height !== expectedHeight) {
    throw new Error('Finalized MP4 video height does not match the requested output height.');
  }
  if (expectedDurationSeconds != null) {
    const tolerance = 0.15;
    if (Math.abs(video.durationSeconds - expectedDurationSeconds) > tolerance) {
      throw new Error('Finalized MP4 video duration does not match the requested timeline duration.');
    }
    if (Math.abs(audio.durationSeconds - expectedDurationSeconds) > tolerance) {
      throw new Error('Finalized MP4 audio duration does not match the requested timeline duration.');
    }
    if (video.timingDurationSeconds == null || Math.abs(video.timingDurationSeconds - expectedDurationSeconds) > tolerance) {
      throw new Error('Finalized MP4 video timing table does not match the requested timeline duration.');
    }
    if (audio.timingDurationSeconds == null || Math.abs(audio.timingDurationSeconds - expectedDurationSeconds) > tolerance) {
      throw new Error('Finalized MP4 audio timing table does not match the requested timeline duration.');
    }
  }
  if (expectedFrameCount != null && (
    video.sampleCount !== expectedFrameCount || video.timingSampleCount !== expectedFrameCount
  )) {
    throw new Error('Finalized MP4 video sample tables do not match the deterministic frame schedule.');
  }
  if (!video.sampleCount || video.sampleCount < 1) throw new Error('Finalized MP4 contains no video samples.');
  return inspection;
}
