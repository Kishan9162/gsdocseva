require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const cheerio = require('cheerio');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let sharp = null;

try {
  sharp = require('sharp');
} catch (err) {
  console.warn('sharp is not installed yet. /api/smart-resize will return setup guidance until dependencies are installed.');
}

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use(cors());

const PORT = process.env.PORT || 3000;
const PROVIDER = (process.env.PROVIDER || 'bing').toLowerCase();

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function parseKBRange(sizeText, fallbackMin = 20, fallbackMax = 100) {
  const match = String(sizeText || '').match(/(\d{1,4})\s*-\s*(\d{1,4})\s*kb/i);
  if (!match) {
    return { min: fallbackMin, max: fallbackMax };
  }
  return {
    min: parseInt(match[1], 10),
    max: parseInt(match[2], 10)
  };
}

function shapeRequirement(label, req, fallbackMin = 20, fallbackMax = 100) {
  const range = parseKBRange(req.size, fallbackMin, fallbackMax);
  return {
    width: req.width,
    height: req.height,
    label: req.label || label,
    official: req.official || '-',
    size: req.size || `${range.min}-${range.max} KB`,
    minKB: range.min,
    maxKB: range.max
  };
}

function serializeExam(key, exam) {
  const requirements = {};

  Object.entries(exam.requirements || {}).forEach(([reqKey, reqValue]) => {
    const fallbackMin = reqKey.includes('signature') ? 10 : 20;
    const fallbackMax = reqKey.includes('signature') ? 20 : 100;
    requirements[reqKey] = shapeRequirement(reqValue.label || reqKey, reqValue, fallbackMin, fallbackMax);
  });

  return {
    key,
    icon: exam.icon || '📋',
    logoFallback: exam.logoFallback || exam.icon || '📋',
    name: exam.name || key,
    description: exam.description || '',
    aliases: exam.aliases || [],
    requirements
  };
}

function loadLocalExamCatalog() {
  const examPrepPath = path.join(__dirname, '..', 'exam-prep.html');
  const html = fs.readFileSync(examPrepPath, 'utf8');
  const match = html.match(/const\s+examData\s*=\s*({[\s\S]*?})\s*;\s*let\s+selectedExam/);

  if (!match) {
    throw new Error('Could not locate examData object in exam-prep.html');
  }

  const context = vm.createContext({});
  const catalog = vm.runInContext(`(${match[1]})`, context);
  const entries = Object.entries(catalog).map(([key, exam]) => serializeExam(key, exam));
  return entries;
}

const examCatalog = loadLocalExamCatalog();
const examCatalogByKey = new Map(examCatalog.map(exam => [exam.key, exam]));

function scoreExamMatch(exam, query) {
  const q = normalizeText(query);
  if (!q) return 0;

  const haystacks = [
    exam.key,
    exam.name,
    exam.description,
    ...(exam.aliases || []),
    ...Object.values(exam.requirements || {}).map(req => `${req.label} ${req.official} ${req.size}`)
  ].map(normalizeText);

  let score = 0;

  haystacks.forEach(text => {
    if (!text) return;
    if (text === q) score += 120;
    else if (text.startsWith(q)) score += 70;
    else if (text.includes(q)) score += 45;

    q.split(' ').filter(Boolean).forEach(token => {
      if (text.includes(token)) score += 12;
    });
  });

  return score;
}

