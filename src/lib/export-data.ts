import "server-only";

import { db } from "@/lib/db";
import { REACTIONS } from "@/lib/constants";

const iso = (date: Date | null | undefined) => date?.toISOString() ?? "";

export async function exportRecords(kind: string): Promise<Record<string, unknown>[] | null> {
  if (kind === "stories") {
    const stories = await db.story.findMany({ include: { revisions: { orderBy: { version: "asc" }, include: { promptProvider: { select: { id: true, name: true, username: true } } } } }, orderBy: { storyCode: "asc" } });
    return stories.flatMap((story) => story.revisions.map((revision) => ({ story_id: story.id, story_code: story.storyCode, story_status: story.status, revision_id: revision.id, revision_number: revision.version, is_current_revision: revision.id === story.currentRevisionId ? 1 : 0, title: revision.title, content: revision.content, word_1: revision.word1, word_2: revision.word2, emotion_word: revision.emotionWord, writing_time_seconds: revision.writingTimeSeconds ?? "", source: revision.source ?? "", prompt_provider_user_id: revision.promptProvider?.id ?? "", prompt_provider_username: revision.promptProvider?.username ?? "", prompt_provider_name: revision.promptProvider?.name ?? revision.promptProviderName ?? "", prompt_provider_legacy_name: revision.promptProviderName ?? "", notes: revision.notes ?? "", first_published_at: iso(story.publishedAt), revision_created_at: iso(revision.createdAt), story_created_at: iso(story.createdAt), story_updated_at: iso(story.updatedAt) })));
  }
  if (kind === "users") {
    const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
    return users.map((user) => ({ reader_id: user.id, reader_name: user.name, username: user.username, role: user.role, is_active: user.isActive ? 1 : 0, created_at: iso(user.createdAt), updated_at: iso(user.updatedAt), deactivated_at: iso(user.deactivatedAt) }));
  }
  const feedback = await db.storyFeedback.findMany({ include: { story: true, storyRevision: { include: { promptProvider: { select: { id: true, name: true, username: true } } } }, user: true, reactions: { include: { reaction: true } } }, orderBy: { createdAt: "asc" } });
  if (kind === "feedback") return feedback.map((item) => ({ feedback_id: item.id, story_id: item.storyId, story_code: item.story.storyCode, story_revision_id: item.storyRevisionId, story_revision_number: item.storyRevision.version, reader_id: item.userId, overall_rating: item.overallRating, clarity_rating: item.clarityRating, interest_rating: item.interestRating, word_integration_rating: item.wordIntegrationRating, emotion_clarity_rating: item.emotionClarityRating, liked_most: item.likedMost ?? "", improvement_suggestion: item.improvementSuggestion ?? "", additional_feedback: item.additionalFeedback ?? "", feedback_created_at: iso(item.createdAt), feedback_updated_at: iso(item.updatedAt) }));
  if (kind === "reactions") return feedback.flatMap((item) => item.reactions.map((selected) => ({ feedback_id: item.id, story_code: item.story.storyCode, reader_id: item.userId, reaction_code: selected.reaction.code.toLowerCase(), reaction_label: selected.reaction.label, other_text: selected.otherText ?? "" })));
  if (kind === "story-feedback-dataset") return feedback.map((item) => {
    const selected = new Map(item.reactions.map((reaction) => [reaction.reaction.code, reaction]));
    const oneHot = Object.fromEntries(REACTIONS.map(([code]) => [`reaction_${code.toLowerCase()}`, selected.has(code) ? 1 : 0]));
    return { story_id: item.storyId, story_code: item.story.storyCode, story_revision_id: item.storyRevisionId, story_revision_number: item.storyRevision.version, story_title: item.storyRevision.title, story_content: item.storyRevision.content, word_1: item.storyRevision.word1, word_2: item.storyRevision.word2, emotion_word: item.storyRevision.emotionWord, writing_time_seconds: item.storyRevision.writingTimeSeconds ?? "", source: item.storyRevision.source ?? "", prompt_provider_user_id: item.storyRevision.promptProvider?.id ?? "", prompt_provider_username: item.storyRevision.promptProvider?.username ?? "", prompt_provider_name: item.storyRevision.promptProvider?.name ?? item.storyRevision.promptProviderName ?? "", reader_id: item.userId, reader_name: item.user.name, overall_rating: item.overallRating, clarity_rating: item.clarityRating, interest_rating: item.interestRating, word_integration_rating: item.wordIntegrationRating, emotion_clarity_rating: item.emotionClarityRating, liked_most: item.likedMost ?? "", improvement_suggestion: item.improvementSuggestion ?? "", additional_feedback: item.additionalFeedback ?? "", feedback_created_at: iso(item.createdAt), feedback_updated_at: iso(item.updatedAt), ...oneHot, reaction_other_text: selected.get("OTHER")?.otherText ?? "" };
  });
  return null;
}
