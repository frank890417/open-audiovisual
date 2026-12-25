// A radix-2 FFT, in place: enough for analysing a song ahead of time without a dependency. Pure, runs in node and a Worker.
const tables = new Map();
function table(N) {
  let t = tables.get(N);
  if (t) return t;
  if (!(N >= 2) || N & (N - 1)) throw new RangeError(`[audio] fft: the length must be a power of two (got ${N})`);
  const cos = new Float64Array(N / 2), sin = new Float64Array(N / 2), rev = new Uint32Array(N), bits = Math.log2(N);
  for (let i = 0; i < N / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / N); sin[i] = -Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  tables.set(N, t = { cos, sin, rev });
  return t;
}
/** Transform `re` + i·`im` in place (both length N, a power of two). For a real signal, fill `im` with 0 and read bins 0…N/2. */
export function fftReal(re, im) {
  const N = re.length, { cos, sin, rev } = table(N);
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { const a = re[i]; re[i] = re[j]; re[j] = a; const b = im[i]; im[i] = im[j]; im[j] = b; } }
  for (let size = 2; size <= N; size <<= 1) {
    const half = size >> 1, step = N / size;
    for (let i = 0; i < N; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const p = i + j, q = p + half, tr = re[q] * cos[k] - im[q] * sin[k], ti = re[q] * sin[k] + im[q] * cos[k];
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti;
      }
    }
  }
}
