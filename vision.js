// ============================================================================
// DRAW-X VISION ENGINE — Pure Client-Side Image Processing, Contour Tracing,
// Homography Perspective Rectification & Geometric Shape Recognition
// ============================================================================

const SWISS_SHAPE_COLORS = [
  '#1B4D89', // CAD Blue
  '#8C674B', // Wood Surface Dark
  '#1E6B45', // Forest Green
  '#2E5A70', // Slate Blue
  '#A65E2E', // Terracotta Wood
  '#5A527A', // Muted Indigo
  '#3A6B5C', // Deep Pine
  '#6E5C49'  // Warm Umber
];

const HOLE_COLOR = '#C83228'; // HERSO Red for interior holes/cutouts

// ============================================================================
// 1. HOMOGRAPHY / 4-POINT PERSPECTIVE CORRECTION
// ============================================================================
function solveLinearSystem8(A, b) {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-12) return null;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

function computeHomography(srcPts, dstPts) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = srcPts[i];
    const [u, v] = dstPts[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solveLinearSystem8(A, b);
  if (!h) return null;
  return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
}

export function warpPerspectiveCanvas(sourceCanvas, corners) {
  // corners: [TL, TR, BR, BL] in sourceCanvas pixel coordinates
  const [tl, tr, br, bl] = corners;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const wTop = dist(tl, tr);
  const wBot = dist(bl, br);
  const hLeft = dist(tl, bl);
  const hRight = dist(tr, br);

  const outW = Math.max(64, Math.round(Math.max(wTop, wBot)));
  const outH = Math.max(64, Math.round(Math.max(hLeft, hRight)));

  // Compute inverse homography: dst -> src
  const dstPts = [
    [0, 0],
    [outW - 1, 0],
    [outW - 1, outH - 1],
    [0, outH - 1]
  ];
  const H = computeHomography(dstPts, corners);
  if (!H) return sourceCanvas;

  const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
  const srcImg = srcCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const sData = srcImg.data;
  const sW = sourceCanvas.width;
  const sH = sourceCanvas.height;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(outW, outH);
  const dData = outImg.data;

  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      const denom = H[6] * x + H[7] * y + H[8];
      const sx = (H[0] * x + H[1] * y + H[2]) / denom;
      const sy = (H[3] * x + H[4] * y + H[5]) / denom;
      const dstIdx = (y * outW + x) * 4;

      if (sx >= 0 && sx < sW - 1 && sy >= 0 && sy < sH - 1) {
        const x0 = sx | 0;
        const y0 = sy | 0;
        const fx = sx - x0;
        const fy = sy - y0;
        const i00 = (y0 * sW + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + sW * 4;
        const i11 = i01 + 4;
        const w00 = (1 - fx) * (1 - fy);
        const w10 = fx * (1 - fy);
        const w01 = (1 - fx) * fy;
        const w11 = fx * fy;

        dData[dstIdx] = (sData[i00] * w00 + sData[i10] * w10 + sData[i01] * w01 + sData[i11] * w11) | 0;
        dData[dstIdx + 1] = (sData[i00 + 1] * w00 + sData[i10 + 1] * w10 + sData[i01 + 1] * w01 + sData[i11 + 1] * w11) | 0;
        dData[dstIdx + 2] = (sData[i00 + 2] * w00 + sData[i10 + 2] * w10 + sData[i01 + 2] * w01 + sData[i11 + 2] * w11) | 0;
        dData[dstIdx + 3] = 255;
      } else {
        dData[dstIdx] = 245;
        dData[dstIdx + 1] = 241;
        dData[dstIdx + 2] = 232;
        dData[dstIdx + 3] = 255;
      }
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

// ============================================================================
// 2. PREPROCESSING: GRAYSCALE, BLUR, ADAPTIVE / OTSU THRESHOLD, MORPHOLOGY
// ============================================================================
function toGrayscaleBlurred(rgba, width, height) {
  const n = width * height;
  const gray = new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    // Composite transparent pixels over white paper
    const a = rgba[p + 3] / 255;
    const r = rgba[p] * a + 255 * (1 - a);
    const g = rgba[p + 1] * a + 255 * (1 - a);
    const b = rgba[p + 2] * a + 255 * (1 - a);
    gray[i] = (0.299 * r + 0.587 * g + 0.114 * b) | 0;
  }

  // Separable [1, 2, 1] / 4 Gaussian blur
  const tmp = new Uint8Array(n);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    tmp[row] = gray[row];
    tmp[row + width - 1] = gray[row + width - 1];
    for (let x = 1; x < width - 1; x++) {
      tmp[row + x] = (gray[row + x - 1] + (gray[row + x] << 1) + gray[row + x + 1]) >> 2;
    }
  }
  const out = new Uint8Array(n);
  for (let x = 0; x < width; x++) {
    out[x] = tmp[x];
    out[(height - 1) * width + x] = tmp[(height - 1) * width + x];
  }
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      out[row + x] = (tmp[row - width + x] + (tmp[row + x] << 1) + tmp[row + width + x]) >> 2;
    }
  }
  return out;
}

function computeOtsuThreshold(gray) {
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  const total = gray.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];

  let sumB = 0;
  let wB = 0;
  let maxVar = -1;
  let bestT = 128;

  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > maxVar) {
      maxVar = between;
      bestT = t;
    }
  }
  return bestT;
}

function computeAdaptiveMask(gray, width, height, { mode, sensitivity, invert }) {
  const mask = new Uint8Array(width * height);

  if (mode === 'solid') {
    const baseT = computeOtsuThreshold(gray);
    const shift = (sensitivity - 14) * 2.5;
    const thresh = Math.max(10, Math.min(245, baseT - shift));
    for (let i = 0; i < gray.length; i++) {
      const isFg = invert ? gray[i] > thresh : gray[i] < thresh;
      mask[i] = isFg ? 1 : 0;
    }
    return mask;
  }

  // Sketch mode: Bradley-Roth local adaptive thresholding using 2D integral image
  const iw = width + 1;
  const integral = new Float64Array(iw * (height + 1));
  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    const gRow = y * width;
    const iRow = (y + 1) * iw;
    const pRow = y * iw;
    for (let x = 0; x < width; x++) {
      rowSum += gray[gRow + x];
      integral[iRow + x + 1] = integral[pRow + x + 1] + rowSum;
    }
  }

  const rad = Math.max(14, Math.min(48, Math.round(Math.min(width, height) * 0.045)));
  const cVal = Math.max(2, sensitivity);

  // Also detect very dark solid ink (e.g. solid black logos/silhouettes on light paper) so filled shapes never hollow out
  const otsuT = computeOtsuThreshold(gray);
  let brightCount = 0;
  for (let i = 0; i < gray.length; i += 8) {
    if (gray[i] > 170) brightCount++;
  }
  const hasLightPaper = brightCount > (gray.length / 8) * 0.35;
  const solidInkFloor = !invert && hasLightPaper ? Math.min(62, Math.round(otsuT * 0.48)) : -1;

  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - rad);
    const y1 = Math.min(height - 1, y + rad);
    const rowOff = y * width;
    const iTop = y0 * iw;
    const iBot = (y1 + 1) * iw;
    const hWin = y1 - y0 + 1;

    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(width - 1, x + rad);
      const count = hWin * (x1 - x0 + 1);
      const sum = integral[iBot + x1 + 1] - integral[iTop + x1 + 1] - integral[iBot + x0] + integral[iTop + x0];
      const localMean = sum / count;
      const g = gray[rowOff + x];
      const isInk = invert
        ? g > localMean + cVal
        : g < localMean - cVal || (solidInkFloor > 0 && g < solidInkFloor);
      mask[rowOff + x] = isInk ? 1 : 0;
    }
  }
  return mask;
}

function morphOp1D(src, width, height, radius, isDilate) {
  if (radius <= 0) return src;
  const tmp = new Uint8Array(width * height);
  const out = new Uint8Array(width * height);
  const target = isDilate ? 1 : 0;

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let count = 0;
    for (let x = 0; x <= Math.min(radius, width - 1); x++) {
      if (src[row + x] === target) count++;
    }
    for (let x = 0; x < width; x++) {
      tmp[row + x] = count > 0 ? target : 1 - target;
      const addX = x + radius + 1;
      const remX = x - radius;
      if (addX < width && src[row + addX] === target) count++;
      if (remX >= 0 && src[row + remX] === target) count--;
    }
  }

  // Vertical pass
  for (let x = 0; x < width; x++) {
    let count = 0;
    for (let y = 0; y <= Math.min(radius, height - 1); y++) {
      if (tmp[y * width + x] === target) count++;
    }
    for (let y = 0; y < height; y++) {
      out[y * width + x] = count > 0 ? target : 1 - target;
      const addY = y + radius + 1;
      const remY = y - radius;
      if (addY < height && tmp[addY * width + x] === target) count++;
      if (remY >= 0 && tmp[remY * width + x] === target) count--;
    }
  }
  return out;
}

function morphClose(mask, width, height, radius) {
  if (radius <= 0) return mask;
  const dilated = morphOp1D(mask, width, height, radius, true);
  return morphOp1D(dilated, width, height, radius, false);
}

// ============================================================================
// 2B. SKELETON ENDPOINT T-JOINT / L-CORNER GAP BRIDGING (FOR HAND-DRAWN SKETCHES)
// ============================================================================
function drawThickBridgeLine(mask, width, height, x0, y0, x1, y1, rad = 1) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const cx = Math.round(x0 + ((x1 - x0) * s) / steps);
    const cy = Math.round(y0 + ((y1 - y0) * s) / steps);
    for (let dy = -rad; dy <= rad; dy++) {
      const py = cy + dy;
      if (py < 0 || py >= height) continue;
      const row = py * width;
      for (let dx = -rad; dx <= rad; dx++) {
        const px = cx + dx;
        if (px >= 0 && px < width) mask[row + px] = 1;
      }
    }
  }
}