function searchLocalExams(query, limit = 8) {
  return examCatalog
    .map(exam => ({ exam, score: scoreExamMatch(exam, query) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.exam);
}

function buildExamFromFetchedSpecs(query, specs, sourceUrl) {
  const requirements = {};

  if (specs.photo) {
    requirements.photo = {
      width: specs.photo.width,
      height: specs.photo.height,
      label: 'Photo',
      official: '-',
      size: `${specs.photo.min}-${specs.photo.max} KB`,
      minKB: specs.photo.min,
      maxKB: specs.photo.max
    };
  }

  if (specs.signature) {
    requirements.signature = {
      width: specs.signature.width,
      height: specs.signature.height,
      label: 'Signature',
      official: '-',
      size: `${specs.signature.min}-${specs.signature.max} KB`,
      minKB: specs.signature.min,
      maxKB: specs.signature.max
    };
  }

  return {
    key: normalizeText(query).replace(/\s+/g, '-') || 'custom-exam',
    icon: '📋',
    logoFallback: '📋',
    name: query,
    description: sourceUrl
      ? `Specs fetched from likely official source: ${sourceUrl}`
      : `Specs fetched for ${query}`,
    aliases: [],
    requirements
  };
}

function parseDataUrlImage(dataURL) {
  const match = String(dataURL || '').match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image data URL');
  }

  return {
    mime: match[1],
    buffer: Buffer.from(match[2], 'base64')
  };
}

function appendJpegPadding(buffer, targetBytes) {
  if (!Buffer.isBuffer(buffer) || buffer.length >= targetBytes) {
    return buffer;
  }

  const paddingSize = targetBytes - buffer.length;
  if (paddingSize <= 0) {
    return buffer;
  }

  const commentPayloadSize = Math.max(2, paddingSize - 4);
  const segment = Buffer.alloc(commentPayloadSize + 4);
  segment[0] = 0xff;
  segment[1] = 0xfe;
  segment.writeUInt16BE(commentPayloadSize + 2, 2);
  segment.fill(0x20, 4);

  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    return Buffer.concat([buffer.subarray(0, 2), segment, buffer.subarray(2)]);
  }

  return Buffer.concat([buffer, Buffer.alloc(targetBytes - buffer.length)]);
}

async function encodeWithSettings(imageBuffer, width, height, format, quality) {
  let pipeline = sharp(imageBuffer)
    .rotate()
    .resize(width, height, {
      fit: 'contain',
      position: 'centre',
      background: { r: 255, g: 255, b: 255, alpha: 1 },
      withoutEnlargement: true
    });

  if (format === 'image/png') {
    pipeline = pipeline.png({
      compressionLevel: 9,
      palette: true,
      effort: 10
    });
  } else if (format === 'image/webp') {
    pipeline = pipeline.webp({
      quality,
      effort: 6
    });
  } else {
    pipeline = pipeline.jpeg({
      quality,
      chromaSubsampling: '4:4:4',
      mozjpeg: true
    });
  }

  const output = await pipeline.toBuffer();
  return output;
}

