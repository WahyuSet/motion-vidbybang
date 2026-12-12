import test from 'node:test';
import assert from 'node:assert/strict';
import { toWikimediaThumb } from './wikimedia.mjs';

const ORIG = 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Pulau_Run_aerial.jpg';

test('original commons URL becomes 1920px standard thumbnail', () => {
  assert.equal(
    toWikimediaThumb(ORIG, { originalWidth: 4000 }),
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Pulau_Run_aerial.jpg/1920px-Pulau_Run_aerial.jpg'
  );
});

test('keeps original when it is not wider than the thumb', () => {
  assert.equal(toWikimediaThumb(ORIG, { originalWidth: 1600 }), ORIG);
});

test('unknown width still uses thumb', () => {
  assert.match(toWikimediaThumb(ORIG), /\/thumb\/a\/ab\/Pulau_Run_aerial\.jpg\/1920px-Pulau_Run_aerial\.jpg$/);
});

test('leaves thumb and non-wikimedia URLs untouched', () => {
  const t = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/960px-X.jpg';
  assert.equal(toWikimediaThumb(t, { originalWidth: 4000 }), t);
  assert.equal(toWikimediaThumb('https://images.nasa.gov/a.jpg', { originalWidth: 4000 }), 'https://images.nasa.gov/a.jpg');
});

test('handles percent-encoded names', () => {
  const u = 'https://upload.wikimedia.org/wikipedia/commons/1/12/Banda_%28Maluku%29_1599.png';
  assert.equal(
    toWikimediaThumb(u, { originalWidth: 3000 }),
    'https://upload.wikimedia.org/wikipedia/commons/thumb/1/12/Banda_%28Maluku%29_1599.png/1920px-Banda_%28Maluku%29_1599.png'
  );
});

test('strips API tracking query before building thumb', () => {
  const u = 'https://upload.wikimedia.org/wikipedia/commons/5/56/Nutmeg_harvest.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=original';
  assert.equal(
    toWikimediaThumb(u, { originalWidth: 4000 }),
    'https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Nutmeg_harvest.jpg/1920px-Nutmeg_harvest.jpg'
  );
  assert.equal(toWikimediaThumb(u, { originalWidth: 1262 }), 'https://upload.wikimedia.org/wikipedia/commons/5/56/Nutmeg_harvest.jpg');
});
