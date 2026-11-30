import { publicMetadata } from "@/lib/public-metadata";
import type { Metadata } from "next";

import { NewsListPage } from "../../../../components/content/news-list-page";
import { getEventDescription, getPublishedEvents } from "@daegwang/server/features/events/queries";

export const metadata: Metadata = publicMetadata({title: "교회 일정", description: "대광교회의 예배·교육·공동체 행사 일정을 확인하세요. 각 일정에서 날짜와 장소, 행사 안내를 살펴보실 수 있습니다.", path: "/news/events"});

type Props = { searchParams: Promise<{ q?: string }> };

export default async function EventsPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const events = await getPublishedEvents(q);
  const items = events.map((event) => {
    const description = getEventDescription(event.description);
    return {
      slug: event.slug,
      title: event.title,
      date: event.startsAt.toLocaleDateString("ko-KR"),
      category: event.category,
      summary: description.replace(/\s+/g, " ").slice(0, 140) || [event.location, event.ministryName].filter(Boolean).join(" · ") || "교회 일정 안내입니다.",
    };
  });
  return <NewsListPage eyebrow="EVENTS" title="교회 일정" description="예배·교육·공동체 모임의 날짜와 장소를 확인하세요. 일정 제목을 누르면 자세한 안내를 보실 수 있습니다." items={items} basePath="/news/events" query={q} />;
}

