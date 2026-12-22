/**
 * The record parts a Preview's Push FeatureScripts completes, built offline
 * from the checkout as `fs release` builds them: each changed part set's
 * studios, catalog and render source, and each changed feature's fields and
 * icon. `featurescripts-bundle.ts` runs it in its own process, since it loads
 * definitions and OpenCascade. Sets in one folder read the same files, so
 * each file is written once, in `sourceFiles`.
 *
 * Usage: `node --import tsx scripts/branch-records.ts <request.json> <out.json>`
 */
import { readFileSync, writeFileSync } from "node:fs";
import { loadConfig } from "../fs/src/cli/config.ts";
import {
    featureDescription,
    featureType,
    featureTypeName,
    iconFile,
    supportsAutoAssembly,
    supportsSimplification
} from "../fs/src/cli/frontend.ts";
import { offlinePartSet } from "../fs/src/cli/parts.ts";
import { loadImageFiles, loadStudioFiles } from "../fs/src/cli/state.ts";
import { featureNameFor } from "../fs/src/cli/versions.ts";
import { nodeFiles } from "../fs/src/util/node-files.ts";
import { basename, join, relativeTo } from "../fs/src/util/path.ts";
import type {
    BundledFeature,
    BundledPartSet,
    BranchRecordsRequest
} from "../src/backend/features/featurescript-push/bundle.ts";

const [requestPath, outPath] = process.argv.slice(2);
const request = JSON.parse(
    readFileSync(requestPath, "utf-8")
) as BranchRecordsRequest;
const config = loadConfig(nodeFiles, request.root);

const partSets: BundledPartSet[] = [];
const sourceFiles: Record<string, string> = {};
for (const { set, partFiles } of request.sets) {
    const partSet = config.findPartSet(set);
    if (partSet.frontend === null) continue;
    const offline = await offlinePartSet(config, partSet, partFiles);
    partSets.push({
        set,
        title: partSet.title,
        frontend: partSet.frontend.documentId,
        partFiles,
        studios: offline.studios as unknown as BundledPartSet["studios"],
        catalog: offline.catalog,
        renderSource: {
            ...offline.renderSource,
            files: Object.keys(offline.renderSource.files)
        }
    });
    Object.assign(sourceFiles, offline.renderSource.files);
}

const studioFiles = Object.fromEntries(loadStudioFiles(config.studiosPath));
const imageFiles = Object.fromEntries(loadImageFiles(config.studiosPath));
const defaultIcon = config.defaultIcon;
const features: BundledFeature[] = [];
for (const path of request.features) {
    const code = nodeFiles.readText(join(config.codeDir, path));
    const type = featureType(code);
    if (type === undefined) continue;
    const icon =
        iconFile(nodeFiles, code, config.codeDir, imageFiles, studioFiles) ??
        (defaultIcon !== null && nodeFiles.stat(defaultIcon)?.isFile
            ? defaultIcon
            : undefined);
    features.push({
        path,
        featureType: type,
        name: featureTypeName(code) || featureNameFor(basename(path)),
        description: featureDescription(code),
        ...(config.github !== null && {
            sourceUrl: `${config.github}/blob/${request.branch}/${relativeTo(config.codeDir, config.root)}/${path}`
        }),
        autoAssembly: supportsAutoAssembly(code),
        simplification: supportsSimplification(code),
        ...(icon !== undefined && { icon: nodeFiles.readText(icon) })
    });
}

writeFileSync(outPath, JSON.stringify({ partSets, features, sourceFiles }));
