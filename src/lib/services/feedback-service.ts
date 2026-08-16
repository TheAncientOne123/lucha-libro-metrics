import "server-only";

import { StoryStatus } from "@prisma/client";
import { db } from "@/lib/db";

type FeedbackInput = {
  overallRating: number;
  clarityRating: number;
  interestRating: number;
  wordIntegrationRating: number;
  emotionClarityRating: number;
  reactionIds: string[];
  otherReactionId: string | null;
  otherText: string | null;
  likedMost: string | null;
  improvementSuggestion: string | null;
  additionalFeedback: string | null;
};

export async function upsertFeedback(storyCode: string, userId: string, input: FeedbackInput) {
  const story = await db.story.findUnique({
    where: { storyCode },
    include: { feedback: { where: { userId }, select: { id: true, storyRevisionId: true } } },
  });
  if (!story || story.status !== StoryStatus.PUBLISHED || !story.currentRevisionId) {
    throw new Error("Esta historia no está disponible para evaluación.");
  }

  const reactions = await db.reaction.findMany({
    where: { id: { in: input.reactionIds }, isActive: true },
  });
  if (reactions.length !== new Set(input.reactionIds).size) throw new Error("Hay una reacción no válida.");
  const other = reactions.find((reaction) => reaction.code === "OTHER");
  if (other && !input.otherText) throw new Error("Describe la otra reacción.");

  const existing = story.feedback[0];
  const storyRevisionId = existing?.storyRevisionId ?? story.currentRevisionId;
  return db.$transaction(async (tx) => {
    const feedback = await tx.storyFeedback.upsert({
      where: { storyId_userId: { storyId: story.id, userId } },
      create: {
        storyId: story.id,
        storyRevisionId,
        userId,
        overallRating: input.overallRating,
        clarityRating: input.clarityRating,
        interestRating: input.interestRating,
        wordIntegrationRating: input.wordIntegrationRating,
        emotionClarityRating: input.emotionClarityRating,
        likedMost: input.likedMost,
        improvementSuggestion: input.improvementSuggestion,
        additionalFeedback: input.additionalFeedback,
      },
      update: {
        overallRating: input.overallRating,
        clarityRating: input.clarityRating,
        interestRating: input.interestRating,
        wordIntegrationRating: input.wordIntegrationRating,
        emotionClarityRating: input.emotionClarityRating,
        likedMost: input.likedMost,
        improvementSuggestion: input.improvementSuggestion,
        additionalFeedback: input.additionalFeedback,
      },
    });
    await tx.feedbackReaction.deleteMany({ where: { feedbackId: feedback.id } });
    if (reactions.length) {
      await tx.feedbackReaction.createMany({
        data: reactions.map((reaction) => ({
          feedbackId: feedback.id,
          reactionId: reaction.id,
          otherText: reaction.code === "OTHER" ? input.otherText : null,
        })),
      });
    }
    return feedback;
  });
}
