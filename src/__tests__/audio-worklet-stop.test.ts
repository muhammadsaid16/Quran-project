import { expect, it } from 'vitest';
import { AUDIO_CAPTURE_WORKLET_CODE } from '../audio/audio-worklet-processor';

it('delivers a short final audio chunk before acknowledging that capture stopped', () => {
  const messages: { type: string; pcm?: Float32Array; sampleCount?: number }[] = [];
  class ProcessorBase {
    port = {
      postMessage: (message: typeof messages[number]) => messages.push(message),
      onmessage: null as ((event: { data: { type: string } }) => void) | null,
    };
  }
  let createProcessor: (() => ProcessorBase & { process(inputs: Float32Array[][]): boolean }) | undefined;
  new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', AUDIO_CAPTURE_WORKLET_CODE)(
    ProcessorBase,
    (_name: string, Constructor: new () => ProcessorBase & { process(inputs: Float32Array[][]): boolean }) => {
      createProcessor = () => new Constructor();
    },
    16000,
  );
  const processor = createProcessor!();
  const input = new Float32Array(128).fill(0.25);
  processor.process([[input]]);
  expect(messages).toHaveLength(0);
  processor.port.onmessage!({ data: { type: 'stop' } });
  expect(messages.map(message => message.type)).toEqual(['audio_chunk', 'stopped']);
  expect(messages[0].sampleCount).toBe(128);
  expect(Array.from(messages[0].pcm!)).toEqual(Array.from(input));
  processor.process([[input]]);
  expect(messages).toHaveLength(2);
});
