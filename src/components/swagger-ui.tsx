"use client";

import SwaggerUI from "swagger-ui-react";

type SwaggerUiProps = {
  url: string;
};

export function SwaggerUi({ url }: SwaggerUiProps) {
  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_80px_-48px_rgba(20,20,23,0.45)]">
      <SwaggerUI
        url={url}
        deepLinking
        docExpansion="list"
        defaultModelsExpandDepth={1}
        defaultModelExpandDepth={1}
        displayRequestDuration
      />
    </div>
  );
}
