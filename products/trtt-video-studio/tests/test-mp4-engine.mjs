import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMp4Fixture } from './mp4-test-fixture.mjs';
import { inspectMp4File, assertMp4Structure } from '../prototype/mp4-inspector.mjs';
import {
  MP4_ENGINE_VERSION, DEFAULT_MP4_CONFIG,
  buildFrameSchedule, validateMp4ExportInputs, seekVideoToTime, renderCanvasToMp4
} from '../prototype/mp4-export-engine.mjs';

const audio = (duration=3, sampleRate=48000, numberOfChannels=2) => ({
  duration, sampleRate, numberOfChannels,
  length: Math.round(duration * sampleRate)
});

test('MP4 engine pins a reviewed Mediabunny version and bounded prototype profile', () => {
  assert.equal(MP4_ENGINE_VERSION, 'mediabunny@1.66.5');
  assert.equal(DEFAULT_MP4_CONFIG.width, 1280);
  assert.equal(DEFAULT_MP4_CONFIG.height, 720);
  assert.equal(DEFAULT_MP4_CONFIG.frameRate, 30);
  assert.equal(DEFAULT_MP4_CONFIG.maxDurationSeconds, 30);
});

test('frame schedule uses deterministic integer frame indexes and timestamps', () => {
  const frames = buildFrameSchedule(1, 4);
  assert.deepEqual(frames.map(frame => frame.timestamp), [0, 0.25, 0.5, 0.75]);
  assert.deepEqual(frames.map(frame => frame.duration), [0.25, 0.25, 0.25, 0.25]);
});

test('frame schedule preserves the exact requested final duration', () => {
  const frames = buildFrameSchedule(1.1, 4);
  assert.equal(frames.length, 5);
  assert.equal(frames[4].timestamp, 1);
  assert.ok(Math.abs(frames.reduce((sum, frame) => sum + frame.duration, 0) - 1.1) < 1e-10);
  assert.ok(Math.abs(frames[4].duration - 0.1) < 1e-10);
});

test('frame schedule rejects invalid duration, unsafe frame rates and oversized schedules', () => {
  for (const duration of [0, -1, NaN, Infinity]) {
    assert.throws(() => buildFrameSchedule(duration, 30), RangeError);
  }
  for (const frameRate of [0, -1, 1.5, 61, NaN]) {
    assert.throws(() => buildFrameSchedule(1, frameRate), RangeError);
  }
  assert.throws(() => buildFrameSchedule(100_001, 1), RangeError);
});

test('export preflight accepts an aligned audio buffer and returns a bounded frame count', () => {
  const result = validateMp4ExportInputs({
    durationSeconds: 3, frameRate: 30, width: 1280, height: 720, audioBuffer: audio()
  });
  assert.equal(result.frameCount, 90);
  assert.ok(result.durationTolerance >= 1 / 48000);
});

test('export preflight rejects audio duration drift greater than one sample', () => {
  assert.throws(() => validateMp4ExportInputs({
    durationSeconds: 3, audioBuffer: audio(3.01)
  }), /audio duration must match/i);
});

test('export preflight rejects invalid dimensions, duration limits and malformed audio', () => {
  const base = { durationSeconds: 3, audioBuffer: audio() };
  assert.throws(() => validateMp4ExportInputs({ ...base, width: 4096 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, height: 0 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, durationSeconds: 31 }), RangeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, audioBuffer: null }), TypeError);
  assert.throws(() => validateMp4ExportInputs({ ...base, audioBuffer: audio(3, 0) }), TypeError);
});

class FakeVideo extends EventTarget {
  constructor({ duration=5, currentTime=0, readyState=2, autoSeek=true }={}) {
    super();
    this.duration=duration;
    this._currentTime=currentTime;
    this.readyState=readyState;
    this.autoSeek=autoSeek;
  }
  get currentTime(){ return this._currentTime; }
  set currentTime(value){
    this._currentTime=value;
    if(this.autoSeek)this.dispatchEvent(new Event('seeked'));
  }
}

test('source video seek waits for seek completion and returns the decoded timestamp', async () => {
  const video=new FakeVideo();
  const result=await seekVideoToTime(video,2.25);
  assert.deepEqual(result,{requestedTime:2.25,actualTime:2.25,readyState:2});
});

test('source video seek accepts an already-positioned decoded frame without a redundant seek', async () => {
  const video=new FakeVideo({currentTime:1.5});
  const result=await seekVideoToTime(video,1.5);
  assert.equal(result.actualTime,1.5);
});

