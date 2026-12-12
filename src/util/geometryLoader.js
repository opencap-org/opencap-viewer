import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'

const S3_GEOMETRIES_BASE = 'https://mc-opencap-public.s3.us-west-2.amazonaws.com/geometries/'
const objLoader = new OBJLoader()

// Maps OpenCap session openSimModel values to ordered S3 geometry subfolders.
// Every chain automatically falls back to the generic S3 root if a mesh is missing.
const MODEL_FOLDER_MAP = {
  LaiUhlrich2022: ['LaiArnold'],
  LaiUhlrich2022_shoulder: ['Hu_ISB_shoulder', 'LaiArnold'],
  Hu_ISB_shoulder: ['Hu_ISB_shoulder'],
  LaiUhlrich_Hu: ['Hu_ISB_shoulder', 'LaiArnold'],
  LaiArnold: ['LaiArnold'],
}

// Body names present in ISB shoulder models (Hu / LaiUhlrich2022_shoulder)
// that are absent in standard LaiUhlrich2022.
const SHOULDER_BODY_HINTS = ['scapula', 'clavicle', 'thorax', 'sternum']

/**
 * Determine ordered S3 geometry subfolders from session metadata and/or
 * visualizerTransforms JSON body names.
 *
 * Priority:
 * 1. Explicit model name from `animationJson.openSimModel`/`model` or `session.meta.settings.openSimModel`
 * 2. Heuristic detection from `animationJson.bodies` (e.g. scapula/clavicle => shoulder model)
 * 3. Default to `['LaiArnold']`
 */
export function resolveGeometryFolders(session, animationJson) {
  const explicitModel =
    (animationJson && (animationJson.openSimModel || animationJson.model)) ||
    (session && session.meta && session.meta.settings && session.meta.settings.openSimModel) ||
    ''

  if (explicitModel && MODEL_FOLDER_MAP[explicitModel]) {
    return MODEL_FOLDER_MAP[explicitModel]
  }

  if (explicitModel) {
    return [explicitModel, 'LaiArnold']
  }

  if (animationJson && animationJson.bodies) {
    const bodyNames = Object.keys(animationJson.bodies).map(name => name.toLowerCase())
    const hasShoulderBodies = bodyNames.some(name =>
      SHOULDER_BODY_HINTS.some(hint => name.includes(hint))
    )
    if (hasShoulderBodies) {
      return ['Hu_ISB_shoulder', 'LaiArnold']
    }
  }

  return ['LaiArnold']
}

export function buildGeometryPaths(geom, folders = []) {
  const baseName = geom.replace(/\.[^/.]+$/, '')
  const paths = folders
    .filter(Boolean)
    .map(folder => `${S3_GEOMETRIES_BASE}${folder}/${baseName}.obj`)

  // Always fall back to generic S3 root
  paths.push(`${S3_GEOMETRIES_BASE}${baseName}.obj`)

  return [...new Set(paths)]
}

/**
 * Load an OBJ geometry trying each resolved folder in order, falling back to the
 * generic S3 root if a mesh is unavailable in the model-specific folder.
 */
export function loadGeometryWithFallback(geom, folders, onLoad, onError) {
  const paths = buildGeometryPaths(geom, folders)
  let index = 0
  let lastError = null

  const tryNext = () => {
    if (index >= paths.length) {
      if (onError) onError(lastError)
      return
    }

    const path = paths[index++]
    objLoader.load(
      path,
      root => onLoad(root, path),
      undefined,
      error => {
        lastError = error
        tryNext()
      }
    )
  }

  tryNext()
}
