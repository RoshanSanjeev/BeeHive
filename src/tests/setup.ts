import '@testing-library/jest-dom'

// localStorage mock (reset between tests)
const mockStorage: Record<string, string> = {}
global.localStorage = {
  getItem: (k: string) => mockStorage[k] ?? null,
  setItem: (k: string, v: string) => { mockStorage[k] = v },
  removeItem: (k: string) => { delete mockStorage[k] },
  clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]) },
  length: 0,
  key: () => null,
} as Storage

beforeEach(() => {
  Object.keys(mockStorage).forEach(k => delete mockStorage[k])
})
