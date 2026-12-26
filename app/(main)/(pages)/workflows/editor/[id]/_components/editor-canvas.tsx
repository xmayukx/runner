"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  Background,
  Connection,
  BackgroundVariant,
  Edge,
  EdgeChange,
  NodeChange,
  ReactFlow,
  ReactFlowInstance,
  Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { EditorCanvasCardType, EditorNodeType } from "@/lib/types";
import { useEditor } from "@/providers/editor-provider";
import EditorCanvasCardSingle from "./editor-canvas-card-single";
import { useActivity } from "@/components/activity/use-activity";
import { cn } from "@/lib/utils";
import { ArrowLeft, Maximize, Minus, Play, Plus } from "lucide-react";
import ActivityFeed from "@/components/activity/activity-feed";
import { placeStep } from "@/lib/add-step";
import ConfirmDialog from "@/components/global/confirm-dialog";
import { Button } from "@/components/ui/button";
import { onTestRun } from "../_actions/block-settings";
import Link from "next/link";
import { BlockInfo, type LastResult } from "./activity-context";
import RunHealth from "./run-health";
import { useToast } from "@/hooks/use-toast";
import { usePathname } from "next/navigation";
import { v4 } from "uuid";
import { EditorCanvasDefaultCardTypes } from "@/lib/constants";
import StepPanel from "./step-panel";
import { onGetNodesEdges } from "../../../_actions/workflow-connections";
import { readTemplate } from "@/lib/engine/execute-text";
import { onCreateNodeEdges, onFlowPublish } from "../_actions/workflow-connections";
type Props = {};

const makeNode = (type: EditorCanvasCardType["type"], position: { x: number; y: number }): EditorNodeType => ({
  id: v4(),
  type,
  position,
  data: {
    title: type,
    description: EditorCanvasDefaultCardTypes[type].description,
    completed: false,
    current: false,
    metadata: {},
    type,
  },
});

const initialNodes: EditorNodeType[] = [];

const initialEdges: { id: string; source: string; target: string }[] = [];

