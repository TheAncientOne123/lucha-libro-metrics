import { StoryPromptType, StoryStatus, UserColor } from "@prisma/client";
import Link from "next/link";
import { requireReader } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { promptProviderSummary, promptSummary } from "@/lib/story-prompts";
import { userCardColorClass } from "@/lib/user-colors";

type StoryCardData = {
  storyCode: string;
  publishedAt: Date | null;
  currentRevision: {
    title: string;
    promptType: StoryPromptType;
    word1: string | null;
    word2: string | null;
    place: string | null;
    objectWord: string | null;
    emotionWord: string;
    promptProviderName: string | null;
    promptProvider: { username: string; profileColor: UserColor } | null;
  } | null;
};

function StoryCard({ story, commented }: { story: StoryCardData; commented: boolean }) {
  return (
    <article className={`card flex h-full flex-col p-6 transition-colors ${userCardColorClass(story.currentRevision?.promptProvider?.profileColor)}`} data-profile-color={story.currentRevision?.promptProvider?.profileColor}>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-xs text-stone-400">{story.storyCode}</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${commented ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>{commented ? "Comentada" : "Por comentar"}</span>
      </div>
      <h3 className="mt-5 font-serif text-2xl font-bold">{story.currentRevision?.title}</h3>
      <p className="mt-2 text-sm text-stone-500">{formatDate(story.publishedAt)}</p>
      {story.currentRevision && <p className="mt-4 text-sm text-stone-600">{promptSummary(story.currentRevision)}</p>}
      {story.currentRevision && <p className="mt-2 text-xs font-semibold text-stone-500">{promptProviderSummary(story.currentRevision)}</p>}
      <div className="mt-auto pt-6">
        <Link className={commented ? "button-secondary" : "button-primary"} href={`/stories/${story.storyCode}`}>{commented ? "Ver conversación" : "Leer y comentar"}</Link>
      </div>
    </article>
  );
}

export default async function StoriesPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const reader = await requireReader();
  const { view } = await searchParams;
  const stories = await db.story.findMany({
    where: { status: StoryStatus.PUBLISHED },
    include: {
      currentRevision: { include: { promptProvider: { select: { username: true, profileColor: true } } } },
      comments: { where: { userId: reader.id }, select: { id: true } },
    },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
  });
  const uncommented = stories.filter((story) => !story.comments.length);
  const commented = stories.filter((story) => story.comments.length);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-5 py-10">
      <div>
        <p className="text-sm font-semibold text-accent">Biblioteca privada</p>
        <h1 className="mt-2 font-serif text-4xl font-bold">Hola, {reader.name}</h1>
        <p className="mt-3 text-stone-500">Lee con calma, comparte una observación concreta y aprende de las lecturas del grupo.</p>
      </div>
      {view !== "commented" && <section>
        <div className="mb-5 flex items-baseline justify-between"><h2 className="text-2xl font-bold">Por comentar</h2><span className="muted">{uncommented.length}</span></div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {uncommented.map((story) => <StoryCard key={story.id} story={story} commented={false} />)}
          {!uncommented.length && <p className="card p-6 text-stone-500">Ya comentaste todas las historias publicadas.</p>}
        </div>
      </section>}
      {view !== "uncommented" && <section>
        <div className="mb-5 flex items-baseline justify-between"><h2 className="text-2xl font-bold">Ya comentadas</h2><span className="muted">{commented.length}</span></div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {commented.map((story) => <StoryCard key={story.id} story={story} commented />)}
          {!commented.length && <p className="card p-6 text-stone-500">Todavía no has publicado comentarios.</p>}
        </div>
      </section>}
    </div>
  );
}
