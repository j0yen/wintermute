#!/usr/bin/env node
/* Regression test for the in-page contents and the cross-page links on /wintermute and /synthorg.
 *
 * Run:  node site/tests/site-links.test.js
 *
 * Reads both index.html files and checks that every "#..." link names an element id on the same
 * page, that the /wintermute contents names every section heading (h2 with an id, after Hello),
 * and that each page links to the other two of mcphost.dev's three pages (/, /wintermute,
 * /synthorg). No network, no browser; it proves markup only.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const read = rel => fs.readFileSync(path.join(__dirname, rel), 'utf8');
const PAGES = {
  '/wintermute': read('../wintermute/index.html'),
  '/synthorg': read('../synthorg/index.html'),
};
const attrs = (html, tag, attr) =>
  [...html.matchAll(new RegExp('<' + tag + '\\b[^>]*\\s' + attr + '="([^"]*)"', 'gi'))].map(m => m[1]);
const ids = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));

let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS  ' + name); }

test('every in-page link names an id on the same page', () => {
  for (const [page, html] of Object.entries(PAGES)) {
    const have = ids(html);
    const broken = attrs(html, 'a', 'href').filter(h => h.startsWith('#') && !have.has(h.slice(1)));
    assert.deepStrictEqual(broken, [], page + ' has in-page links with no target');
  }
});

test('the /wintermute contents lists every section heading after Hello, in page order', () => {
  const html = PAGES['/wintermute'];
  const nav = html.match(/<nav aria-label="Contents">([\s\S]*?)<\/nav>/);
  assert.ok(nav, '/wintermute has a Contents nav');
  const listed = attrs(nav[1], 'a', 'href').map(h => h.slice(1));
  const sections = [...html.matchAll(/<h2 id="([^"]+)"/g)].map(m => m[1]).filter(id => id !== 'hello');
  assert.deepStrictEqual(listed, sections);
});

test('each page links to the other two pages', () => {
  const want = { '/wintermute': ['/', '/synthorg'], '/synthorg': ['/', '/wintermute'] };
  for (const [page, html] of Object.entries(PAGES)) {
    const hrefs = new Set(attrs(html, 'a', 'href'));
    for (const target of want[page]) assert.ok(hrefs.has(target), page + ' links to ' + target);
  }
});

console.log('\nall ' + passed + ' passed');
