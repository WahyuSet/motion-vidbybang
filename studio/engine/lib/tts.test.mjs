import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareTtsText, resolveTtsMode, buildProviderConfig } from '../tts.mjs';

test('prepareTtsText preserves paragraph breaks while normalizing spaces and CRLF', () => {
  const raw = '  Hook   singkat.\r\n\r\n\r\n  Adegan   kedua\tdengan spasi.  \r\nBaris lanjutan.\n\nTwist akhir.  ';
  assert.equal(
    prepareTtsText(raw),
    'Hook singkat.\n\nAdegan kedua dengan spasi.\nBaris lanjutan.\n\nTwist akhir.'
  );
});

test('resolveTtsMode infers short from vo-short filename and honors explicit mode', () => {
  assert.equal(resolveTtsMode({}, 'projects/pulau-run/vo-short-clean.txt'), 'short');
  assert.equal(resolveTtsMode({}, 'projects/apollo-13/vo-long-clean.txt'), 'long');
  assert.equal(resolveTtsMode({ mode: 'short' }, 'projects/apollo-13/vo-long-clean.txt'), 'short');
  assert.equal(resolveTtsMode({ mode: 'long' }, 'projects/pulau-run/vo-short-clean.txt'), 'long');
  assert.equal(resolveTtsMode({}, ''), 'long');
});

test('buildProviderConfig applies brisk expressive short profile and env overrides', () => {
  const shortCfg = buildProviderConfig('short', {});
  assert.deepEqual(shortCfg.elevenlabs, {
    stability: 0.4,
    similarity_boost: 0.75,
    style: 0.2,
    speed: 1.05,
    use_speaker_boost: true,
  });
  assert.match(shortCfg.googlePrompt, /tempo sigap/);

  const longCfg = buildProviderConfig('long', {});
  assert.deepEqual(longCfg.elevenlabs, { stability: 0.5, similarity_boost: 0.75 });
  assert.match(longCfg.googlePrompt, /tenang/);

  const customShort = buildProviderConfig('short', {
    ELEVENLABS_SHORT_SPEED: '1.0',
    ELEVENLABS_SHORT_STABILITY: '0.45',
    ELEVENLABS_SHORT_STYLE: '0.15',
  });
  assert.equal(customShort.elevenlabs.speed, 1.0);
  assert.equal(customShort.elevenlabs.stability, 0.45);
  assert.equal(customShort.elevenlabs.style, 0.15);
});
