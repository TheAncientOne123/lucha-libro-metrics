import { PrismaClient, StoryPromptType, StoryRequestStatus, StorySource, StoryStatus, UserColor, UserRole } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { REACTIONS } from "../src/lib/constants";

const prisma = new PrismaClient();
const readerColors = [UserColor.CORAL, UserColor.GOLD, UserColor.LEAF, UserColor.MINT, UserColor.SKY] as const;

const stories = [
  { title: "El reloj de la azotea", word1: "reloj", word2: "azotea", emotionWord: "nostalgia", source: StorySource.FRIENDS, content: "El reloj dejó de funcionar la tarde en que vaciaron la casa. Desde la azotea, Elena escuchó todavía su tic tac mezclado con las campanas del barrio. No quiso corregirlo. Algunas horas merecen quedarse donde fueron felices." },
  { title: "Instrucciones para una tormenta", word1: "paraguas", word2: "sal", emotionWord: "tensión", source: StorySource.RANDOM_GENERATOR, content: "Primero dibuja un círculo de sal. Después abre el paraguas dentro de la habitación, aunque tu abuela dijera que traía mala suerte. Cuando la lluvia comience a caer del techo, no mires hacia arriba. Lo que nada sobre las nubes también puede verte." },
  { title: "La última fila", word1: "boleto", word2: "limón", emotionWord: "alegría", source: StorySource.COMPETITION, content: "Guardó el boleto durante treinta años. Olía a cajón y a un caramelo de limón que ya no existía. Cuando volvió el circo, encontró su antiguo asiento en la última fila. Allí estaba su hermano, igual de viejo, riéndose antes de que empezara la función." },
  { title: "Manual de objetos perdidos", word1: "guante", word2: "mapa", emotionWord: "curiosidad", source: StorySource.WEBSITE, content: "En la oficina de objetos perdidos había un guante que señalaba lugares sobre un mapa. Cada mañana elegía una calle distinta. Clara esperó hasta el cierre, se puso el guante y sintió que una mano invisible la guiaba hacia la puerta." },
  { title: "La habitación azul", word1: "llave", word2: "abeja", emotionWord: "miedo", source: StorySource.FRIENDS, content: "La llave apareció dentro de una colmena vacía. Una sola abeja la vigilaba. Mateo abrió la habitación azul y descubrió miles de zumbidos guardados en frascos. En el último estaba grabado su nombre." },
  { title: "Domingo en Marte", word1: "sopa", word2: "antena", emotionWord: "risa", source: StorySource.OTHER, content: "La primera sopa marciana sabía exactamente a domingo. Julia ajustó la antena para llamar a la Tierra, pero solo captó la receta de su madre: dos papas, una cebolla y no conquistar ningún planeta antes del postre." },
] as const;

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const readerPassword = process.env.SEED_READER_PASSWORD;
  if (!adminPassword || adminPassword.length < 12 || !readerPassword || readerPassword.length < 12) {
    throw new Error("Define SEED_ADMIN_PASSWORD y SEED_READER_PASSWORD con al menos 12 caracteres.");
  }
  await prisma.$transaction([
    prisma.feedbackReaction.deleteMany(), prisma.storyFeedback.deleteMany(), prisma.storyComment.deleteMany(), prisma.storyRequest.deleteMany(), prisma.story.updateMany({ data: { currentRevisionId: null } }), prisma.storyRevision.deleteMany(), prisma.story.deleteMany(), prisma.session.deleteMany(), prisma.loginThrottle.deleteMany(), prisma.user.deleteMany(), prisma.reaction.deleteMany(),
  ]);

  const [adminHash, readerHash] = await Promise.all([hashPassword(adminPassword), hashPassword(readerPassword)]);
  const admin = await prisma.user.create({ data: { name: "Administrador", username: (process.env.SEED_ADMIN_USERNAME || "admin").toLowerCase(), passwordHash: adminHash, role: UserRole.ADMIN } });
  const readers = await Promise.all(["Mau", "Vargas", "Sebastián", "Callejas", "Ulises"].map((name, index) => prisma.user.create({ data: { name, username: name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), passwordHash: readerHash, role: UserRole.READER, profileColor: readerColors[index] } })));
  const reactions = await Promise.all(REACTIONS.map(([code, label], index) => prisma.reaction.create({ data: { code, label, displayOrder: index + 1 } })));
  const reactionByCode = new Map(reactions.map((reaction) => [reaction.code, reaction.id]));
  const createdStories = [];
  for (let index = 0; index < stories.length; index += 1) {
    const data = stories[index];
    const story = await prisma.story.create({ data: { storyCode: `HIS-${String(index + 1).padStart(4, "0")}`, createdById: admin.id, status: index === 5 ? StoryStatus.DRAFT : StoryStatus.PUBLISHED, publishedAt: index === 5 ? null : new Date(Date.UTC(2026, 6, index + 1)) } });
    const revision = await prisma.storyRevision.create({ data: { storyId: story.id, version: 1, title: data.title, content: data.content, promptType: StoryPromptType.LEGACY_WORDS_EMOTION, word1: data.word1, word2: data.word2, emotionWord: data.emotionWord, writingTimeSeconds: 240 + index * 10, source: data.source, promptProviderUserId: readers[index % readers.length].id, createdById: admin.id } });
    createdStories.push(await prisma.story.update({ where: { id: story.id }, data: { currentRevisionId: revision.id }, include: { currentRevision: true } }));
  }
  const values = [
    [4, 5, 4, 4, 5], [5, 4, 5, 4, 4], [3, 4, 4, 3, 4], [4, 5, 5, 5, 4], [5, 4, 4, 5, 5],
  ];
  for (let storyIndex = 0; storyIndex < 5; storyIndex += 1) {
    for (let readerIndex = 0; readerIndex < Math.max(2, 5 - storyIndex); readerIndex += 1) {
      const story = createdStories[storyIndex]; const ratings = values[(storyIndex + readerIndex) % values.length];
      const feedback = await prisma.storyFeedback.create({ data: { storyId: story.id, storyRevisionId: story.currentRevisionId!, userId: readers[readerIndex].id, overallRating: ratings[0], clarityRating: ratings[1], interestRating: ratings[2], wordIntegrationRating: ratings[3], emotionClarityRating: ratings[4], likedMost: "La imagen final y el ritmo breve.", improvementSuggestion: readerIndex % 2 ? "Daría un poco más de espacio al conflicto." : "Podría aclarar la transición central.", additionalFeedback: readerIndex === 0 ? "Me gustaría leer otra historia en este mundo." : null } });
      const codes = readerIndex % 2 ? ["CURIOSITY", "INTRIGUE"] : ["SURPRISE", "JOY"];
      await prisma.feedbackReaction.createMany({ data: codes.map((code) => ({ feedbackId: feedback.id, reactionId: reactionByCode.get(code)! })) });
    }
  }
  for (let storyIndex = 0; storyIndex < 4; storyIndex += 1) {
    const story = createdStories[storyIndex];
    for (let readerIndex = 0; readerIndex < Math.max(1, 4 - storyIndex); readerIndex += 1) {
      await prisma.storyComment.create({ data: { storyId: story.id, storyRevisionId: story.currentRevisionId!, userId: readers[readerIndex].id, content: `La imagen central de ${story.currentRevision!.title} funciona porque orienta mi lectura. Como posibilidad de mejora, desarrollaría un poco más la decisión final del personaje.` } });
    }
  }
  await prisma.storyRequest.createMany({ data: [
    { requesterId: readers[0].id, place: "Un mercado nocturno", objectWord: "espejo", emotionWord: "asombro" },
    { requesterId: readers[2].id, place: "Una estación espacial", objectWord: "maleta", emotionWord: "nostalgia" },
    { requesterId: readers[4].id, place: "Un cine vacío", objectWord: "fotografía", emotionWord: "inquietud", status: StoryRequestStatus.DECLINED, resolvedAt: new Date(Date.UTC(2026, 7, 20)) },
  ] });
  await prisma.$executeRawUnsafe(`SELECT setval('story_code_seq', 6, true)`);
  console.log(`Seed completo: admin, ${readers.length} lectores, ${createdStories.length} historias.`);
}

main().catch((error) => { console.error(error); process.exit(1); }).finally(async () => prisma.$disconnect());
