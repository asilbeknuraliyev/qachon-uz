import { EventWorkspace } from "@/components/EventWorkspace";

export const dynamic = "force-dynamic";

export default async function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventWorkspace eventId={id} />;
}
