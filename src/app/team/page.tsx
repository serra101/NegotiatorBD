import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const TEAM = [
  "Md. Abidur Rahman Neloy",
  "Md. Ahnaf Hasan Rhythm",
  "Shoumen Das Joy",
  "Swarna Akter",
  "Israt Jahan",
];

export default function TeamPage() {
  return (
    <div className="flex min-h-screen flex-col items-center bg-gray-50 px-6 py-16 dark:bg-surface-dark">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          Built by the Community, For the Community
        </h1>
        <p className="mt-4 text-lg text-muted">
          Meet the minds behind Negotiator BD — a team dedicated to bringing
          price transparency to every market in Bangladesh.
        </p>

        <div className="mt-12 space-y-4">
          {TEAM.map((name) => (
            <div
              key={name}
              className="rounded-xl border border-gray-200 bg-white px-8 py-5 dark:border-border-dark dark:bg-gray-900"
            >
              <p className="text-lg font-semibold">{name}</p>
            </div>
          ))}
        </div>

        <div className="mt-16">
          <Link href="/">
            <Logo size="lg" className="justify-center" />
          </Link>
        </div>
      </div>
    </div>
  );
}
