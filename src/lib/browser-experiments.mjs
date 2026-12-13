import { coreExperiments } from "./browser-experiment-core.mjs";
import { evaluationExperiments } from "./browser-experiment-evaluation.mjs";
import { modelExperiments } from "./browser-experiment-models.mjs";
import { systemExperiments } from "./browser-experiment-systems.mjs";

/**
 * @typedef {{label: string, initial: number, min: number, max: number, step: number}} Control
 * @typedef {{description: string, controls: Control[], run: (values: number[]) => string[][]}} Experiment
 */

/** @type {Map<string, Experiment>} */
const experiments = new Map(Object.entries({ ...coreExperiments, ...evaluationExperiments, ...modelExperiments, ...systemExperiments }));

export function getBrowserExperiment(id) {
  return experiments.get(id);
}

export function hasBrowserExperiment(id) {
  return id === "xor" || experiments.has(id);
}
