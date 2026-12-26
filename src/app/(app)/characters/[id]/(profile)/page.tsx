import { NotebookPenIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState, Section } from "@/components/common/layout";
import { Button } from "@/components/ui/button";
import { toAttributes } from "@/lib/domain";
import { formatDate } from "@/lib/utils";
import { loadCharacter, type CharacterPageProps } from "@/server/load-character";

export default async function CharacterOverviewPage({ params }: CharacterPageProps) {
  const { character: c, tags } = await loadCharacter((await params).id);
  const facts: [string, React.ReactNode][] = [
    ["Alias", c.alias], ["Born", c.date_of_birth && formatDate(c.date_of_birth)], ["Age", c.fictional_age], ["Gender", c.gender],
    ["Nationality", c.nationality], ["Occupation", c.occupation], ["Height", c.height_cm && `${c.height_cm} cm`],
    ["Weight", c.weight_kg && `${c.weight_kg} kg`], ["MBTI", c.mbti], ...Object.entries(toAttributes(c.custom_attributes)),
  ];
  const stories: [string, string | null][] = [
    ["Personality", c.personality], ["Biography", c.biography], ["Backstory", c.backstory], ["Interests", c.interests], ["Likes", c.likes], ["Dislikes", c.dislikes],
  ];
  const shownFacts = facts.filter(([, v]) => v);
  const shownStories = stories.filter(([, v]) => v);

  if (!shownFacts.length && !shownStories.length && !c.short_description) {
    return (
      <EmptyState icon={NotebookPenIcon} title="This profile is blank" description={`Describe who ${c.name} is: background, personality, the details that matter to the story.`}>
        <Button asChild><Link href={`/characters/${c.id}/edit`}>Fill in the profile</Link></Button>
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="grid max-w-prose content-start gap-7">
        {c.short_description && <p className="text-base">{c.short_description}</p>}
        {shownStories.map(([label, text]) => <Section key={label} title={label}><p className="leading-relaxed whitespace-pre-wrap text-muted-foreground">{text}</p></Section>)}
      </div>
      <aside className="grid content-start gap-6">
        {shownFacts.length > 0 && (
          <dl className="grid grid-cols-[7rem_minmax(0,1fr)] gap-y-2.5 text-sm">
            {shownFacts.map(([label, value]) => <div key={label} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd></div>)}
          </dl>
        )}
        {tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
            {tags.map((t) => <li key={t}><Link href={`/characters?tag=${encodeURIComponent(t)}`} className="block rounded bg-secondary px-2 py-0.5 text-xs hover:bg-accent">{t}</Link></li>)}
          </ul>
        )}
      </aside>
    </div>
  );
}
