import { requireNativeModule, type NativeModule } from 'expo';

declare class MkNative extends NativeModule<{ onShared: (e: { text: string }) => void }> {
  /** Tutti i dati binari passano in base64. */
  derive(password: string, salt: string, iterations: number): Promise<string>;
  decrypt(file: string, key: string, salt: string): Promise<string | null>;
  encrypt(plain: string, key: string, salt: string): Promise<string>;
  sha1(data: string): Promise<string>;
  /** null se non ci sono bordi bianchi da togliere */
  trimWhite(image: string): Promise<string | null>;
  /** vuoto prima di Android 12 */
  systemColors(): Record<string, string>;
  takeShared(): string | null;
}

export default requireNativeModule<MkNative>('MkNative');
