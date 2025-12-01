// src/utils/bin-conversion.util.ts
export class BinConversion {
  static stringToArrayBuffer(str: string): ArrayBuffer {
    const encoder = new TextEncoder();
    return encoder.encode(str).buffer;
  }

  static arrayBufferToBase58(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    const alphabet =
      '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

    let num = BigInt(0);
    for (let i = 0; i < bytes.length; i++) {
      num = num * BigInt(256) + BigInt(bytes[i]);
    }

    let encoded = '';
    while (num > 0) {
      const remainder = num % BigInt(58);
      num = num / BigInt(58);
      encoded = alphabet[Number(remainder)] + encoded;
    }

    for (let i = 0; i < bytes.length && bytes[i] === 0; i++) {
      encoded = alphabet[0] + encoded;
    }

    return encoded;
  }
}
