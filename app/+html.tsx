import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

// Web only: the page shell. Native apps never use this file.
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Questwell</title>
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: "body, svg text { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
