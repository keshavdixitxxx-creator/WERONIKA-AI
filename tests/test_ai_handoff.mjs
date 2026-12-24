import assert from 'node:assert/strict';
import { AI_SERVICES, parseAiHandoff, handoffNotice } from '../public/ai-handoff.js';
assert.equal(parseAiHandoff('Generate a photo of a mountain'), 'image');
assert.equal(parseAiHandoff('Make a song about the sea'), 'song');
assert.equal(parseAiHandoff('Create a video of a cat'), 'video');
for (const input of ['write code to generate an image', 'find a song', 'describe this picture', 'write song lyrics', 'create an image prompt']) assert.equal(parseAiHandoff(input), null, input);
for (const kind of ['image', 'song', 'video', 'chat']) {
  assert.equal(new URL(AI_SERVICES[kind].url).protocol, 'https:');
  assert.match(handoffNotice(kind), /Nothing is sent automatically/);
}
console.log('AI handoff tests passed');