function thinMaskZhangSuen(src, width, height, maxPasses = 18) {
  const skel = new Uint8Array(src);
  let active = [];
  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      if (skel[row + x]) active.push(row + x);
    }
  }

  const toClear = [];
  for (let pass = 0; pass < maxPasses; pass++) {
    let changed = false;
    for (let sub = 0; sub < 2; sub++) {
      toClear.length = 0;
      for (let i = 0; i < active.length; i++) {
        const idx = active[i];
        if (!skel[idx]) continue;
        const p2 = skel[idx - width];
        const p3 = skel[idx - width + 1];
        const p4 = skel[idx + 1];
        const p5 = skel[idx + width + 1];
        const p6 = skel[idx + width];
        const p7 = skel[idx + width - 1];
        const p8 = skel[idx - 1];
        const p9 = skel[idx - width - 1];

        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
        if (B < 2 || B > 6) continue;

        const A =
          (!p2 && p3 ? 1 : 0) +
          (!p3 && p4 ? 1 : 0) +
          (!p4 && p5 ? 1 : 0) +
          (!p5 && p6 ? 1 : 0) +
          (!p6 && p7 ? 1 : 0) +
          (!p7 && p8 ? 1 : 0) +
          (!p8 && p9 ? 1 : 0) +
          (!p9 && p2 ? 1 : 0);
        if (A !== 1) continue;

        if (sub === 0) {
          if (p2 * p4 * p6 !== 0 || p4 * p6 * p8 !== 0) continue;
        } else {
          if (p2 * p4 * p8 !== 0 || p2 * p6 * p8 !== 0) continue;
        }
        toClear.push(idx);
      }
      if (toClear.length > 0) {
        changed = true;
        for (let k = 0; k < toClear.length; k++) skel[toClear[k]] = 0;
      }
    }
    if (!changed) break;
    active = active.filter((idx) => skel[idx] === 1);
  }
  return { skel, active };
}

function bridgeSketchEndpointGaps(mask, width, height, closing) {
  if (closing <= 0) return mask;

  // Keep only real drawing strokes (area >= 110 px) so faint ruled notebook fragments never cast bridge rays
  const fg = labelComponents(mask, width, height, 1);
  const bigStroke = new Uint8Array(width * height);
  let hasBig = false;
  for (const c of fg.components) {
    if (c.area >= 110) {
      hasBig = true;
    }
  }
  if (!hasBig) return mask;
  const bigIds = new Set(fg.components.filter((c) => c.area >= 110).map((c) => c.id));
  for (let i = 0; i < mask.length; i++) {
    if (bigIds.has(fg.labels[i])) bigStroke[i] = 1;
  }

  // Fill microscopic white graphite pores (area <= 55 px) inside strokes so Zhang-Suen never forms tiny tip-loops,
  // and gently smooth 1-px side bumps so grainy charcoal walls never cast perpendicular side-spurs!
  const pores = labelComponents(bigStroke, width, height, 0);
  const poreIds = new Set(pores.components.filter((c) => !c.touchesBorder && c.area <= 55).map((c) => c.id));
  if (poreIds.size > 0) {
    for (let i = 0; i < bigStroke.length; i++) {
      if (poreIds.has(pores.labels[i])) bigStroke[i] = 1;
    }
  }
  const { skel, active } = thinMaskZhangSuen(bigStroke, width, height, 20);
  const nOff = [-width - 1, -width, -width + 1, 1, width + 1, width, width - 1, -1];

  // Collect genuine skeleton tips (1 neighbor, or 2 mutually 4-adjacent neighbors)
  const tips = [];
  for (let i = 0; i < active.length; i++) {
    const idx = active[i];
    const x = idx % width;
    const y = (idx / width) | 0;
    if (x < 3 || x >= width - 3 || y < 3 || y >= height - 3) continue;
    const nbrs = [];
    for (let k = 0; k < 8; k++) {
      if (skel[idx + nOff[k]]) nbrs.push(idx + nOff[k]);
    }
    if (nbrs.length === 1) {
      tips.push(idx);
    } else if (nbrs.length === 2) {
      const x1 = nbrs[0] % width, y1 = (nbrs[0] / width) | 0;
      const x2 = nbrs[1] % width, y2 = (nbrs[1] / width) | 0;
      if (Math.abs(x1 - x2) + Math.abs(y1 - y2) === 1) tips.push(idx);
    }
  }

  if (tips.length === 0) return mask;

  const out = new Uint8Array(mask);
  const maxGap = Math.max(12, Math.round(Math.max(width, height) * (0.024 + closing * 0.010)));
  const fanRad = [-0.46, -0.23, 0, 0.23, 0.46]; // ~ -26° .. +26°

  for (const tipIdx of tips) {
    const ex = tipIdx % width;
    const ey = (tipIdx / width) | 0;
    // Walk backward along skeleton branch to measure branch length & true stroke direction
    const visited = new Set([tipIdx]);
    const chain = [tipIdx];
    let cur = tipIdx;
    let hitEarlyJunction = false;

    for (let step = 0; step < 24; step++) {
      const nbrs = [];
      for (let k = 0; k < 8; k++) {
        const ni = cur + nOff[k];
        if (skel[ni] && !visited.has(ni)) nbrs.push(ni);
      }
      if (nbrs.length === 0) break;

      if (nbrs.length === 1) {
        visited.add(nbrs[0]);
        chain.push(nbrs[0]);
        cur = nbrs[0];
        continue;
      }

      // Check if multiple 8-neighbors are just a 90° pixel-staircase corner of ONE single curve (all mutually adjacent)
      if (nbrs.length === 2) {
        const x1 = nbrs[0] % width, y1 = (nbrs[0] / width) | 0;
        const x2 = nbrs[1] % width, y2 = (nbrs[1] / width) | 0;
        if (Math.abs(x1 - x2) + Math.abs(y1 - y2) === 1) {
          visited.add(nbrs[0]);
          visited.add(nbrs[1]);
          const cx = cur % width, cy = (cur / width) | 0;
          const nextCur = Math.abs(x1 - cx) + Math.abs(y1 - cy) === 2 ? nbrs[0] : nbrs[1];
          chain.push(nextCur);
          cur = nextCur;
          continue;
        }
      }

      // True diverging multi-branch T/Y-junction: reject only if within <9.5px Euclidean distance (a side thickness bump)
      const jx = cur % width;
      const jy = (cur / width) | 0;
      if (Math.hypot(jx - ex, jy - ey) < 9.5) hitEarlyJunction = true;
      break;
    }

    if (hitEarlyJunction || chain.length < 8) continue;

    // Measure stroke tangent avoiding the very last 2 tip pixels in case of tiny pencil-lift hook
    const headIdx = chain[Math.min(2, chain.length - 1)];
    const hx = headIdx % width;
    const hy = (headIdx / width) | 0;
    const tailIdx = chain[Math.min(chain.length - 1, 16)];
    const tx = tailIdx % width;
    const ty = (tailIdx / width) | 0;
    const vx = hx - tx;
    const vy = hy - ty;
    const vLen = Math.hypot(vx, vy);
    if (vLen < 6.0) continue;

    const baseAng = Math.atan2(vy, vx);
    let bestHit = null;

    for (const dAng of fanRad) {
      const ang = baseAng + dAng;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      let exitedOwnInk = false;
      let gapDist = 0;

      for (let d = 1; d <= maxGap + 10; d++) {
        const rx = Math.round(ex + ca * d);
        const ry = Math.round(ey + sa * d);
        if (rx < 1 || rx >= width - 1 || ry < 1 || ry >= height - 1) break;
        const rIdx = ry * width + rx;

        if (!exitedOwnInk) {
          if (bigStroke[rIdx] === 0) {
            exitedOwnInk = true;
            gapDist = 1;
          } else if (d > 11) {
            // Still inside thick ink -> not pointing into an open gap
            break;
          }
        } else {
          if (bigStroke[rIdx] === 1) {
            // Make sure we hit forward ink (not curving back into our own tail)
            if (Math.hypot(rx - tx, ry - ty) > vLen * 0.9) {
              const score = gapDist + Math.abs(dAng) * 10;
              if (!bestHit || score < bestHit.score) {
                bestHit = { x: rx, y: ry, score };
              }
            }
            break;
          }
          gapDist++;
          if (gapDist > maxGap) break;
        }
      }
    }

    if (bestHit) {
      drawThickBridgeLine(out, width, height, ex, ey, bestHit.x, bestHit.y, 1);
    }
  }

  return out;
}

// Per-component white morphological closing removes thin ruled-notebook hair spurs & graphite speckles cleanly
function traceCleanEnclosedComponent(bgLabels, width, height, comp) {
  const minDim = Math.min(comp.maxX - comp.minX + 1, comp.maxY - comp.minY + 1);
  const rSpur = minDim >= 40 ? 4 : minDim >= 18 ? 3 : minDim >= 10 ? 2 : 0;
  if (rSpur === 0) {
    return traceComponentOuterBoundary(bgLabels, width, height, comp);
  }

  const pad = rSpur + 3;
  const x0 = Math.max(0, comp.minX - pad);
  const y0 = Math.max(0, comp.minY - pad);
  const x1 = Math.min(width - 1, comp.maxX + pad);
  const y1 = Math.min(height - 1, comp.maxY + pad);
  const lw = x1 - x0 + 1;
  const lh = y1 - y0 + 1;

  const localBin = new Uint8Array(lw * lh);
  for (let ly = 0; ly < lh; ly++) {
    const gRow = (y0 + ly) * width;
    const lRow = ly * lw;
    for (let lx = 0; lx < lw; lx++) {
      if (bgLabels[gRow + x0 + lx] === comp.id) localBin[lRow + lx] = 1;
    }
  }

  const cleaned = morphClose(localBin, lw, lh, rSpur);
  const loc = labelComponents(cleaned, lw, lh, 1);
  if (loc.components.length === 0) {
    return traceComponentOuterBoundary(bgLabels, width, height, comp);
  }
  let mainC = loc.components[0];
  for (const c of loc.components) {
    if (c.area > mainC.area) mainC = c;
  }
  const localPts = traceComponentOuterBoundary(loc.labels, lw, lh, mainC);
  return localPts.map(([px, py]) => [px + x0, py + y0]);
}

// ============================================================================
// 3. CONNECTED COMPONENT LABELING & EXACT CRACK-FOLLOWING CONTOUR TRACER
// ============================================================================
function labelComponents(binary, width, height, targetVal) {
  const labels = new Int32Array(width * height);
  const components = []; // { id, area, minX, minY, maxX, maxY, startX, startY, touchesBorder }
  let nextId = 1;
  const queue = new Int32Array(width * height);

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      if (binary[idx] !== targetVal || labels[idx] !== 0) continue;

      const id = nextId++;
      let head = 0;
      let tail = 0;
      queue[tail++] = idx;
      labels[idx] = id;

      let area = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let touchesBorder = false;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % width;
        const cy = (cur / width) | 0;
        area++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        if (cx === 0 || cy === 0 || cx === width - 1 || cy === height - 1) {
          touchesBorder = true;
        }

        // 4-connectivity (clean topological separation of enclosed regions!)
        if (cx > 0) {
          const nIdx = cur - 1;
          if (binary[nIdx] === targetVal && labels[nIdx] === 0) {
            labels[nIdx] = id;
            queue[tail++] = nIdx;
          }
        }
        if (cx < width - 1) {
          const nIdx = cur + 1;
          if (binary[nIdx] === targetVal && labels[nIdx] === 0) {
            labels[nIdx] = id;
            queue[tail++] = nIdx;
          }
        }
        if (cy > 0) {
          const nIdx = cur - width;
          if (binary[nIdx] === targetVal && labels[nIdx] === 0) {
            labels[nIdx] = id;
            queue[tail++] = nIdx;
          }
        }
        if (cy < height - 1) {
          const nIdx = cur + width;
          if (binary[nIdx] === targetVal && labels[nIdx] === 0) {
            labels[nIdx] = id;
            queue[tail++] = nIdx;
          }
        }
      }

      components.push({
        id,
        area,
        minX,
        minY,
        maxX,
        maxY,
        startX: x,
        startY: y,
        touchesBorder
      });
    }
  }

  return { labels, components };
}

