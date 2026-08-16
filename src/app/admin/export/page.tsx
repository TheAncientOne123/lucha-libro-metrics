const exports = [
  ["Stories", "Identidad, estado y todas las revisiones de cada historia.", "stories"],
  ["Users", "Lectores, estado y timestamps; nunca incluye hashes.", "users"],
  ["Feedback", "Una fila por evaluación individual.", "feedback"],
  ["Reactions", "Formato largo: una fila por reacción seleccionada.", "reactions"],
  ["Dataset combinado", "Una fila por evaluación con contenido, prompt y reacciones one-hot.", "story-feedback-dataset"],
] as const;

export default function ExportPage() {
  return <div className="space-y-6"><div><h1 className="page-title">Exportar datos</h1><p className="muted mt-2">CSV UTF-8 con nombres consistentes para pandas y análisis posterior.</p></div><div className="grid gap-4 lg:grid-cols-2">{exports.map(([title, description, slug]) => <div className="card flex items-center justify-between gap-4 p-6" key={slug}><div><h2 className="font-bold">{title}</h2><p className="muted mt-1">{description}</p></div><a className="button-primary shrink-0" href={`/api/admin/exports/${slug}`}>Descargar</a></div>)}</div></div>;
}
