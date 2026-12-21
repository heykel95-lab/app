import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

// Web only: the page shell. Native apps never use this file.
// Since SDK 58 the head and body nodes from the server document (styles,
// scripts, metadata) must be passed through, or the page renders unstyled.
export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Questwell</title>
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: "body, svg text { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }" }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