function traceComponentOuterBoundary(labels, width, height, comp) {
  // Exact clockwise crack-following along pixel grid corners (0..width, 0..height)
  // Start at top edge of topmost-leftmost pixel (comp.startX, comp.startY)
  // Direction: 0=Right (+x), 1=Down (+y), 2=Left (-x), 3=Up (-y)
  const id = comp.id;
  const isInside = (px, py) =>
    px >= 0 && px < width && py >= 0 && py < height && labels[py * width + px] === id;

  const startVx = comp.startX;
  const startVy = comp.startY;
  let vx = startVx;
  let vy = startVy;
  let dir = 0; // moving right along top edge of (startX, startY), inside is below-right

  const pts = [[vx, vy]];
  const maxSteps = Math.max(64, (comp.area + 4) * 4 + 32);

  const dx = [1, 0, -1, 0];
  const dy = [0, 1, 0, -1];

  for (let step = 0; step < maxSteps; step++) {
    // Advance one grid step in current direction
    vx += dx[dir];
    vy += dy[dir];

    if (vx === startVx && vy === startVy) break;

    // Inspect the two pixels ahead of vertex (vx, vy) along direction `dir`:
    // leftFront = pixel to the left of the forward ray; rightFront = pixel to the right
    let leftIn = false;
    let rightIn = false;
    if (dir === 0) {
      leftIn = isInside(vx, vy - 1);
      rightIn = isInside(vx, vy);
    } else if (dir === 1) {
      leftIn = isInside(vx, vy);
      rightIn = isInside(vx - 1, vy);
    } else if (dir === 2) {
      leftIn = isInside(vx - 1, vy);
      rightIn = isInside(vx - 1, vy - 1);
    } else {
      leftIn = isInside(vx - 1, vy - 1);
      rightIn = isInside(vx, vy - 1);
    }

    let nextDir = dir;
    if (leftIn) {
      nextDir = (dir + 3) & 3; // Turn left
    } else if (!rightIn) {
      nextDir = (dir + 1) & 3; // Turn right
    }

    if (nextDir !== dir) {
      pts.push([vx, vy]);
      dir = nextDir;
    }
  }

  return pts;
}

// ============================================================================
// 4. GEOMETRY HELPERS: AREA, PERIMETER, CONVEX HULL, OBB, RDP, RECTIFICATION
// ============================================================================
export function polygonSignedArea(pts) {
  let a = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    a += x1 * y2 - x2 * y1;
  }
  return a * 0.5;
}

export function polygonArea(pts) {
  return Math.abs(polygonSignedArea(pts));
}

export function polygonPerimeter(pts) {
  let p = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    p += Math.hypot(x2 - x1, y2 - y1);
  }
  return p;
}

