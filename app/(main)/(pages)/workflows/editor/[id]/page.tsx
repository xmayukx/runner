import EditorProvider from "@/providers/editor-provider";
import React from "react";
import EditorCanvas from "./_components/editor-canvas";

function Page() {
  return (
    <div className="h-full">
      <EditorProvider>
        <EditorCanvas />
      </EditorProvider>
    </div>
  );
}

export default Page;
