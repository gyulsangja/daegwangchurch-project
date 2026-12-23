import release from './android-release.json';
// Keep the QR destination stable when the APK or future store links change.
export const appDownloadPageUrl = 'https://daegwangchurch.kr/app';
export const iphoneGuidePageUrl = 'https://daegwangchurch.kr/mobile';
export const androidDownloadUrl = release.downloadUrl;
export const androidVersion = release.version;
export const androidBuild = release.build;
export function activeAndroidRelease(now=Date.now()){
  return now<Date.parse(release.expiresAt)?release:null;
}
