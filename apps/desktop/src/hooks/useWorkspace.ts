import type { FileEntry } from "@pagewrite/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useWorkspaceStore } from "../features/workspace/workspace-store.js";
import { usePlatform } from "../providers/PlatformProvider.js";

export function useWorkspace() {
  const platform = usePlatform();
  const queryClient = useQueryClient();
  const { activeWorkspace, setActiveWorkspace, refreshKey } = useWorkspaceStore();

  // Load initial workspace on mount
  const workspaceQuery = useQuery({
    queryKey: ["workspace", "active"],
    queryFn: async () => {
      const ws = await platform.workspace.getActiveWorkspace();
      if (ws) {
        setActiveWorkspace(ws);
      }
      return ws;
    },
  });

  // Query workspace documents
  const documentsQuery = useQuery<readonly FileEntry[]>({
    queryKey: ["workspace", "documents", activeWorkspace?.rootPath, refreshKey],
    queryFn: async () => {
      if (!activeWorkspace?.rootPath) return [];
      return platform.workspace.listDocuments(activeWorkspace.rootPath);
    },
    enabled: !!activeWorkspace?.rootPath,
  });

  // Open directory dialog mutation
  const openWorkspaceMutation = useMutation({
    mutationFn: async () => {
      const selectedDir = await platform.dialog.selectDirectory("Select Workspace Folder");
      if (!selectedDir) return null;
      const ws = await platform.workspace.setActiveWorkspace(selectedDir);
      setActiveWorkspace(ws);
      return ws;
    },
    onSuccess: (ws) => {
      if (ws) {
        queryClient.invalidateQueries({ queryKey: ["workspace"] });
      }
    },
  });

  return {
    activeWorkspace,
    isLoading: workspaceQuery.isLoading || openWorkspaceMutation.isPending,
    documents: documentsQuery.data || [],
    isDocumentsLoading: documentsQuery.isLoading,
    openWorkspace: openWorkspaceMutation.mutateAsync,
  };
}
