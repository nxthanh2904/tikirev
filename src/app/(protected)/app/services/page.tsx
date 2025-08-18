"use client";

import { useRouter } from "next/navigation";
import { PageContainer } from "../_components/page-container";
import { clientApi, type RouterOutputs } from "~/app/_lib/trpc";
import { ServiceGroup } from "./_components/service-group";

export default function Page() {
  const router = useRouter();
  const { data, isLoading } = clientApi.item.getItemsAndCategories.useQuery();

  const handleServiceClick = (serviceId: string) => {
    router.push(`/app/services/${serviceId}`);
  };

  if (isLoading) {
    return (
      <PageContainer title="Services">
        <div className="space-y-8">
          <ServiceGroup.Skeleton />
          <ServiceGroup.Skeleton />
        </div>
      </PageContainer>
    );
  }

  if (!data) {
    return (
      <PageContainer title="Services">
        <div>No services found</div>
      </PageContainer>
    );
  }

  return (
    <PageContainer title="Services">
      <div className="space-y-8">
        <ServiceGroup
          title="Uncategorised"
          items={data.uncategorised}
          onServiceClick={handleServiceClick}
        />

        {data.categories.map((category) => (
          <ServiceGroup
            key={category.id}
            title={category.name}
            items={category.items}
            onServiceClick={handleServiceClick}
          />
        ))}
      </div>
    </PageContainer>
  );
}