export function polygonCentroid(pts) {
  let a = 0;
  let cx = 0;
  let cy = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    const cross = x0 * y1 - x1 * y0;
    a += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(a) < 1e-6) {
    let sx = 0;
    let sy = 0;
    for (const [x, y] of pts) {
      sx += x;
      sy += y;
    }
    return [sx / n, sy / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}

export function pointInPolygon(pt, poly) {
  const [px, py] = pt;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = (yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function convexHull(points) {
  if (points.length <= 3) return points.slice();
  const pts = points.slice().sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function computeMinimumOBB(pts) {
  const hull = convexHull(pts);
  if (hull.length < 3) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    return {
      w,
      h,
      area: w * h,
      angle: 0,
      center: [(minX + maxX) / 2, (minY + maxY) / 2],
      corners: [[minX, minY], [maxX, minY], [maxX, maxY], [minX, maxY]]
    };
  }

  let best = null;
  for (let i = 0; i < hull.length; i++) {
    const [x1, y1] = hull[i];
    const [x2, y2] = hull[(i + 1) % hull.length];
    const edgeAngle = Math.atan2(y2 - y1, x2 - x1);
    const cos = Math.cos(-edgeAngle);
    const sin = Math.sin(-edgeAngle);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [px, py] of hull) {
      const rx = px * cos - py * sin;
      const ry = px * sin + py * cos;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }
    const w = maxX - minX;
    const h = maxY - minY;
    const area = w * h;
    if (!best || area < best.area) {
      // Transform corners back to image coordinates
      const c2 = Math.cos(edgeAngle);
      const s2 = Math.sin(edgeAngle);
      const toWorld = (rx, ry) => [rx * c2 - ry * s2, rx * s2 + ry * c2];
      const corners = [
        toWorld(minX, minY),
        toWorld(maxX, minY),
        toWorld(maxX, maxY),
        toWorld(minX, maxY)
      ];
      const center = toWorld((minX + maxX) / 2, (minY + maxY) / 2);

      // Normalize angle into [-PI/4, +PI/4] so w corresponds to near-horizontal span
      let normAngle = edgeAngle;
      while (normAngle > Math.PI / 4) normAngle -= Math.PI / 2;
      while (normAngle < -Math.PI / 4) normAngle += Math.PI / 2;

      best = { w, h, area, angle: edgeAngle, normAngle, center, corners };
    }
  }

  // Reorder corners cleanly: Top-Left, Top-Right, Bottom-Right, Bottom-Left
  const sorted = orderQuadCorners(best.corners);
  const wTop = Math.hypot(sorted[1][0] - sorted[0][0], sorted[1][1] - sorted[0][1]);
  const wBot = Math.hypot(sorted[2][0] - sorted[3][0], sorted[2][1] - sorted[3][1]);
  const hLeft = Math.hypot(sorted[3][0] - sorted[0][0], sorted[3][1] - sorted[0][1]);
  const hRight = Math.hypot(sorted[2][0] - sorted[1][0], sorted[2][1] - sorted[1][1]);
  const width = (wTop + wBot) * 0.5;
  const height = (hLeft + hRight) * 0.5;
  const topAngle = Math.atan2(sorted[1][1] - sorted[0][1], sorted[1][0] - sorted[0][0]);

  return {
    w: width,
    h: height,
    area: width * height,
    angle: topAngle,
    center: best.center,
    corners: sorted
  };
}

function orderQuadCorners(corners) {
  // Find centroid and sort clockwise starting from top-left
  const cx = corners.reduce((s, p) => s + p[0], 0) / corners.length;
  const cy = corners.reduce((s, p) => s + p[1], 0) / corners.length;
  const sorted = corners
    .slice()
    .sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
  // Rotate array so index 0 has smallest (x + y) -> top-left
  let bestIdx = 0;
  let bestScore = Infinity;
  for (let i = 0; i < sorted.length; i++) {
    const score = sorted[i][0] + sorted[i][1];
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return sorted.slice(bestIdx).concat(sorted.slice(0, bestIdx));
}

function pointToSegmentDist(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function rdpOpen(pts, epsilon) {
  if (pts.length <= 2) return pts.slice();
  let maxDist = -1;
  let maxIdx = 0;
  const start = pts[0];
  const end = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(pts[i], start, end);
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpOpen(pts.slice(0, maxIdx + 1), epsilon);
    const right = rdpOpen(pts.slice(maxIdx), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [start, end];
}

function rdpClosed(pts, epsilon) {
  const n = pts.length;
  if (n <= 3) return pts.slice();

  // Split at the two farthest vertices so corners are preserved cleanly
  let idxA = 0;
  let maxD = -1;
  const step = Math.max(1, Math.floor(n / 60));
  for (let i = 0; i < n; i += step) {
    for (let j = i + 1; j < n; j += step) {
      const d = (pts[i][0] - pts[j][0]) ** 2 + (pts[i][1] - pts[j][1]) ** 2;
      if (d > maxD) {
        maxD = d;
        idxA = i;
      }
    }
  }
  let idxB = (idxA + Math.floor(n / 2)) % n;
  maxD = -1;
  for (let i = 0; i < n; i++) {
    const d = (pts[idxA][0] - pts[i][0]) ** 2 + (pts[idxA][1] - pts[i][1]) ** 2;
    if (d > maxD) {
      maxD = d;
      idxB = i;
    }
  }

  const ordered = pts.slice(idxA).concat(pts.slice(0, idxA));
  const split = (idxB - idxA + n) % n;
  const half1 = ordered.slice(0, split + 1);
  const half2 = ordered.slice(split).concat([ordered[0]]);

  const s1 = rdpOpen(half1, epsilon);
  const s2 = rdpOpen(half2, epsilon);
  let merged = s1.slice(0, -1).concat(s2.slice(0, -1));

  // Only drop strictly collinear duplicate points (preserve smooth curve vertices intact!)
  const pruned = [];
  for (let i = 0; i < merged.length; i++) {
    const prev = merged[(i - 1 + merged.length) % merged.length];
    const cur = merged[i];
    const next = merged[(i + 1) % merged.length];
    const v1x = prev[0] - cur[0];
    const v1y = prev[1] - cur[1];
    const v2x = next[0] - cur[0];
    const v2y = next[1] - cur[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 0.8 || l2 < 0.8) continue;
    const cosA = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    const deg = (Math.acos(cosA) * 180) / Math.PI;
    if (deg < 179.0) pruned.push(cur);
  }
  return pruned.length >= 3 ? pruned : merged;
}

function getVertexAnglesDeg(pts) {
  const n = pts.length;
  const angles = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const v1x = prev[0] - cur[0];
    const v1y = prev[1] - cur[1];
    const v2x = next[0] - cur[0];
    const v2y = next[1] - cur[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    if (l1 < 1e-6 || l2 < 1e-6) {
      angles.push(180);
      continue;
    }
    const cosA = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    angles.push((Math.acos(cosA) * 180) / Math.PI);
  }
  return angles;
}

function rectifyOrthogonalPolygon(pts, baseAngleRad) {
  // Snap every edge of an orthogonal polygon (like an L-shape) cleanly to 0°/90° in rotated frame
  const cos = Math.cos(-baseAngleRad);
  const sin = Math.sin(-baseAngleRad);
  const local = pts.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
  const n = local.length;

  // Classify each edge as horizontal ('H') or vertical ('V')
  const edges = [];
  for (let i = 0; i < n; i++) {
    const a = local[i];
    const b = local[(i + 1) % n];
    const dx = Math.abs(b[0] - a[0]);
    const dy = Math.abs(b[1] - a[1]);
    const dir = dx >= dy ? 'H' : 'V';
    const val = dir === 'H' ? (a[1] + b[1]) * 0.5 : (a[0] + b[0]) * 0.5;
    edges.push({ dir, val });
  }

  // Merge consecutive edges with the same orientation
  const merged = [];
  for (const e of edges) {
    if (merged.length > 0 && merged[merged.length - 1].dir === e.dir) {
      merged[merged.length - 1].val = (merged[merged.length - 1].val + e.val) * 0.5;
    } else {
      merged.push({ ...e });
    }
  }
  if (merged.length > 1 && merged[0].dir === merged[merged.length - 1].dir) {
    merged[0].val = (merged[0].val + merged[merged.length - 1].val) * 0.5;
    merged.pop();
  }
  if (merged.length < 4 || merged.length % 2 !== 0) return pts;

  // Intersect consecutive alternating H/V lines
  const rectLocal = [];
  for (let i = 0; i < merged.length; i++) {
    const e1 = merged[i];
    const e2 = merged[(i + 1) % merged.length];
    if (e1.dir === e2.dir) return pts;
    const x = e1.dir === 'V' ? e1.val : e2.val;
    const y = e1.dir === 'H' ? e1.val : e2.val;
    rectLocal.push([x, y]);
  }

  // Rotate back to world coordinates
  const c2 = Math.cos(baseAngleRad);
  const s2 = Math.sin(baseAngleRad);
  return rectLocal.map(([rx, ry]) => [rx * c2 - ry * s2, rx * s2 + ry * c2]);
}

function offsetPolygonOutward(pts, delta) {
  if (!delta || pts.length < 3) return pts;
  const signed = polygonSignedArea(pts);
  // In screen coordinates (+x right, +y down), clockwise polygon has POSITIVE signedArea
  const sign = signed >= 0 ? 1 : -1;
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    let dx1 = cur[0] - prev[0];
    let dy1 = cur[1] - prev[1];
    const l1 = Math.hypot(dx1, dy1) || 1;
    dx1 /= l1;
    dy1 /= l1;

    let dx2 = next[0] - cur[0];
    let dy2 = next[1] - cur[1];
    const l2 = Math.hypot(dx2, dy2) || 1;
    dx2 /= l2;
    dy2 /= l2;

    // Outward normal for CW (+y down) is (dy, -dx)
    const nx1 = sign * dy1;
    const ny1 = -sign * dx1;
    const nx2 = sign * dy2;
    const ny2 = -sign * dx2;

    let bx = nx1 + nx2;
    let by = ny1 + ny2;
    const bl = Math.hypot(bx, by);
    if (bl < 0.2) {
      out.push([cur[0] + nx1 * delta, cur[1] + ny1 * delta]);
    } else {
      bx /= bl;
      by /= bl;
      const dot = Math.max(0.45, bx * nx1 + by * ny1);
      const d = Math.min(delta * 2, delta / dot);
      out.push([cur[0] + bx * d, cur[1] + by * d]);
    }
  }
  return out;
}

function chaikinSmoothOpen(pts, iterations = 2) {
  let cur = pts.slice();
  for (let it = 0; it < iterations; it++) {
    if (cur.length < 3) break;
    const next = [cur[0]];
    for (let i = 0; i < cur.length - 1; i++) {
      const a = cur[i];
      const b = cur[i + 1];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    next.push(cur[cur.length - 1]);
    cur = next;
  }
  return cur;
}

function chaikinSmoothClosed(pts, iterations = 2) {
  let cur = pts.slice();
  for (let it = 0; it < iterations; it++) {
    if (cur.length < 3) break;
    const next = [];
    const n = cur.length;
    for (let i = 0; i < n; i++) {
      const a = cur[i];
      const b = cur[(i + 1) % n];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    cur = next;
  }
  return cur;
}

function sampleSpanByTurnAngle(spanPts, minAngleDeg, closed = false, minStepPx = 2.5) {
  if (spanPts.length <= 2) return spanPts.slice();
  const threshold = Math.max(2, Math.min(45, minAngleDeg));
  const out = [spanPts[0]];
  let lastKeptDir = null;

  const limit = closed ? spanPts.length : spanPts.length - 1;
  for (let i = 1; i < limit; i++) {
    const prevKept = out[out.length - 1];
    const b = spanPts[i];
    const c = spanPts[(i + 1) % spanPts.length];
    const l1 = Math.hypot(b[0] - prevKept[0], b[1] - prevKept[1]);
    const l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (l1 < minStepPx || l2 < 0.8) continue;

    const dir1 = lastKeptDir !== null ? lastKeptDir : Math.atan2(b[1] - prevKept[1], b[0] - prevKept[0]);
    const dir2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let dTheta = Math.abs(dir2 - dir1);
    if (dTheta > Math.PI) dTheta = 2 * Math.PI - dTheta;
    const turnDeg = (dTheta * 180) / Math.PI;

    if (turnDeg >= threshold) {
      out.push(b);
      lastKeptDir = dir2;
    }
  }

  if (!closed) {
    out.push(spanPts[spanPts.length - 1]);
  }
  return out;
}

// Collapse short hand-drawn corner chamfers (2 close dots around 1 blunt marker corner) into the exact intersection apex
function collapseBluntCornerChamfers(pts, perim, tol) {
  let cur = pts.slice();
  const maxRel = 0.28 + tol * 0.032; // at tol=5 -> 0.44 of shorter neighbor
  const maxPerimFrac = 0.038 + tol * 0.0065; // at tol=5 -> 7.05% of perimeter

  for (let pass = 0; pass < 4; pass++) {
    const n = cur.length;
    if (n <= 3) break;
    let merged = false;

    for (let i = 0; i < n; i++) {
      const iPrev = (i - 1 + n) % n;
      const iNext = (i + 1) % n;
      const iNext2 = (i + 2) % n;
      const P = cur[iPrev];
      const A = cur[i];
      const B = cur[iNext];
      const Q = cur[iNext2];

      const lAB = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const lPA = Math.hypot(A[0] - P[0], A[1] - P[1]);
      const lBQ = Math.hypot(Q[0] - B[0], Q[1] - B[1]);

      if (lAB > perim * maxPerimFrac) continue;
      if (lAB > Math.min(lPA, lBQ) * maxRel) continue;

      // Check angle between incoming edge (P->A) and outgoing edge (B->Q)
      const d1x = A[0] - P[0];
      const d1y = A[1] - P[1];
      const d2x = Q[0] - B[0];
      const d2y = Q[1] - B[1];
      if (lPA < 1e-4 || lBQ < 1e-4) continue;
      const cosT = Math.max(-1, Math.min(1, (d1x * d2x + d1y * d2y) / (lPA * lBQ)));
      const turnDeg = (Math.acos(cosT) * 180) / Math.PI;
      if (turnDeg < 22 || turnDeg > 158) continue;

      // Compute exact line-line intersection of (P->A) and (B->Q)
      const det = d1x * d2y - d1y * d2x;
      if (Math.abs(det) < 1e-5) continue;
      const t = ((B[0] - P[0]) * d2y - (B[1] - P[1]) * d2x) / det;
      const ix = P[0] + t * d1x;
      const iy = P[1] + t * d1y;

      const midX = (A[0] + B[0]) * 0.5;
      const midY = (A[1] + B[1]) * 0.5;
      const distMid = Math.hypot(ix - midX, iy - midY);
      const distA = Math.hypot(ix - A[0], iy - A[1]);
      const distB = Math.hypot(ix - B[0], iy - B[1]);

      // Accept only if intersection sits cleanly right at the real corner apex
      if (distMid <= Math.max(12, lAB * 1.65) && distA <= Math.max(18, lAB * 2.1) && distB <= Math.max(18, lAB * 2.1)) {
        const nextPts = [];
        for (let k = 0; k < n; k++) {
          if (k === i) {
            nextPts.push([ix, iy]);
          } else if (k === iNext) {
            continue;
          } else {
            nextPts.push(cur[k]);
          }
        }
        cur = nextPts;
        merged = true;
        break;
      }
    }
    if (!merged) break;
  }
  return cur;
}

// Compute macroscopic turn angle & corner apex height at vertex i by walking lookDist px backward & forward
function computeMacroTurnInfo(pts, idx, lookDist) {
  const n = pts.length;
  const cur = pts[idx];

  let backPt = pts[(idx - 1 + n) % n];
  let dBack = 0;
  for (let step = 1; step < n; step++) {
    const pA = pts[(idx - step + 1 + n) % n];
    const pB = pts[(idx - step + n) % n];
    const segLen = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
    if (dBack + segLen >= lookDist && segLen > 1e-6) {
      const t = (lookDist - dBack) / segLen;
      backPt = [pA[0] + (pB[0] - pA[0]) * t, pA[1] + (pB[1] - pA[1]) * t];
      break;
    }
    dBack += segLen;
    backPt = pB;
  }

  let fwdPt = pts[(idx + 1) % n];
  let dFwd = 0;
  for (let step = 1; step < n; step++) {
    const pA = pts[(idx + step - 1) % n];
    const pB = pts[(idx + step) % n];
    const segLen = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
    if (dFwd + segLen >= lookDist && segLen > 1e-6) {
      const t = (lookDist - dFwd) / segLen;
      fwdPt = [pA[0] + (pB[0] - pA[0]) * t, pA[1] + (pB[1] - pA[1]) * t];
      break;
    }
    dFwd += segLen;
    fwdPt = pB;
  }

  const v1x = cur[0] - backPt[0];
  const v1y = cur[1] - backPt[1];
  const v2x = fwdPt[0] - cur[0];
  const v2y = fwdPt[1] - cur[1];
  const l1 = Math.hypot(v1x, v1y);
  const l2 = Math.hypot(v2x, v2y);
  if (l1 < 2 || l2 < 2) return { turnDeg: 0, cornerHeight: 0 };
  const cosT = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
  return {
    turnDeg: (Math.acos(cosT) * 180) / Math.PI,
    cornerHeight: pointToSegmentDist(cur, backPt, fwdPt)
  };
}

function computeMacroTurnDeg(pts, idx, lookDist) {
  return computeMacroTurnInfo(pts, idx, lookDist).turnDeg;
}

function simplifyByMinAngle(pts, minAngleDeg, tolerance = 5) {
  if (pts.length <= 3) return pts.slice();
  const threshold = Math.max(2, Math.min(45, minAngleDeg));
  const tol = Math.max(1, Math.min(15, tolerance));
  const perim = polygonPerimeter(pts);
  const minCornerSeg = tol >= 3 ? Math.max(5, Math.min(24, perim * (0.0045 + tol * 0.0024))) : 2.0;
  const lookDist = Math.max(10, Math.min(36, perim * 0.032));
  const wideLookDist = Math.max(lookDist, Math.min(perim * 0.13, lookDist * 1.85));
  const minCornerHeight = lookDist * (0.11 + tol * 0.016);

  // Step 1: Identify true macroscopic sharp corners (multi-scale check rejects charcoal shading waves along straight bars!)
  const n = pts.length;
  const turnAt = new Float32Array(n);
  const wideTurnAt = new Float32Array(n);
  const heightAt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const info = computeMacroTurnInfo(pts, i, lookDist);
    turnAt[i] = info.turnDeg;
    heightAt[i] = info.cornerHeight;
    wideTurnAt[i] = wideLookDist > lookDist + 2 ? computeMacroTurnInfo(pts, i, wideLookDist).turnDeg : info.turnDeg;
  }
  const sharpIndices = [];
  for (let i = 0; i < n; i++) {
    if (turnAt[i] < 34 || wideTurnAt[i] < 24 || heightAt[i] < minCornerHeight) continue;
    const prevIdx = (i - 1 + n) % n;
    const nextIdx = (i + 1) % n;
    const prevNear = Math.hypot(pts[i][0] - pts[prevIdx][0], pts[i][1] - pts[prevIdx][1]) < lookDist;
    const nextNear = Math.hypot(pts[i][0] - pts[nextIdx][0], pts[i][1] - pts[nextIdx][1]) < lookDist;
    const prevT = turnAt[prevIdx];
    const nextT = turnAt[nextIdx];
    if ((prevNear && turnAt[i] < prevT) || (nextNear && turnAt[i] < nextT)) continue;
    if (prevNear && nextNear && prevT > turnAt[i] * 0.85 && nextT > turnAt[i] * 0.85 && turnAt[i] < 52) continue;
    if (sharpIndices.length > 0) {
      const lastPt = pts[sharpIndices[sharpIndices.length - 1]];
      if (Math.hypot(pts[i][0] - lastPt[0], pts[i][1] - lastPt[1]) < lookDist * 0.7) {
        if (turnAt[i] > turnAt[sharpIndices[sharpIndices.length - 1]]) {
          sharpIndices[sharpIndices.length - 1] = i;
        }
        continue;
      }
    }
    sharpIndices.push(i);
  }

  // Case A: Pure smooth closed curve (circle, oval, organic flower — NO sharp corners!)
  const minStepPx = Math.max(2.2, 1.4 + tol * 0.48);
  const curveRdpEps = 0.25 + tol * 0.24; // keeps curves super faithful with minimum redundant control points
  if (sharpIndices.length === 0) {
    const smooth = chaikinSmoothClosed(pts, 2);
    const sampled = sampleSpanByTurnAngle(smooth, threshold, true, minStepPx);
    const clean = rdpClosed(sampled.length >= 6 ? sampled : smooth, curveRdpEps);
    return clean.length >= 6 ? clean : sampled;
  }

  // Case B: Shape with sharp corners (straight hand-drawn edges stay 100% straight; genuine curves stay smooth!)
  const result = [];
  let hasAnyCurvedSpan = false;
  const k = sharpIndices.length;
  // Tolerance controls how much hand-wobble is flattened to a straight edge vs treated as a real curve
  const curveMinPx = 3.2 + tol * 1.25;             // at tol=5 -> 9.45 px
  const curveMinRatio = 0.018 + tol * 0.0068;      // at tol=5 -> 5.2% of chord

  for (let s = 0; s < k; s++) {
    const startIdx = sharpIndices[s];
    const endIdx = sharpIndices[(s + 1) % k];

    const span = [];
    let idx = startIdx;
    for (let guard = 0; guard <= n; guard++) {
      span.push(pts[idx]);
      if (idx === endIdx && guard > 0) break;
      idx = (idx + 1) % n;
    }

    const startPt = span[0];
    const endPt = span[span.length - 1];
    const chordLen = Math.hypot(endPt[0] - startPt[0], endPt[1] - startPt[1]);
    let maxDev = 0;
    for (let j = 1; j < span.length - 1; j++) {
      const d = pointToSegmentDist(span[j], startPt, endPt);
      if (d > maxDev) maxDev = d;
    }

    const isCurvedSpan = span.length >= 4 && maxDev > Math.max(curveMinPx, chordLen * curveMinRatio);
    let processedSpan;
    if (isCurvedSpan) {
      hasAnyCurvedSpan = true;
      const smoothed = chaikinSmoothOpen(span, 2);
      const angSampled = sampleSpanByTurnAngle(smoothed, threshold, false, minStepPx);
      processedSpan = rdpOpen(angSampled, curveRdpEps);
    } else {
      // Straight span between sharp corners: cleanly simplify hand wobble!
      const straightEps = Math.max(2.5, chordLen * (0.012 + tol * 0.0055));
      processedSpan = rdpOpen(span, straightEps);
    }

    for (let j = 0; j < processedSpan.length - 1; j++) {
      result.push(processedSpan[j]);
    }
  }

  let kept = result.length >= 3 ? result : pts.slice();

  // Collapse blunt hand-drawn corner chamfers into exact apex corners
  if (!hasAnyCurvedSpan && kept.length <= 20) {
    kept = collapseBluntCornerChamfers(kept, perim, tol);
  }

  // Universal micro-cluster cleanup: merge redundant double-dots (< minVertDist) on both straight and curved shapes!
  const minVertDist = tol >= 2 ? Math.max(4.5, Math.min(16, perim * (0.0038 + tol * 0.0014))) : 2.0;
  const maxMergeErr = 1.4 + tol * 0.42;
  for (let pass = 0; pass < 4; pass++) {
    if (kept.length <= 3) break;
    let changed = false;
    for (let i = 0; i < kept.length; i++) {
      const m = kept.length;
      if (m <= 3) break;
      const prev = kept[(i - 1 + m) % m];
      const cur = kept[i];
      const next = kept[(i + 1) % m];
      const l1 = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]);
      const l2 = Math.hypot(next[0] - cur[0], next[1] - cur[1]);
      const dropErr = pointToSegmentDist(cur, prev, next);
      if ((Math.min(l1, l2) < minVertDist && dropErr <= maxMergeErr * 1.35) || dropErr <= 0.85 + tol * 0.16) {
        kept.splice(i, 1);
        changed = true;
        break;
      }
    }
    if (!changed) break;
  }

  if (!hasAnyCurvedSpan && kept.length <= 18) {
    kept = collapseBluntCornerChamfers(kept, perim, tol);
  }

  return kept;
}

// ============================================================================
// 4B. TRUE CIRCULAR ARCS + LINES FITTER (G0-exact endpoints + DXF Bulge)
// ============================================================================
function tryFitLineOrArc(span, i0, i1, tol) {
  const A = span[i0];
  const B = span[i1];
  const dx = B[0] - A[0];
  const dy = B[1] - A[1];
  const L = Math.hypot(dx, dy);
  if (L < 1e-4) return null;

  // 1) Check straight line fit with stricter tolerance so gentle organic curves prefer true ARCs over flat lines!
  const lineTol = tol * 0.42;
  let maxLineErr = 0;
  for (let k = i0 + 1; k < i1; k++) {
    const d = pointToSegmentDist(span[k], A, B);
    if (d > maxLineErr) maxLineErr = d;
  }
  if (maxLineErr <= lineTol) {
    return { type: 'line', p1: A, p2: B, bulgeScreen: 0 };
  }

  if (i1 - i0 < 2) return null;

  // 2) Exact endpoint-passing least-squares circular arc fit along perpendicular bisector of AB
  const mx = (A[0] + B[0]) * 0.5;
  const my = (A[1] + B[1]) * 0.5;
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const halfLSq = (L * L) * 0.25;

  let num = 0;
  let den = 0;
  for (let k = i0 + 1; k < i1; k++) {
    const qx = span[k][0] - mx;
    const qy = span[k][1] - my;
    const u = qx * nx + qy * ny;
    const v = qx * ux + qy * uy;
    num += u * (u * u + v * v - halfLSq);
    den += 2 * u * u;
  }
  if (den < 1e-6) {
    return maxLineErr <= tol ? { type: 'line', p1: A, p2: B, bulgeScreen: 0 } : null;
  }

  const h = num / den;
  const cx = mx + h * nx;
  const cy = my + h * ny;
  const r = Math.hypot(A[0] - cx, A[1] - cy);

  // Huge flat radius -> cleanly accept as a straight line if within tolerance
  if (!Number.isFinite(r) || r < 2 || r > Math.max(4000, L * 35)) {
    return maxLineErr <= tol ? { type: 'line', p1: A, p2: B, bulgeScreen: 0 } : null;
  }

  // Verify every interior point lies within radial tolerance `tol`
  let maxArcErr = 0;
  for (let k = i0 + 1; k < i1; k++) {
    const err = Math.abs(Math.hypot(span[k][0] - cx, span[k][1] - cy) - r);
    if (err > maxArcErr) maxArcErr = err;
    if (err > tol) return null;
  }

  // Determine true signed sweep angle in screen coords (+Y down) using the middle point of the span
  const a1 = Math.atan2(A[1] - cy, A[0] - cx);
  const a2 = Math.atan2(B[1] - cy, B[0] - cx);
  const midPt = span[(i0 + i1) >> 1];
  const aMid = Math.atan2(midPt[1] - cy, midPt[0] - cx);

  const normPos = (ang) => {
    let x = ang % (Math.PI * 2);
    if (x < 0) x += Math.PI * 2;
    return x;
  };
  const cwSweep = normPos(a2 - a1);        // positive angle in screen coords (+Y down -> visually clockwise)
  const cwMid = normPos(aMid - a1);
  const ccwSweep = cwSweep - Math.PI * 2;  // negative angle in screen coords (visually counter-clockwise)
  const sweepScreen = cwMid <= cwSweep ? cwSweep : ccwSweep;

  // Guard against degenerate >250° wraps on noisy spans and check angular monotonicity
  if (Math.abs(sweepScreen) > (250 * Math.PI) / 180) return null;

  // Verify points progress monotonically along the chosen arc direction (prevents folding back on S-curves!)
  const dir = sweepScreen >= 0 ? 1 : -1;
  let prevProg = 0;
  for (let k = i0 + 1; k <= i1; k++) {
    const ak = Math.atan2(span[k][1] - cy, span[k][0] - cx);
    const prog = dir > 0 ? normPos(ak - a1) : normPos(a1 - ak);
    if (prog < prevProg - 0.18 || prog > Math.abs(sweepScreen) + 0.18) return null;
    prevProg = prog;
  }

  const bulgeScreen = Math.tan(sweepScreen * 0.25);
  return {
    type: 'arc',
    p1: A,
    p2: B,
    cx,
    cy,
    r,
    sweepScreen,
    bulgeScreen,
    largeArc: Math.abs(sweepScreen) > Math.PI ? 1 : 0,
    sweepFlag: sweepScreen >= 0 ? 1 : 0
  };
}

export function fitArcsAndLinesToContour(rawPts, minCurveAngleDeg = 10, tolerance = 5) {
  if (!rawPts || rawPts.length < 3) return [];
  const perim = polygonPerimeter(rawPts);
  // Pre-smooth staircase cleanly while preserving sharp corners
  const baseEps = Math.max(0.75, Math.min(2.0, perim * 0.0014));
  const cleaned = rdpClosed(rawPts, baseEps);
  const lookDist = Math.max(10, Math.min(24, perim * 0.028));
  const n = cleaned.length;

  // Detect sharp corners
  const turnAt = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    turnAt[i] = computeMacroTurnDeg(cleaned, i, lookDist);
  }

  const splitIndices = [];
  for (let i = 0; i < n; i++) {
    const prevIdx = (i - 1 + n) % n;
    const nextIdx = (i + 1) % n;
    const prevNear = Math.hypot(cleaned[i][0] - cleaned[prevIdx][0], cleaned[i][1] - cleaned[prevIdx][1]) < lookDist;
    const nextNear = Math.hypot(cleaned[i][0] - cleaned[nextIdx][0], cleaned[i][1] - cleaned[nextIdx][1]) < lookDist;
    const isSharp =
      turnAt[i] >= 40 &&
      !(prevNear && turnAt[i] < turnAt[prevIdx]) &&
      !(nextNear && turnAt[i] < turnAt[nextIdx]) &&
      !(prevNear && nextNear && turnAt[prevIdx] > turnAt[i] * 0.85 && turnAt[nextIdx] > turnAt[i] * 0.85 && turnAt[i] < 55);
    if (isSharp) splitIndices.push(i);
  }

  // Tolerance scales directly with the user's Tolerance slider (1..15)
  const tol = Math.max(0.8, Math.min(8.0, perim * 0.00045 * tolerance * (minCurveAngleDeg / 10)));

  const fitOpenSpan = (span) => {
    const segs = [];
    let i = 0;
    const m = span.length;
    while (i < m - 1) {
      // Binary/greedy search for the longest valid line or circular arc starting at i
      let bestEnd = i + 1;
      let bestSeg = { type: 'line', p1: span[i], p2: span[i + 1], bulgeScreen: 0 };
      let lo = i + 1;
      let hi = m - 1;

      // Scan forward with exponential doubling + binary refinement for fast & accurate maximal arc fitting
      let step = 1;
      let probe = Math.min(m - 1, i + 2);
      while (probe <= m - 1) {
        const cand = tryFitLineOrArc(span, i, probe, tol);
        if (cand) {
          bestEnd = probe;
          bestSeg = cand;
          if (probe === m - 1) break;
          lo = probe;
          step = Math.min(step * 2, 16);
          probe = Math.min(m - 1, probe + step);
        } else {
          hi = probe - 1;
          // Refine between lo and hi
          let l = lo + 1;
          let r = hi;
          while (l <= r) {
            const mid = (l + r) >> 1;
            const cMid = tryFitLineOrArc(span, i, mid, tol);
            if (cMid) {
              bestEnd = mid;
              bestSeg = cMid;
              l = mid + 1;
            } else {
              r = mid - 1;
            }
          }
          break;
        }
      }

      segs.push(bestSeg);
      i = bestEnd;
    }
    return segs;
  };

  // Smooth curve spans gently (2 Chaikin passes) before arc fitting so pixel noise becomes clean circular arcs!
  const allSegs = [];
  if (splitIndices.length === 0) {
    const smooth = chaikinSmoothClosed(cleaned, 2);
    // Close the loop explicitly for open-span fitter
    const closedLoop = smooth.concat([smooth[0]]);
    allSegs.push(...fitOpenSpan(closedLoop));
  } else {
    const k = splitIndices.length;
    for (let s = 0; s < k; s++) {
      const startIdx = splitIndices[s];
      const endIdx = splitIndices[(s + 1) % k];
      const span = [];
      let idx = startIdx;
      for (let guard = 0; guard <= n; guard++) {
        span.push(cleaned[idx]);
        if (idx === endIdx && guard > 0) break;
        idx = (idx + 1) % n;
      }
      const startPt = span[0];
      const endPt = span[span.length - 1];
      const chordLen = Math.hypot(endPt[0] - startPt[0], endPt[1] - startPt[1]);
      let maxDev = 0;
      for (let j = 1; j < span.length - 1; j++) {
        const d = pointToSegmentDist(span[j], startPt, endPt);
        if (d > maxDev) maxDev = d;
      }
      if (span.length >= 4 && maxDev > Math.max(3.2 + tolerance * 1.25, chordLen * (0.018 + tolerance * 0.0068))) {
        const smooth = chaikinSmoothOpen(span, 2);
        allSegs.push(...fitOpenSpan(smooth));
      } else {
        allSegs.push({ type: 'line', p1: startPt, p2: endPt, bulgeScreen: 0 });
      }
    }
  }

  // Merge consecutive near-collinear line segments so inflection zones never fragment into tiny lines
  const merged = [];
  for (const sg of allSegs) {
    if (
      merged.length > 0 &&
      merged[merged.length - 1].type === 'line' &&
      sg.type === 'line'
    ) {
      const prev = merged[merged.length - 1];
      const d = pointToSegmentDist(prev.p2, prev.p1, sg.p2);
      if (d <= Math.max(1.2, tol * 0.85)) {
        prev.p2 = sg.p2;
        continue;
      }
    }
    merged.push({ ...sg });
  }
  if (
    merged.length > 2 &&
    merged[0].type === 'line' &&
    merged[merged.length - 1].type === 'line'
  ) {
    const first = merged[0];
    const last = merged[merged.length - 1];
    if (pointToSegmentDist(first.p1, last.p1, first.p2) <= Math.max(1.2, tol * 0.85)) {
      last.p2 = first.p2;
      merged.shift();
    }
  }

  return merged;
}

function classifyAndRectifyContour(rawPts, options) {
  const {
    minCurveAngleDeg = 10,
    tolerance = 5,
    rectify90 = true,
    autoCircle = true,
    arcsAndLines = false,
    autoLevel = true,
    expandHalfStrokePx
  } = options;
  const area = polygonArea(rawPts);
  const hull = convexHull(rawPts);
  const hullPerim = polygonPerimeter(hull);
  const perim = hullPerim > 1 ? hullPerim : polygonPerimeter(rawPts);
  const centroid = polygonCentroid(rawPts);
  const obb = computeMinimumOBB(rawPts);

  // 1. Tolerance-aware RDP removes 1-pixel staircase while keeping sharp corners & genuine curves
  const baseEps = Math.max(0.85, Math.min(5.5, perim * 0.00055 * tolerance));
  const rdpPts = rdpClosed(rawPts, baseEps);
  let simp = simplifyByMinAngle(rdpPts, minCurveAngleDeg, tolerance);

  // 2. Circle detection check (only active when autoCircle is enabled!)
  const circularity = (4 * Math.PI * area) / (hullPerim * hullPerim + 1e-6);
  let sumR = 0;
  const dists = rawPts.map(([x, y]) => {
    const d = Math.hypot(x - centroid[0], y - centroid[1]);
    sumR += d;
    return d;
  });
  const meanR = sumR / rawPts.length;
  let varR = 0;
  for (const d of dists) varR += (d - meanR) ** 2;
  const radCV = Math.sqrt(varR / rawPts.length) / (meanR + 1e-6);
  const circleAreaRatio = area / (Math.PI * meanR * meanR + 1e-6);

  // Reference RDP at ~14° to distinguish true circles from hexagons regardless of current curve-angle slider
  const refSimp = simplifyByMinAngle(rdpClosed(rawPts, Math.max(1.8, perim * 0.008)), 14);
  const isTrueCircle =
    autoCircle &&
    ((circularity > 0.935 && radCV < 0.055 && circleAreaRatio > 0.9 && circleAreaRatio < 1.1) ||
      (circularity > 0.87 && radCV < 0.065 && refSimp.length >= 8 && circleAreaRatio > 0.88 && circleAreaRatio < 1.12));

  if (isTrueCircle) {
    const adjR = meanR + (expandHalfStrokePx || 0);
    const circlePts = [];
    const segs = 48;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      circlePts.push([centroid[0] + Math.cos(a) * adjR, centroid[1] + Math.sin(a) * adjR]);
    }
    return {
      kind: 'circle',
      confidence: Math.min(99, Math.max(85, Math.round((1 - radCV * 3.5) * 100))),
      pointsPx: circlePts,
      circlePx: { cx: centroid[0], cy: centroid[1], r: adjR },
      obbW: adjR * 2,
      obbH: adjR * 2,
      angleDeg: 0
    };
  }

  if (expandHalfStrokePx > 0.2) {
    simp = offsetPolygonOutward(simp, expandHalfStrokePx);
  }
  const angles = getVertexAnglesDeg(simp);
  const rectFill = area / (obb.area + 1e-6);

  // Check if shape is a true Square or Rectangle (stricter angle check when rectify90 is OFF so sloped quads stay TRAPECIO!)
  const angleTol = rectify90 ? 16 : 6;
  const allNear90 = simp.length === 4 && angles.every((a) => a >= 90 - angleTol && a <= 90 + angleTol);
  const stronglyRectangular =
    (allNear90 && rectFill >= 0.87) ||
    (rectify90 && rectFill >= 0.935 && simp.length >= 4 && simp.length <= 6 && angles.filter((a) => a >= 72 && a <= 108).length >= 3);

  if (stronglyRectangular) {
    const w = obb.w + (expandHalfStrokePx || 0) * 2;
    const h = obb.h + (expandHalfStrokePx || 0) * 2;
    const aspect = Math.min(w, h) / Math.max(w, h);
    const isSquare = aspect >= 0.88;
    let angleRad = obb.angle;
    const degTilt = ((angleRad * 180) / Math.PI + 360) % 90;
    const tiltFromAxis = Math.min(degTilt, 90 - degTilt);

    if (autoLevel && tiltFromAxis <= 15) {
      angleRad = 0;
    }

    let finalPts = simp;
    if (rectify90) {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const c = Math.cos(angleRad);
      const s = Math.sin(angleRad);
      const [cx, cy] = obb.center;
      const localCorners = [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh]
      ];
      finalPts = localCorners.map(([lx, ly]) => [cx + lx * c - ly * s, cy + lx * s + ly * c]);
    } else {
      finalPts = orderQuadCorners(simp.length === 4 ? simp : obb.corners);
    }

    return {
      kind: isSquare ? 'square' : 'rectangle',
      confidence: Math.min(99, Math.max(75, Math.round(rectFill * 100))),
      pointsPx: finalPts,
      circlePx: null,
      obbW: w,
      obbH: h,
      angleDeg: rectify90 ? (angleRad * 180) / Math.PI : 0
    };
  }

  // 3. Triangle (3 vertices)
  if (simp.length === 3) {
    return {
      kind: 'triangle',
      confidence: 94,
      pointsPx: simp,
      circlePx: null,
      obbW: obb.w,
      obbH: obb.h,
      angleDeg: 0
    };
  }

  // 4. General Quad / Trapezoid (4 vertices, non-90°)
  if (simp.length === 4) {
    return {
      kind: 'quad',
      confidence: 90,
      pointsPx: orderQuadCorners(simp),
      circlePx: null,
      obbW: obb.w,
      obbH: obb.h,
      angleDeg: 0
    };
  }

  // 5. Orthogonal / L-Shape Polygon (only when >= 80% of corners are truly ~90°)
  const orthoCorners = angles.filter((a) => a >= 72 && a <= 108).length;
  if (simp.length >= 6 && simp.length <= 16 && orthoCorners / simp.length >= 0.8) {
    let baseAngle = obb.angle;
    const degTilt = ((baseAngle * 180) / Math.PI + 360) % 90;
    const tiltFromAxis = Math.min(degTilt, 90 - degTilt);
    if (autoLevel && tiltFromAxis <= 15) baseAngle = 0;

    const finalPts = rectify90 ? rectifyOrthogonalPolygon(simp, baseAngle) : simp;
    const finalObb = computeMinimumOBB(finalPts);
    return {
      kind: finalPts.length === 6 ? 'lshape' : 'orthoPoly',
      confidence: Math.min(96, Math.round((orthoCorners / simp.length) * 100)),
      pointsPx: finalPts,
      circlePx: null,
      obbW: finalObb.w,
      obbH: finalObb.h,
      angleDeg: (baseAngle * 180) / Math.PI
    };
  }

  // 6. Named Polygons (or Arcs & Lines smooth CAD representation when arcsAndLines is ON AND real arcs exist!)
  let segmentsPx = null;
  if (arcsAndLines) {
    const fitted = fitArcsAndLinesToContour(rawPts, minCurveAngleDeg, tolerance);
    if (fitted.length >= 2 && fitted.some((sg) => sg.type === 'arc')) {
      segmentsPx = fitted;
      simp = fitted.map((seg) => seg.p1);
    }
  }

  const nVerts = simp.length;
  const polyKind =
    segmentsPx && segmentsPx.some((sg) => sg.type === 'arc')
      ? 'arcline'
      : nVerts === 5
      ? 'pentagon'
      : nVerts === 6
      ? 'hexagon'
      : nVerts === 8
      ? 'octagon'
      : 'polygon';

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const bboxSrc = segmentsPx ? rawPts : simp;
  for (const [x, y] of bboxSrc) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  return {
    kind: polyKind,
    confidence: Math.min(95, Math.max(82, Math.round(92 - Math.abs(nVerts - 6)))),
    pointsPx: simp,
    segmentsPx,
    circlePx: null,
    obbW: maxX - minX,
    obbH: maxY - minY,
    angleDeg: 0
  };
}

