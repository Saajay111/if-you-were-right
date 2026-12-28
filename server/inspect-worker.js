// Inspecting runs a universe thousands of times, so it gets its own thread and the server stays quick.
import { parentPort, workerData } from 'node:worker_threads';
import { inspect } from '../core/inspect.js';
import { BadUniverse } from '../core/util.js';
try { parentPort.postMessage({ ok: inspect(workerData.design, { ...workerData.options, tell: trial => parentPort.postMessage({ trial }) }) }); } catch (e) { parentPort.postMessage(e instanceof BadUniverse ? { problems: e.problems } : { crash: e.stack }); }
