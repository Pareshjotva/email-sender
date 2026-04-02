import CryptoJS from "crypto-js";

const KEY = process.env.ENCRYPTION_KEY!;

export function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, KEY).toString();
}

export function decrypt(cipher: string): string {
  return CryptoJS.AES.decrypt(cipher, KEY).toString(CryptoJS.enc.Utf8);
}
