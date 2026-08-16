"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RatingChart({ title, values }: { title: string; values: Record<number, number> }) {
  const data = [1, 2, 3, 4, 5].map((rating) => ({ rating: `${rating}`, cantidad: values[rating] ?? 0 }));
  return (
    <div className="card p-5">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="rating" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="cantidad" fill="#9f3d2f" radius={[6, 6, 0, 0]} /></BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
