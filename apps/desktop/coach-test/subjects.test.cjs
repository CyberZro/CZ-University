// BEGIN subjects.test.cjs
const test = process.getBuiltinModule('node:test')
const assert = process.getBuiltinModule('node:assert/strict')

function checkText(value) {
  assert.equal(typeof value, 'string')
  assert.ok(value.trim().length > 0)
  assert.equal(value, value.trim())
}

function registerPrompt(prompts, prompt) {
  const normalized = prompt.toLowerCase().replace(/\s+/g, ' ')
  assert.ok(!prompts.has(normalized), 'Repeated prompt: ' + prompt)
  prompts.add(normalized)
}

test('each new subject has four distinct topics with a lesson and a hint', async () => {
  const { newTracks, newChallenges } = await import('../public/coach/subjects.mjs')
  const ids = new Set()
  for (const [key, prefix] of [['ai', 'ai'], ['systems', 'sys']]) {
    const track = newTracks[key]
    checkText(track.name)
    assert.equal(track.topics.length, 4)
    for (const topic of track.topics) {
      assert.match(topic.id, /^[a-z][a-z0-9]+$/)
      assert.ok(topic.id.startsWith(prefix))
      assert.ok(!ids.has(topic.id), 'Repeated topic: ' + topic.id)
      ids.add(topic.id)
      for (const field of [topic.title, topic.lesson, topic.hint]) checkText(field)
    }
  }
  assert.deepEqual(Object.keys(newChallenges).sort(), [...ids].sort())
})

test('diagnostic, practice and transfer prompts are distinct and fully specified', async () => {
  const { newTracks, newChallenges } = await import('../public/coach/subjects.mjs')
  const prompts = new Set()
  for (const track of Object.values(newTracks)) {
    for (const { id, items } of track.topics) {
      assert.equal(items.length, 6, id)
      for (const item of items) {
        assert.ok(Array.isArray(item))
        assert.equal(item.length, 5, id)
        item.forEach(checkText)
        registerPrompt(prompts, item[0])
        const choices = item.slice(1, 4).map(choice => choice.toLowerCase())
        assert.equal(new Set(choices).size, 3, item[0])
      }
      assert.equal(newChallenges[id].length, 2, id)
      for (const challenge of newChallenges[id]) {
        assert.ok(Array.isArray(challenge))
        assert.equal(challenge.length, 2, id)
        challenge.forEach(checkText)
        registerPrompt(prompts, challenge[0])
      }
    }
  }
  assert.equal(prompts.size, 64)
})
// END subjects.test.cjs
