import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeGamePages } from '../share.mjs'

test('both public game URLs expose the full preview before any scripts or styles', t => {
  const dir = mkdtempSync(join(tmpdir(), 'eat-everything-share-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const base = 'https://game.example/'
  writeGamePages(new URL('../src/index.html', import.meta.url), dir, base)
  for (const path of ['', 'play/']) {
    const html = readFileSync(join(dir, path, 'index.html'), 'utf8')
    const head = html.split(/<style|<script/)[0]
    const tags = Object.fromEntries([...head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]+)"/g)].map(m => [m[1], m[2]]))
    assert.equal(tags['og:url'], base + path)
    assert.ok(tags['og:title'] && tags['og:description'] && tags['og:image:alt'])
    assert.equal(tags['twitter:card'], 'summary_large_image')
    assert.equal(tags['twitter:image'], tags['og:image'])
    const image = new URL(tags['og:image'])
    assert.equal(image.origin, new URL(base).origin)
    const png = readFileSync(join(dir, image.pathname))
    assert.equal(png.readUInt32BE(0), 0x89504e47)
    assert.equal(png.readUInt32BE(16), Number(tags['og:image:width']))
    assert.equal(png.readUInt32BE(20), Number(tags['og:image:height']))
  }
})

test('web and README use separate App Store campaigns without changing offline builds or forks', t => {
  const dir = mkdtempSync(join(tmpdir(), 'eat-everything-store-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const input = new URL('../src/index.html', import.meta.url)
  const badge = 'download-on-the-app-store.svg'
  const campaign = (html, source) => {
    const links = [...html.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]+)"/g)]
    assert.equal(links.length, 1)
    const link = new URL(links[0][1].replaceAll('&amp;', '&'))
    assert.equal(link.pathname, '/app/apple-store/id6847920127')
    assert.deepEqual([...link.searchParams], [['pt', '127250548'], ['ct', source], ['mt', '8']])
    assert.match(html, /alt="Download Eat Everything on the App Store"/)
  }
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  campaign(readme, 'github')
  assert.ok(readme.includes('src="docs/images/' + badge + '"'))
  writeGamePages(input, dir, 'https://eat-everything-two.vercel.app/')
  for (const path of ['', 'play/']) {
    const page = readFileSync(join(dir, path, 'index.html'), 'utf8')
    campaign(page.split('<section id="home"')[1].split('</section>')[0], 'website')
    assert.ok(page.includes('src="/' + badge + '"'))
  }
  assert.deepEqual(readFileSync(join(dir, badge)), readFileSync(new URL('../docs/images/' + badge, import.meta.url)))
  assert.doesNotMatch(readFileSync(input, 'utf8'), /apps\.apple\.com/)
  writeGamePages(input, join(dir, 'fork'), 'https://game.example/')
  assert.doesNotMatch(readFileSync(join(dir, 'fork/index.html'), 'utf8'), /apps\.apple\.com/)
})
