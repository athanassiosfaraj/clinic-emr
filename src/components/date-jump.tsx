"use client";

import { useRouter } from "next/navigation";

export function DateJump({ value, basePath }: { value: string; basePath: string }) {
  const router = useRouter();
  return <input type="date" defaultValue={value} className="!w-auto" onChange={(e) => e.target.value && router.push(`${basePath}?day=${e.target.value}`)} />;
}
