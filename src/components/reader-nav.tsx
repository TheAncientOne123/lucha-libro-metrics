import Link from "next/link";
import { logoutAction } from "@/app/actions/auth";

export function ReaderNav({ name }: { name: string }) {
  return (
    <header className="border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/stories"><span className="font-serif text-xl font-bold">Lucha Libro</span></Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link className="rounded-lg px-3 py-2 hover:bg-stone-100" href="/stories">Historias</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-stone-100" href="/requests">Pedir historia</Link>
          <Link className="hidden rounded-lg px-3 py-2 hover:bg-stone-100 sm:block" href="/stories?view=uncommented">Por comentar</Link>
          <Link className="hidden rounded-lg px-3 py-2 hover:bg-stone-100 sm:block" href="/stories?view=commented">Comentadas</Link>
          <Link className="rounded-lg px-3 py-2 hover:bg-stone-100" href="/profile">{name}</Link>
          <form action={logoutAction}><button className="rounded-lg px-3 py-2 text-stone-500 hover:bg-stone-100">Salir</button></form>
        </nav>
      </div>
    </header>
  );
}
