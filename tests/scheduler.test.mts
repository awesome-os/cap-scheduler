import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  getSysctlProfile,
  listSchedulers,
  renderSysctlConf,
  SCHEDULER_CONFIG,
  selectScheduler,
  type SysctlProfileName,
} from '../src/index.mts';
import {
  capabilityManifest,
  createSchedulerCapability,
} from '../src/capability.mts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('listSchedulers exposes all four sched_ext (scx) BPF scheduler profiles', () => {
  const schedulers = listSchedulers();
  const ids = schedulers.map((s) => s.id);
  assert.deepEqual(ids, ['scx_lavd', 'scx_bpfland', 'scx_rusty', 'scx_flash']);
  assert.ok(SCHEDULER_CONFIG.requiredKernelConfigs.includes('CONFIG_SCHED_CLASS_EXT'));
  assert.ok(SCHEDULER_CONFIG.requiredKernelConfigs.includes('CONFIG_BPF_SYSCALL'));
});

test('selectScheduler maps Awesome-OS workloads and direct scheduler IDs accurately', () => {
  assert.equal(selectScheduler('gaming').id, 'scx_lavd');
  assert.equal(selectScheduler('studio-3d').id, 'scx_lavd');
  assert.equal(selectScheduler('osmium-240hz').id, 'scx_bpfland');
  assert.equal(selectScheduler('compositor').id, 'scx_bpfland');
  assert.equal(selectScheduler('workstation').id, 'scx_bpfland');
  assert.equal(selectScheduler('buildchain').id, 'scx_rusty');
  assert.equal(selectScheduler('server').id, 'scx_rusty');
  assert.equal(selectScheduler('embedded').id, 'scx_flash');
  assert.equal(selectScheduler('riscv64').id, 'scx_flash');
  assert.equal(selectScheduler('arm').id, 'scx_flash');

  // Direct scheduler ID selection & default fallback
  assert.equal(selectScheduler('scx_rusty').id, 'scx_rusty');
  assert.equal(selectScheduler().id, 'scx_bpfland');
  assert.equal(selectScheduler('unknown-workload').id, 'scx_bpfland');
});

test('getSysctlProfile and renderSysctlConf generate valid sysctl presets', () => {
  const desktop = getSysctlProfile('desktop-lowlatency');
  assert.equal(desktop.recommendedScheduler, 'scx_lavd');
  assert.equal(desktop.parameters['net.ipv4.tcp_congestion_control'], 'bbr');

  const server = getSysctlProfile('server-throughput');
  assert.equal(server.recommendedScheduler, 'scx_rusty');
  assert.equal(server.parameters['vm.swappiness'], 10);

  const embedded = getSysctlProfile('embedded-minimal');
  assert.equal(embedded.recommendedScheduler, 'scx_flash');
  assert.equal(embedded.parameters['kernel.nmi_watchdog'], 0);

  const conf = renderSysctlConf('desktop-lowlatency');
  assert.ok(conf.startsWith('# Awesome-OS sysctl tuning profile: desktop-lowlatency\n'));
  assert.ok(conf.includes('vm.swappiness = 100\n'));
  assert.ok(conf.includes('net.core.default_qdisc = cake\n'));
  assert.ok(conf.includes('net.ipv4.tcp_congestion_control = bbr\n'));

  assert.throws(
    () => getSysctlProfile('nonexistent' as SysctlProfileName),
    RangeError,
  );
});

test('Native Capability facade, manifest.json, and prebuilt/manifest conform to SemVer-Triplet Algebra', () => {
  assert.equal(capabilityManifest.id, 'io.github.awesome-os.cap-scheduler');
  assert.equal(capabilityManifest.license, 'Apache-2.0');
  assert.equal(capabilityManifest.isolation, 'section');
  assert.deepEqual(capabilityManifest.kinds, ['service']);
  assert.deepEqual(capabilityManifest.osCaps, ['PROACTOR_NATIVE_IO', 'PROCESS_JOB_TREE']);
  assert.deepEqual(capabilityManifest.provides, [
    'scheduler.list',
    'scheduler.select',
    'scheduler.sysctlProfile',
    'scheduler.renderConfig',
  ]);
  assert.match(
    String(capabilityManifest.version),
    /^0\.0\.0-t[a-f0-9]{8}\.[a-f0-9]{8}\.[a-f0-9]{8}\.0$/,
  );

  const cap = createSchedulerCapability();
  assert.equal(cap['scheduler.list']().length, 4);
  assert.equal(cap['scheduler.select']('compositor').id, 'scx_bpfland');
  assert.equal(cap['scheduler.sysctlProfile']('server-throughput').recommendedScheduler, 'scx_rusty');
  assert.ok(cap['scheduler.renderConfig']('embedded-minimal').includes('vm.swappiness = 60'));

  const prebuiltText = readFileSync(join(root, 'prebuilt', 'manifest'), 'utf8');
  assert.match(prebuiltText, /^abi=[a-f0-9]{8}$/m);
  assert.match(prebuiltText, /^signature=[a-f0-9]{8}$/m);
  assert.match(prebuiltText, /^impl=[a-f0-9]{8}$/m);
});
