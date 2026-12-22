import type { Metadata } from "next";
import { ItemForm } from "@/app/_components/ItemForm";
import { Page } from "@/app/_components/ui/Page";

export const metadata: Metadata = { title: "Add item" };

export default function NewItemPage() {
  return (
    <Page title="Add item" back={{ href: "/", label: "Closet" }} width="narrow">
      <ItemForm />
    </Page>
  );
}
