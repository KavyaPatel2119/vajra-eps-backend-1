
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

if (
  !ENCRYPTION_KEY ||
  !/^[0-9a-fA-F]{64}$/.test(ENCRYPTION_KEY)
) {
  throw new Error(
    'ENCRYPTION_KEY must be a valid 64-character hexadecimal key'
  );
}

export class EncryptionService {
  private static readonly key = Buffer.from(
    ENCRYPTION_KEY,
    'hex'
  );

  static encrypt(plaintext: string): string {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
      'aes-256-gcm',
      this.key,
      iv
    );

    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return [
      iv.toString('hex'),
      authTag.toString('hex'),
      encrypted.toString('hex')
    ].join(':');
  }

  static decrypt(encryptedData: string): string {
    const parts = encryptedData.split(':');

    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const [ivHex, authTagHex, dataHex] = parts;

    if (
      !/^[0-9a-fA-F]{24}$/.test(ivHex) ||
      !/^[0-9a-fA-F]{32}$/.test(authTagHex) ||
      !/^(?:[0-9a-fA-F]{2})*$/.test(dataHex)
    ) {
      throw new Error('Invalid encrypted data');
    }

    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');
    const encrypted = Buffer.from(dataHex, 'hex');

    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      this.key,
      iv
    );

    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final()
    ]);

    return decrypted.toString('utf8');
  }

  static generateHash(text: string): string {
    return crypto
      .createHash('sha256')
      .update(text)
      .digest('hex');
  }

  static generateRandomToken(length: number = 32): string {
    if (!Number.isInteger(length) || length < 16 || length > 128) {
      throw new Error('Token length must be between 16 and 128 bytes');
    }

    return crypto.randomBytes(length).toString('hex');
  }
}

export default EncryptionService;
