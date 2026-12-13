import {PageNavigator} from '@daegwang/web-ui/components/ui/page-navigator';
export function ArchivePagination({ page, pageCount, total, filters = {} }: { page: number; pageCount: number; total: number; filters?: Record<string, string | undefined> }) {
  const query = new URLSearchParams();
  for (const [key,value] of Object.entries(filters)) if(value) query.set(key,value);
  return <PageNavigator page={page-1} pages={pageCount} total={total} url={'?'+query.toString()}/>;
}