// ============================================================================
// 5. MAIN IMAGE DETECTION ENTRY POINT
// ============================================================================
export function detectShapesFromCanvas(canvas, options = {}) {
  const {
    mode = 'sketch',
    sensitivity = 14,
    closing = 2,
    tolerance = 5,
    minCurveAngleDeg = 10,
    minAreaPct = 0.15,
    rectify90 = true,
    autoCircle = true,
    arcsAndLines = false,
    autoLevel = true,
    invert = false
  } = options;

  const srcW = canvas.width;
  const srcH = canvas.height;

  // Downscale large phone/camera photos to <= 1100px (never upscale smaller images so fine pencil tips stay crisp!)
  const maxDim = 1100;
  const workScale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(32, Math.round(srcW * workScale));
  const h = Math.max(32, Math.round(srcH * workScale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = w;
  workCanvas.height = h;
  const wCtx = workCanvas.getContext('2d', { willReadFrequently: true });
  wCtx.drawImage(canvas, 0, 0, w, h);
  const imgData = wCtx.getImageData(0, 0, w, h);

  const gray = toGrayscaleBlurred(imgData.data, w, h);
  let mask = computeAdaptiveMask(gray, w, h, { mode, sensitivity, invert });
  mask = morphClose(mask, w, h, closing);
  if (mode === 'sketch' && closing > 0) {
    mask = bridgeSketchEndpointGaps(mask, w, h, closing);
  }

  // Build preview mask canvas (at working resolution) so user can inspect B/N mask
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  const mImg = mCtx.createImageData(w, h);
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    const v = mask[i] ? 20 : 248;
    mImg.data[p] = v;
    mImg.data[p + 1] = v;
    mImg.data[p + 2] = v;
    mImg.data[p + 3] = 255;
  }
  mCtx.putImageData(mImg, 0, 0);

  const totalArea = w * h;
  const minAreaPx = Math.max(40, (totalArea * minAreaPct) / 100);
  const maxAreaPx = totalArea * 0.94; // ignore full-frame border artifacts

  const candidateContours = [];

  if (mode === 'sketch') {
    // 1) Detect solid filled dark shapes FIRST (e.g. logos like IAAC, flower silhouette, filled dark parts)
    const fg = labelComponents(mask, w, h, 1);
    const solidFgIds = new Set();
    const solidFgContours = [];
    for (const c of fg.components) {
      if (c.touchesBorder || c.area < minAreaPx || c.area > maxAreaPx) continue;
      const boxArea = (c.maxX - c.minX + 1) * (c.maxY - c.minY + 1);
      if (c.area / boxArea >= 0.42) {
        const pts = traceComponentOuterBoundary(fg.labels, w, h, c);
        if (pts.length >= 3) {
          solidFgIds.add(c.id);
          solidFgContours.push({ comp: c, pts });
        }
      }
    }

    // 2) Enclosed background regions:
    //    - Regular sketched shapes (area >= minAreaPx)
    //    - Small interior counter holes inside solid shapes (like the holes inside 'a' in IAAC, down to minAreaPx * 0.08!)
    const bg = labelComponents(mask, w, h, 0);
    let inkCount = 0;
    for (let i = 0; i < mask.length; i++) if (mask[i]) inkCount++;

    const holeMinAreaPx = Math.max(20, minAreaPx * 0.08);
    const validBgComps = bg.components.filter((c) => {
      if (c.touchesBorder || c.area > maxAreaPx) return false;
      if (c.area >= minAreaPx) return true;
      if (c.area >= holeMinAreaPx && solidFgIds.size > 0) {
        // Check if this small enclosed white region is surrounded by a solid foreground shape (e.g. letter counter hole!)
        const borderIdx = Math.max(0, c.startY * w + Math.max(0, c.startX - 1));
        const topIdx = Math.max(0, Math.max(0, c.startY - 1) * w + c.startX);
        if (solidFgIds.has(fg.labels[borderIdx]) || solidFgIds.has(fg.labels[topIdx])) {
          return true;
        }
      }
      return false;
    });

    let totalBoundLen = 0;
    const bgTracedRaw = validBgComps.map((c) => {
      const pts = c.area < minAreaPx
        ? traceComponentOuterBoundary(bg.labels, w, h, c)
        : traceCleanEnclosedComponent(bg.labels, w, h, c);
      return { comp: c, pts, isSmallSolidHole: c.area < minAreaPx };
    });

    // Filter out empty negative-space air windows trapped between >=3 separate furniture slats (e.g. bench legs + top + stretcher)
    const borderBgIds = new Set(bg.components.filter((c) => c.touchesBorder).map((c) => c.id));
    const validEnclosedIds = new Set(validBgComps.filter((c) => c.area >= minAreaPx).map((c) => c.id));
    const bgTraced = bgTracedRaw.filter((item) => {
      if (item.isSmallSolidHole || validEnclosedIds.size < 4 || item.pts.length < 8) return true;
      const pts = item.pts;
      const signed = polygonSignedArea(pts);
      const sign = signed >= 0 ? 1 : -1;
      const step = Math.max(1, Math.floor(pts.length / 72));
      let outerPaperHits = 0;
      let siblingHits = 0;
      const siblingSet = new Set();

      for (let i = 0; i < pts.length; i += step) {
        const prev = pts[(i - 1 + pts.length) % pts.length];
        const next = pts[(i + 1) % pts.length];
        const dx = next[0] - prev[0];
        const dy = next[1] - prev[1];
        const dl = Math.hypot(dx, dy);
        if (dl < 1e-3) continue;
        // Outward normal for CW (+Y down) polygon is (sign * dy / dl, -sign * dx / dl)
        const nx = (sign * dy) / dl;
        const ny = (-sign * dx) / dl;
        const bx = pts[i][0];
        const by = pts[i][1];

        let seenInk = false;
        for (let d = 1; d <= 24; d++) {
          const px = Math.round(bx + nx * d);
          const py = Math.round(by + ny * d);
          if (px < 0 || px >= w || py < 0 || py >= h) {
            outerPaperHits++;
            break;
          }
          const idx = py * w + px;
          if (mask[idx] === 1) {
            seenInk = true;
          } else if (seenInk && bg.labels[idx] !== item.comp.id) {
            const otherId = bg.labels[idx];
            if (borderBgIds.has(otherId)) {
              outerPaperHits++;
            } else if (validEnclosedIds.has(otherId)) {
              siblingHits++;
              siblingSet.add(otherId);
            }
            break;
          }
        }
      }

      const totalHits = outerPaperHits + siblingHits;
      if (totalHits >= 8 && siblingSet.size >= 3 && outerPaperHits / totalHits < 0.14) {
        return false; // Trapped empty air window surrounded by >= 3 sibling slats!
      }
      return true;
    });

    for (const item of bgTraced) {
      totalBoundLen += polygonPerimeter(item.pts);
    }

    const estHalfStroke =
      totalBoundLen > 40 ? Math.max(0.5, Math.min(4.0, (inkCount / (totalBoundLen * 2)) * 0.85)) : 1.5;

    for (const item of bgTraced) {
      if (item.pts.length >= 3) {
        candidateContours.push({
          rawPts: item.pts,
          source: item.isSmallSolidHole ? 'solidHole' : 'enclosedBg',
          expandHalfStrokePx: item.isSmallSolidHole ? 0 : estHalfStroke
        });
      }
    }

    // Add non-duplicate solid foreground contours
    for (const item of solidFgContours) {
      const cent = polygonCentroid(item.pts);
      const dup = candidateContours.some((existing) => {
        const ec = polygonCentroid(existing.rawPts);
        const ea = polygonArea(existing.rawPts);
        return Math.hypot(ec[0] - cent[0], ec[1] - cent[1]) < 12 && Math.abs(ea - item.comp.area) / Math.max(ea, item.comp.area) < 0.25;
      });
      if (!dup) {
        candidateContours.push({
          rawPts: item.pts,
          source: 'solidFg',
          expandHalfStrokePx: 0
        });
      }
    }
  } else {
    // Solid / Silhouette mode: foreground components = exteriors, enclosed background = holes
    const fg = labelComponents(mask, w, h, 1);
    for (const c of fg.components) {
      if (c.area < minAreaPx || c.area > maxAreaPx) continue;
      const pts = traceComponentOuterBoundary(fg.labels, w, h, c);
      if (pts.length >= 3) {
        candidateContours.push({ rawPts: pts, source: 'solidFg', expandHalfStrokePx: 0 });
      }
    }

    const bg = labelComponents(mask, w, h, 0);
    for (const c of bg.components) {
      if (c.touchesBorder || c.area < minAreaPx * 0.4 || c.area > maxAreaPx) continue;
      const pts = traceComponentOuterBoundary(bg.labels, w, h, c);
      if (pts.length >= 3) {
        candidateContours.push({ rawPts: pts, source: 'solidHole', expandHalfStrokePx: 0 });
      }
    }
  }

  // Classify & scale points back to original sourceCanvas pixels
  const invScale = 1 / workScale;
  let shapes = candidateContours.map((cand) => {
    const res = classifyAndRectifyContour(cand.rawPts, {
      minCurveAngleDeg,
      tolerance,
      rectify90,
      autoCircle,
      arcsAndLines,
      autoLevel,
      expandHalfStrokePx: cand.expandHalfStrokePx
    });
    const scaledPts = res.pointsPx.map(([x, y]) => [x * invScale, y * invScale]);
    const scaledSegs = res.segmentsPx
      ? res.segmentsPx.map((sg) =>
          sg.type === 'arc'
            ? {
                ...sg,
                p1: [sg.p1[0] * invScale, sg.p1[1] * invScale],
                p2: [sg.p2[0] * invScale, sg.p2[1] * invScale],
                cx: sg.cx * invScale,
                cy: sg.cy * invScale,
                r: sg.r * invScale
              }
            : {
                ...sg,
                p1: [sg.p1[0] * invScale, sg.p1[1] * invScale],
                p2: [sg.p2[0] * invScale, sg.p2[1] * invScale]
              }
        )
      : null;
    const scaledCircle = res.circlePx
      ? {
          cx: res.circlePx.cx * invScale,
          cy: res.circlePx.cy * invScale,
          r: res.circlePx.r * invScale
        }
      : null;
    const areaPx = scaledCircle ? Math.PI * scaledCircle.r * scaledCircle.r : polygonArea(scaledPts);
    const cent = scaledCircle ? [scaledCircle.cx, scaledCircle.cy] : polygonCentroid(scaledPts);
    return {
      kind: res.kind,
      confidence: res.confidence,
      pointsPx: scaledPts,
      segmentsPx: scaledSegs,
      circlePx: scaledCircle,
      obbWPx: res.obbW * invScale,
      obbHPx: res.obbH * invScale,
      angleDeg: res.angleDeg,
      areaPx,
      centroidPx: cent,
      source: cand.source,
      isHole: false,
      excluded: false
    };
  });

  // Sort largest area first so parent-child nesting depth is straightforward
  shapes.sort((a, b) => b.areaPx - a.areaPx);

  // Deduplicate near-identical overlapping contours (e.g. thick strokes)
  const deduped = [];
  for (const s of shapes) {
    const isDup = deduped.some((d) => {
      const distC = Math.hypot(d.centroidPx[0] - s.centroidPx[0], d.centroidPx[1] - s.centroidPx[1]);
      const ratio = Math.min(d.areaPx, s.areaPx) / Math.max(d.areaPx, s.areaPx);
      return distC < Math.max(srcW, srcH) * 0.025 && ratio > 0.78;
    });
    if (!isDup) deduped.push(s);
  }
  shapes = deduped;

  // Determine nesting depth -> shapes inside another shape become interior cutouts/holes!
  for (let i = 0; i < shapes.length; i++) {
    let depth = 0;
    for (let j = 0; j < i; j++) {
      if (pointInPolygon(shapes[i].centroidPx, shapes[j].pointsPx)) {
        depth++;
      }
    }
    shapes[i].nestingDepth = depth;
    shapes[i].isHole = depth % 2 === 1;
  }

  // Assign stable IDs & Swiss palette colors
  let extIdx = 0;
  shapes.forEach((s, idx) => {
    s.id = `shape_${idx + 1}`;
    s.index = idx + 1;
    s.color = s.isHole ? HOLE_COLOR : SWISS_SHAPE_COLORS[extIdx++ % SWISS_SHAPE_COLORS.length];
  });

  return { shapes, maskCanvas, workWidth: w, workHeight: h };
}

// ============================================================================
// 6. BUILT-IN REALISTIC WORKSHOP SKETCH SAMPLES (FOR 1-CLICK TESTING)
// ============================================================================
function drawHandLine(ctx, x1, y1, x2, y2, wobble = 2.2) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(6, Math.round(dist / 22));
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const nx = -(y2 - y1) / (dist || 1);
    const ny = (x2 - x1) / (dist || 1);
    const jitter = Math.sin(t * Math.PI * 3.1 + x1 * 0.05) * wobble * Math.sin(t * Math.PI);
    ctx.lineTo(x1 + (x2 - x1) * t + nx * jitter, y1 + (y2 - y1) * t + ny * jitter);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawHandPoly(ctx, pts, wobble = 2.0) {
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    drawHandLine(ctx, a[0], a[1], b[0], b[1], wobble);
  }
}

