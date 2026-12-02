import assert from 'node:assert/strict'

import { readDateLink, writeDateLink } from './date-link.js'

assert.deepEqual(readDateLink('#date=0001-01-01'), { iso: '0001-01-01', time: '' })
assert.deepEqual(readDateLink('#date=2000-02-29&time=00%3A05'), { iso: '2000-02-29', time: '00:05' })
assert.deepEqual(readDateLink('#date=2000-02-29&time=24%3A00'), { iso: '2000-02-29', time: '' })
assert.deepEqual(readDateLink('#date=%2B010323-10-22'), { iso: '+010323-10-22', time: '' })

for (const fragment of ['', '#calendar-family-islamic', '#date=1900-02-29', '#date=0000-01-01', '#date=%2B002026-01-01', '#date=%2B010323-12-31', '#date=%2B999999-12-31']) {
  assert.equal(readDateLink(fragment), null, fragment)
}

const shared = writeDateLink('https://uca.kooheji.dev/#calendar-family-islamic', { iso: '+010323-10-22', time: '09:04' })
assert.equal(shared.search, '')
assert.deepEqual(readDateLink(shared.hash), { iso: '+010323-10-22', time: '09:04' })
assert.equal(writeDateLink(shared, { iso: '2000-01-01', time: '' }).hash, '#date=2000-01-01')

console.log('Date links: validated dates, UTC time, and extended year round-trips passed.')
