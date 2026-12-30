import { MainLayout } from "@/components/layout/MainLayout";
import { Card } from "@/components/ui/Card";
import { Bookmark } from "lucide-react";

export default function SavedPage() {
  return (
    <MainLayout>
      <div className="p-6">
        <div className="mx-auto max-w-4xl">
          <h1 className="text-2xl font-bold">Saved</h1>
          <Card className="mt-6">
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <Bookmark className="h-12 w-12 text-muted" />
              <p className="text-muted">No saved items yet. Bookmark price reports to see them here.</p>
            </div>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