export function createSampleSketchCanvas(sampleId = 'squareHole') {
  const W = 1000;
  const H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Warm paper background with realistic workshop lighting gradient
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#F9F6EE');
  grad.addColorStop(0.55, '#F2EDE2');
  grad.addColorStop(1, '#E2DBCC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Faint graph paper lines (tests adaptive threshold robustness!)
  ctx.strokeStyle = 'rgba(160, 175, 190, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 40; x < W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 40; y < H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#1D1D1B';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (sampleId === 'squareHole') {
    // Slightly tilted hand-drawn square (approx 360x360 px) with circular cutout + side rectangle
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-0.032); // ~-1.8° natural hand tilt
    ctx.translate(-W / 2, -H / 2);

    ctx.lineWidth = 7;
    // Main Square: 380 x 380 px
    drawHandPoly(ctx, [
      [115, 170],
      [495, 173],
      [492, 550],
      [118, 548]
    ], 2.4);

    // Circular cutout inside square (r = 76 px)
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r = 76 + Math.sin(a * 3) * 1.6;
      const px = 305 + Math.cos(a) * r;
      const py = 360 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    // Secondary Rectangle beside it: 280 x 190 px
    ctx.lineWidth = 7;
    drawHandPoly(ctx, [
      [605, 175],
      [885, 172],
      [888, 362],
      [603, 365]
    ], 2.0);

    // Small square below it: 150 x 150 px
    drawHandPoly(ctx, [
      [608, 415],
      [758, 417],
      [756, 565],
      [606, 563]
    ], 1.8);

    // Light pencil note on margin (should be ignored by minArea filter)
    ctx.fillStyle = 'rgba(40,40,40,0.45)';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText('600 mm', 130, 125);
    ctx.restore();
  } else if (sampleId === 'panels') {
    // 3 furniture panels sketched on a sheet
    ctx.lineWidth = 7;
    // Large Tabletop rectangle 640 x 260 px
    drawHandPoly(ctx, [
      [180, 100],
      [820, 104],
      [818, 360],
      [182, 358]
    ], 2.2);

    // Left Square leg 220 x 220 px
    drawHandPoly(ctx, [
      [180, 420],
      [400, 418],
      [402, 638],
      [182, 640]
    ], 2.1);

    // Right Square leg 220 x 220 px
    drawHandPoly(ctx, [
      [600, 418],
      [820, 421],
      [818, 640],
      [598, 638]
    ], 2.1);

    ctx.fillStyle = 'rgba(40,40,40,0.55)';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText('1200 mm', 450, 78);
  } else if (sampleId === 'polygons') {
    // Mixed workshop polygons: Hexagon, Chamfered Pentagon, Trapezoid & Triangle
    ctx.lineWidth = 7;

    // 1) Regular Hexagon (left-top)
    const hexPts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      hexPts.push([260 + Math.cos(a) * 145, 235 + Math.sin(a) * 145]);
    }
    drawHandPoly(ctx, hexPts, 2.0);

    // 2) Chamfered Pentagon / Beveled Panel (right-top)
    drawHandPoly(
      ctx,
      [
        [520, 100],
        [785, 100],
        [875, 200],
        [875, 360],
        [520, 360]
      ],
      2.0
    );

    // 3) Trapezoid (bottom-left)
    drawHandPoly(
      ctx,
      [
        [150, 445],
        [430, 445],
        [480, 625],
        [100, 625]
      ],
      2.0
    );

    // 4) Triangle (bottom-right)
    drawHandPoly(
      ctx,
      [
        [700, 425],
        [870, 630],
        [545, 630]
      ],
      2.0
    );
  } else {
    // L-shaped cabinet panel with two mounting holes
    ctx.lineWidth = 7.5;
    drawHandPoly(ctx, [
      [170, 110],
      [490, 112],
      [488, 370],
      [815, 372],
      [812, 610],
      [172, 608]
    ], 2.2);

    // Two circular holes inside the L-piece
    ctx.lineWidth = 6;
    const holes = [
      [330, 240, 46],
      [660, 490, 42]
    ];
    for (const [cx, cy, rad] of holes) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const px = cx + Math.cos(a) * (rad + Math.sin(a * 4) * 1.1);
        const py = cy + Math.sin(a) * (rad + Math.cos(a * 3) * 1.1);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }

  return canvas;
}
