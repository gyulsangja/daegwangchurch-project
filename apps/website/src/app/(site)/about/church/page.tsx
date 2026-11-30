import { publicMetadata } from "@/lib/public-metadata";
import type { Metadata } from "next";
import { BookOpen, Church, HeartHandshake } from "lucide-react";

import { ContentShell, SectionTitle } from "../../../../components/site/content-shell";
import { PageHero } from "../../../../components/site/page-hero";
import { getChurchPageContent } from "@daegwang/server/features/pages/queries";
import { FaithPanel } from '../../../../components/site/faith-panel';

export const metadata: Metadata = publicMetadata({title: "교회소개", description: "서울 금천구 독산동 대한예수교장로회(고신) 대광교회의 시작과 신앙, 예배와 공동체를 소개합니다.", path: "/about/church"});

const icons = [BookOpen, Church, HeartHandshake];

export const dynamic = "force-dynamic";

export default async function ChurchPage() {
  const { content } = await getChurchPageContent();
  return (
    <>
      <PageHero
        eyebrow="ABOUT DAEGWANG"
        title={content.heroTitle}
        description={content.heroDescription}
      />
      <ContentShell>
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <FaithPanel label={content.sinceLabel}>{content.motto}</FaithPanel>
          <div>
            <SectionTitle eyebrow="우리의 시작" title={content.sectionTitle} />
            <div className="mt-7 whitespace-pre-line text-lg leading-9 text-text-secondary">{content.body}</div>
          </div>
        </div>
        <section aria-labelledby="church-values" className="mt-20 md:mt-28">
          <SectionTitle eyebrow="OUR VALUES" title="대광교회가 소중히 여기는 것" />
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {content.values.map(({ title, description }, index) => {
              const Icon = icons[index] ?? BookOpen;
              return (
              <article key={title} className="border-t border-border py-7 pr-6">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-6 text-xl font-extrabold tracking-[-0.03em]">{title}</h3>
                <p className="mt-3 leading-7 text-text-secondary">{description}</p>
              </article>
              );
            })}
          </div>
        </section>
      </ContentShell>
    </>
  );
}
