import { registerPlugin } from "@capacitor/core";

export interface NativeLicensePlugin {
  getDeviceId(): Promise<{
    deviceId: string;
  }>;

  getLicense(): Promise<{
    license: string;
  }>;

  saveLicense(options: {
    license: string;
  }): Promise<void>;

  clearLicense(): Promise<void>;
}

export const NativeLicense =
  registerPlugin<NativeLicensePlugin>("NativeLicense");