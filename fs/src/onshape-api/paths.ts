/**
 * Paths to Onshape documents, instances (workspaces, versions, microversions), elements (tabs), and
 * parts, and conversions to and from Onshape urls.
 */

export type InstanceType = "w" | "v" | "m";

export const InstanceType = {
    WORKSPACE: "w",
    VERSION: "v",
    MICROVERSION: "m"
} as const satisfies Record<string, InstanceType>;

const INSTANCE_TYPE_NAMES: Record<InstanceType, string> = { w: "WORKSPACE", v: "VERSION", m: "MICROVERSION" };

export function instanceTypeName(type: InstanceType): string {
    return INSTANCE_TYPE_NAMES[type];
}

/** workspaceId, versionId, or microversionId, by the path's instance type. */
export function instanceTypeKey(type: InstanceType): string {
    return type === "w" ? "workspaceId" : type === "v" ? "versionId" : "microversionId";
}

/**
 * A path to an Onshape document. Not very useful on its own, since a document is a collection of
 * workspaces, versions, and microversions (instances).
 */
export class DocumentPath {
    constructor(public documentId: string) {}

    toApiPath(): string {
        return `/d/${this.documentId}`;
    }

    toApiObject(): Record<string, string> {
        return { documentId: this.documentId };
    }

    equals(other: unknown): boolean {
        return other instanceof DocumentPath && other.constructor === this.constructor && this.key() === other.key();
    }

    key(): string {
        return this.documentId;
    }

    toString(): string {
        return this.toApiPath();
    }
}

/** A path to a specific instance (generally a workspace or version) of an Onshape document. */
export class InstancePath extends DocumentPath {
    instanceType: InstanceType;

    constructor(
        documentId: string,
        public instanceId: string,
        instanceType: string = InstanceType.WORKSPACE
    ) {
        super(documentId);
        if (!["w", "v", "m"].includes(instanceType)) {
            throw new Error(`Invalid value for instance_type: ${instanceType}`);
        }
        this.instanceType = instanceType as InstanceType;
    }

    get wvm(): string {
        return this.instanceType;
    }

    static fromPath(documentPath: DocumentPath, instanceId: string, instanceType: string = "w"): InstancePath {
        return new InstancePath(documentPath.documentId, instanceId, instanceType);
    }

    override toApiPath(): string {
        return `/d/${this.documentId}/${this.wvm}/${this.instanceId}`;
    }

    /** Just the instance's part of the path, as a DocumentPath's subclass would print it. */
    instanceApiPath(): string {
        return `/d/${this.documentId}/${this.wvm}/${this.instanceId}`;
    }

    override toApiObject(): Record<string, string> {
        return { documentId: this.documentId, [instanceTypeKey(this.instanceType)]: this.instanceId };
    }

    override key(): string {
        return `${this.documentId}/${this.wvm}/${this.instanceId}`;
    }

    asInstance(): InstancePath {
        return new InstancePath(this.documentId, this.instanceId, this.instanceType);
    }
}

/** A path to a document tab in an instance. */
export class ElementPath extends InstancePath {
    constructor(
        documentId: string,
        instanceId: string,
        public elementId: string,
        instanceType: string = InstanceType.WORKSPACE
    ) {
        super(documentId, instanceId, instanceType);
    }

    static fromInstance(instance: InstancePath, elementId: string): ElementPath {
        return new ElementPath(instance.documentId, instance.instanceId, elementId, instance.instanceType);
    }

    override toApiPath(): string {
        return `${this.instanceApiPath()}/e/${this.elementId}`;
    }

    override toApiObject(): Record<string, string> {
        return { ...super.toApiObject(), elementId: this.elementId };
    }

    override key(): string {
        return `${super.key()}/e/${this.elementId}`;
    }
}

/** A part in a part studio. */
export class PartPath extends ElementPath {
    constructor(
        documentId: string,
        instanceId: string,
        elementId: string,
        public partId: string,
        instanceType: string = InstanceType.WORKSPACE
    ) {
        super(documentId, instanceId, elementId, instanceType);
    }

    override toApiObject(): Record<string, string> {
        return { ...super.toApiObject(), partId: this.partId };
    }

    override key(): string {
        return `${super.key()}/p/${this.partId}`;
    }
}

function urlParts(url: string): string[] {
    let path = new URL(url).pathname;
    if (path.startsWith("/documents")) path = path.slice("/documents".length);
    // As pathlib's parts: the root, then each part
    return ["/", ...path.split("/").filter(Boolean)];
}

/** An InstancePath from an Onshape document url. */
export function urlToInstancePath(url: string): InstancePath {
    const parts = urlParts(url);
    return new InstancePath(parts[1]!, parts[3]!, parts[2]!);
}

/** An ElementPath from an Onshape document url. */
export function urlToElementPath(url: string): ElementPath {
    const parts = urlParts(url);
    return new ElementPath(parts[1]!, parts[3]!, parts[5]!, parts[2]!);
}

/** An Onshape document url from a path. */
export function pathToUrl(path: DocumentPath): string {
    return "https://cad.onshape.com/documents/" + path.toApiPath().replace(/^\/d\//, "");
}

export type PathType = "document" | "instance" | "element";

/**
 * A path for an API request: `route`, then `path` printed as `pathType` (an element path printed as
 * an instance, say), then `endRoute`, `/endId`, and `/featureId/featureId`.
 *
 * @param skipDocumentD With a document path, leave out its `/d/`.
 */
export function apiPath(
    route: string,
    path: DocumentPath | null = null,
    pathType: PathType | null = null,
    endRoute: string | null = null,
    options: { endId?: string; featureId?: string; skipDocumentD?: boolean } = {}
): string {
    let result = route.startsWith("/") ? "" : "/" + route;
    if (path !== null) {
        if (pathType === null) throw new Error("pathType must be provided alongside path");
        if (pathType === "document" && options.skipDocumentD) result += "/" + path.documentId;
        else if (pathType === "document") result += `/d/${path.documentId}`;
        else if (pathType === "instance") result += (path as InstancePath).instanceApiPath();
        else result += `${(path as ElementPath).instanceApiPath()}/e/${(path as ElementPath).elementId}`;
    }
    if (endRoute !== null) result += endRoute.startsWith("/") ? "" : "/" + endRoute;
    if (options.endId !== undefined) result += "/" + encodeURIComponent(options.endId);
    if (options.featureId !== undefined) result += "/featureId/" + encodeURIComponent(options.featureId);
    return result;
}

export function assertInstanceType(path: InstancePath, ...types: InstanceType[]): void {
    if (!types.includes(path.instanceType)) {
        const expected = types.map(instanceTypeName).join(" or ");
        throw new Error(`The given path must be ${expected}, got ${path.instanceType}`);
    }
}

/** Asserts the given path is a workspace. */
export function assertWorkspace(path: InstancePath): void {
    assertInstanceType(path, "w");
}

/** Asserts the given path is a version. */
export function assertVersion(path: InstancePath): void {
    assertInstanceType(path, "v");
}

/** The path to the Onshape std. */
export const STD_PATH = urlToInstancePath(
    "https://cad.onshape.com/documents/12312312345abcabcabcdeff/w/a855e4161c814f2e9ab3698a"
);

/** The name of the base version inside every Onshape document. */
export const START_VERSION_NAME = "Start";
