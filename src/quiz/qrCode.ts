// Lightweight, zero-dependency Byte-mode QR Code matrix generator (Versions 1..7, ECC Level L)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function getRsGeneratorPoly(ecCount: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecCount; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeReedSolomonEc(data: number[], ecCount: number): number[] {
  const gen = getRsGeneratorPoly(ecCount);
  const res = new Array<number>(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];

  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewordsPerBlock: number;
  blocks: number;
  alignmentCenters: number[];
}

// ECC Level L specs for Versions 1..7 (handles URLs up to ~154 UTF-8 bytes)
const QR_SPECS_L: QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecCodewordsPerBlock: 7, blocks: 1, alignmentCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, ecCodewordsPerBlock: 10, blocks: 1, alignmentCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewordsPerBlock: 15, blocks: 1, alignmentCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewordsPerBlock: 20, blocks: 1, alignmentCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewordsPerBlock: 26, blocks: 1, alignmentCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecCodewordsPerBlock: 18, blocks: 2, alignmentCenters: [6, 34] },
  { version: 7, size: 45, dataCodewords: 156, ecCodewordsPerBlock: 20, blocks: 2, alignmentCenters: [6, 22, 38] },
];

function utf8Bytes(str: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(str));
  }
  const encoded = unescape(encodeURIComponent(str));
  const out: number[] = [];
  for (let i = 0; i < encoded.length; i++) {
    out.push(encoded.charCodeAt(i));
  }
  return out;
}

function pushBits(bits: number[], value: number, count: number) {
  for (let i = count - 1; i >= 0; i--) {
    bits.push((value >>> i) & 1);
  }
}

function selectSpec(byteLength: number): QrVersionSpec {
  for (const spec of QR_SPECS_L) {
    // Mode indicator (4 bits) + char count (8 bits for V1..V9) + data bytes
    const totalBitsNeeded = 4 + 8 + byteLength * 8;
    if (totalBitsNeeded <= spec.dataCodewords * 8) {
      return spec;
    }
  }
  return QR_SPECS_L[QR_SPECS_L.length - 1];
}

function encodeDataCodewords(bytes: number[], spec: QrVersionSpec): number[] {
  const maxBytes = Math.max(0, spec.dataCodewords - 2);
  const clipped = bytes.slice(0, maxBytes);
  const bits: number[] = [];

  // Byte mode: 0100
  pushBits(bits, 0b0100, 4);
  // Character count (8 bits for versions 1-9)
  pushBits(bits, clipped.length, 8);
  for (const b of clipped) {
    pushBits(bits, b, 8);
  }

  const maxBits = spec.dataCodewords * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }

  let padToggle = true;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(padToggle ? 0xec : 0x11);
    padToggle = !padToggle;
  }

  return codewords;
}

function buildFinalCodewords(data: number[], spec: QrVersionSpec): number[] {
  const blockSize = Math.floor(data.length / spec.blocks);
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];

  for (let b = 0; b < spec.blocks; b++) {
    const start = b * blockSize;
    const chunk = data.slice(start, start + blockSize);
    dataBlocks.push(chunk);
    ecBlocks.push(computeReedSolomonEc(chunk, spec.ecCodewordsPerBlock));
  }

  const result: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) result.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecCodewordsPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) result.push(ecBlocks[b][i]);
  }
  return result;
}

function placeFinder(
  modules: boolean[][],
  isFunction: boolean[][],
  top: number,
  left: number
) {
  const size = modules.length;
  for (let r = -1; r <= 7; r++) {
    for (let c = -1; c <= 7; c++) {
      const rr = top + r;
      const cc = left + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const inOuter = r === 0 || r === 6 || c === 0 || c === 6;
      const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      const onBorder = r === -1 || r === 7 || c === -1 || c === 7;
      modules[rr][cc] = !onBorder && (inOuter || inInner);
      isFunction[rr][cc] = true;
    }
  }
}

function placeAlignment(
  modules: boolean[][],
  isFunction: boolean[][],
  centerR: number,
  centerC: number
) {
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
      modules[centerR + r][centerC + c] = dark;
      isFunction[centerR + r][centerC + c] = true;
    }
  }
}

