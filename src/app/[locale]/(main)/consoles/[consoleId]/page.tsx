import ConsoleDetailView from "@/components/consoles/ConsoleDetailView";
import { getConsoleDetailById } from "@/lib/queries/content";

export default async function ConsoleDetailPage({
  params,
}: {
  params: Promise<{ consoleId: string }>;
}) {
  const { consoleId } = await params;
  const consoleDetail = await getConsoleDetailById(consoleId);
  return <ConsoleDetailView consoleDetail={consoleDetail} />;
}
