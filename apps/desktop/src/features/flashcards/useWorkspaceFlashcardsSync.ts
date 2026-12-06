import * as React from "react";
import { usePlatform } from "../../providers/PlatformProvider.js";
import { useWorkspaceStore } from "../workspace/workspace-store.js";
import { getFlashcardsDir, loadListsFromWorkspace, syncListsToWorkspace } from "./flashcardStorage.js";
import { useFlashcardStore } from "./flashcardStore.js";

export function useWorkspaceFlashcardsSync() {
  const platform = usePlatform();
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace);
  const lists = useFlashcardStore((state) => state.lists);
  const hydrateLists = useFlashcardStore((state) => state.hydrateLists);

  const hydratedRootRef = React.useRef<string | null>(null);
  const skipNextSyncRef = React.useRef<boolean>(false);

  // Load lists from <workspace>/flashcards/*.json whenever active workspace changes
  React.useEffect(() => {
    const rootPath = activeWorkspace?.rootPath;
    if (!rootPath) {
      hydratedRootRef.current = null;
      return;
    }

    let cancelled = false;

    const load = async () => {
      const dir = getFlashcardsDir(rootPath);
      const dirExists = await platform.fs.exists(dir);
      const diskLists = dirExists ? await loadListsFromWorkspace(platform.fs, rootPath) : [];
      if (cancelled) return;

      if (!dirExists) {
        const localLists = useFlashcardStore.getState().lists;
        if (localLists.length > 0) {
          await syncListsToWorkspace(platform.fs, rootPath, localLists);
        } else {
          await platform.fs.createFolder(dir);
        }
        hydratedRootRef.current = rootPath;
        return;
      }

      skipNextSyncRef.current = true;
      hydrateLists(diskLists);
      hydratedRootRef.current = rootPath;
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [activeWorkspace?.rootPath, platform.fs, hydrateLists]);

  // Persist list changes to <workspace>/flashcards/*.json
  React.useEffect(() => {
    const rootPath = activeWorkspace?.rootPath;
    if (!rootPath || hydratedRootRef.current !== rootPath) {
      return;
    }
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    void syncListsToWorkspace(platform.fs, rootPath, lists);
  }, [activeWorkspace?.rootPath, platform.fs, lists]);
}
