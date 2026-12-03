function u32(value) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

function ascii(value) {
  return Uint8Array.from(Array.from(value, char => char.charCodeAt(0)));
}

function concat(...parts) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function box(type, ...payloads) {
  const payload = concat(...payloads);
  return concat(u32(payload.length + 8), ascii(type), payload);
}

function sampleDescription(codec) {
  const entry = box(codec, new Uint8Array(0));
  const payload = new Uint8Array(8 + entry.length);
  new DataView(payload.buffer).setUint32(4, 1, false);
  payload.set(entry, 8);
  return box('stsd', payload);
}

function sampleTable({ codec, sampleCount, sampleDelta }) {
  const sttsPayload = new Uint8Array(16);
  const sttsView = new DataView(sttsPayload.buffer);
  sttsView.setUint32(4, 1, false);
  sttsView.setUint32(8, sampleCount, false);
  sttsView.setUint32(12, sampleDelta, false);
  const stszPayload = new Uint8Array(12);
  const stszView = new DataView(stszPayload.buffer);
  stszView.setUint32(4, 1, false);
  stszView.setUint32(8, sampleCount, false);
  return box('stbl', concat(sampleDescription(codec), box('stts', sttsPayload), box('stsz', stszPayload)));
}

function track({
  handler, codec, width = 0, height = 0,
  timescale, durationTicks, sampleCount, sampleDelta
}) {
  const tkhdPayload = new Uint8Array(84);
  const tkhdView = new DataView(tkhdPayload.buffer);
  tkhdView.setUint32(76, Math.round(width * 65536), false);
  tkhdView.setUint32(80, Math.round(height * 65536), false);

  const mdhdPayload = new Uint8Array(20);
  const mdhdView = new DataView(mdhdPayload.buffer);
  mdhdView.setUint32(12, timescale, false);
  mdhdView.setUint32(16, durationTicks, false);

  const hdlrPayload = new Uint8Array(12);
  hdlrPayload.set(ascii(handler), 8);

  const minf = box('minf', sampleTable({ codec, sampleCount, sampleDelta }));
  const mdia = box('mdia', box('mdhd', mdhdPayload), box('hdlr', hdlrPayload), minf);
  return box('trak', box('tkhd', tkhdPayload), mdia);
}

export function makeMp4Fixture({
  durationSeconds = 1,
  frameRate = 30,
  width = 320,
  height = 180,
  audioSampleRate = 48000,
  videoCodec = 'avc1',
  audioCodec = 'mp4a',
  includeAudio = true,
  includeVideo = true
} = {}) {
  const frameCount = Math.round(durationSeconds * frameRate);
  const movieTimescale = 1000;
  const movieDuration = Math.round(durationSeconds * movieTimescale);
  const mvhdPayload = new Uint8Array(20);
  const mvhdView = new DataView(mvhdPayload.buffer);
  mvhdView.setUint32(12, movieTimescale, false);
  mvhdView.setUint32(16, movieDuration, false);
  const tracks = [];

  if (includeVideo) {
    tracks.push(track({
      handler: 'vide', codec: videoCodec, width, height,
      timescale: frameRate, durationTicks: frameCount,
      sampleCount: frameCount, sampleDelta: 1
    }));
  }
  if (includeAudio) {
    const audioFrames = Math.round(durationSeconds * audioSampleRate);
    const audioPackets = Math.max(1, Math.ceil(audioFrames / 1024));
    tracks.push(track({
      handler: 'soun', codec: audioCodec,
      timescale: audioSampleRate, durationTicks: audioFrames,
      sampleCount: audioPackets, sampleDelta: 1024
    }));
  }

  const ftypPayload = concat(ascii('isom'), u32(0), ascii('isom'), ascii('mp42'));
  const mdatPayload = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
  return concat(box('ftyp', ftypPayload), box('moov', box('mvhd', mvhdPayload), ...tracks), box('mdat', mdatPayload));
}