test('source video seek rejects invalid timestamps, video objects and timeout bounds', async () => {
  await assert.rejects(seekVideoToTime(null,1),TypeError);
  await assert.rejects(seekVideoToTime(new FakeVideo(),-1),RangeError);
  await assert.rejects(seekVideoToTime(new FakeVideo(),6),RangeError);
  await assert.rejects(seekVideoToTime(new FakeVideo(),1,{timeoutMs:0}),RangeError);
});

test('source video seek respects cancellation before starting', async () => {
  const controller=new AbortController();
  controller.abort();
  await assert.rejects(seekVideoToTime(new FakeVideo(),1,{signal:controller.signal}),{name:'AbortError'});
});

test('source video seek rejects the exact end timestamp because no frame exists there', async () => {
  await assert.rejects(seekVideoToTime(new FakeVideo(),5),RangeError);
});

test('source video seek does not skip a small but meaningful timestamp difference', async () => {
  const video=new FakeVideo({currentTime:1.5001});
  const result=await seekVideoToTime(video,1.5);
  assert.equal(result.actualTime,1.5);
});

test('source video seek waits for metadata before validating and seeking', async () => {
  const video=new FakeVideo({readyState:0});
  const pending=seekVideoToTime(video,2,{timeoutMs:100});
  setTimeout(()=>{video.readyState=2;video.dispatchEvent(new Event('loadedmetadata'));},0);
  const result=await pending;
  assert.equal(result.actualTime,2);
});

test('source video seek can be cancelled while waiting for the seeked event', async () => {
  const controller=new AbortController();
  const video=new FakeVideo({autoSeek:false});
  const pending=seekVideoToTime(video,2,{signal:controller.signal,timeoutMs:100});
  controller.abort();
  await assert.rejects(pending,{name:'AbortError'});
});

test('source video seek times out when the browser never emits seeked', async () => {
  const video=new FakeVideo({autoSeek:false});
  await assert.rejects(seekVideoToTime(video,2,{timeoutMs:5}),/Timed out waiting for source video event: seeked/);
});

async function withMp4TestGlobals(run) {
  const keys=['HTMLCanvasElement','VideoEncoder','AudioEncoder'];
  const previous=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  class TestCanvas { constructor(){this.width=320;this.height=180;} }
  class TestEncoder { static async isConfigSupported(config){return {supported:true,config};} }
  Object.defineProperty(globalThis,'HTMLCanvasElement',{configurable:true,writable:true,value:TestCanvas});
  Object.defineProperty(globalThis,'VideoEncoder',{configurable:true,writable:true,value:TestEncoder});
  Object.defineProperty(globalThis,'AudioEncoder',{configurable:true,writable:true,value:TestEncoder});
  try { await run(TestCanvas); }
  finally {
    for(const key of keys){
      const descriptor=previous.get(key);
      if(descriptor)Object.defineProperty(globalThis,key,descriptor);
      else delete globalThis[key];
    }
  }
}

function createMockMp4Library({failAudioSource=false,mimeType='video/mp4; codecs="avc1.42001f, mp4a.40.2"',onVideoAdd=()=>{}}={}) {
  class BufferTarget { constructor(){this.buffer=null;} }
  class Mp4OutputFormat {}
  class Quality { constructor(options){this.options=options;} }
  class CanvasSource {
    constructor(){CanvasSource.last=this;this.closed=false;this.frames=[];}
    async add(timestamp,duration){this.frames.push({timestamp,duration});onVideoAdd();}
    close(){this.closed=true;}
  }
  class AudioBufferSource {
    constructor(){if(failAudioSource)throw new Error('simulated audio source setup failure');AudioBufferSource.last=this;this.closed=false;}
    async add(buffer){this.buffer=buffer;}
    close(){this.closed=true;}
  }
  class Output {
    constructor({target}){this.target=target;this.cancelled=false;this.cancelCount=0;Output.last=this;}
    addVideoTrack(){}
    addAudioTrack(){}
    async start(){}
    async finalize(){this.target.buffer=makeMp4Fixture({durationSeconds:1,frameRate:30,width:320,height:180}).buffer;}
    async getMimeType(){return mimeType;}
    async cancel(){this.cancelled=true;this.cancelCount+=1;}
  }
  return {Output,Mp4OutputFormat,BufferTarget,CanvasSource,AudioBufferSource,Quality};
}