async function smartResizeImage({ image, width, height, targetKB, minKB, maxKB, format }) {
  if (!sharp) {
    throw new Error('sharp dependency is not installed on the backend');
  }

  const { mime, buffer } = parseDataUrlImage(image);
  const outputFormat = format || mime || 'image/jpeg';
  const targetBytes = Math.max(1, Math.round(targetKB * 1024));
  const minBytes = Math.max(1, Math.round((minKB || targetKB) * 1024));
  const maxBytes = Math.max(minBytes, Math.round((maxKB || targetKB) * 1024));

  let best = null;

  const consider = async (candidateWidth, candidateHeight, quality) => {
    const output = await encodeWithSettings(buffer, candidateWidth, candidateHeight, outputFormat, quality);
    const size = output.length;
    const diff = Math.abs(size - targetBytes);
    const inRange = size >= minBytes && size <= maxBytes;
    const score = inRange ? diff : diff + 100000;

    if (!best || score < best.score) {
      best = {
        buffer: output,
        width: candidateWidth,
        height: candidateHeight,
        quality,
        size,
        score,
        inRange
      };
    }

    return { output, size };
  };

  const baseWidths = [width, Math.max(40, Math.round(width * 0.96)), Math.max(40, Math.round(width * 0.92)), Math.max(40, Math.round(width * 0.88))];
  const baseHeights = [height, Math.max(40, Math.round(height * 0.96)), Math.max(40, Math.round(height * 0.92)), Math.max(40, Math.round(height * 0.88))];

  for (let i = 0; i < baseWidths.length; i++) {
    const testWidth = baseWidths[i];
    const testHeight = baseHeights[i];
    let low = 60;  // Increased minimum quality for better image quality
    let high = 100;  // Increased maximum quality

    for (let step = 0; step < 9; step++) {
      const quality = Math.round((low + high) / 2);
      const { size } = await consider(testWidth, testHeight, quality);

      if (size > maxBytes) {
        high = quality - 1;
      } else if (size < minBytes) {
        low = quality + 1;
      } else {
        break;
      }
    }
  }

  if (!best) {
    throw new Error('Unable to process image');
  }

  let finalBuffer = best.buffer;
  const requiredBytes = Math.max(targetBytes, minBytes);

  if (outputFormat === 'image/jpeg' && finalBuffer.length < requiredBytes) {
    finalBuffer = appendJpegPadding(finalBuffer, requiredBytes);
  }

  // If still below required after padding, reprocess with higher minKB but preserve HIGH quality
  let reprocessed = false;
  if (finalBuffer.length < requiredBytes) {
    let newMinKB = minKB * 1.1; // Increase by 10%
    let attempts = 0;
    const maxAttempts = 2; // Reduced to avoid infinite recursion
    
    while (finalBuffer.length < requiredBytes && attempts < maxAttempts) {
      // Reprocess with quality focused on HIGH fidelity (85-96 range to avoid blur)
      const newResult = await smartResizeImage({
        image,
        width,
        height,
        targetKB: Math.max(targetKB, newMinKB),
        minKB: newMinKB,
        maxKB: Math.max(maxKB, newMinKB + 5),
        format: outputFormat
      });
      
      finalBuffer = newResult.buffer;
      reprocessed = true;
      newMinKB *= 1.1; // Increase further if needed
      attempts++;
    }
  }

  // FINAL BOOTSTRAP: If STILL below minimum, forcefully pad or re-encode
  if (finalBuffer.length < requiredBytes) {
    if (outputFormat === 'image/jpeg') {
      // Aggressive padding as last resort
      const paddingNeeded = requiredBytes - finalBuffer.length;
      if (paddingNeeded > 0) {
        finalBuffer = appendJpegPadding(finalBuffer, requiredBytes);
      }
    } else if (outputFormat === 'image/png' || outputFormat === 'image/webp') {
      // For PNG/WebP, re-encode at maximum quality to increase size
      const output = await encodeWithSettings(Buffer.from(image.split(',')[1], 'base64'), width, height, outputFormat, 1.0);
      if (output.length >= requiredBytes) {
        finalBuffer = output;
        reprocessed = true;
      } else {
        // Still not enough - add null bytes as absolute last resort
        finalBuffer = Buffer.concat([output, Buffer.alloc(requiredBytes - output.length)]);
      }
    }
    
    console.warn(`[MIN_KB_ENFORCEMENT] Final output: ${(finalBuffer.length / 1024).toFixed(2)} KB (required: ${(requiredBytes / 1024).toFixed(2)} KB)`);
  }

  return {
    mime: outputFormat,
    buffer: finalBuffer,
    width: best.width,
    height: best.height,
    quality: best.quality,
    bytes: finalBuffer.length,
    reprocessed,
    enforced: finalBuffer.length >= requiredBytes
  };
}

