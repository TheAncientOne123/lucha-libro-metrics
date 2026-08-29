import "dotenv/config";

import { PrismaClient, UserRole } from "@prisma/client";
import { REACTIONS } from "../src/lib/constants";
import { hashPassword } from "../src/lib/password";
import { userSchema } from "../src/lib/validators";

const prisma = new PrismaClient();

class BootstrapError extends Error {}

async function main() {
  const parsed = userSchema.safeParse({
    name: process.env.ADMIN_NAME,
    username: process.env.ADMIN_USERNAME,
    password: process.env.ADMIN_PASSWORD,
    isActive: true,
  });

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.message).join(" ");
    throw new BootstrapError(
      `Define ADMIN_NAME, ADMIN_USERNAME y ADMIN_PASSWORD. ${details}`,
    );
  }

  const existingAdmin = await prisma.user.findFirst({
    where: { role: UserRole.ADMIN },
    select: { username: true },
  });

  if (existingAdmin) {
    throw new BootstrapError(
      `Ya existe un administrador (@${existingAdmin.username}); no se modificó ningún dato.`,
    );
  }

  const usernameTaken = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { role: true },
  });

  if (usernameTaken) {
    throw new BootstrapError(
      `El username @${parsed.data.username} ya pertenece a otro usuario.`,
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const admin = await prisma.$transaction(async (tx) => {
    const createdAdmin = await tx.user.create({
      data: {
        name: parsed.data.name,
        username: parsed.data.username,
        passwordHash,
        role: UserRole.ADMIN,
        isActive: true,
      },
      select: { name: true, username: true },
    });

    for (const [index, [code, label]] of REACTIONS.entries()) {
      await tx.reaction.upsert({
        where: { code },
        create: { code, label, displayOrder: index + 1, isActive: true },
        update: { label, displayOrder: index + 1, isActive: true },
      });
    }

    return createdAdmin;
  });

  console.log(`Administrador creado: ${admin.name} (@${admin.username}).`);
  console.log(`Catálogo de reacciones preparado: ${REACTIONS.length} opciones.`);
}

main()
  .catch((error: unknown) => {
    if (error instanceof BootstrapError) {
      console.error(error.message);
    } else {
      console.error("No se pudo crear el administrador. Revisa la conexión y vuelve a intentarlo.");
    }
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
