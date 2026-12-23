import {activeAndroidRelease} from '@/lib/app-download';

export function GET() {
  return Response.json(activeAndroidRelease(), { headers: { 'Cache-Control': 'no-store' } });
}
