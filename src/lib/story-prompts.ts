import { StoryPromptType } from "@prisma/client";

type PromptRevision = {
  promptType: StoryPromptType;
  word1: string | null;
  word2: string | null;
  place: string | null;
  objectWord: string | null;
  emotionWord: string;
};

export function promptParts(revision: PromptRevision) {
  if (revision.promptType === StoryPromptType.PLACE_OBJECT_EMOTION) {
    return [
      { label: "Lugar", value: revision.place ?? "—" },
      { label: "Objeto", value: revision.objectWord ?? "—" },
      { label: "Emoción", value: revision.emotionWord },
    ];
  }

  return [
    { label: "Palabra 1", value: revision.word1 ?? "—" },
    { label: "Palabra 2", value: revision.word2 ?? "—" },
    { label: "Emoción", value: revision.emotionWord },
  ];
}

type PromptProviderRevision = {
  promptProvider?: { username: string } | null;
  promptProviderName?: string | null;
};

export function promptProviderSummary(revision: PromptProviderRevision) {
  if (revision.promptProvider) return `@${revision.promptProvider.username}`;
  return revision.promptProviderName || "No registrado";
}

export function promptSummary(revision: PromptRevision) {
  return promptParts(revision).map((part) => part.value).join(" · ");
}
