import "server-only";

import { REACTIONS } from "@/lib/constants";
import { db } from "@/lib/db";

const iso = (date: Date | null | undefined) => date?.toISOString() ?? "";

function promptColumns(revision: { promptType: string; word1: string | null; word2: string | null; place: string | null; objectWord: string | null; emotionWord: string }) {
  return {
    prompt_type: revision.promptType.toLowerCase(),
    word_1: revision.word1 ?? "",
    word_2: revision.word2 ?? "",
    place: revision.place ?? "",
    object_word: revision.objectWord ?? "",
    emotion_word: revision.emotionWord,
  };
}

export async function exportRecords(kind: string): Promise<Record<string, unknown>[] | null> {
  if (kind === "stories") {
    const stories = await db.story.findMany({ include: { revisions: { orderBy: { version: "asc" }, include: { promptProvider: { select: { id: true, name: true, username: true, profileColor: true } } } } }, orderBy: { storyCode: "asc" } });
    return stories.flatMap((story) => story.revisions.map((revision) => ({
      story_id: story.id, story_code: story.storyCode, story_status: story.status,
      revision_id: revision.id, revision_number: revision.version, is_current_revision: revision.id === story.currentRevisionId ? 1 : 0,
      title: revision.title, content: revision.content, ...promptColumns(revision), writing_time_seconds: revision.writingTimeSeconds ?? "", source: revision.source ?? "",
      prompt_provider_user_id: revision.promptProvider?.id ?? "", prompt_provider_username: revision.promptProvider?.username ?? "", prompt_provider_name: revision.promptProvider?.name ?? revision.promptProviderName ?? "", prompt_provider_color: revision.promptProvider?.profileColor.toLowerCase() ?? "", prompt_provider_legacy_name: revision.promptProviderName ?? "",
      notes: revision.notes ?? "", first_published_at: iso(story.publishedAt), revision_created_at: iso(revision.createdAt), story_created_at: iso(story.createdAt), story_updated_at: iso(story.updatedAt),
    })));
  }

  if (kind === "users") {
    const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
    return users.map((user) => ({ reader_id: user.id, reader_name: user.name, username: user.username, role: user.role, profile_color: user.profileColor.toLowerCase(), is_active: user.isActive ? 1 : 0, created_at: iso(user.createdAt), updated_at: iso(user.updatedAt), deactivated_at: iso(user.deactivatedAt) }));
  }

  if (kind === "comments") {
    const comments = await db.storyComment.findMany({
      include: { story: true, storyRevision: { include: { promptProvider: { select: { id: true, name: true, username: true, profileColor: true } } } }, user: { select: { id: true, name: true, username: true, profileColor: true } } },
      orderBy: { createdAt: "asc" },
    });
    return comments.map((comment) => ({
      comment_id: comment.id, story_id: comment.storyId, story_code: comment.story.storyCode, story_revision_id: comment.storyRevisionId, story_revision_number: comment.storyRevision.version,
      story_title: comment.storyRevision.title, story_content: comment.storyRevision.content, ...promptColumns(comment.storyRevision), writing_time_seconds: comment.storyRevision.writingTimeSeconds ?? "", source: comment.storyRevision.source ?? "",
      prompt_provider_user_id: comment.storyRevision.promptProvider?.id ?? "", prompt_provider_username: comment.storyRevision.promptProvider?.username ?? "", prompt_provider_name: comment.storyRevision.promptProvider?.name ?? comment.storyRevision.promptProviderName ?? "", prompt_provider_color: comment.storyRevision.promptProvider?.profileColor.toLowerCase() ?? "",
      reader_id: comment.user.id, reader_name: comment.user.name, reader_username: comment.user.username, reader_profile_color: comment.user.profileColor.toLowerCase(), comment_content: comment.content, comment_created_at: iso(comment.createdAt), comment_updated_at: iso(comment.updatedAt),
    }));
  }

  if (kind === "story-requests") {
    const requests = await db.storyRequest.findMany({
      include: {
        requester: { select: { id: true, name: true, username: true, profileColor: true } },
        story: { select: { id: true, storyCode: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return requests.map((request) => ({
      request_id: request.id,
      requester_id: request.requester.id,
      requester_name: request.requester.name,
      requester_username: request.requester.username,
      requester_profile_color: request.requester.profileColor.toLowerCase(),
      place: request.place,
      object_word: request.objectWord,
      emotion_word: request.emotionWord,
      status: request.status.toLowerCase(),
      story_id: request.story?.id ?? "",
      story_code: request.story?.storyCode ?? "",
      requested_at: iso(request.createdAt),
      updated_at: iso(request.updatedAt),
      resolved_at: iso(request.resolvedAt),
    }));
  }

  const feedback = await db.storyFeedback.findMany({ include: { story: true, storyRevision: { include: { promptProvider: { select: { id: true, name: true, username: true, profileColor: true } } } }, user: true, reactions: { include: { reaction: true } } }, orderBy: { createdAt: "asc" } });
  if (kind === "feedback") return feedback.map((item) => ({ feedback_id: item.id, story_id: item.storyId, story_code: item.story.storyCode, story_revision_id: item.storyRevisionId, story_revision_number: item.storyRevision.version, reader_id: item.userId, overall_rating: item.overallRating, clarity_rating: item.clarityRating, interest_rating: item.interestRating, word_integration_rating: item.wordIntegrationRating, emotion_clarity_rating: item.emotionClarityRating, liked_most: item.likedMost ?? "", improvement_suggestion: item.improvementSuggestion ?? "", additional_feedback: item.additionalFeedback ?? "", feedback_created_at: iso(item.createdAt), feedback_updated_at: iso(item.updatedAt) }));
  if (kind === "reactions") return feedback.flatMap((item) => item.reactions.map((selected) => ({ feedback_id: item.id, story_code: item.story.storyCode, reader_id: item.userId, reaction_code: selected.reaction.code.toLowerCase(), reaction_label: selected.reaction.label, other_text: selected.otherText ?? "" })));
  if (kind === "story-feedback-dataset") return feedback.map((item) => {
    const selected = new Map(item.reactions.map((reaction) => [reaction.reaction.code, reaction]));
    const oneHot = Object.fromEntries(REACTIONS.map(([code]) => [`reaction_${code.toLowerCase()}`, selected.has(code) ? 1 : 0]));
    return {
      story_id: item.storyId, story_code: item.story.storyCode, story_revision_id: item.storyRevisionId, story_revision_number: item.storyRevision.version,
      story_title: item.storyRevision.title, story_content: item.storyRevision.content, ...promptColumns(item.storyRevision), writing_time_seconds: item.storyRevision.writingTimeSeconds ?? "", source: item.storyRevision.source ?? "",
      prompt_provider_user_id: item.storyRevision.promptProvider?.id ?? "", prompt_provider_username: item.storyRevision.promptProvider?.username ?? "", prompt_provider_name: item.storyRevision.promptProvider?.name ?? item.storyRevision.promptProviderName ?? "", prompt_provider_color: item.storyRevision.promptProvider?.profileColor.toLowerCase() ?? "",
      reader_id: item.userId, reader_name: item.user.name, reader_profile_color: item.user.profileColor.toLowerCase(), overall_rating: item.overallRating, clarity_rating: item.clarityRating, interest_rating: item.interestRating, word_integration_rating: item.wordIntegrationRating, emotion_clarity_rating: item.emotionClarityRating,
      liked_most: item.likedMost ?? "", improvement_suggestion: item.improvementSuggestion ?? "", additional_feedback: item.additionalFeedback ?? "", feedback_created_at: iso(item.createdAt), feedback_updated_at: iso(item.updatedAt), ...oneHot, reaction_other_text: selected.get("OTHER")?.otherText ?? "",
    };
  });
  return null;
}
