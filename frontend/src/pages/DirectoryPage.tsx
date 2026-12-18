import { DirectorySearch } from "../features/directory/DirectorySearch.tsx";
import { COPY } from "../lib/copy.ts";

export function DirectoryPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">
        {COPY.directory.title}
      </h1>
      <DirectorySearch />
    </div>
  );
}