function computeFormatBits(maskPattern: number): number {
  // Error correction level L = 01 -> data = (01 << 3) | maskPattern
  const data = (0b01 << 3) | (maskPattern & 0x7);
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

function writeFormatInfo(
  modules: boolean[][],
  isFunction: boolean[][],
  maskPattern: number
) {
  const size = modules.length;
  const bits = computeFormatBits(maskPattern);

  for (let i = 0; i < 15; i++) {
    const bit = ((bits >>> i) & 1) === 1;
    // Vertical copy (top-left)
    if (i < 6) modules[i][8] = bit;
    else if (i < 8) modules[i + 1][8] = bit;
    else modules[size - 15 + i][8] = bit;
    if (i < 6) isFunction[i][8] = true;
    else if (i < 8) isFunction[i + 1][8] = true;
    else isFunction[size - 15 + i][8] = true;

    // Horizontal copy
    if (i < 8) {
      modules[8][size - 1 - i] = bit;
      isFunction[8][size - 1 - i] = true;
    } else if (i < 9) {
      modules[8][15 - i] = bit;
      isFunction[8][15 - i] = true;
    } else {
      modules[8][14 - i] = bit;
      isFunction[8][14 - i] = true;
    }
  }

  // Dark module
  modules[size - 8][8] = true;
  isFunction[size - 8][8] = true;
}

function computePenalty(modules: boolean[][]): number {
  const n = modules.length;
  let penalty = 0;

  // Rule 1: adjacent modules in row/col
  for (let r = 0; r < n; r++) {
    let runColor = modules[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < n; c++) {
    let runColor = modules[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = modules[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = modules[r][c];
      if (
        modules[r][c + 1] === v &&
        modules[r + 1][c] === v &&
        modules[r + 1][c + 1] === v
      ) {
        penalty += 3;
      }
    }
  }

  return penalty;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = utf8Bytes(text || 'https://kuis');
  const spec = selectSpec(bytes.length);
  const dataCodewords = encodeDataCodewords(bytes, spec);
  const allCodewords = buildFinalCodewords(dataCodewords, spec);

  const size = spec.size;
  const baseModules = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );
  const isFunction = Array.from({ length: size }, () =>
    new Array<boolean>(size).fill(false)
  );

  // Finder patterns
  placeFinder(baseModules, isFunction, 0, 0);
  placeFinder(baseModules, isFunction, 0, size - 7);
  placeFinder(baseModules, isFunction, size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    baseModules[6][i] = dark;
    baseModules[i][6] = dark;
    isFunction[6][i] = true;
    isFunction[i][6] = true;
  }

  // Alignment patterns
  const centers = spec.alignmentCenters;
  for (const r of centers) {
    for (const c of centers) {
      if (
        (r === 6 && c === 6) ||
        (r === 6 && c === size - 7) ||
        (r === size - 7 && c === 6)
      ) {
        continue;
      }
      placeAlignment(baseModules, isFunction, r, c);
    }
  }

  // Reserve format info cells before placing data
  writeFormatInfo(baseModules, isFunction, 0);

  // Version 7 version info blocks
  if (spec.version >= 7) {
    // Version 7 = 0x07C94
    const vBits = 0x07c94;
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      baseModules[a][b] = bit;
      baseModules[b][a] = bit;
      isFunction[a][b] = true;
      isFunction[b][a] = true;
    }
  }

  // Place data bits in zig-zag order
  const allBits: number[] = [];
  for (const cw of allCodewords) pushBits(allBits, cw, 8);

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert;
      for (let lr = 0; lr < 2; lr++) {
        const c = right - lr;
        if (!isFunction[r][c]) {
          baseModules[r][c] = bitIdx < allBits.length ? allBits[bitIdx] === 1 : false;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  // Try all 8 masks and pick lowest penalty
  let bestModules = baseModules;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row, r) =>
      row.map((val, c) =>
        isFunction[r][c] ? val : maskCondition(mask, r, c) ? !val : val
      )
    );
    writeFormatInfo(candidate, isFunction, mask);
    const p = computePenalty(candidate);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestModules = candidate;
    }
  }

  return bestModules;
}

export function buildQrSvgPath(matrix: boolean[][]): string {
  const parts: string[] = [];
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c]) {
        parts.push(`M${c},${r}h1v1h-1z`);
      }
    }
  }
  return parts.join('');
}
