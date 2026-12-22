import Link from "next/link";
import { Empty, Page } from "./_components/ui/Page";
import { button } from "./_components/ui/styles";

export default function NotFound() {
  return (
    <Page>
      <Empty title="Nothing here" action={<Link href="/" className={button()}>Go to your closet</Link>}>
        It may have been deleted, or the link is wrong.
      </Empty>
    </Page>
  );
}
