const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const pdfPath = path.resolve(__dirname, '..', 'resource', 'sample.pdf');
const outDir = path.resolve(__dirname, '..', 'resource', 'images');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const buf = fs.readFileSync(pdfPath);
const str = buf.toString('latin1'); // 1:1 mapping so indexes align with bytes

const objRegex = /(\d+)\s+(\d+)\s+obj([\s\S]*?)endobj/g;
let m;
let count = 0;
const summary = [];
while ((m = objRegex.exec(str)) !== null) {
  const objIndex = m.index;
  const objBody = m[0];
  if (!/\/Subtype\s+\/Image/.test(objBody)) continue;

  // find stream and endstream
  const streamIdx = objBody.indexOf('\nstream');
  let streamKeywordIdx = objBody.indexOf('stream');
  if (streamKeywordIdx === -1) streamKeywordIdx = objBody.indexOf('\rstream');
  if (streamKeywordIdx === -1) {
    // try without newline
    streamKeywordIdx = objBody.indexOf('stream');
  }
  const endstreamIdx = objBody.indexOf('endstream');
  if (streamKeywordIdx === -1 || endstreamIdx === -1) continue; // can't extract

  // compute absolute positions in the full string
  const absStream = objIndex + streamKeywordIdx;
  // find stream data start (after the first newline following 'stream')
  let dataStart = absStream + 'stream'.length;
  // skip single CR/LF
  if (str[dataStart] === '\r' && str[dataStart+1] === '\n') dataStart += 2;
  else if (str[dataStart] === '\n' || str[dataStart] === '\r') dataStart += 1;

  const absEndstream = objIndex + endstreamIdx;
  const dataEnd = absEndstream; // data is between dataStart .. dataEnd-1
  const raw = Buffer.from(str.slice(dataStart, dataEnd), 'latin1');

  // parse dictionary for Filter, Width, Height, BitsPerComponent, ColorSpace
  const dictText = objBody.slice(0, streamKeywordIdx);
  const get = (name) => {
    const re = new RegExp('\\\/' + name + '\\s+([^\\s<>\[\]/]+|\[[^\]]+\]|<<[\s\S]*?>>)', 'm');
    const mm = dictText.match(re);
    return mm ? mm[1].trim() : null;
  };
  let filter = null;
  const filterMatch = dictText.match(/\/Filter\s+(\[[^\]]+\]|\/[^\s\n\r]+)/);
  if (filterMatch) {
    filter = filterMatch[1];
  }
  const width = get('Width');
  const height = get('Height');
  const bpc = get('BitsPerComponent');
  const cs = get('ColorSpace');

  // Determine extension and possibly decode
  let ext = 'bin';
  let savedPath = null;
  try {
    if (filter && /DCTDecode/.test(filter)) {
      ext = 'jpg';
      savedPath = path.join(outDir, `image_${++count}.${ext}`);
      fs.writeFileSync(savedPath, raw);
    } else if (filter && /JPXDecode/.test(filter)) {
      ext = 'jpx';
      savedPath = path.join(outDir, `image_${++count}.${ext}`);
      fs.writeFileSync(savedPath, raw);
    } else if (filter && /FlateDecode/.test(filter)) {
      // try to inflate
      const inflated = zlib.inflateSync(raw);
      // if we have width/height and DeviceRGB and 8 bits, write PPM P6
      if (width && height && bpc && cs && /DeviceRGB|\/DeviceRGB/.test(cs) && Number(bpc) === 8) {
        const w = Number(width);
        const h = Number(height);
        // Check size
        if (inflated.length === w * h * 3) {
          ext = 'ppm';
          savedPath = path.join(outDir, `image_${++count}.${ext}`);
          const header = `P6\n${w} ${h}\n255\n`;
          fs.writeFileSync(savedPath, Buffer.concat([Buffer.from(header, 'ascii'), inflated]));
        } else {
          // write raw inflated as bin
          savedPath = path.join(outDir, `image_${++count}.raw`);
          fs.writeFileSync(savedPath, inflated);
        }
      } else {
        // save inflated as raw
        savedPath = path.join(outDir, `image_${++count}.raw`);
        fs.writeFileSync(savedPath, inflated);
      }
    } else {
      // unknown filter: save raw stream
      savedPath = path.join(outDir, `image_${++count}.bin`);
      fs.writeFileSync(savedPath, raw);
    }
  } catch (err) {
    savedPath = path.join(outDir, `image_${++count}.err.bin`);
    fs.writeFileSync(savedPath, raw);
    summary.push({ idx: count, error: String(err) });
    continue;
  }

  summary.push({ idx: count, filter: filter || 'none', width, height, bpc, cs, file: path.relative(path.resolve(__dirname, '..'), savedPath) });
}

console.log('Extraction finished. Files written:', summary.length);
for (const s of summary) console.log(s);
if (summary.length === 0) console.log('No image XObjects extracted.');
else console.log('Images saved to', outDir);
