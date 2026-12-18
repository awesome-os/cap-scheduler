/**
 * @file src/capability.mts
 * @description Native Capability entrypoint (`io.github.awesome-os.cap-scheduler`).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getSysctlProfile,
  listSchedulers,
  renderSysctlConf,
  selectScheduler,
  type SysctlProfileName,
  type WorkloadHint,
} from './index.mts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const capabilityManifest = JSON.parse(
  readFileSync(join(root, 'manifest.json'), 'utf8'),
) as Record<string, unknown>;

export function createSchedulerCapability() {
  return {
    'scheduler.list': () => listSchedulers(),
    'scheduler.select': (workload?: WorkloadHint) => selectScheduler(workload),
    'scheduler.sysctlProfile': (name?: SysctlProfileName) => getSysctlProfile(name),
    'scheduler.renderConfig': (name?: SysctlProfileName) => renderSysctlConf(name),
  };
}