test('MP4 engine produces a validated Blob through the injected muxer contract', async () => {
  await withMp4TestGlobals(async TestCanvas=>{
    const library=createMockMp4Library();
    const audioBuffer=audio(1);
    const drawn=[];
    const blob=await renderCanvasToMp4({
      canvas:new TestCanvas(),durationSeconds:1,audioBuffer,library,
      drawFrame:async(timestamp,index)=>drawn.push({timestamp,index})
    });
    assert.equal(blob.type,'video/mp4; codecs="avc1.42001f, mp4a.40.2"');
    assert.equal(drawn.length,30);
    assert.equal(library.CanvasSource.last.frames.length,30);
    assert.equal(library.CanvasSource.last.closed,true);
    assert.equal(library.AudioBufferSource.last.closed,true);
  });
});

test('MP4 engine aborts a pending muxer operation and releases its sources', async () => {
  await withMp4TestGlobals(async TestCanvas=>{
    const controller=new AbortController();
    const library=createMockMp4Library({onVideoAdd:()=>controller.abort()});
    await assert.rejects(renderCanvasToMp4({
      canvas:new TestCanvas(),durationSeconds:1,audioBuffer:audio(1),library,
      signal:controller.signal,drawFrame:async()=>{}
    }),{name:'AbortError'});
    assert.equal(library.Output.last.cancelled,true);
    assert.equal(library.Output.last.cancelCount,1);
    assert.equal(library.CanvasSource.last.closed,true);
    assert.equal(library.AudioBufferSource.last.closed,true);
  });
});

test('MP4 engine rejects a finalized file whose declared tracks are not H.264 plus AAC', async () => {
  await withMp4TestGlobals(async TestCanvas=>{
    const library=createMockMp4Library({mimeType:'video/mp4; codecs="avc1.42001f"'});
    await assert.rejects(renderCanvasToMp4({
      canvas:new TestCanvas(),durationSeconds:1,audioBuffer:audio(1),library,
      drawFrame:async()=>{}
    }),/missing the expected H.264 video and AAC audio track declarations/i);
  });
});

test('MP4 engine cancels output and closes partial sources when source setup fails', async () => {
  await withMp4TestGlobals(async TestCanvas=>{
    const library=createMockMp4Library({failAudioSource:true});
    await assert.rejects(renderCanvasToMp4({
      canvas:new TestCanvas(),durationSeconds:1,audioBuffer:audio(1),library,
      drawFrame:async()=>{}
    }),/simulated audio source setup failure/);
    assert.equal(library.Output.last.cancelled,true);
    assert.equal(library.CanvasSource.last.closed,true);
  });
});


test('MP4 inspector reads the container, H.264/AAC tracks, dimensions and durations', () => {
  const fixture = makeMp4Fixture({ durationSeconds: 2, frameRate: 30, width: 1280, height: 720 });
  const result = inspectMp4File(fixture);
  assert.equal(result.fileType.majorBrand, 'isom');
  assert.equal(result.videoTracks.length, 1);
  assert.equal(result.audioTracks.length, 1);
  assert.equal(result.videoTracks[0].codec, 'avc1');
  assert.equal(result.audioTracks[0].codec, 'mp4a');
  assert.equal(result.videoTracks[0].sampleCount, 60);
  assert.equal(result.videoTracks[0].durationSeconds, 2);
  assert.equal(result.audioTracks[0].durationSeconds, 2);
  assert.equal(assertMp4Structure(fixture, {
    expectedDurationSeconds: 2, expectedFrameCount: 60,
    expectedWidth: 1280, expectedHeight: 720
  }).mediaDataBytes, 8);
});

test('MP4 inspector rejects missing tracks, wrong codecs, wrong dimensions and wrong frame counts', () => {
  assert.throws(() => assertMp4Structure(makeMp4Fixture({ includeAudio: false })), /exactly one audio track/i);
  assert.throws(() => assertMp4Structure(makeMp4Fixture({ audioCodec: 'ac-3' })), /not AAC/i);
  assert.throws(() => assertMp4Structure(makeMp4Fixture({ width: 640 }), { expectedWidth: 1280 }), /width does not match/i);
  assert.throws(() => assertMp4Structure(makeMp4Fixture({ frameRate: 30, width: 1280, height: 720 }), { expectedFrameCount: 29, expectedWidth: 1280, expectedHeight: 720 }), /sample tables do not match/i);
});

test('MP4 inspector rejects malformed and truncated container boxes', () => {
  const fixture = makeMp4Fixture();
  const truncated = fixture.slice(0, fixture.length - 3);
  assert.throws(() => inspectMp4File(truncated), /extends beyond|truncated|boundary/i);
  const invalid = fixture.slice();
  invalid[3] = 0;
  assert.throws(() => inspectMp4File(invalid), /moov|box/i);
});