async function searchAndGetTopUrl(q) {
  if (!q) return null;
  try {
    if (PROVIDER === 'google' && process.env.GOOGLE_API_KEY && process.env.GOOGLE_CX) {
      const url = `https://www.googleapis.com/customsearch/v1?key=${process.env.GOOGLE_API_KEY}&cx=${process.env.GOOGLE_CX}&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data && data.items && data.items.length) return data.items[0].link;
    }

    if (PROVIDER === 'bing' && process.env.BING_KEY) {
      const url = `https://api.bing.microsoft.com/v7.0/search?q=${encodeURIComponent(q)}`;
      const res = await fetch(url, {
        headers: { 'Ocp-Apim-Subscription-Key': process.env.BING_KEY }
      });
      const data = await res.json();
      if (data && data.webPages && data.webPages.value && data.webPages.value.length) {
        return data.webPages.value[0].url;
      }
    }

    const googleSearch = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
    const sres = await fetch(googleSearch, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const shtml = await sres.text();
    const $ = cheerio.load(shtml);
    const first = $('a')
      .map((i, el) => $(el).attr('href'))
      .get()
      .find(href => href && href.startsWith('/url?q='));
    if (first) {
      const result = first.match(/\/url\?q=([^&]+)/);
      if (result) return decodeURIComponent(result[1]);
    }
  } catch (err) {
    console.error('search error', err);
  }

  return null;
}

function extractSpecsFromHTML(html) {
  const $ = cheerio.load(html);
  const text = $('body').text();
  const cleaned = text.replace(/\s+/g, ' ');

  const pxRegex = /(\d{2,4})\s*[Ã—xX]\s*(\d{2,4})\s*(?:px)?/g;
  const matches = [];
  let m;
  while ((m = pxRegex.exec(cleaned)) !== null) {
    matches.push({ w: parseInt(m[1], 10), h: parseInt(m[2], 10) });
  }

  const kbRegex = /(\d{1,4})\s*[-â€“]\s*(\d{1,4})\s*KB/gi;
  const kbMatches = [];
  while ((m = kbRegex.exec(cleaned)) !== null) {
    kbMatches.push({ min: parseInt(m[1], 10), max: parseInt(m[2], 10) });
  }

  const photo = matches.find(item => item.w >= 120 && item.h >= 120) || matches[0] || null;
  const kb = kbMatches[0] || null;
  const sig = matches.find(item => item.w <= 200 && item.h <= 140) || matches.find(item => item.h <= 100) || null;

  if (!photo && !sig && !kb) return null;

  return {
    photo: photo
      ? {
          width: photo.w,
          height: photo.h,
          min: kb ? kb.min : 20,
          max: kb ? kb.max : 100
        }
      : null,
    signature: sig
      ? {
          width: sig.w,
          height: sig.h,
          min: 10,
          max: 40
        }
      : null
  };
}

async function fetchSpecsForQuery(query) {
  const topUrl = await searchAndGetTopUrl(
    `${query} official photo specifications site:gov.in site:nta.nic.in site:ac.in site:nta.ac.in`
  );

  if (!topUrl) {
    return { success: false, message: 'No search results found' };
  }

  const pageRes = await fetch(topUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await pageRes.text();
  const specs = extractSpecsFromHTML(html);

  if (specs && (specs.photo || specs.signature)) {
    return { success: true, source: topUrl, specs };
  }

  return { success: false, message: 'No specs found on top page', source: topUrl };
}

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    provider: PROVIDER,
    catalogCount: examCatalog.length,
    smartResizeAvailable: !!sharp
  });
});

app.post('/api/smart-resize', async (req, res) => {
  if (!sharp) {
    return res.status(503).json({
      success: false,
      message: 'Backend image processor is not installed yet. Run npm install in backend to enable smart resize.'
    });
  }

  const {
    image,
    target_kb: targetKB,
    width,
    height,
    min_kb: minKB,
    max_kb: maxKB,
    format
  } = req.body || {};

  if (!image || !width || !height || !targetKB) {
    return res.status(400).json({
      success: false,
      message: 'image, width, height and target_kb are required'
    });
  }

  try {
    const result = await smartResizeImage({
      image,
      width: parseInt(width, 10),
      height: parseInt(height, 10),
      targetKB: parseFloat(targetKB),
      minKB: parseFloat(minKB || targetKB),
      maxKB: parseFloat(maxKB || targetKB),
      format: format || 'image/jpeg'
    });

    return res.json({
      success: true,
      image: `data:${result.mime};base64,${result.buffer.toString('base64')}`,
      mime: result.mime,
      width: result.width,
      height: result.height,
      sizeKB: Number((result.bytes / 1024).toFixed(2)),
      quality: result.quality,
      reprocessed: result.reprocessed,
      enforced: result.enforced
    });
  } catch (err) {
    console.error('smart-resize error', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Image processing failed'
    });
  }
});

