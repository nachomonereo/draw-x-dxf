// ============================================================================
// DRAW-X DXF ENGINE — 1:1 Millimeter DXF Generator, Parser & Interactive CAD Viewer
// ============================================================================
import { polygonArea, polygonPerimeter, polygonCentroid } from './vision.js';

export const STANDARD_BOARD_MM = { L: 2440, W: 1220 };

// ============================================================================
// 1. CONVERT DETECTED SHAPES (PX) -> SCALED CAD SHAPES (MM, +Y UP)
// ============================================================================
export function buildScaledCadModel(shapes, mmPerPx, originMode = 'bottomLeft') {
  const active = shapes.filter((s) => !s.excluded);
  if (active.length === 0) {
    return {
      shapesMm: [],
      boundsMm: { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 },
      scale: mmPerPx
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const s of active) {
    if (s.circlePx) {
      minX = Math.min(minX, s.circlePx.cx - s.circlePx.r);
      maxX = Math.max(maxX, s.circlePx.cx + s.circlePx.r);
      minY = Math.min(minY, s.circlePx.cy - s.circlePx.r);
      maxY = Math.max(maxY, s.circlePx.cy + s.circlePx.r);
    } else {
      for (const [x, y] of s.pointsPx) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const originX = originMode === 'center' ? (minX + maxX) * 0.5 : minX;
  const originY = originMode === 'center' ? (minY + maxY) * 0.5 : maxY;
  const scale = mmPerPx > 0 ? mmPerPx : 1;

  const toMm = (px, py) => [(px - originX) * scale, (originY - py) * scale];

  const shapesMm = active.map((s) => {
    const ptsMm = s.pointsPx.map(([x, y]) => toMm(x, y));
    const circleMm = s.circlePx
      ? {
          cx: (s.circlePx.cx - originX) * scale,
          cy: (originY - s.circlePx.cy) * scale,
          r: s.circlePx.r * scale
        }
      : null;

    const segmentsMm = s.segmentsPx
      ? s.segmentsPx.map((sg) => {
          const p1 = toMm(sg.p1[0], sg.p1[1]);
          const p2 = toMm(sg.p2[0], sg.p2[1]);
          if (sg.type === 'arc') {
            const [cx, cy] = toMm(sg.cx, sg.cy);
            const r = sg.r * scale;
            const bulgeCad = -(sg.bulgeScreen || 0);
            const normDeg = (rad) => {
              let d = (rad * 180) / Math.PI;
              while (d < 0) d += 360;
              while (d >= 360) d -= 360;
              return d;
            };
            const a1 = normDeg(Math.atan2(p1[1] - cy, p1[0] - cx));
            const a2 = normDeg(Math.atan2(p2[1] - cy, p2[0] - cx));
            const startAngleDeg = bulgeCad >= 0 ? a1 : a2;
            const endAngleDeg = bulgeCad >= 0 ? a2 : a1;
            return {
              type: 'arc',
              p1,
              p2,
              cx,
              cy,
              r,
              bulgeCad,
              largeArc: sg.largeArc,
              sweepFlag: sg.sweepFlag,
              startAngleDeg,
              endAngleDeg,
              arcLenMm: Math.abs(sg.sweepScreen || 0) * r
            };
          }
          return {
            type: 'line',
            p1,
            p2,
            bulgeCad: 0,
            arcLenMm: Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
          };
        })
      : null;

    let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;
    if (circleMm) {
      bMinX = circleMm.cx - circleMm.r;
      bMaxX = circleMm.cx + circleMm.r;
      bMinY = circleMm.cy - circleMm.r;
      bMaxY = circleMm.cy + circleMm.r;
    } else if (segmentsMm) {
      for (const sg of segmentsMm) {
        bMinX = Math.min(bMinX, sg.p1[0], sg.p2[0]);
        bMaxX = Math.max(bMaxX, sg.p1[0], sg.p2[0]);
        bMinY = Math.min(bMinY, sg.p1[1], sg.p2[1]);
        bMaxY = Math.max(bMaxY, sg.p1[1], sg.p2[1]);
        if (sg.type === 'arc') {
          const step = ((sg.endAngleDeg - sg.startAngleDeg + 360) % 360) / 6;
          for (let k = 1; k < 6; k++) {
            const rad = ((sg.startAngleDeg + step * k) * Math.PI) / 180;
            const ax = sg.cx + Math.cos(rad) * sg.r;
            const ay = sg.cy + Math.sin(rad) * sg.r;
            if (ax < bMinX) bMinX = ax;
            if (ax > bMaxX) bMaxX = ax;
            if (ay < bMinY) bMinY = ay;
            if (ay > bMaxY) bMaxY = ay;
          }
        }
      }
    } else {
      for (const [x, y] of ptsMm) {
        if (x < bMinX) bMinX = x;
        if (x > bMaxX) bMaxX = x;
        if (y < bMinY) bMinY = y;
        if (y > bMaxY) bMaxY = y;
      }
    }

    const widthMm = segmentsMm ? bMaxX - bMinX : s.obbWPx * scale;
    const heightMm = segmentsMm ? bMaxY - bMinY : s.obbHPx * scale;
    const areaMm2 = circleMm ? Math.PI * circleMm.r * circleMm.r : polygonArea(ptsMm);
    const perimeterMm = circleMm
      ? 2 * Math.PI * circleMm.r
      : segmentsMm
      ? segmentsMm.reduce((acc, sg) => acc + sg.arcLenMm, 0)
      : polygonPerimeter(ptsMm);
    const centroidMm = circleMm ? [circleMm.cx, circleMm.cy] : polygonCentroid(ptsMm);

    const edgesMm = [];
    if (!circleMm) {
      for (let i = 0; i < ptsMm.length; i++) {
        const a = ptsMm[i];
        const b = ptsMm[(i + 1) % ptsMm.length];
        edgesMm.push({
          index: i,
          a,
          b,
          mid: [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5],
          lengthMm: segmentsMm && segmentsMm[i] ? segmentsMm[i].arcLenMm : Math.hypot(b[0] - a[0], b[1] - a[1])
        });
      }
    }

    return {
      ...s,
      pointsMm: ptsMm,
      segmentsMm,
      circleMm,
      widthMm,
      heightMm,
      bboxMm: { minX: bMinX, maxX: bMaxX, minY: bMinY, maxY: bMaxY, w: bMaxX - bMinX, h: bMaxY - bMinY },
      areaMm2,
      areaM2: areaMm2 / 1e6,
      perimeterMm,
      centroidMm,
      edgesMm,
      layer: s.isHole ? '02_CUT_INTERIOR' : '01_CUT_EXTERIOR'
    };
  });

  const totalW = (maxX - minX) * scale;
  const totalH = (maxY - minY) * scale;
  const boundsMm =
    originMode === 'center'
      ? { minX: -totalW / 2, maxX: totalW / 2, minY: -totalH / 2, maxY: totalH / 2, width: totalW, height: totalH }
      : { minX: 0, maxX: totalW, minY: 0, maxY: totalH, width: totalW, height: totalH };

  return { shapesMm, boundsMm, scale };
}

// ============================================================================
// 2. STANDARDS-COMPLIANT 1:1 MILLIMETER ASCII .DXF GENERATOR
// ============================================================================
export function generateDxfString(cadModel, options = {}) {
  const {
    entityType = 'POLYLINE', // 'POLYLINE' (universal closed POLYLINE/VERTEX) or 'LINE'
    includeLabels = true,
    includeBoard = false,
    kindLabelFn = (k) => k.toUpperCase()
  } = options;

  const { shapesMm, boundsMm } = cadModel;
  let dxf = '';

  // HEADER SECTION ($INSUNITS = 4 -> Millimeters)
  dxf += '0\nSECTION\n2\nHEADER\n';
  dxf += '9\n$ACADVER\n1\nAC1009\n';
  dxf += '9\n$INSUNITS\n70\n4\n';
  dxf += `9\n$EXTMIN\n10\n${boundsMm.minX.toFixed(3)}\n20\n${boundsMm.minY.toFixed(3)}\n30\n0.0\n`;
  dxf += `9\n$EXTMAX\n10\n${boundsMm.maxX.toFixed(3)}\n20\n${boundsMm.maxY.toFixed(3)}\n30\n0.0\n`;
  dxf += '0\nENDSEC\n';

  // TABLES -> LAYERS (CNC conventions)
  const layers = [
    { name: '00_STOCK_BOARD', color: 8 },
    { name: '01_CUT_EXTERIOR', color: 5 },
    { name: '02_CUT_INTERIOR', color: 1 },
    { name: '03_DIMENSIONS', color: 3 },
    { name: '04_PART_LABELS', color: 7 },
    { name: '05_CENTER_MARKS', color: 6 }
  ];

  dxf += `0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n${layers.length}\n`;
  for (const lay of layers) {
    dxf += `0\nLAYER\n2\n${lay.name}\n70\n0\n62\n${lay.color}\n6\nCONTINUOUS\n`;
  }
  dxf += '0\nENDTAB\n0\nENDSEC\n';

  // ENTITIES SECTION
  dxf += '0\nSECTION\n2\nENTITIES\n';

  const appendClosedPoly = (pts, layerName) => {
    if (!pts || pts.length < 2) return;
    if (entityType === 'LINE') {
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        dxf += `0\nLINE\n8\n${layerName}\n10\n${x1.toFixed(3)}\n20\n${y1.toFixed(3)}\n30\n0.0\n11\n${x2.toFixed(3)}\n21\n${y2.toFixed(3)}\n31\n0.0\n`;
      }
    } else {
      // Closed R12 POLYLINE -> universally recognized as a single joined closed curve in Rhino, AutoCAD, VCarve, Fusion360, QCAD
      dxf += `0\nPOLYLINE\n8\n${layerName}\n66\n1\n70\n1\n10\n0.0\n20\n0.0\n30\n0.0\n`;
      for (const [x, y] of pts) {
        dxf += `0\nVERTEX\n8\n${layerName}\n10\n${x.toFixed(3)}\n20\n${y.toFixed(3)}\n30\n0.0\n`;
      }
      dxf += `0\nSEQEND\n8\n${layerName}\n`;
    }
  };

  if (includeBoard) {
    const bx0 = boundsMm.minX < 0 ? -STANDARD_BOARD_MM.L / 2 : 0;
    const by0 = boundsMm.minY < 0 ? -STANDARD_BOARD_MM.W / 2 : 0;
    const boardPts = [
      [bx0, by0],
      [bx0 + STANDARD_BOARD_MM.L, by0],
      [bx0 + STANDARD_BOARD_MM.L, by0 + STANDARD_BOARD_MM.W],
      [bx0, by0 + STANDARD_BOARD_MM.W]
    ];
    appendClosedPoly(boardPts, '00_STOCK_BOARD');
  }

  let entityCount = 0;

  for (const s of shapesMm) {
    if (s.circleMm) {
      const { cx, cy, r } = s.circleMm;
      dxf += `0\nCIRCLE\n8\n${s.layer}\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${r.toFixed(3)}\n`;
      // Export exact center POINT + center crosshair (+) on 05_CENTER_MARKS for drilling/alignment
      const arm = Math.max(4, Math.min(18, r * 0.2));
      dxf += `0\nPOINT\n8\n05_CENTER_MARKS\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n`;
      dxf += `0\nLINE\n8\n05_CENTER_MARKS\n10\n${(cx - arm).toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n11\n${(cx + arm).toFixed(3)}\n21\n${cy.toFixed(3)}\n31\n0.0\n`;
      dxf += `0\nLINE\n8\n05_CENTER_MARKS\n10\n${cx.toFixed(3)}\n20\n${(cy - arm).toFixed(3)}\n30\n0.0\n11\n${cx.toFixed(3)}\n21\n${(cy + arm).toFixed(3)}\n31\n0.0\n`;
      entityCount += 4;
    } else if (s.segmentsMm && s.segmentsMm.length > 0) {
      if (entityType === 'LINE') {
        for (const sg of s.segmentsMm) {
          if (sg.type === 'arc') {
            dxf += `0\nARC\n8\n${s.layer}\n10\n${sg.cx.toFixed(3)}\n20\n${sg.cy.toFixed(3)}\n30\n0.0\n40\n${sg.r.toFixed(3)}\n50\n${sg.startAngleDeg.toFixed(3)}\n51\n${sg.endAngleDeg.toFixed(3)}\n`;
          } else {
            dxf += `0\nLINE\n8\n${s.layer}\n10\n${sg.p1[0].toFixed(3)}\n20\n${sg.p1[1].toFixed(3)}\n30\n0.0\n11\n${sg.p2[0].toFixed(3)}\n21\n${sg.p2[1].toFixed(3)}\n31\n0.0\n`;
          }
          entityCount++;
        }
      } else {
        // Single closed POLYLINE with true DXF Bulge (group code 42) for G2/G3 circular arcs!
        dxf += `0\nPOLYLINE\n8\n${s.layer}\n66\n1\n70\n1\n10\n0.0\n20\n0.0\n30\n0.0\n`;
        for (const sg of s.segmentsMm) {
          dxf += `0\nVERTEX\n8\n${s.layer}\n10\n${sg.p1[0].toFixed(3)}\n20\n${sg.p1[1].toFixed(3)}\n30\n0.0\n`;
          if (sg.type === 'arc' && Math.abs(sg.bulgeCad) > 1e-5) {
            dxf += `42\n${sg.bulgeCad.toFixed(6)}\n`;
          }
        }
        dxf += `0\nSEQEND\n8\n${s.layer}\n`;
        entityCount++;
      }
    } else {
      appendClosedPoly(s.pointsMm, s.layer);
      entityCount += entityType === 'LINE' ? s.pointsMm.length : 1;
    }

    if (includeLabels) {
      const [cx, cy] = s.centroidMm;
      const dimText = s.circleMm
        ? `${s.index} (D=${(s.circleMm.r * 2).toFixed(0)}mm)`
        : `${s.index} (${s.widthMm.toFixed(0)}x${s.heightMm.toFixed(0)}mm)`;
      const textH = Math.max(8, Math.min(28, Math.min(s.widthMm, s.heightMm) * 0.08));
      dxf += `0\nTEXT\n8\n04_PART_LABELS\n10\n${cx.toFixed(3)}\n20\n${cy.toFixed(3)}\n30\n0.0\n40\n${textH.toFixed(2)}\n1\n${dimText}\n`;
      entityCount++;
    }
  }

  dxf += '0\nENDSEC\n0\nEOF\n';

  return { dxf, entityCount };
}

// ============================================================================
// 3. LIGHTWEIGHT ASCII .DXF PARSER (FOR OPENING & VERIFYING EXTERNAL .DXF FILES)
// ============================================================================
export function parseDxfToShapes(dxfText) {
  const lines = dxfText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = parseInt(lines[i].trim(), 10);
    const val = lines[i + 1].trim();
    if (!Number.isNaN(code)) pairs.push([code, val]);
  }

  let inEntities = false;
  const entities = [];
  let i = 0;
  while (i < pairs.length) {
    const [code, val] = pairs[i];
    if (code === 0 && val === 'SECTION' && i + 1 < pairs.length && pairs[i + 1][0] === 2 && pairs[i + 1][1] === 'ENTITIES') {
      inEntities = true;
      i += 2;
      continue;
    }
    if (code === 0 && val === 'ENDSEC' && inEntities) {
      inEntities = false;
      break;
    }
    if (!inEntities) {
      i++;
      continue;
    }

    if (code === 0) {
      const type = val;
      if (type === 'LINE') {
        const ent = { type: 'LINE', layer: '0', x1: 0, y1: 0, x2: 0, y2: 0 };
        i++;
        while (i < pairs.length && pairs[i][0] !== 0) {
          const [c, v] = pairs[i];
          if (c === 8) ent.layer = v;
          else if (c === 10) ent.x1 = parseFloat(v);
          else if (c === 20) ent.y1 = parseFloat(v);
          else if (c === 11) ent.x2 = parseFloat(v);
          else if (c === 21) ent.y2 = parseFloat(v);
          i++;
        }
        entities.push(ent);
        continue;
      }

      if (type === 'CIRCLE') {
        const ent = { type: 'CIRCLE', layer: '0', cx: 0, cy: 0, r: 10 };
        i++;
        while (i < pairs.length && pairs[i][0] !== 0) {
          const [c, v] = pairs[i];
          if (c === 8) ent.layer = v;
          else if (c === 10) ent.cx = parseFloat(v);
          else if (c === 20) ent.cy = parseFloat(v);
          else if (c === 40) ent.r = parseFloat(v);
          i++;
        }
        entities.push(ent);
        continue;
      }

      if (type === 'LWPOLYLINE') {
        const ent = { type: 'POLYLINE', layer: '0', pts: [], closed: false };
        let curX = null;
        i++;
        while (i < pairs.length && pairs[i][0] !== 0) {
          const [c, v] = pairs[i];
          if (c === 8) ent.layer = v;
          else if (c === 70) ent.closed = (parseInt(v, 10) & 1) === 1;
          else if (c === 10) curX = parseFloat(v);
          else if (c === 20 && curX !== null) {
            ent.pts.push([curX, parseFloat(v)]);
            curX = null;
          }
          i++;
        }
        if (ent.pts.length >= 2) entities.push(ent);
        continue;
      }

      if (type === 'POLYLINE') {
        const ent = { type: 'POLYLINE', layer: '0', pts: [], closed: false };
        i++;
        while (i < pairs.length && pairs[i][0] !== 0) {
          const [c, v] = pairs[i];
          if (c === 8) ent.layer = v;
          else if (c === 70) ent.closed = (parseInt(v, 10) & 1) === 1;
          i++;
        }
        while (i < pairs.length) {
          if (pairs[i][0] === 0 && pairs[i][1] === 'VERTEX') {
            let vx = 0, vy = 0;
            i++;
            while (i < pairs.length && pairs[i][0] !== 0) {
              if (pairs[i][0] === 10) vx = parseFloat(pairs[i][1]);
              if (pairs[i][0] === 20) vy = parseFloat(pairs[i][1]);
              i++;
            }
            ent.pts.push([vx, vy]);
          } else if (pairs[i][0] === 0 && pairs[i][1] === 'SEQEND') {
            i++;
            while (i < pairs.length && pairs[i][0] !== 0) i++;
            break;
          } else {
            break;
          }
        }
        if (ent.pts.length >= 2) entities.push(ent);
        continue;
      }
    }
    i++;
  }

  // Chain loose LINE segments into closed loops by endpoint proximity
  const rawLines = entities.filter((e) => e.type === 'LINE' && e.layer !== '00_STOCK_BOARD');
  const used = new Uint8Array(rawLines.length);
  const chainedLoops = [];
  const tol = 0.5;
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;

  for (let s = 0; s < rawLines.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const layer = rawLines[s].layer;
    const chain = [
      [rawLines[s].x1, rawLines[s].y1],
      [rawLines[s].x2, rawLines[s].y2]
    ];
    let extended = true;
    while (extended) {
      extended = false;
      const tail = chain[chain.length - 1];
      for (let j = 0; j < rawLines.length; j++) {
        if (used[j] || rawLines[j].layer !== layer) continue;
        const p1 = [rawLines[j].x1, rawLines[j].y1];
        const p2 = [rawLines[j].x2, rawLines[j].y2];
        if (near(tail, p1)) {
          used[j] = 1;
          chain.push(p2);
          extended = true;
          break;
        } else if (near(tail, p2)) {
          used[j] = 1;
          chain.push(p1);
          extended = true;
          break;
        }
      }
    }
    if (chain.length > 2 && near(chain[0], chain[chain.length - 1])) {
      chain.pop();
    }
    if (chain.length >= 3) {
      chainedLoops.push({ layer, pts: chain });
    }
  }

  const shapes = [];
  let idx = 1;

  const pushPolyShape = (ptsCad, layer) => {
    // Convert CAD (+Y up) to pseudo-pixel (+Y down) so existing pipeline displays 1:1 mm directly!
    const ptsPx = ptsCad.map(([x, y]) => [x, -y]);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of ptsPx) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const w = maxX - minX;
    const h = maxY - minY;
    const isHole = /INTERIOR|HOLE|AGUJERO/i.test(layer);
    const kind =
      ptsPx.length === 4
        ? Math.min(w, h) / Math.max(w, h) >= 0.9
          ? 'square'
          : 'rectangle'
        : ptsPx.length === 3
        ? 'triangle'
        : 'polygon';
    shapes.push({
      id: `dxf_${idx}`,
      index: idx++,
      kind,
      confidence: 100,
      pointsPx: ptsPx,
      circlePx: null,
      obbWPx: w,
      obbHPx: h,
      angleDeg: 0,
      areaPx: polygonArea(ptsPx),
      centroidPx: polygonCentroid(ptsPx),
      isHole,
      excluded: false,
      color: isHole ? '#C83228' : '#1B4D89'
    });
  };

  for (const ent of entities) {
    if (ent.layer === '00_STOCK_BOARD') continue;
    if (ent.type === 'POLYLINE' && ent.pts.length >= 3) {
      pushPolyShape(ent.pts, ent.layer);
    } else if (ent.type === 'CIRCLE') {
      const isHole = /INTERIOR|HOLE|AGUJERO/i.test(ent.layer);
      const ptsPx = [];
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        ptsPx.push([ent.cx + Math.cos(a) * ent.r, -ent.cy + Math.sin(a) * ent.r]);
      }
      shapes.push({
        id: `dxf_${idx}`,
        index: idx++,
        kind: 'circle',
        confidence: 100,
        pointsPx: ptsPx,
        circlePx: { cx: ent.cx, cy: -ent.cy, r: ent.r },
        obbWPx: ent.r * 2,
        obbHPx: ent.r * 2,
        angleDeg: 0,
        areaPx: Math.PI * ent.r * ent.r,
        centroidPx: [ent.cx, -ent.cy],
        isHole,
        excluded: false,
        color: isHole ? '#C83228' : '#1B4D89'
      });
    }
  }

  for (const loop of chainedLoops) {
    pushPolyShape(loop.pts, loop.layer);
  }

  return shapes;
}

