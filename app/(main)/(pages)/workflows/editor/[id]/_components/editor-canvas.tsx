"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  Background,
  Connection,
  Controls,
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
import { isActive, useActivity } from "@/components/activity/use-activity";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ArrowLeft, PanelRight, Play } from "lucide-react";
import ConfirmDialog from "@/components/global/confirm-dialog";
import { Button } from "@/components/ui/button";
import { onTestRun } from "../_actions/block-settings";
import Link from "next/link";
import { NodeStatus } from "./activity-context";
import { useToast } from "@/hooks/use-toast";
import { usePathname } from "next/navigation";
import { v4 } from "uuid";
import { EditorCanvasDefaultCardTypes } from "@/lib/constants";
import EditorCanvasSidebar from "./editor-canvas-sidebar";
import { onGetNodesEdges } from "../../../_actions/workflow-connections";
import { onCreateNodeEdges, onFlowPublish } from "../_actions/workflow-connections";
type Props = {};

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

      const newNode = {
        id: v4(),
        type,
        position,
        data: {
          title: type,
          description: EditorCanvasDefaultCardTypes[type].description,
          completed: false,
          current: false,
          metadata: {},
          type: type,
        },
      };
      //@ts-ignore
      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, state],
  );

  const handleClickCanvas = () => {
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
  const [panel, setPanel] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  // nothing is saved until the workflow has loaded, or a blank canvas would overwrite it
  const savedRef = useRef<string | null>(null);
  const { data: activity, error: activityError } = useActivity();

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
    try {
      if (!(await save())) throw new Error("Not saved");
      const result = await onFlowPublish(id, next);
      if (result.ok) setPublished(next);
      toast({
        title: result.ok ? (next ? "Workflow on" : "Workflow off") : "Not turned on",
        description: result.message,
      });
    } catch {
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
      if (result.ok) setPanel(true);
      toast({ title: result.ok ? "Test run started" : "Test not started", description: result.message });
    } catch {
      toast({ title: "Something went wrong", description: "Please try again." });
    }
    setTesting(false);
  };

  useEffect(() => {
    setPanel(window.innerWidth >= 1000);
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
        setNodes(loadedNodes);
        setEdges(loadedEdges);
      })
      .catch(() => setLoadFailed(true))
      .finally(() => setIsWorkFlowLoading(false));
  }, [id]);

  const run = activity?.runs.find((r) => r.workflowId === id);
  const showRun = !!run && (isActive(run.status) || Date.now() - new Date(run.createdAt).getTime() < 15_000);
  const nodeStatus = useMemo(() => {
    const status: Record<string, string> = {};
    if (showRun) for (const step of run!.steps) status[step.nodeId] = step.status;
    return status;
  }, [run, showRun]);
  const shownEdges = edges.map((edge) => ({ ...edge, animated: nodeStatus[edge.target] === "sending" }));

  return (
    <NodeStatus.Provider value={nodeStatus}>
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-side px-3">
          <Link
            href="/workflows"
            aria-label="Back to workflows"
            className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold">{name}</h1>
            <p role="status" className={cn("text-xs text-muted-foreground", saveState === "error" && "text-destructive")}>
              {saveState === "saving" ? "Saving" : saveState === "error" ? "Not saved. Edit again to retry." : "Saved automatically"}
            </p>
          </div>
          <Button
            variant="outline"
            className="h-9 gap-2"
            onClick={() => setConfirmTest(true)}
            disabled={testing || isWorkFlowLoading || loadFailed}
          >
            <Play className="size-4" />
            {testing ? "Starting" : "Test run"}
          </Button>
          <ConfirmDialog
            open={confirmTest}
            onOpenChange={setConfirmTest}
            title="Send a test run?"
            description="This really sends your saved messages to the connected apps, using a sample file. Each one costs a credit."
            action="Send test run"
            onConfirm={testRun}
          />
          <label className="flex h-9 items-center gap-2.5 rounded-lg border px-3 text-sm">
            {publishing ? "Working" : published ? "On" : "Off"}
            <Switch
              checked={published}
              disabled={publishing || isWorkFlowLoading || loadFailed}
              onCheckedChange={onToggle}
              className="data-[state=checked]:bg-sun"
            />
          </label>
          <button
            onClick={() => setPanel((open) => !open)}
            aria-label={panel ? "Hide panel" : "Show panel"}
            aria-pressed={panel}
            className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:text-foreground"
          >
            <PanelRight className="size-4" />
          </button>
        </header>
        <div className="flex min-h-0 flex-1">
          <div className="relative min-w-0 flex-1">
            {isWorkFlowLoading ? (
              <p className="grid h-full place-items-center text-sm text-muted-foreground">Loading workflow</p>
            ) : loadFailed ? (
              <p role="alert" className="grid h-full place-items-center text-sm text-destructive">
                Could not load this workflow. Reload the page.
              </p>
            ) : (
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
                <Controls position="bottom-right" />
                <Background variant={BackgroundVariant.Dots} gap={22} size={1} />
              </ReactFlow>
            )}
          </div>
          <div className={cn("w-[360px] shrink-0 border-l bg-side", !panel && "hidden")}>
            <EditorCanvasSidebar
              workflowId={id}
              nodes={nodes}
              activity={activity}
              activityError={activityError}
              onCloseSettings={handleClickCanvas}
              onSettingChange={(nodeId, patch) =>
                setNodes((all) =>
                  all.map((n) =>
                    n.id === nodeId ? { ...n, data: { ...n.data, metadata: { ...n.data.metadata, ...patch } } } : n,
                  ),
                )
              }
            />
          </div>
        </div>
      </div>
    </NodeStatus.Provider>
  );
};

export default EditorCanvas;