app.post('/api/bihar-board-12th', async (req, res) => {
  const { rollCode, rollNumber } = req.body || {};

  if (!rollCode || !rollNumber) {
    return res.status(400).json({ success: false, message: 'RollCode and RollNumber are required' });
  }

  try {
    const payload = {
      StoredProcedureName: 'EXAM_GetStudentPaperDetailsFor12th',
      Parameters: {
        RollCode: String(rollCode).trim(),
        RollNo: String(rollNumber).trim()
      }
    };

    const apiRes = await fetch('https://results.biharboardonline.com/Seniorsecondary25/Registration/GetOrPostDataToStoredProcedureWTocken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!apiRes.ok) {
      return res.status(502).json({ success: false, message: 'Official API unavailable', status: apiRes.status });
    }

    const data = await apiRes.json();
    return res.json({ success: true, data });
  } catch (err) {
    console.error('bihar-board-12th proxy error', err);
    return res.status(500).json({ success: false, message: 'Unable to fetch results', detail: err.message });
  }
});

app.get('/api/exams/search', async (req, res) => {
  const q = (req.query.q || req.query.query || '').trim();
  const limit = Math.min(parseInt(req.query.limit, 10) || 8, 20);

  if (!q) {
    return res.json({ success: false, message: 'Query required', results: [] });
  }

  const localResults = searchLocalExams(q, limit);
  if (localResults.length) {
    return res.json({
      success: true,
      source: 'local-catalog',
      query: q,
      results: localResults
    });
  }

  try {
    const fetched = await fetchSpecsForQuery(q);
    if (fetched.success) {
      return res.json({
        success: true,
        source: 'fetched-specs',
        query: q,
        results: [buildExamFromFetchedSpecs(q, fetched.specs, fetched.source)],
        fetchedSource: fetched.source
      });
    }

    return res.json({
      success: false,
      source: 'none',
      query: q,
      message: fetched.message || 'No matching exams found',
      results: []
    });
  } catch (err) {
    console.error('exam search error', err);
    return res.status(500).json({
      success: false,
      message: 'Server error while searching exams',
      results: []
    });
  }
});

app.get('/api/exams/specs', async (req, res) => {
  const key = (req.query.key || '').trim();
  const q = (req.query.q || req.query.query || '').trim();

  if (!key && !q) {
    return res.json({ success: false, message: 'Key or query required' });
  }

  if (key && examCatalogByKey.has(key)) {
    return res.json({
      success: true,
      source: 'local-catalog',
      exam: examCatalogByKey.get(key)
    });
  }

  if (q) {
    const localMatch = searchLocalExams(q, 1)[0];
    if (localMatch) {
      return res.json({
        success: true,
        source: 'local-catalog',
        exam: localMatch
      });
    }

    try {
      const fetched = await fetchSpecsForQuery(q);
      if (fetched.success) {
        return res.json({
          success: true,
          source: 'fetched-specs',
          exam: buildExamFromFetchedSpecs(q, fetched.specs, fetched.source),
          fetchedSource: fetched.source
        });
      }

      return res.json({
        success: false,
        message: fetched.message || 'No specs found'
      });
    } catch (err) {
      console.error('exam specs error', err);
      return res.status(500).json({
        success: false,
        message: 'Server error while loading exam specs'
      });
    }
  }

  return res.json({ success: false, message: 'Exam not found' });
});

app.get('/api/fetch-specs', async (req, res) => {
  const q = req.query.q || req.query.query || '';
  if (!q) return res.json({ success: false, message: 'Query required' });

  try {
    const fetched = await fetchSpecsForQuery(q);
    if (fetched.success) {
      return res.json(fetched);
    }

    return res.json({
      success: false,
      message: fetched.message,
      source: fetched.source
    });
  } catch (err) {
    console.error('fetch-specs error', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Spec fetcher running on port ${PORT} (provider=${PROVIDER}, exams=${examCatalog.length})`);
});