const EditorCanvas = (props: Props) => {
  const { toast } = useToast();
  const { dispatch, state } = useEditor();
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [isWorkFlowLoading, setIsWorkFlowLoading] = useState<boolean>(true);
  const [reactFlowInstance, setReactFlowInstance] =
    useState<
      ReactFlowInstance<Node, { id: string; source: string; target: string }>
    >();
  const pathname = usePathname();

  const onDragOver = useCallback((event: any) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      //@ts-ignore
      setNodes((nds) => applyNodeChanges(changes, nds));
    },
    [setNodes],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      //@ts-ignore
      setEdges((eds) => applyEdgeChanges(changes, eds)),
    [setEdges],
  );
  const onEdgeDoubleClick = useCallback(
    (event: React.MouseEvent, edge: Edge) => {
      event.preventDefault();
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
    },
    [],
  );

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [],
  );

  const onDrop = useCallback(
    (event: any) => {
      event.preventDefault();

      const type: EditorCanvasCardType["type"] = event.dataTransfer.getData(
        "application/reactflow",
      );

      // check if the dropped element is valid
      if (typeof type === "undefined" || !type) {
        return;
      }

      const triggerAlreadyExists = state.editor.elements.find(
        (node) => node.type === "Trigger",
      );

      if (type === "Trigger" && triggerAlreadyExists) {
        toast({
          title: "Trigger already exists",
          description:
            "Only one trigger can be added to automations at the moment",
        });
        return;
      }

      // reactFlowInstance.project was renamed to reactFlowInstance.screenToFlowPosition
      // and you don't need to subtract the reactFlowBounds.left/top anymore
      // details: https://reactflow.dev/whats-new/2023-11-10
      if (!reactFlowInstance) return;
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      //@ts-ignore
      setNodes((nds) => nds.concat(makeNode(type, position)));
    },
    [reactFlowInstance, state],
  );

  const onAdd = (type: EditorCanvasCardType["type"]) => {
    const { parentId, position } = placeStep(nodes, edges, state.editor.selectedNode.id);
    const node = makeNode(type, position);
    setNodes((all) => all.concat(node));
    if (parentId) setEdges((all) => all.concat({ id: v4(), source: parentId, target: node.id }));
    setAdding(false);
    dispatch({ type: "SELECT_ELEMENT", payload: { element: node } });
    // after the new block has been measured
    setTimeout(() => reactFlowInstance?.fitView({ maxZoom: 1, duration: 200 }), 60);
  };

  const onRemove = (nodeId: string) => {
    setNodes((all) => all.filter((n) => n.id !== nodeId));
    setEdges((all) => all.filter((e) => e.source !== nodeId && e.target !== nodeId));
    handleClickCanvas();
  };

  const handleClickCanvas = () => {
    setAdding(false);
    dispatch({
      type: "SELECT_ELEMENT",
      payload: {
        element: {
          data: {
            completed: false,
            current: false,
            description: "",
            metadata: {},
            title: "",
            type: "Trigger",
          },
          id: "",
          position: { x: 0, y: 0 },
          type: "Trigger",
        },
      },
    });
  };

  useEffect(() => {
    dispatch({ type: "LOAD_DATA", payload: { edges, elements: nodes } });
  }, [nodes, edges]);

  const nodeTypes = useMemo(
    () => ({
      Action: EditorCanvasCardSingle,
      Trigger: EditorCanvasCardSingle,
      Email: EditorCanvasCardSingle,
      Condition: EditorCanvasCardSingle,
      AI: EditorCanvasCardSingle,
      Slack: EditorCanvasCardSingle,
      "Google Drive": EditorCanvasCardSingle,
      Notion: EditorCanvasCardSingle,
      Discord: EditorCanvasCardSingle,
      "Custom Webhook": EditorCanvasCardSingle,
      "Google Calendar": EditorCanvasCardSingle,
      Wait: EditorCanvasCardSingle,
      "Daily Digest": EditorCanvasCardSingle,
    }),
    [],
  );

  const id = pathname.split("/").pop()!;
  const [name, setName] = useState("Workflow");
  const [published, setPublished] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState<"editor" | "runs">("editor");
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [loadFailed, setLoadFailed] = useState(false);
  // nothing is saved until the workflow has loaded, or a blank canvas would overwrite it
  const savedRef = useRef<string | null>(null);
  const { data: activity, error: activityError } = useActivity(id);

  const snapshot = useMemo(
    () =>
      JSON.stringify([
        nodes.map(({ id, type, position, data }) => ({ id, type, position, data })),
        edges,
      ]),
    [nodes, edges],
  );

  const save = useCallback(async () => {
    if (savedRef.current === null || savedRef.current === snapshot) return true;
    setSaveState("saving");
    const [savedNodes, savedEdges] = JSON.parse(snapshot);
    const flowPath = savedEdges.flatMap((edge: any) =>
      savedNodes.filter((n: any) => n.id === edge.target).map((n: any) => n.type),
    );
    try {
      const result = await onCreateNodeEdges(
        id,
        JSON.stringify(savedNodes),
        JSON.stringify(savedEdges),
        JSON.stringify(flowPath),
      );
      if (!result) throw new Error("Not saved");
      savedRef.current = snapshot;
      setSaveState("saved");
      return true;
    } catch {
      setSaveState("error");
      return false;
    }
  }, [id, snapshot]);

  useEffect(() => {
    if (savedRef.current === null || savedRef.current === snapshot) return;
    setSaveState("saving");
    const timer = setTimeout(save, 700);
    return () => clearTimeout(timer);
  }, [snapshot, save]);

  const onToggle = async (next: boolean) => {
    setPublishing(true);
    setPublished(next); // show it at once; put back if the server says no
    try {
      if (!(await save())) throw new Error("Not saved");
      const result = await onFlowPublish(id, next);
      if (!result.ok) setPublished(!next);
      toast({
        title: result.ok ? (next ? "Workflow on" : "Workflow off") : "Not turned on",
        description: result.message,
      });
    } catch {
      setPublished(!next);
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setPublishing(false);
  };

  const [testing, setTesting] = useState(false);
  const [confirmTest, setConfirmTest] = useState(false);
  const testRun = async () => {
    setConfirmTest(false);
    setTesting(true);
    try {
      if (!(await save())) throw new Error("Not saved");
      const result = await onTestRun(id);
      toast({ title: result.ok ? "Test run started" : "Test not started", description: result.message });
    } catch {
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setTesting(false);
  };

  useEffect(() => {
    onGetNodesEdges(id)
      .then((flow) => {
        if (!flow) throw new Error("Not found");
        const loadedNodes: EditorNodeType[] = JSON.parse(flow.nodes || "[]");
        const loadedEdges = JSON.parse(flow.edges || "[]");
        savedRef.current = JSON.stringify([
          loadedNodes.map(({ id, type, position, data }) => ({ id, type, position, data })),
          loadedEdges,
        ]);
        setName(flow.name);
        setPublished(!!flow.publish);
        setMessages({
          Discord: flow.discordTemplate ?? "",
          Slack: flow.slackTemplate ?? "",
          Notion: flow.notionTemplate ? readTemplate(flow.notionTemplate) : "",
        });
        setNodes(loadedNodes);
        setEdges(loadedEdges);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setIsWorkFlowLoading(false));
  }, [id]);

  const runs = activity?.runs ?? [];
  const latest = runs[0];
  const results = useMemo(() => {
    const byNode: Record<string, LastResult> = {};
    for (const step of latest?.steps ?? []) byNode[step.nodeId] = step;
    return byNode;
  }, [latest]);
  const info = useMemo(() => ({ results, messages }), [results, messages]);
  const shownEdges = edges.map((edge) => ({ ...edge, animated: results[edge.target]?.status === "sending" }));
  const selected = nodes.find((n) => n.id === state.editor.selectedNode.id);
  const unavailable = isWorkFlowLoading || loadFailed;

  // the sheet covers part of a phone's canvas, so bring the block being edited into view
  const selectedId = selected?.id;
  useEffect(() => {
    if (!selectedId || window.innerWidth >= 768) return;
    // after the canvas has resized and a new block has been measured
    const timer = setTimeout(() => reactFlowInstance?.fitView({ nodes: [{ id: selectedId }], maxZoom: 1, duration: 200 }), 120);
    return () => clearTimeout(timer);
  }, [selectedId, reactFlowInstance]);

  return (
    <BlockInfo.Provider value={info}>
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-side px-3 py-2.5 md:flex-nowrap md:gap-3">
          <Link
            href="/workflows"
            aria-label="Back to workflows"
            className="grid size-9 shrink-0 place-items-center rounded-lg border text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-sm font-semibold">
              <span className="hidden font-normal text-muted-foreground lg:inline">Workflows /</span>
              <span className="truncate">{name}</span>
              {published && (
                <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-success/60 px-2 text-xs text-success">
                  <span className="size-1.5 rounded-full bg-success" />
                  Live
                </span>
              )}
            </h1>
            <p role="status" className={cn("text-xs text-muted-foreground", saveState === "error" && "text-destructive")}>
              {saveState === "saving" ? "Saving" : saveState === "error" ? "Not saved. Edit again to retry." : "Saved automatically"}
            </p>
          </div>
          <div role="tablist" className="order-last grid w-full grid-cols-2 gap-1 rounded-lg border p-1 text-sm md:order-none md:w-48">
            {(["editor", "runs"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn("h-7 rounded-md capitalize text-muted-foreground", view === v && "bg-accent font-medium text-foreground")}
              >
                {v}
              </button>
            ))}
          </div>
          <Button variant="outline" className="h-9 gap-2 px-3" onClick={() => setConfirmTest(true)} disabled={testing || unavailable} aria-label="Test run">
            <Play className="size-4" />
            <span className="hidden sm:inline">{testing ? "Starting" : "Test run"}</span>
          </Button>
          <ConfirmDialog
            open={confirmTest}
            onOpenChange={setConfirmTest}
            title="Send a test run?"
            description="This really sends your saved messages to the connected apps, using a sample file. Each one costs a credit."
            action="Send test run"
            onConfirm={testRun}
          />
          <Button variant="outline" className="h-9 px-3" disabled={publishing || unavailable} onClick={() => onToggle(!published)}>
            {published ? "Turn off" : "Turn on"}
          </Button>
        </header>

        {view === "runs" ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <div className="mx-auto max-w-2xl">
              <ActivityFeed data={activity} error={activityError} />
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            <div className="relative min-h-0 min-w-0 flex-1">
              {isWorkFlowLoading ? (
                <p className="grid h-full place-items-center text-sm text-muted-foreground">Loading workflow</p>
              ) : loadFailed ? (
                <p role="alert" className="grid h-full place-items-center text-sm text-destructive">
                  Could not load this workflow. Reload the page.
                </p>
              ) : (
                <>
                  <ReactFlow
                    colorMode="dark"
                    onDrop={onDrop}
                    onDragOver={onDragOver}
                    nodes={state.editor.elements}
                    onNodesChange={onNodesChange}
                    edges={shownEdges}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    onInit={setReactFlowInstance}
                    fitView
                    fitViewOptions={{ maxZoom: 1 }}
                    onEdgeDoubleClick={onEdgeDoubleClick}
                    onPaneClick={handleClickCanvas}
                    nodeTypes={nodeTypes}
                    style={{ "--xy-background-color": "hsl(var(--background))" } as React.CSSProperties}
                  >
                    <Background variant={BackgroundVariant.Dots} gap={22} size={1} />
                  </ReactFlow>
                  <RunHealth runs={runs} />
                  <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1 whitespace-nowrap rounded-xl border bg-side p-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2"
                      onClick={() => {
                        handleClickCanvas();
                        setAdding(true);
                      }}
                    >
                      <Plus className="size-4" />
                      Add step
                    </Button>
                    <Button variant="ghost" size="sm" aria-label="Zoom out" onClick={() => reactFlowInstance?.zoomOut()}>
                      <Minus className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" aria-label="Zoom in" onClick={() => reactFlowInstance?.zoomIn()}>
                      <Plus className="size-4" />
                    </Button>
                    <Button variant="ghost" size="sm" aria-label="Fit to screen" onClick={() => reactFlowInstance?.fitView({ maxZoom: 1 })}>
                      <Maximize className="size-4" />
                    </Button>
                  </div>
                </>
              )}
            </div>
            {!unavailable && (
              <StepPanel
                workflowId={id}
                nodes={nodes}
                selected={selected}
                adding={adding || !nodes.length}
                runs={runs}
                onAdd={onAdd}
                onClose={handleClickCanvas}
                onRemove={onRemove}
                onMessageSaved={(type, message) => setMessages((all) => ({ ...all, [type]: message }))}
                onSettingChange={(nodeId, patch) =>
                  setNodes((all) =>
                    all.map((n) =>
                      n.id === nodeId ? { ...n, data: { ...n.data, metadata: { ...n.data.metadata, ...patch } } } : n,
                    ),
                  )
                }
              />
            )}
          </div>
        )}
      </div>
    </BlockInfo.Provider>
  );
};

export default EditorCanvas;
