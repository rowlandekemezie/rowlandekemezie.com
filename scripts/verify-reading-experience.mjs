import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const compiledDir = mkdtempSync(resolve(tmpdir(), 'rowland-reading-state-'));

function assert(condition, message) {
  if (!condition)
    throw new Error(`Reading experience verification failed: ${message}`);
}

try {
  execFileSync(
    'pnpm',
    [
      'exec',
      'tsc',
      'src/lib/reading-state.ts',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      '--moduleResolution',
      'NodeNext',
      '--outDir',
      compiledDir,
      '--skipLibCheck'
    ],
    { stdio: 'inherit' }
  );

  const state = await import(resolve(compiledDir, 'reading-state.js'));
  const first = state.createArticlePath('/posts/first-essay/');
  const second = state.createArticlePath('/posts/second-essay/');
  const third = state.createArticlePath('/posts/third-essay/');
  assert(first && second && third, 'canonical article paths parse');
  assert(
    state.createArticlePath('/posts/series/first-essay/'),
    'nested canonical article paths parse'
  );
  assert(
    state.createArticlePath('/posts/../first-essay/') === null,
    'traversal paths are rejected'
  );
  assert(
    state.createArticlePath('/posts/first-essay/?preview=1') === null,
    'query paths are rejected'
  );
  assert(
    state.createArticlePath('/posts/first-essay/#notes') === null,
    'hash paths are rejected'
  );
  assert(
    state.createArticlePath('/pages/about/') === null,
    'non-post paths are rejected'
  );
  assert(
    state.parseStoredReadingRecordJson('{nope') === null,
    'malformed JSON is rejected'
  );
  assert(
    state.parseStoredReadingRecord({
      kind: 'progress',
      percent: 80,
      updatedAt: 1
    }) === null,
    'invalid progress is rejected'
  );

  const progress = state.observeReading(undefined, 29, false, 10);
  assert(
    progress?.kind === 'progress' && progress.percent === 25,
    'progress is bucketed'
  );
  assert(
    state.observeReading(progress, 12, false, 11) === progress,
    'progress is monotonic'
  );
  assert(
    state.observeReading(progress, 80, false, 12)?.kind === 'read',
    '80 percent completes an article'
  );
  assert(
    state.observeReading(progress, 4, true, 13)?.kind === 'read',
    'article end completes an article'
  );
  const legacyManualRead = state.parseStoredReadingRecord({
    kind: 'read',
    source: 'manual',
    updatedAt: 14
  });
  assert(
    legacyManualRead?.kind === 'read' && legacyManualRead.source === 'manual',
    'existing manual read records remain compatible'
  );
  assert(state.markUnread() === undefined, 'manual unread transition works');

  const candidates = [
    { path: first, title: 'First' },
    { path: second, title: 'Second' },
    { path: third, title: 'Third' }
  ];
  const records = new Map([
    [first, state.observeReading(undefined, 80, false, 1)],
    [second, state.observeReading(undefined, 35, false, 20)]
  ]);
  const continueChoice = state.selectHomeReadingChoice(candidates, records);
  assert(
    continueChoice?.kind === 'continue' &&
      continueChoice.article.path === second,
    'latest progress continues first'
  );
  records.delete(second);
  const nextChoice = state.selectHomeReadingChoice(candidates, records);
  assert(
    nextChoice?.kind === 'next' && nextChoice.article.path === second,
    'first unread follows completed work'
  );
  records.set(second, state.observeReading(undefined, 80, false, 2));
  records.set(third, state.observeReading(undefined, 80, false, 3));
  assert(
    state.selectHomeReadingChoice(candidates, records)?.kind === 'complete',
    'complete state uses the latest essay'
  );
  assert(
    state.isReadingStorageKey(state.readingStorageKey(first)),
    'owned article keys are in reset scope'
  );
  assert(
    !state.isReadingStorageKey('rowland.theme'),
    'unrelated keys are outside reset scope'
  );

  // The reading index moved from / to /writing/ (docs/portal/DESIGN.md 9.1); the gateway
  // at / carries no reading summary.
  const home = readFileSync(resolve('dist', 'index.html'), 'utf8');
  const writing = readFileSync(resolve('dist', 'writing', 'index.html'), 'utf8');
  const article = readFileSync(
    resolve(
      'dist',
      'posts',
      'improving-your-visual-review-with-percy',
      'index.html'
    ),
    'utf8'
  );
  assert(
    !home.includes('data-reading-summary'),
    'home does not include the reading summary'
  );
  assert(
    writing.includes('data-reading-summary'),
    'writing index includes the enhanced reading summary'
  );
  assert(
    writing.indexOf('data-reading-summary') < writing.indexOf('class="home-feed'),
    'reading summary sits below the writing introduction before the article feed'
  );
  assert(
    writing.includes('data-reading-count') &&
      writing.includes('data-reading-progress'),
    'reading summary includes compact completion progress'
  );
  assert(
    writing.includes('data-reading-catalog') &&
      writing.includes('data-article-path='),
    'writing index has a safe canonical reading catalog'
  );
  for (const [name, html] of [
    ['writing index', writing],
    ['home', home]
  ]) {
    assert(
      !html.includes('data-reading-toggle'),
      `${name} feed rows do not include manual reading controls`
    );
    assert(
      !html.includes('class="post-card-read"') && !html.includes('>Read...</a>'),
      `${name} feed rows rely on linked titles instead of repeated read calls to action`
    );
  }
  assert(
    article.includes('data-reading-article') &&
      article.includes('data-reading-prose'),
    'article measures prose only'
  );
  assert(
    article.includes('data-reading-toggle') &&
      article.includes('Mark unread') &&
      !article.includes('Mark read'),
    'article exposes only the unread recovery control'
  );
  assert(
    article.includes('data-reading-completion') &&
      article.includes('Reading complete') &&
      article.includes('Saved on this device.'),
    'article includes an end-of-reading completion indicator'
  );
  assert(
    article.indexOf('data-reading-toggle') > article.indexOf('data-reading-prose'),
    'unread recovery control follows the article prose'
  );
  console.log('Reading experience verification passed.');
} finally {
  rmSync(compiledDir, { recursive: true, force: true });
}