// ============================================================================
// 4. INTERACTIVE SVG CAD / DXF VIEWER RENDERER
// ============================================================================
function niceGridStep(spanMm) {
  if (spanMm <= 0) return 100;
  const rough = spanMm / 10;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow;
  if (norm < 1.5) return pow;
  if (norm < 3.5) return 2 * pow;
  if (norm < 7.5) return 5 * pow;
  return 10 * pow;
}

export function renderDxfSvgMarkup(cadModel, viewOpts = {}) {
  const {
    showExt = true,
    showHoles = true,
    showDims = true,
    showBoard = false,
    showGrid = true,
    selectedId = null,
    calibrated = false,
    zoom = 1,
    pan = [0, 0],
    kindLabelFn = (k) => k.toUpperCase()
  } = viewOpts;

  const { shapesMm, boundsMm } = cadModel;
  const unitSuffix = calibrated ? 'mm' : 'px';

  // Compute world bounds in CAD coordinates (+Y up), then map to SVG (+Y down => svgY = -cadY)
  let minX = boundsMm.minX;
  let maxX = boundsMm.maxX;
  let minY = boundsMm.minY;
  let maxY = boundsMm.maxY;

  if (showBoard) {
    const bx0 = boundsMm.minX < 0 ? -STANDARD_BOARD_MM.L / 2 : 0;
    const by0 = boundsMm.minY < 0 ? -STANDARD_BOARD_MM.W / 2 : 0;
    minX = Math.min(minX, bx0);
    maxX = Math.max(maxX, bx0 + STANDARD_BOARD_MM.L);
    minY = Math.min(minY, by0);
    maxY = Math.max(maxY, by0 + STANDARD_BOARD_MM.W);
  }

  if (shapesMm.length === 0 && !showBoard) {
    return {
      viewBox: '0 0 1000 700',
      innerHtml: `
        <g>
          <text x="500" y="340" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="15" font-weight="700" fill="#808080">VISOR DXF 1:1 VACÍO</text>
          <text x="500" y="366" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" fill="#808080">Sube una imagen o elige un boceto para generar el DXF</text>
        </g>
      `
    };
  }

  const worldW = Math.max(50, maxX - minX);
  const worldH = Math.max(50, maxY - minY);
  const pad = Math.max(worldW, worldH) * 0.22;

  const baseW = worldW + pad * 2;
  const baseH = worldH + pad * 2;
  const vbW = baseW / zoom;
  const vbH = baseH / zoom;
  const centerX = (minX + maxX) * 0.5 + pan[0];
  const centerSvgY = -(minY + maxY) * 0.5 + pan[1];
  const vbX = centerX - vbW * 0.5;
  const vbY = centerSvgY - vbH * 0.5;

  const strokeUnit = Math.max(vbW, vbH) * 0.0024;
  const fontSize = Math.max(vbW, vbH) * 0.024;
  const smallFont = fontSize * 0.86;

  let html = '';

  // 1) CAD Millimeter Grid
  if (showGrid) {
    const step = niceGridStep(Math.max(vbW, vbH));
    const gxStart = Math.floor(vbX / step) * step;
    const gxEnd = Math.ceil((vbX + vbW) / step) * step;
    const gyStart = Math.floor(vbY / step) * step;
    const gyEnd = Math.ceil((vbY + vbH) / step) * step;

    html += `<g class="cad-grid" stroke="#E5E0D5" stroke-width="${(strokeUnit * 0.6).toFixed(3)}">`;
    for (let gx = gxStart; gx <= gxEnd; gx += step) {
      html += `<line x1="${gx.toFixed(2)}" y1="${vbY.toFixed(2)}" x2="${gx.toFixed(2)}" y2="${(vbY + vbH).toFixed(2)}" />`;
    }
    for (let gy = gyStart; gy <= gyEnd; gy += step) {
      html += `<line x1="${vbX.toFixed(2)}" y1="${gy.toFixed(2)}" x2="${(vbX + vbW).toFixed(2)}" y2="${gy.toFixed(2)}" />`;
    }
    html += '</g>';

    // Origin Axes (0, 0)
    const axisLen = Math.max(worldW, worldH) * 0.14;
    html += `<g class="cad-origin">
      <line x1="0" y1="0" x2="${axisLen.toFixed(2)}" y2="0" stroke="#C83228" stroke-width="${(strokeUnit * 1.1).toFixed(3)}" />
      <line x1="0" y1="0" x2="0" y2="${(-axisLen).toFixed(2)}" stroke="#1E6B45" stroke-width="${(strokeUnit * 1.1).toFixed(3)}" />
      <circle cx="0" cy="0" r="${(strokeUnit * 2.2).toFixed(3)}" fill="#141414" />
      <text x="${(strokeUnit * 3.5).toFixed(2)}" y="${(fontSize * 0.9).toFixed(2)}" font-family="JetBrains Mono, monospace" font-size="${smallFont.toFixed(2)}" font-weight="700" fill="#141414">(0,0)</text>
    </g>`;
  }

  // 2) Optional Standard HERSO 2440 x 1220 mm Stock Board Reference
  if (showBoard) {
    const bx0 = boundsMm.minX < 0 ? -STANDARD_BOARD_MM.L / 2 : 0;
    const by0 = boundsMm.minY < 0 ? -STANDARD_BOARD_MM.W / 2 : 0;
    const svgTopY = -(by0 + STANDARD_BOARD_MM.W);
    html += `<g class="cad-board">
      <rect x="${bx0.toFixed(2)}" y="${svgTopY.toFixed(2)}" width="${STANDARD_BOARD_MM.L}" height="${STANDARD_BOARD_MM.W}"
        fill="#F5EFE2" fill-opacity="0.45" stroke="#141414" stroke-width="${(strokeUnit * 1.1).toFixed(3)}" stroke-dasharray="${(strokeUnit * 6).toFixed(2)} ${(strokeUnit * 4).toFixed(2)}" />
      <text x="${(bx0 + strokeUnit * 8).toFixed(2)}" y="${(svgTopY + fontSize * 1.2).toFixed(2)}"
        font-family="JetBrains Mono, monospace" font-size="${smallFont.toFixed(2)}" font-weight="700" fill="#666666">
        TABLERO ESTÁNDAR 2440 × 1220 mm
      </text>
    </g>`;
  }

  // 3) Render Shapes (Exteriors first, then Holes on top)
  const ordered = [
    ...shapesMm.filter((s) => !s.isHole),
    ...shapesMm.filter((s) => s.isHole)
  ];

  for (const s of ordered) {
    if (!s.isHole && !showExt) continue;
    if (s.isHole && !showHoles) continue;

    const isSel = s.id === selectedId;
    const strokeCol = isSel ? '#8A4414' : '#A66332';
    const fillCol = isSel ? '#B38B6D' : s.isHole ? '#FFFFFF' : '#F0E6DA';
    const fillOp = isSel ? 0.22 : s.isHole ? 0.85 : 0.38;
    const sw = isSel ? strokeUnit * 2.1 : strokeUnit * 1.45;

    if (s.circleMm) {
      const cx = s.circleMm.cx;
      const cy = -s.circleMm.cy;
      const r = s.circleMm.r;
      const isCircleEdited = Boolean(s.lockedAxes && s.lockedAxes.d);
      const cStroke = isCircleEdited ? '#C83228' : strokeCol;
      html += `<circle class="svg-shape-hit" data-shape-id="${s.id}"
        cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}"
        fill="${fillCol}" fill-opacity="${fillOp}" stroke="${cStroke}" stroke-width="${(isCircleEdited ? strokeUnit * 2.5 : sw).toFixed(3)}" />`;
      // Prominent center crosshair (+) & center dot
      const cr = Math.max(strokeUnit * 6, Math.min(r * 0.38, strokeUnit * 14));
      html += `<g pointer-events="none">
        <line x1="${(cx - cr).toFixed(2)}" y1="${cy.toFixed(2)}" x2="${(cx + cr).toFixed(2)}" y2="${cy.toFixed(2)}" stroke="${cStroke}" stroke-width="${(strokeUnit * 1.35).toFixed(3)}" />
        <line x1="${cx.toFixed(2)}" y1="${(cy - cr).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(cy + cr).toFixed(2)}" stroke="${cStroke}" stroke-width="${(strokeUnit * 1.35).toFixed(3)}" />
        <circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(strokeUnit * 2.4).toFixed(2)}" fill="${cStroke}" stroke="#FFFFFF" stroke-width="${(strokeUnit * 0.7).toFixed(3)}" />
      </g>`;
    } else if (s.segmentsMm && s.segmentsMm.length > 0) {
      let d = `M ${s.segmentsMm[0].p1[0].toFixed(2)} ${(-s.segmentsMm[0].p1[1]).toFixed(2)}`;
      for (const sg of s.segmentsMm) {
        const x2 = sg.p2[0].toFixed(2);
        const y2 = (-sg.p2[1]).toFixed(2);
        if (sg.type === 'arc') {
          d += ` A ${sg.r.toFixed(2)} ${sg.r.toFixed(2)} 0 ${sg.largeArc} ${sg.sweepFlag} ${x2} ${y2}`;
        } else {
          d += ` L ${x2} ${y2}`;
        }
      }
      d += ' Z';
      html += `<path class="svg-shape-hit" data-shape-id="${s.id}" d="${d}"
        fill="${fillCol}" fill-opacity="${fillOp}" stroke="${strokeCol}" stroke-width="${sw.toFixed(3)}" stroke-linejoin="round" />`;
      if (isSel) {
        for (const sg of s.segmentsMm) {
          html += `<circle cx="${sg.p1[0].toFixed(2)}" cy="${(-sg.p1[1]).toFixed(2)}" r="${(strokeUnit * 1.9).toFixed(2)}"
            fill="#8A4414" stroke="#FFFFFF" stroke-width="${(strokeUnit * 0.6).toFixed(3)}" pointer-events="none" />`;
        }
      }
    } else {
      const ptsAttr = s.pointsMm.map(([x, y]) => `${x.toFixed(2)},${(-y).toFixed(2)}`).join(' ');
      html += `<polygon class="svg-shape-hit" data-shape-id="${s.id}" points="${ptsAttr}"
        fill="${fillCol}" fill-opacity="${fillOp}" stroke="${strokeCol}" stroke-width="${sw.toFixed(3)}" stroke-linejoin="miter" />`;
      // Always draw locked segments in bold RED (#C83228) in the DXF viewer too!
      if (s.lockedAxes) {
        const isRectLike = s.pointsMm.length === 4 && ['square', 'rectangle'].includes(s.kind);
        for (let i = 0; i < s.pointsMm.length; i++) {
          const a = s.pointsMm[i];
          const b = s.pointsMm[(i + 1) % s.pointsMm.length];
          const isHoriz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
          const isLockedSeg = isRectLike
            ? (isHoriz && s.lockedAxes.w) || (!isHoriz && s.lockedAxes.h)
            : Boolean(s.lockedAxes.edges && s.lockedAxes.edges[i]);
          if (isLockedSeg) {
            html += `<line x1="${a[0].toFixed(2)}" y1="${(-a[1]).toFixed(2)}" x2="${b[0].toFixed(2)}" y2="${(-b[1]).toFixed(2)}"
              stroke="#C83228" stroke-width="${(strokeUnit * 2.5).toFixed(3)}" stroke-linecap="round" pointer-events="none" />`;
          }
        }
      }
      // Highlight vertices: angle-edited vertices ALWAYS show in distinct Amber/Orange (#E07A00) with large degree tag!
      const angleLocks = (s.lockedAxes && s.lockedAxes.angles) || {};
      s.pointsMm.forEach(([vx, vy], vIdx) => {
        const hasEditedAngle = angleLocks[vIdx] !== undefined;
        if (hasEditedAngle) {
          html += `<circle cx="${vx.toFixed(2)}" cy="${(-vy).toFixed(2)}" r="${(strokeUnit * 3.8).toFixed(2)}"
            fill="#E07A00" stroke="#141414" stroke-width="${(strokeUnit * 1.0).toFixed(3)}" pointer-events="none" />`;
          html += `<text x="${(vx + strokeUnit * 5.2).toFixed(2)}" y="${(-vy - strokeUnit * 4.0).toFixed(2)}"
            font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.98).toFixed(2)}" font-weight="700" fill="#B85C00" pointer-events="none">
            ${Number(angleLocks[vIdx]).toFixed(0)}°
          </text>`;
        } else if (isSel) {
          html += `<rect x="${(vx - strokeUnit * 2.2).toFixed(2)}" y="${(-vy - strokeUnit * 2.2).toFixed(2)}"
            width="${(strokeUnit * 4.4).toFixed(2)}" height="${(strokeUnit * 4.4).toFixed(2)}"
            fill="#141414" stroke="#FFFFFF" stroke-width="${(strokeUnit * 0.7).toFixed(3)}" pointer-events="none" />`;
        }
      });
    }

    // Minimal Number Label (1, 2, 3...) — offset upward if a hole sits right at this centroid
    const [cx, cy] = s.centroidMm;
    const hasCenteredHole =
      !s.isHole &&
      shapesMm.some(
        (other) =>
          other.isHole &&
          Math.hypot(other.centroidMm[0] - cx, other.centroidMm[1] - cy) < Math.min(s.widthMm, s.heightMm) * 0.25
      );
    const svgCy = hasCenteredHole
      ? -s.bboxMm.maxY + fontSize * 1.9
      : s.circleMm
      ? -cy + Math.max(fontSize * 1.25, s.circleMm.r * 0.52)
      : -cy;
    const numStr = String(s.index);
    const dimSummary = s.circleMm
      ? `Ø ${(s.circleMm.r * 2).toFixed(0)} ${unitSuffix}`
      : `${s.widthMm.toFixed(0)} × ${s.heightMm.toFixed(0)} ${unitSuffix}`;

    html += `<g pointer-events="none">
      <text x="${cx.toFixed(2)}" y="${(svgCy - smallFont * 0.25).toFixed(2)}" text-anchor="middle"
        font-family="JetBrains Mono, monospace" font-size="${(fontSize * 1.35).toFixed(2)}" font-weight="700" fill="${isSel ? '#141414' : strokeCol}">
        ${numStr}
      </text>
      <text x="${cx.toFixed(2)}" y="${(svgCy + smallFont * 1.05).toFixed(2)}" text-anchor="middle"
        font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.96).toFixed(2)}" font-weight="700" fill="#141414">
        ${dimSummary}
      </text>
    </g>`;

    // 4) Architectural Dimension Lines (Cotas) for each shape
    if (showDims) {
      const dimCol = '#1E6B45';
      const off = Math.max(strokeUnit * 11, Math.min(worldW, worldH) * 0.032);
      const tick = strokeUnit * 3;
      const b = s.bboxMm;
      const svgTop = -b.maxY;
      const svgBot = -b.minY;

      if (s.circleMm) {
        // Diameter callout above circle
        const yDim = svgTop - off * 0.75;
        html += `<g stroke="${dimCol}" stroke-width="${(strokeUnit * 0.85).toFixed(3)}" pointer-events="none">
          <line x1="${b.minX.toFixed(2)}" y1="${yDim.toFixed(2)}" x2="${b.maxX.toFixed(2)}" y2="${yDim.toFixed(2)}" />
          <line x1="${b.minX.toFixed(2)}" y1="${(yDim - tick).toFixed(2)}" x2="${b.minX.toFixed(2)}" y2="${(yDim + tick).toFixed(2)}" />
          <line x1="${b.maxX.toFixed(2)}" y1="${(yDim - tick).toFixed(2)}" x2="${b.maxX.toFixed(2)}" y2="${(yDim + tick).toFixed(2)}" />
        </g>
        <text x="${((b.minX + b.maxX) * 0.5).toFixed(2)}" y="${(yDim - strokeUnit * 2.5).toFixed(2)}" text-anchor="middle"
          font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.85).toFixed(2)}" font-weight="700" fill="${dimCol}" pointer-events="none">
          Ø${(s.circleMm.r * 2).toFixed(1)}
        </text>`;
      } else {
        // For non-rectangular polygons (triangles, trapezoids, pentagons, hexagons, L-shapes), show each side's length in mm!
        if (!['square', 'rectangle'].includes(s.kind) && s.edgesMm && s.edgesMm.length >= 3 && s.edgesMm.length <= 12) {
          const [scx, scy] = [s.centroidMm[0], -s.centroidMm[1]];
          for (const edge of s.edgesMm) {
            if (edge.lengthMm < Math.max(worldW, worldH) * 0.035) continue;
            const ax = edge.a[0], ay = -edge.a[1];
            const bx = edge.b[0], by = -edge.b[1];
            const mx = (ax + bx) * 0.5;
            const my = (ay + by) * 0.5;
            const dx = bx - ax, dy = by - ay;
            const el = Math.hypot(dx, dy) || 1;
            let nx = -dy / el, ny = dx / el;
            if ((mx - scx) * nx + (my - scy) * ny < 0) {
              nx = -nx;
              ny = -ny;
            }
            const lx = mx + nx * (off * 0.65);
            const ly = my + ny * (off * 0.65);
            const isEdgeLocked = Boolean(s.lockedAxes && s.lockedAxes.edges && s.lockedAxes.edges[edge.index]);
            const lblCol = isEdgeLocked ? '#C83228' : dimCol;
            html += `<text x="${lx.toFixed(2)}" y="${(ly + smallFont * 0.35).toFixed(2)}" text-anchor="middle"
              font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.96).toFixed(2)}" font-weight="700" fill="${lblCol}" pointer-events="none">
              ${edge.lengthMm.toFixed(0)}
            </text>`;
          }
        } else {
          const wCol = s.lockedAxes && s.lockedAxes.w ? '#C83228' : dimCol;
          const hCol = s.lockedAxes && s.lockedAxes.h ? '#C83228' : dimCol;
          // Top width dimension line
          const yDim = svgTop - off;
          html += `<g stroke="${wCol}" stroke-width="${(strokeUnit * 0.85).toFixed(3)}" pointer-events="none">
            <line x1="${b.minX.toFixed(2)}" y1="${svgTop.toFixed(2)}" x2="${b.minX.toFixed(2)}" y2="${(yDim - tick).toFixed(2)}" stroke-opacity="0.45" />
            <line x1="${b.maxX.toFixed(2)}" y1="${svgTop.toFixed(2)}" x2="${b.maxX.toFixed(2)}" y2="${(yDim - tick).toFixed(2)}" stroke-opacity="0.45" />
            <line x1="${b.minX.toFixed(2)}" y1="${yDim.toFixed(2)}" x2="${b.maxX.toFixed(2)}" y2="${yDim.toFixed(2)}" />
            <line x1="${b.minX.toFixed(2)}" y1="${(yDim - tick).toFixed(2)}" x2="${b.minX.toFixed(2)}" y2="${(yDim + tick).toFixed(2)}" />
            <line x1="${b.maxX.toFixed(2)}" y1="${(yDim - tick).toFixed(2)}" x2="${b.maxX.toFixed(2)}" y2="${(yDim + tick).toFixed(2)}" />
          </g>
          <text x="${((b.minX + b.maxX) * 0.5).toFixed(2)}" y="${(yDim - strokeUnit * 2.4).toFixed(2)}" text-anchor="middle"
            font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.86).toFixed(2)}" font-weight="700" fill="${wCol}" pointer-events="none">
            ${s.widthMm.toFixed(1)} ${unitSuffix}
          </text>`;

          // Right height dimension line
          const xDim = b.maxX + off;
          const midSvgY = (svgTop + svgBot) * 0.5;
          html += `<g stroke="${hCol}" stroke-width="${(strokeUnit * 0.85).toFixed(3)}" pointer-events="none">
            <line x1="${b.maxX.toFixed(2)}" y1="${svgTop.toFixed(2)}" x2="${(xDim + tick).toFixed(2)}" y2="${svgTop.toFixed(2)}" stroke-opacity="0.45" />
            <line x1="${b.maxX.toFixed(2)}" y1="${svgBot.toFixed(2)}" x2="${(xDim + tick).toFixed(2)}" y2="${svgBot.toFixed(2)}" stroke-opacity="0.45" />
            <line x1="${xDim.toFixed(2)}" y1="${svgTop.toFixed(2)}" x2="${xDim.toFixed(2)}" y2="${svgBot.toFixed(2)}" />
            <line x1="${(xDim - tick).toFixed(2)}" y1="${svgTop.toFixed(2)}" x2="${(xDim + tick).toFixed(2)}" y2="${svgTop.toFixed(2)}" />
            <line x1="${(xDim - tick).toFixed(2)}" y1="${svgBot.toFixed(2)}" x2="${(xDim + tick).toFixed(2)}" y2="${svgBot.toFixed(2)}" />
          </g>
          <text x="${(xDim + strokeUnit * 2.8).toFixed(2)}" y="${midSvgY.toFixed(2)}" text-anchor="middle"
            transform="rotate(-90 ${(xDim + strokeUnit * 2.8).toFixed(2)} ${midSvgY.toFixed(2)})"
            font-family="JetBrains Mono, monospace" font-size="${(smallFont * 0.86).toFixed(2)}" font-weight="700" fill="${hCol}" pointer-events="none">
            ${s.heightMm.toFixed(1)} ${unitSuffix}
          </text>`;
        }
      }
    }
  }

  return {
    viewBox: `${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`,
    innerHtml: html
  };
}
