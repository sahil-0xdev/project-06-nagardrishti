import type { GrievanceCategory } from '../types/civic';

export interface ProofOfFixVerdict {
  verdict: 'verified' | 'suspicious' | 'rejected';
  score: number; // 0-100 confidence fix is genuine
  reason: string;
  reasonHi: string;
}

interface ImageSignals {
  avgLuma: number;
  edgeDensity: number;
  colorfulness: number;
  greenRatio: number;
  darkRatio: number;
  width: number;
  height: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image-load-failed'));
    img.src = src;
  });
}

async function analyzeImage(dataUrl: string): Promise<ImageSignals> {
  const img = await loadImage(dataUrl);
  const maxSide = 96;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(16, Math.round(img.width * scale));
  const h = Math.max(16, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no-canvas');
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let lumaSum = 0;
  let rgSum = 0;
  let ybSum = 0;
  let rgSum2 = 0;
  let ybSum2 = 0;
  let greenish = 0;
  let dark = 0;
  const n = w * h;
  const lumas = new Float32Array(n);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    lumas[p] = luma;
    lumaSum += luma;
    const rg = r - g;
    const yb = 0.5 * (r + g) - b;
    rgSum += rg;
    ybSum += yb;
    rgSum2 += rg * rg;
    ybSum2 += yb * yb;
    if (g > r + 10 && g > b + 5 && g > 50) greenish++;
    if (luma < 45) dark++;
  }

  // Simple edge density via gradient magnitude
  let edge = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const gx = lumas[idx + 1] - lumas[idx - 1];
      const gy = lumas[idx + w] - lumas[idx - w];
      const mag = Math.abs(gx) + Math.abs(gy);
      if (mag > 40) edge++;
    }
  }
  const inner = Math.max(1, (w - 2) * (h - 2));
  const rgMean = rgSum / n;
  const ybMean = ybSum / n;
  const rgStd = Math.sqrt(Math.max(0, rgSum2 / n - rgMean * rgMean));
  const ybStd = Math.sqrt(Math.max(0, ybSum2 / n - ybMean * ybMean));
  const colorfulness = Math.sqrt(rgStd * rgStd + ybStd * ybStd) + 0.3 * Math.sqrt(rgMean * rgMean + ybMean * ybMean);

  return {
    avgLuma: lumaSum / n,
    edgeDensity: edge / inner,
    colorfulness,
    greenRatio: greenish / n,
    darkRatio: dark / n,
    width: img.width,
    height: img.height,
  };
}

/**
 * AI-assisted proof-of-fix verification.
 * Compares before/after evidence photos using perceptual signals (luma, edge/texture, colorfulness).
 * Heuristic + explainable: flags suspicious "same photo" or "no visible improvement" cases.
 * Runs fully offline in-browser (no upload needed).
 */
export async function verifyProofOfFix(
  beforeDataUrl: string | undefined,
  afterDataUrl: string,
  category: GrievanceCategory,
): Promise<ProofOfFixVerdict> {
  let after: ImageSignals;
  try {
    after = await analyzeImage(afterDataUrl);
  } catch {
    return {
      verdict: 'suspicious',
      score: 35,
      reason: 'After photo could not be analyzed. Manual inspection required.',
      reasonHi: 'After फोटो का विश्लेषण नहीं हो सका। मैनुअल जांच आवश्यक।',
    };
  }

  if (!beforeDataUrl) {
    // No before photo: accept but with moderate confidence based on after-photo plausibility
    const plausible = after.avgLuma > 35 && after.edgeDensity > 0.04;
    const score = plausible ? 68 : 52;
    return {
      verdict: 'verified',
      score,
      reason: 'After-fix photo submitted (no before photo on record). Marked verified pending citizen confirmation.',
      reasonHi: 'मरम्मत के बाद की फोटो जमा हुई (पहले की फोटो नहीं थी)। नागरिक पुष्टि तक सत्यापित माना गया।',
    };
  }

  let before: ImageSignals;
  try {
    before = await analyzeImage(beforeDataUrl);
  } catch {
    return {
      verdict: 'suspicious',
      score: 45,
      reason: 'Before photo could not be analyzed. Manual inspection required.',
      reasonHi: 'पहले की फोटो का विश्लेषण नहीं हो सका। मैनुअल जांच आवश्यक।',
    };
  }

  const lumaDelta = after.avgLuma - before.avgLuma; // positive = brighter/cleaner
  const edgeDelta = before.edgeDensity - after.edgeDensity; // positive = smoother (filled pothole/cleared debris)
  const colorDelta = before.colorfulness - after.colorfulness; // positive = less chaotic/messy
  const darkDelta = before.darkRatio - after.darkRatio;
  const greenDelta = after.greenRatio - before.greenRatio;

  // Similarity check (same photo reused / cosmetic only)
  const lumaClose = Math.abs(after.avgLuma - before.avgLuma) < 6;
  const edgeClose = Math.abs(after.edgeDensity - before.edgeDensity) < 0.015;
  const colorClose = Math.abs(after.colorfulness - before.colorfulness) < 4;
  const samePhotoLikely = lumaClose && edgeClose && colorClose;

  // Category-aware improvement heuristic
  let improvement = 0;
  if (category === 'pothole') {
    improvement = clamp(edgeDelta * 220 + lumaDelta * 0.3 + colorDelta * 0.15, -30, 45);
  } else if (category === 'waste' || category === 'drainage' || category === 'waterlogging') {
    improvement = clamp(lumaDelta * 0.45 + colorDelta * 0.25 + darkDelta * 40 + edgeDelta * 60, -30, 45);
  } else if (category === 'streetlight') {
    improvement = clamp(lumaDelta * 0.8 + darkDelta * 60, -30, 50);
  } else {
    // air_dust
    improvement = clamp(colorDelta * 0.3 + lumaDelta * 0.25 + greenDelta * 30, -30, 40);
  }

  let score = Math.round(55 + improvement);
  if (samePhotoLikely) score = Math.min(score, 28);
  score = clamp(score, 5, 98);

  if (samePhotoLikely) {
    return {
      verdict: 'rejected',
      score,
      reason: 'AI comparison indicates before/after photos are nearly identical. Possible fake closure or no actual fix. Ticket flagged for inspection.',
      reasonHi: 'AI तुलना में पहले/बाद की फोटो लगभग समान मिलीं। संभवतः फर्जी क्लोज़र या वास्तविक मरम्मत नहीं। जांच के लिए टिकट फ्लैग किया गया।',
    };
  }

  if (score >= 60) {
    return {
      verdict: 'verified',
      score,
      reason: `AI before/after comparison shows visible improvement (change score ${score}/100). Fix accepted; citizen can still confirm.`,
      reasonHi: `AI पहले/बाद तुलना में स्पष्ट सुधार दिखा (स्कोर ${score}/100)। मरम्मत स्वीकार; नागरिक पुष्टि कर सकते हैं।`,
    };
  }

  return {
    verdict: 'suspicious',
    score,
    reason: `AI could not confirm a clear fix (score ${score}/100). Issue may be only temporarily covered. Ticket sent back for inspection.`,
    reasonHi: `AI स्पष्ट मरम्मत की पुष्टि नहीं कर सका (स्कोर ${score}/100)। समस्या शायद अस्थायी रूप से ढकी गई। टिकट जांच के लिए वापस भेजा गया।`,
  };
}
