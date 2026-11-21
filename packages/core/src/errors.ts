export type PagewriteErrorCode =
  | "WORKSPACE_NOT_FOUND"
  | "DOCUMENT_NOT_FOUND"
  | "DOCUMENT_ALREADY_EXISTS"
  | "PATH_OUT_OF_BOUNDS"
  | "INVALID_PATH"
  | "COLLECTION_NOT_FOUND"
  | "VALIDATION_FAILED"
  | "IO_ERROR"
  | "UNAUTHORIZED"
  | "INTERNAL_ERROR";

export class PagewriteError extends Error {
  public readonly code: PagewriteErrorCode;
  public readonly details?: unknown;

  constructor(message: string, code: PagewriteErrorCode, details?: unknown) {
    super(message);
    this.name = "PagewriteError";
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class WorkspaceNotFoundError extends PagewriteError {
  constructor(path: string) {
    super(`Workspace not found at path: ${path}`, "WORKSPACE_NOT_FOUND", { path });
  }
}

export class DocumentNotFoundError extends PagewriteError {
  constructor(path: string) {
    super(`Document not found: ${path}`, "DOCUMENT_NOT_FOUND", { path });
  }
}

export class DocumentAlreadyExistsError extends PagewriteError {
  constructor(path: string) {
    super(`Document already exists at path: ${path}`, "DOCUMENT_ALREADY_EXISTS", { path });
  }
}

export class PathOutOfBoundsError extends PagewriteError {
  constructor(path: string, root: string) {
    super(`Access denied: path '${path}' is outside of workspace root '${root}'`, "PATH_OUT_OF_BOUNDS", {
      path,
      root,
    });
  }
}

export class ValidationError extends PagewriteError {
  constructor(message: string, details?: unknown) {
    super(message, "VALIDATION_FAILED", details);
  }
}
