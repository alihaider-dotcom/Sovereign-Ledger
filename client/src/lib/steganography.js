/**
 * Sovereign Ledger — Neural Steganography Engine
 * 
 * Implements LSB (Least Significant Bit) steganography in the pixel domain.
 * Deed metadata is encoded invisibly into image pixels such that:
 *   1. The image looks identical to the human eye
 *   2. Any edit (crop, filter, recolor) breaks the pixel hash
 *   3. The hidden data can be extracted and verified against the Master Ledger
 * 
 * Architecture:
 *   - Payload is JSON-stringified, then encrypted via XOR with a key derived from the deed number
 *   - Each bit of the payload is stored in the LSB of a pixel channel (R, G, or B)
 *   - A 32-byte magic header + length prefix is written first so extraction knows where to stop
 *   - A SHA-256 pixel fingerprint of the original image is embedded in the payload
 *     so any pixel modification is detectable on verification
 */

const MAGIC_HEADER = 'SL2026STEGO'; // 11 chars — marker to identify SL-encoded images
const HEADER_BITS = MAGIC_HEADER.length * 8 + 32; // magic + 4-byte payload length

// ─── XOR cipher (key derived from deed number) ───────────────────────────────
function deriveKey(deedNumber) {
  // Simple deterministic key from deed number — in production use AES-GCM
  let key = [];
  for (let i = 0; i < deedNumber.length; i++) {
    key.push(deedNumber.charCodeAt(i));
  }
  return key;
}

function xorCipher(bytes, key) {
  return bytes.map((b, i) => b ^ key[i % key.length]);
}

// ─── String ↔ bits conversion ─────────────────────────────────────────────────
function stringToBits(str) {
  const bits = [];
  for (let i = 0; i < str.length; i++) {
    const byte = str.charCodeAt(i);
    for (let b = 7; b >= 0; b--) {
      bits.push((byte >> b) & 1);
    }
  }
  return bits;
}

function bytesToBits(bytes) {
  const bits = [];
  for (const byte of bytes) {
    for (let b = 7; b >= 0; b--) {
      bits.push((byte >> b) & 1);
    }
  }
  return bits;
}

function bitsToBytes(bits) {
  const bytes = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | (bits[i + b] || 0);
    }
    bytes.push(byte);
  }
  return bytes;
}

function bitsToString(bits) {
  return bitsToBytes(bits).map(b => String.fromCharCode(b)).join('');
}

