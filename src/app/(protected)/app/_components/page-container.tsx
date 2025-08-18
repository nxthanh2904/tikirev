import {
  type ComponentProps,
  type PropsWithChildren,
  type ReactNode,
} from "react";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Heading, Title } from "~/app/_components/typography";
import { Button } from "~/app/_components/ui/button";
import { BackButton } from "~/app/_components/back-button";


export const PageContainerTitle = ({ title }: { title: string }) => (
  <Title>{title}</Title>
);

export const PageContainer = ({
  title,
  children,
  backButton,
}: PropsWithChildren<{
  title?: string | ReactNode;
  backButton?: ComponentProps<typeof BackButton>;
}>) => {
  return (
    <div className="mx-auto w-full max-w-6xl p-6 md:p-8">
      {backButton && <BackButton className="mb-1.5" {...backButton} />}
      {title && (
        <div className="mb-2 md:mb-4">
          {typeof title === "string" ? (
            <PageContainerTitle title={title} />
          ) : (
            title
          )}
        </div>
      )}
      <div>{children}</div>
    </div>
  );
};
