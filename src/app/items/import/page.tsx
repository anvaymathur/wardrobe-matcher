import type { Metadata } from "next";
import { BulkAdd } from "@/app/_components/BulkAdd";
import { Page } from "@/app/_components/ui/Page";

export const metadata: Metadata = { title: "Add several" };

export default function BulkAddPage() {
  return (
    <Page title="Add several" intro="Choose your photos, name them or let the stylist do it, then save them all." back={{ href: "/items/new", label: "Add item" }} width="narrow">
      <BulkAdd />
    </Page>
  );
}