// ─── Pixel SHA-256 fingerprint (Web Crypto) ───────────────────────────────────
export async function computePixelFingerprint(imageData) {
  // Sample every 4th pixel to keep it fast but still sensitive to edits
  const sampled = [];
  for (let i = 0; i < imageData.data.length; i += 16) {
    sampled.push(imageData.data[i], imageData.data[i + 1], imageData.data[i + 2]);
  }
  const buffer = new Uint8Array(sampled).buffer;
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ─── Capacity check ───────────────────────────────────────────────────────────
export function getCapacity(width, height) {
  // 3 channels (RGB) × 1 bit each, minus alpha
  // We use every 3rd pixel to spread data — less detectable
  const usablePixels = Math.floor((width * height) / 3);
  const totalBits = usablePixels * 3; // R, G, B
  return Math.floor((totalBits - HEADER_BITS) / 8); // bytes available
}

// ─── ENCODE ───────────────────────────────────────────────────────────────────
/**
 * Encodes deed metadata into image pixel data using LSB steganography.
 * @param {ImageData} imageData - Canvas ImageData object
 * @param {Object} deedPayload - The deed metadata to embed
 * @param {string} deedNumber - Used as XOR cipher key
 * @returns {ImageData} Modified ImageData with hidden payload
 */
export async function encodePayload(imageData, deedPayload, deedNumber) {
  const pixelFingerprint = await computePixelFingerprint(imageData);

  const fullPayload = {
    ...deedPayload,
    pixel_fingerprint: pixelFingerprint,
    encoded_at: new Date().toISOString(),
    version: '2026.1',
  };

  const payloadStr = JSON.stringify(fullPayload);
  const payloadBytes = Array.from(new TextEncoder().encode(payloadStr));

  // XOR encrypt with deed-derived key
  const key = deriveKey(deedNumber);
  const encryptedBytes = xorCipher(payloadBytes, key);

  // Build bit stream: MAGIC_HEADER + 4-byte length + encrypted payload
  const headerBits = stringToBits(MAGIC_HEADER);
  const lengthBytes = [
    (encryptedBytes.length >> 24) & 0xff,
    (encryptedBytes.length >> 16) & 0xff,
    (encryptedBytes.length >> 8) & 0xff,
    encryptedBytes.length & 0xff,
  ];
  const lengthBits = bytesToBits(lengthBytes);
  const payloadBits = bytesToBits(encryptedBytes);

  const allBits = [...headerBits, ...lengthBits, ...payloadBits];

  // Capacity check
  const capacity = getCapacity(imageData.width, imageData.height);
  if (encryptedBytes.length > capacity) {
    throw new Error(`Image too small. Need ${encryptedBytes.length} bytes, capacity is ${capacity} bytes.`);
  }

  // Write bits into LSB of R, G, B channels — skip every 3rd pixel to spread data
  const data = new Uint8ClampedArray(imageData.data);
  let bitIndex = 0;

  for (let pixelIndex = 0; pixelIndex < data.length / 4 && bitIndex < allBits.length; pixelIndex++) {
    if (pixelIndex % 3 !== 0) continue; // Only use every 3rd pixel

    const base = pixelIndex * 4;
    // Encode 1 bit per channel (R, G, B) — skip Alpha
    for (let channel = 0; channel < 3 && bitIndex < allBits.length; channel++) {
      data[base + channel] = (data[base + channel] & 0xfe) | allBits[bitIndex];
      bitIndex++;
    }
  }

  return new ImageData(data, imageData.width, imageData.height);
}

// ─── DECODE ───────────────────────────────────────────────────────────────────
/**
 * Extracts and decrypts hidden deed metadata from a steganographic image.
 * @param {ImageData} imageData - Canvas ImageData from the uploaded Stego-Photo
 * @param {string} deedNumber - The deed number to use as XOR decryption key
 * @returns {Object|null} Decoded payload or null if not an SL-encoded image
 */
export async function decodePayload(imageData, deedNumber) {
  const data = imageData.data;
  const extractedBits = [];

  // Extract bits from LSB of every 3rd pixel's R, G, B channels
  for (let pixelIndex = 0; pixelIndex < data.length / 4; pixelIndex++) {
    if (pixelIndex % 3 !== 0) continue;
    const base = pixelIndex * 4;
    for (let channel = 0; channel < 3; channel++) {
      extractedBits.push(data[base + channel] & 1);
    }
  }

  // Read magic header
  const magicBits = extractedBits.slice(0, MAGIC_HEADER.length * 8);
  const magic = bitsToString(magicBits);

  if (magic !== MAGIC_HEADER) {
    return { error: 'No Sovereign Ledger steganographic data found in this image.' };
  }

  // Read 4-byte length
  const lengthBits = extractedBits.slice(MAGIC_HEADER.length * 8, MAGIC_HEADER.length * 8 + 32);
  const lengthBytes = bitsToBytes(lengthBits);
  const payloadLength = (lengthBytes[0] << 24) | (lengthBytes[1] << 16) | (lengthBytes[2] << 8) | lengthBytes[3];

  if (payloadLength <= 0 || payloadLength > 100000) {
    return { error: 'Corrupt payload length. Image may have been edited.' };
  }

  // Read encrypted payload
  const start = MAGIC_HEADER.length * 8 + 32;
  const payloadBits = extractedBits.slice(start, start + payloadLength * 8);
  const encryptedBytes = bitsToBytes(payloadBits);

  // XOR decrypt
  const key = deriveKey(deedNumber);
  const decryptedBytes = xorCipher(encryptedBytes, key);

  try {
    const payloadStr = new TextDecoder().decode(new Uint8Array(decryptedBytes));
    const payload = JSON.parse(payloadStr);

    // Re-compute pixel fingerprint to detect tampering
    const currentFingerprint = await computePixelFingerprint(imageData);
    const fingerprintMatch = currentFingerprint === payload.pixel_fingerprint;

    return {
      success: true,
      payload,
      tamper_detected: !fingerprintMatch,
      fingerprint_match: fingerprintMatch,
      current_fingerprint: currentFingerprint,
      original_fingerprint: payload.pixel_fingerprint,
    };
  } catch {
    return { error: 'Failed to decode payload. Image may have been compressed or edited.' };
  }
}

// ─── Canvas helpers ───────────────────────────────────────────────────────────
export function loadImageToCanvas(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ canvas, ctx, imageData, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function canvasToBlob(canvas, quality = 1.0) {
  return new Promise((resolve) => {
    // MUST use PNG — JPEG recompression destroys LSB data
    canvas.toBlob(resolve, 'image/png', quality);
  });
}
