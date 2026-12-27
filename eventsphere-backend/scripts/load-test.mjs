const baseUrl = process.env.LOAD_TEST_URL || 'http://127.0.0.1:5000'
const total = Number(process.env.LOAD_TEST_REQUESTS || 100)
const concurrency = Number(process.env.LOAD_TEST_CONCURRENCY || 10)
const limitMs = Number(process.env.LOAD_TEST_P95_MS || 2000)

const timings = []
let failures = 0
let next = 0

async function worker() {
  while (next < total) {
    next += 1
    const started = performance.now()
    try {
      const response = await fetch(`${baseUrl}/health`)
      if (!response.ok) failures += 1
    } catch {
      failures += 1
    } finally {
      timings.push(performance.now() - started)
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, worker))
timings.sort((a, b) => a - b)
const percentile = (p) => timings[Math.min(Math.ceil(timings.length * p) - 1, timings.length - 1)]
const report = {
  baseUrl,
  requests: total,
  concurrency,
  failures,
  p50Ms: Math.round(percentile(0.5)),
  p95Ms: Math.round(percentile(0.95)),
  maxMs: Math.round(timings.at(-1)),
}
console.log(JSON.stringify(report, null, 2))
if (failures || report.p95Ms > limitMs) process.exitCode = 1
