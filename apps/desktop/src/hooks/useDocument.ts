import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEditorUIStore } from "../features/editor/editor-ui-store.js";
import { useWorkspaceStore } from "../features/workspace/workspace-store.js";
import { usePlatform } from "../providers/PlatformProvider.js";

export function useDocument(filePath: string | null) {
  const platform = usePlatform();
  const queryClient = useQueryClient();
  const { setTabDirty, setIsSaving, setLastSavedAt, closeTab, renameTabPath } = useEditorUIStore();
  const { triggerRefresh } = useWorkspaceStore();

  const documentQuery = useQuery({
    queryKey: ["document", filePath],
    queryFn: async () => {
      if (!filePath) return "";
      return platform.fs.readFile(filePath);
    },
    enabled: !!filePath,
  });

  const saveMutation = useMutation({
    mutationFn: async ({ path, content }: { path: string; content: string }) => {
      setIsSaving(true);
      await platform.fs.writeFile(path, content);
      return { path, content };
    },
    onSuccess: ({ path }) => {
      setIsSaving(false);
      setTabDirty(path, false);
      setLastSavedAt(Date.now());
      queryClient.invalidateQueries({ queryKey: ["document", path] });
      queryClient.invalidateQueries({ queryKey: ["workspace", "documents"] });
    },
    onError: () => {
      setIsSaving(false);
    },
  });

  const createMutation = useMutation({
    mutationFn: async ({ path, content }: { path: string; content?: string }) => {
      await platform.fs.createFile(path, content);
      return path;
    },
    onSuccess: () => {
      triggerRefresh();
      queryClient.invalidateQueries({ queryKey: ["workspace", "documents"] });
    },
  });

  const createFolderMutation = useMutation({
    mutationFn: async (path: string) => {
      await platform.fs.createFolder(path);
      return path;
    },
    onSuccess: () => {
      triggerRefresh();
      queryClient.invalidateQueries({ queryKey: ["workspace", "documents"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (path: string) => {
      const confirmed = await platform.dialog.confirm(`Are you sure you want to delete ${path}?`, "Delete File");
      if (!confirmed) return false;
      await platform.fs.deleteFile(path);
      return path;
    },
    onSuccess: (deletedPath) => {
      if (deletedPath) {
        closeTab(deletedPath);
        triggerRefresh();
        queryClient.invalidateQueries({ queryKey: ["workspace", "documents"] });
      }
    },
  });

  const moveMutation = useMutation({
    mutationFn: async ({ sourcePath, targetDir }: { sourcePath: string; targetDir: string }) => {
      const newPath = await platform.fs.moveEntry(sourcePath, targetDir);
      return { sourcePath, newPath };
    },
    onSuccess: ({ sourcePath, newPath }) => {
      if (sourcePath !== newPath) {
        renameTabPath(sourcePath, newPath);
      }
      triggerRefresh();
      queryClient.invalidateQueries({ queryKey: ["workspace", "documents"] });
    },
  });

  return {
    content: documentQuery.data,
    isLoading: documentQuery.isLoading,
    error: documentQuery.error,
    saveDocument: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
    createDocument: createMutation.mutateAsync,
    createFolder: createFolderMutation.mutateAsync,
    deleteDocument: deleteMutation.mutateAsync,
    moveEntry: moveMutation.mutateAsync,
  };
}
