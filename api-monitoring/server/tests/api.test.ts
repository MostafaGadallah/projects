import './load-test-env';

import http from 'http';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';
import { monitoringService } from '../src/services/monitoring.service';
import { endpointRepository } from '../src/repositories/endpoint.repository';
import { alertService, AlertService } from '../src/services/alert.service';
import { MonitoringWorker } from '../src/workers/monitoring.worker';
import { EndpointService } from '../src/services/endpoint.service';
import { assertPublicHost } from '../src/utils/ssrfValidator';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
}

async function main() {
  console.log('\n========================================');
  console.log(' RUNNING BACKEND AUTOMATED TEST SUITE');
  console.log('========================================\n');

  const server = app.listen(0);
  let testEndpointId = '';

  // The suite owns prisma/test.db (see .env.test); clear it so repeated runs
  // start from the same state and the development database is never touched.
  await prisma.alertEvent.deleteMany();
  await prisma.monitoringCheck.deleteMany();
  await prisma.monitoredEndpoint.deleteMany();

  const runTest = async (name: string, fn: () => Promise<void>) => {
    try {
      console.log(`  ... Running: ${name}`);
      await fn();
      results.push({ name, passed: true });
      console.log(`  ✓ ${name}`);
    } catch (err: any) {
      results.push({ name, passed: false, error: err.message });
      console.error(`  ✕ ${name}: ${err.message}`);
    }
  };

  try {
    // Test 1: Health Check
    await runTest('GET /api/health should return 200 OK with status UP', async () => {
      const res = await request(server).get('/api/health');
      assert(res.status === 200, `Expected status 200, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(res.body.message === 'API is healthy', 'Expected API is healthy message');
    });

    // Test 2: Invalid Endpoint Payload (Validation Error)
    await runTest('POST /api/endpoints with invalid payload should return 400', async () => {
      const res = await request(server)
        .post('/api/endpoints')
        .send({ name: '', url: 'not-a-url', interval: 2 });
      assert(res.status === 400, `Expected 400 validation error, got ${res.status}`);
      assert(res.body.success === false, 'Expected success: false');
    });

    // Test 3: SSRF Protection
    await runTest('POST /api/endpoints with private IP / localhost should be blocked (SSRF)', async () => {
      const res = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Localhost SSRF', url: 'http://127.0.0.1:8080', interval: 30 });
      assert(res.status === 400, `Expected 400 SSRF rejection, got ${res.status}`);
      assert(res.body.success === false, 'Expected success: false');
      assert(JSON.stringify(res.body).includes('SSRF'), `Expected SSRF error message, got: ${JSON.stringify(res.body)}`);
    });

    // Test 4: Create Valid Monitored Endpoint
    await runTest('POST /api/endpoints should create a new endpoint', async () => {
      const res = await request(server)
        .post('/api/endpoints')
        .send({
          name: 'Test Target Endpoint',
          url: 'https://example.com',
          interval: 10,
          isActive: true,
        });
      assert(res.status === 201, `Expected status 201, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(res.body.data.name === 'Test Target Endpoint', 'Expected name match');
      testEndpointId = res.body.data.id;
    });

    // Test 4a: Duplicate URL is refused
    await runTest('POST /api/endpoints for a URL already monitored should return 409', async () => {
      const res = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Second monitor on the same URL', url: 'https://example.com' });
      assert(res.status === 409, `Expected 409 conflict, got ${res.status}`);
      assert(res.body.success === false, 'Expected success: false');
    });

    // Test 4b: Unknown fields are rejected instead of silently dropped
    await runTest('POST /api/endpoints with an unknown field should return 400', async () => {
      const res = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Typo interval', url: 'https://example.net', intervalSeconds: 300 });
      assert(res.status === 400, `Expected 400 for unknown field, got ${res.status}`);
      assert(res.body.success === false, 'Expected success: false');
    });

    // Test 4c: PATCH with an unknown field is rejected too
    await runTest('PATCH /api/endpoints/:id with an unknown field should return 400', async () => {
      const res = await request(server)
        .patch(`/api/endpoints/${testEndpointId}`)
        .send({ intervalSeconds: 300 });
      assert(res.status === 400, `Expected 400 for unknown field, got ${res.status}`);
    });

    // Test 4d: Updating a URL to one already monitored is refused
    await runTest('PATCH /api/endpoints/:id onto a URL already monitored should return 409', async () => {
      const other = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Other Target', url: 'https://example.org', interval: 30 });
      assert(other.status === 201, `Expected the second endpoint to be created, got ${other.status}`);
      const res = await request(server)
        .patch(`/api/endpoints/${testEndpointId}`)
        .send({ url: 'https://example.org' });
      assert(res.status === 409, `Expected 409 conflict, got ${res.status}`);
      const cleanup = await request(server).delete(`/api/endpoints/${other.body.data.id}`);
      assert(cleanup.status === 200, `Expected cleanup delete to succeed, got ${cleanup.status}`);
    });

    // Test 5: List Endpoints
    await runTest('GET /api/endpoints should list endpoints including created endpoint', async () => {
      const res = await request(server).get('/api/endpoints');
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(Array.isArray(res.body.data), 'Expected array data');
      const found = res.body.data.some((ep: any) => ep.id === testEndpointId);
      assert(found, 'Expected testEndpointId in list');
    });

    // Test 6: Get Endpoint By ID
    await runTest('GET /api/endpoints/:id should return endpoint details', async () => {
      const res = await request(server).get(`/api/endpoints/${testEndpointId}`);
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      assert(res.body.data.id === testEndpointId, 'ID mismatch');
    });

    // Test 7: Execute Monitoring Check & Retries & Alert Generation
    await runTest('Monitoring Service should execute check and persist check result', async () => {
      const endpoint = await endpointRepository.findById(testEndpointId);
      assert(endpoint !== null, 'Expected endpoint to be found');
      const check = await monitoringService.checkEndpoint(endpoint!);
      assert(check !== null, 'Expected check result');
      assert(check?.endpointId === testEndpointId, 'Endpoint ID mismatch in check');
    });

    // Test 8: Analytics Stats Endpoint
    await runTest('GET /api/endpoints/:id/stats should return computed metrics', async () => {
      const res = await request(server).get(`/api/endpoints/${testEndpointId}/stats?range=24h`);
      assert(res.status === 200, `Expected status 200, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(res.body.data.metrics.totalChecks >= 1, 'Expected totalChecks >= 1');
      assert(typeof res.body.data.metrics.uptimePercentage === 'number', 'Expected uptime percentage');
    });

    // Test 9: Global Dashboard Overview Endpoint
    await runTest('GET /api/analytics/overview should return system metrics', async () => {
      const res = await request(server).get('/api/analytics/overview');
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(res.body.data.totalEndpoints >= 1, 'Expected totalEndpoints >= 1');
    });

    // Test 10: Alerts Endpoint
    await runTest('GET /api/alerts should return alert event pagination', async () => {
      const res = await request(server).get('/api/alerts');
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      assert(res.body.success === true, 'Expected success: true');
      assert(Array.isArray(res.body.data.items), 'Expected array of items');
    });

    // Test 10b: Alert transitions keep a validated type and JSON metadata
    await runTest('alert transitions persist a validated type and object metadata', async () => {
      const endpoint = await prisma.monitoredEndpoint.create({
        data: { name: 'Alert Probe', url: 'https://example.com/health', interval: 60 },
      });
      const failed = await prisma.monitoringCheck.create({
        data: { endpointId: endpoint.id, responseTime: 120, statusCode: 500, isSuccess: false, errorMessage: 'boom' },
      });
      await alertService.processCheckTransition(endpoint, failed);
      const healthy = await prisma.monitoringCheck.create({
        data: { endpointId: endpoint.id, responseTime: 80, statusCode: 200, isSuccess: true },
      });
      await alertService.processCheckTransition(endpoint, healthy);

      const res = await request(server).get('/api/alerts');
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      const items = res.body.data.items;
      const failure = items.find((a: any) => a.type === 'FAILURE');
      const recovery = items.find((a: any) => a.type === 'RECOVERY');
      assert(Boolean(failure), 'Expected a FAILURE alert');
      assert(Boolean(recovery), 'Expected a RECOVERY alert');
      assert(typeof failure.metadata === 'object' && failure.metadata !== null, 'Expected metadata as an object in the API');
      assert(failure.metadata.statusCode === 500, `Expected metadata.statusCode 500, got ${failure.metadata.statusCode}`);
      assert(failure.metadata.errorMessage === 'boom', 'Expected the error message in the metadata');
      assert(recovery.metadata.statusCode === 200, 'Expected recovery metadata.statusCode 200');

      // The column itself holds a JSON string, which is what keeps it portable.
      const raw = await prisma.alertEvent.findFirst({ where: { endpointId: endpoint.id, type: 'FAILURE' } });
      assert(typeof raw?.metadata === 'string', 'Expected the column to hold a JSON string');
      assert(JSON.parse(raw!.metadata!).statusCode === 500, 'Expected parseable JSON in the column');
    });

    // Test 10d: a failed check records the request time, not the retry backoff
    await runTest('a failed check does not count the retry backoff as latency', async () => {
      const failing = http.createServer((_req, res) => {
        res.statusCode = 500;
        res.end('nope');
      });
      await new Promise<void>((resolve) => failing.listen(0, '127.0.0.1', () => resolve()));
      const port = (failing.address() as { port: number }).port;

      try {
        // Created straight through the repository: the API refuses a localhost URL
        // on purpose (SSRF guard), and this test needs a local target.
        const endpoint = await prisma.monitoredEndpoint.create({
          data: { name: 'Slow Failure Probe', url: `http://127.0.0.1:${port}/fail`, interval: 60 },
        });

        const check = await monitoringService.checkEndpoint(endpoint);

        assert(check.isSuccess === false, 'Expected the check to fail');
        assert(check.statusCode === 500, `Expected status 500, got ${check.statusCode}`);
        // One retry means a 500ms sleep before the second attempt. The request
        // itself answers at once, so the recorded latency must stay well under it.
        assert(
          check.responseTime < 400,
          `Expected the request time without the retry sleep, got ${check.responseTime}ms`
        );
      } finally {
        await new Promise<void>((resolve) => failing.close(() => resolve()));
      }
    });

    // Test 10e: a healthy check records how long the request took
    await runTest('a successful check records the request time', async () => {
      const slow = http.createServer((_req, res) => {
        setTimeout(() => {
          res.statusCode = 200;
          res.end('ok');
        }, 60);
      });
      await new Promise<void>((resolve) => slow.listen(0, '127.0.0.1', () => resolve()));
      const port = (slow.address() as { port: number }).port;

      try {
        const endpoint = await prisma.monitoredEndpoint.create({
          data: { name: 'Healthy Slow Probe', url: `http://127.0.0.1:${port}/ok`, interval: 60 },
        });

        const check = await monitoringService.checkEndpoint(endpoint);

        assert(check.isSuccess === true, 'Expected the check to succeed');
        // The probe answers after 60ms, so a healthy check cannot read 0ms.
        assert(
          check.responseTime >= 40,
          `Expected the request time of a healthy check, got ${check.responseTime}ms`
        );
      } finally {
        await new Promise<void>((resolve) => slow.close(() => resolve()));
      }
    });

    // Test 10c: a restarted process still knows the last state from the database
    await runTest('a restarted process reports the recovery instead of repeating the failure', async () => {
      const endpoint = await prisma.monitoredEndpoint.create({
        data: { name: 'Restart Probe', url: 'https://example.com/restart', interval: 60 },
      });
      const t0 = new Date(Date.now() - 30_000);
      const t1 = new Date(Date.now() - 20_000);
      const t2 = new Date(Date.now() - 10_000);
      await prisma.monitoringCheck.create({
        data: { endpointId: endpoint.id, responseTime: 120, statusCode: 503, isSuccess: false, errorMessage: 'down', checkedAt: t0 },
      });
      const stillDown = await prisma.monitoringCheck.create({
        data: { endpointId: endpoint.id, responseTime: 130, statusCode: 503, isSuccess: false, errorMessage: 'down', checkedAt: t1 },
      });

      // A fresh service is what a restart looks like: no in-memory state at all.
      const afterRestart = new AlertService();
      await afterRestart.processCheckTransition(endpoint, stillDown);
      const repeated = await prisma.alertEvent.count({ where: { endpointId: endpoint.id } });
      assert(repeated === 0, `Expected no alert for a failure that was already known, got ${repeated}`);

      const healthy = await prisma.monitoringCheck.create({
        data: { endpointId: endpoint.id, responseTime: 80, statusCode: 200, isSuccess: true, checkedAt: t2 },
      });
      await afterRestart.processCheckTransition(endpoint, healthy);
      const recovery = await prisma.alertEvent.findFirst({
        where: { endpointId: endpoint.id, type: 'RECOVERY' },
      });
      assert(Boolean(recovery), 'Expected a RECOVERY alert after a restart');
    });

    // Test 11: Update Endpoint
    await runTest('PATCH /api/endpoints/:id should update endpoint interval', async () => {
      const res = await request(server)
        .patch(`/api/endpoints/${testEndpointId}`)
        .send({ interval: 60 });
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
      assert(res.body.data.interval === 60, 'Expected interval to be updated to 60');
    });

    // Test 11b: A PATCH carries only what it sends
    await runTest('PATCH /api/endpoints/:id leaves the fields it was not sent alone', async () => {
      const created = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Paused Target', url: 'https://paused.example.org/health', interval: 300, isActive: false });
      assert(created.status === 201, `Expected 201 creating the endpoint, got ${created.status}`);
      const id = created.body.data.id as string;

      const renamed = await request(server).patch(`/api/endpoints/${id}`).send({ name: 'Renamed Target' });
      assert(renamed.status === 200, `Expected 200 OK, got ${renamed.status}`);
      assert(renamed.body.data.name === 'Renamed Target', `Expected the new name, got ${renamed.body.data.name}`);
      assert(
        renamed.body.data.interval === 300,
        `Expected the interval to stay 300, got ${renamed.body.data.interval}`
      );
      assert(
        renamed.body.data.isActive === false,
        `Expected the endpoint to stay paused, got isActive ${renamed.body.data.isActive}`
      );

      await request(server).delete(`/api/endpoints/${id}`);
    });

    // Test 11c: A public name is judged by what it resolves to
    await runTest('a hostname that answers with a private address is refused (SSRF)', async () => {
      const privateName = await assertPublicHost('https://rebind.example.org/health', {
        resolve: async () => ['169.254.169.254'],
      });
      assert(privateName.isValid === false, 'Expected a name resolving to link-local to be refused');

      const publicName = await assertPublicHost('https://status.example.org/health', {
        resolve: async () => ['93.184.216.34'],
      });
      assert(publicName.isValid === true, `Expected a public name to pass, got: ${publicName.error}`);

      const unresolvable = await assertPublicHost('https://nothing-here.example.org/health', {
        resolve: async () => {
          throw new Error('ENOTFOUND');
        },
      });
      assert(
        unresolvable.isValid === true,
        'Expected a name that does not resolve to be left to the request'
      );

      const literal = await assertPublicHost('http://127.0.0.1:9000/', {
        resolve: async () => ['93.184.216.34'],
      });
      assert(literal.isValid === false, 'Expected a loopback literal to be refused');
    });

    // Test 11d: The service refuses the same name through its own guard
    await runTest('POST /api/endpoints refuses a name that resolves into the private network', async () => {
      const service = new EndpointService(endpointRepository, async () => ({
        isValid: false,
        error: 'rebind.example.org resolves to 169.254.169.254, which is a private address',
      }));

      let thrown: any;
      try {
        await service.createEndpoint({
          name: 'Rebind Probe',
          url: 'https://rebind.example.org/latest/meta-data/',
          interval: 60,
          isActive: true,
        });
      } catch (error) {
        thrown = error;
      }

      assert(thrown !== undefined, 'Expected the private resolution to be refused');
      assert(thrown.statusCode === 400, `Expected 400, got ${thrown.statusCode}`);
      assert(String(thrown.message).includes('SSRF'), `Expected the SSRF message, got: ${thrown.message}`);

      const stored = await prisma.monitoredEndpoint.findFirst({
        where: { url: 'https://rebind.example.org/latest/meta-data/' },
      });
      assert(stored === null, 'Expected nothing to be stored for a refused host');
    });

    // Test 12: Delete Endpoint
    await runTest('DELETE /api/endpoints/:id should remove endpoint', async () => {
      const res = await request(server).delete(`/api/endpoints/${testEndpointId}`);
      assert(res.status === 200, `Expected 200 OK, got ${res.status}`);
    });

    // Test 13: Get Deleted Endpoint 404
    await runTest('GET /api/endpoints/:id on deleted endpoint should return 404', async () => {
      const res = await request(server).get(`/api/endpoints/${testEndpointId}`);
      assert(res.status === 404, `Expected 404 Not Found, got ${res.status}`);
    });
    // Worker scheduling, driven with fakes so nothing leaves the process.
    const fakeEndpoint = (over: Record<string, unknown> = {}) => ({
      id: 'worker-endpoint-1',
      userId: 'worker-user-1',
      name: 'Worker target',
      url: 'https://example.com/health',
      method: 'GET',
      interval: 300,
      isActive: true,
      lastCheckedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...over,
    });

    const settle = () => new Promise((resolve) => setTimeout(resolve, 25));

    await runTest('the worker checks a due endpoint once and skips it until its interval elapses', async () => {
      let checks = 0;
      const repository = { findAll: async () => [fakeEndpoint()] } as any;
      const service = {
        checkEndpoint: async () => {
          checks += 1;
          return { isSuccess: true, statusCode: 200, responseTime: 5 };
        },
      } as any;

      const worker = new MonitoringWorker(repository, service);
      await worker.tick();
      await settle();
      await worker.tick();
      await settle();

      assert(checks === 1, `Expected the endpoint to be checked once, got ${checks}`);
    });

    await runTest('the worker never polls a paused endpoint', async () => {
      let checks = 0;
      const repository = { findAll: async () => [fakeEndpoint({ isActive: false })] } as any;
      const service = {
        checkEndpoint: async () => {
          checks += 1;
          return { isSuccess: true, statusCode: 200, responseTime: 5 };
        },
      } as any;

      const worker = new MonitoringWorker(repository, service);
      await worker.tick();
      await settle();

      assert(checks === 0, `Expected no checks for a paused endpoint, got ${checks}`);
    });

    await runTest('a slow check is not started a second time while it is still running', async () => {
      let checks = 0;
      let release: () => void = () => {};
      const repository = { findAll: async () => [fakeEndpoint({ interval: 1 })] } as any;
      const service = {
        checkEndpoint: async () => {
          checks += 1;
          await new Promise<void>((resolve) => {
            release = resolve;
          });
          return { isSuccess: true, statusCode: 200, responseTime: 900 };
        },
      } as any;

      const worker = new MonitoringWorker(repository, service);
      await worker.tick();
      await worker.tick();
      await worker.tick();
      await settle();

      assert(checks === 1, `Expected one in-flight check, got ${checks}`);
      release();
      await settle();
    });

    await runTest('a failing endpoint does not stop the worker checking the others', async () => {
      const checked: string[] = [];
      const repository = {
        findAll: async () => [
          fakeEndpoint({ id: 'worker-a', name: 'breaks', url: 'https://example.com/a' }),
          fakeEndpoint({ id: 'worker-b', name: 'answers', url: 'https://example.com/b' }),
        ],
      } as any;
      const service = {
        checkEndpoint: async (endpoint: { id: string }) => {
          checked.push(endpoint.id);
          if (endpoint.id === 'worker-a') {
            throw new Error('network down');
          }
          return { isSuccess: true, statusCode: 200, responseTime: 7 };
        },
      } as any;

      const worker = new MonitoringWorker(repository, service);
      await worker.tick();
      await settle();

      assert(checked.length === 2, `Expected both endpoints to be attempted, got ${checked.length}`);
      assert(checked.includes('worker-b'), 'Expected the healthy endpoint to be checked after the failure');
    });
    await runTest('an endpoint with no checks yet reports UNKNOWN and zero uptime, not a null or a NaN', async () => {
      const created = await request(server)
        .post('/api/endpoints')
        .send({ name: 'Never checked', url: 'https://never-checked.example.org/health', interval: 300 });
      assert(created.status === 201, `Expected the endpoint to be created, got ${created.status}`);
      const id = created.body.data.id as string;

      const status = await request(server).get(`/api/endpoints/${id}/status`);
      assert(status.status === 200, `Expected 200 from the status route, got ${status.status}`);
      assert(status.body.data.status === 'UNKNOWN', `Expected UNKNOWN, got ${status.body.data.status}`);
      assert(status.body.data.latestCheck === null, 'Expected no latest check');

      const stats = await request(server).get(`/api/endpoints/${id}/stats?range=24h`);
      assert(stats.status === 200, `Expected 200 from the stats route, got ${stats.status}`);
      const metrics = stats.body.data.metrics;
      assert(metrics.totalChecks === 0, `Expected zero checks, got ${metrics.totalChecks}`);
      assert(metrics.uptimePercentage === 0, `Expected 0 uptime, got ${metrics.uptimePercentage}`);
      assert(
        metrics.averageResponseTime === 0 || metrics.averageResponseTime === null,
        `Expected no average latency yet, got ${metrics.averageResponseTime}`
      );

      const failures = await request(server).get(`/api/endpoints/${id}/failures`);
      assert(failures.status === 200, `Expected 200 from the failures route, got ${failures.status}`);
      assert(failures.body.data.items.length === 0, 'Expected no failures');
      assert(failures.body.data.pagination.totalPages === 0, 'Expected zero pages of failures');

      await prisma.monitoredEndpoint.deleteMany({ where: { id } });
    });

    await runTest('refuses an endpoint that points back into the host or the private network', async () => {
      const blocked = [
        'http://127.0.0.1:3000/health',
        'http://localhost/health',
        'http://localhost./health',
        'http://api.local/health',
        'http://10.0.0.5/health',
        'http://192.168.1.10/health',
        'http://172.16.4.4/health',
        'http://169.254.169.254/latest/meta-data/',
        'http://100.64.0.1/health',
        'http://2130706433/health',
        'http://[::1]:8080/health',
        'http://[fd00::1]/health',
        'http://[fe80::1]/health',
        'http://[::ffff:7f00:1]/health',
      ];

      for (const url of blocked) {
        const res = await request(server).post('/api/endpoints').send({ name: 'internal', url, interval: 60 });
        assert(res.status === 400, `Expected ${url} to be refused with 400, got ${res.status}`);
      }

      const allowed = await request(server)
        .post('/api/endpoints')
        .send({ name: 'public', url: 'https://public-status.example.org/health', interval: 60 });
      assert(allowed.status === 201, `Expected a public URL to be accepted, got ${allowed.status}`);
      await prisma.monitoredEndpoint.deleteMany({ where: { id: allowed.body.data.id } });
    });

    // The metrics a dashboard shows have to describe the window it asked for,
    // and the rows behind them have to page and disappear with their endpoint.
    await runTest('stats describe only the requested window', async () => {
      const created = await request(server)
        .post('/api/endpoints')
        .send({ name: 'windowed', url: 'https://windowed.example.org/health', interval: 60 });
      assert(created.status === 201, `Expected 201, got ${created.status}`);
      const endpointId = created.body.data.id;

      const now = Date.now();
      await prisma.monitoringCheck.createMany({
        data: [
          { endpointId, checkedAt: new Date(now - 10 * 24 * 60 * 60 * 1000), responseTime: 900, statusCode: 500, isSuccess: false, errorMessage: 'HTTP 500 response' },
          { endpointId, checkedAt: new Date(now - 60 * 60 * 1000), responseTime: 100, statusCode: 200, isSuccess: true },
          { endpointId, checkedAt: new Date(now - 30 * 60 * 1000), responseTime: 300, statusCode: 200, isSuccess: true },
        ],
      });

      const day = await request(server).get(`/api/endpoints/${endpointId}/stats?range=24h`);
      assert(day.status === 200, `Expected 200, got ${day.status}`);
      assert(day.body.data.metrics.totalChecks === 2, `24h should see two checks, saw ${day.body.data.metrics.totalChecks}`);
      assert(day.body.data.metrics.uptimePercentage === 100, `24h uptime should be 100, got ${day.body.data.metrics.uptimePercentage}`);
      assert(day.body.data.metrics.averageResponseTime === 200, `24h average should be 200ms, got ${day.body.data.metrics.averageResponseTime}`);
      assert(day.body.data.metrics.maximumResponseTime === 300, `24h max should be 300ms, got ${day.body.data.metrics.maximumResponseTime}`);

      const week = await request(server).get(`/api/endpoints/${endpointId}/stats?range=7d`);
      assert(week.body.data.metrics.totalChecks === 2, `7d should still see two checks, saw ${week.body.data.metrics.totalChecks}`);

      const all = await request(server).get(`/api/endpoints/${endpointId}/stats?range=all`);
      assert(all.body.data.metrics.totalChecks === 3, `all should see three checks, saw ${all.body.data.metrics.totalChecks}`);
      assert(all.body.data.metrics.uptimePercentage === 66.67, `all uptime should be 66.67, got ${all.body.data.metrics.uptimePercentage}`);
      assert(all.body.data.metrics.minimumResponseTime === 100, `all min should be 100ms, got ${all.body.data.metrics.minimumResponseTime}`);

      const unknown = await request(server).get(`/api/endpoints/${endpointId}/stats?range=last-year`);
      assert(unknown.status === 400, `An unknown range should be refused, got ${unknown.status}`);

      await prisma.monitoringCheck.deleteMany({ where: { endpointId } });
      await prisma.monitoredEndpoint.delete({ where: { id: endpointId } });
    });

    await runTest('a check history pages without repeating or skipping a row', async () => {
      const created = await request(server)
        .post('/api/endpoints')
        .send({ name: 'paged', url: 'https://paged.example.org/health', interval: 60 });
      const endpointId = created.body.data.id;

      const base = Date.now() - 60 * 60 * 1000;
      await prisma.monitoringCheck.createMany({
        data: [0, 1, 2, 3, 4].map((index) => ({
          endpointId,
          checkedAt: new Date(base + index * 1000),
          responseTime: 100 + index,
          statusCode: 200,
          isSuccess: true,
        })),
      });

      const seen: string[] = [];
      for (const page of [1, 2, 3]) {
        const res = await request(server).get(`/api/endpoints/${endpointId}/checks?page=${page}&limit=2`);
        assert(res.status === 200, `Expected 200 on page ${page}, got ${res.status}`);
        assert(res.body.data.pagination.total === 5, `Expected a total of 5, got ${res.body.data.pagination.total}`);
        seen.push(...res.body.data.items.map((item: { id: string }) => item.id));
      }

      assert(seen.length === 5, `Expected five rows across the pages, got ${seen.length}`);
      assert(new Set(seen).size === 5, 'A row appeared on two pages');
      const first = await request(server).get(`/api/endpoints/${endpointId}/checks?page=1&limit=2`);
      assert(
        first.body.data.items[0].responseTime === 104,
        `The newest check should come first, got ${first.body.data.items[0].responseTime}`
      );

      await prisma.monitoringCheck.deleteMany({ where: { endpointId } });
      await prisma.monitoredEndpoint.delete({ where: { id: endpointId } });
    });

    await runTest('deleting an endpoint takes its checks and alerts with it', async () => {
      const created = await request(server)
        .post('/api/endpoints')
        .send({ name: 'short-lived', url: 'https://short-lived.example.org/health', interval: 60 });
      const endpointId = created.body.data.id;

      await prisma.monitoringCheck.create({
        data: { endpointId, responseTime: 500, statusCode: 503, isSuccess: false, errorMessage: 'HTTP 503 response' },
      });
      await prisma.alertEvent.create({
        data: { endpointId, type: 'FAILURE', message: 'Endpoint went DOWN', metadata: '{"statusCode":503}' },
      });

      const removed = await request(server).delete(`/api/endpoints/${endpointId}`);
      assert(removed.status === 200 || removed.status === 204, `Expected the delete to succeed, got ${removed.status}`);

      const checks = await prisma.monitoringCheck.count({ where: { endpointId } });
      const alerts = await prisma.alertEvent.count({ where: { endpointId } });
      assert(checks === 0, `Expected no checks left, found ${checks}`);
      assert(alerts === 0, `Expected no alerts left, found ${alerts}`);
    });

    await runTest('one outage produces one failure alert and one recovery', async () => {
      const endpoint = await endpointRepository.create({
        name: 'flapping',
        url: 'https://flapping.example.org/health',
        interval: 60,
      });

      const record = async (isSuccess: boolean, offsetSeconds: number) => {
        const check = await prisma.monitoringCheck.create({
          data: {
            endpointId: endpoint.id,
            checkedAt: new Date(Date.now() + offsetSeconds * 1000),
            responseTime: 120,
            statusCode: isSuccess ? 200 : 500,
            isSuccess,
            errorMessage: isSuccess ? null : 'HTTP 500 response',
          },
        });
        await alertService.processCheckTransition(endpoint, check);
        return check;
      };

      await record(true, -40);
      await record(false, -30);
      await record(false, -20);
      await record(true, -10);

      const alerts = await prisma.alertEvent.findMany({ where: { endpointId: endpoint.id } });
      const failures = alerts.filter((alert) => alert.type === 'FAILURE');
      const recoveries = alerts.filter((alert) => alert.type === 'RECOVERY');
      assert(failures.length === 1, `Expected one failure alert, got ${failures.length}`);
      assert(recoveries.length === 1, `Expected one recovery alert, got ${recoveries.length}`);

      await prisma.alertEvent.deleteMany({ where: { endpointId: endpoint.id } });
      await prisma.monitoringCheck.deleteMany({ where: { endpointId: endpoint.id } });
      await prisma.monitoredEndpoint.delete({ where: { id: endpoint.id } });
    });

    await runTest('two spellings of one address cannot both be monitored', async () => {
      const first = await request(server)
        .post('/api/endpoints')
        .send({ name: 'canonical', url: 'https://Example.ORG/status', interval: 60 });
      assert(first.status === 201, `Expected the first monitor to be created, got ${first.status}`);
      assert(
        first.body.data.url === 'https://example.org/status',
        `Expected the stored URL to be the canonical form, got ${first.body.data.url}`
      );

      const otherPort = await request(server)
        .post('/api/endpoints')
        .send({ name: 'explicit default port', url: 'https://example.org:443/status', interval: 60 });
      assert(otherPort.status === 409, `Expected 409 for the same target on the default port, got ${otherPort.status}`);

      const fragment = await request(server)
        .post('/api/endpoints')
        .send({ name: 'fragment only', url: 'https://example.org/status#top', interval: 60 });
      assert(fragment.status === 409, `Expected 409 for a fragment-only difference, got ${fragment.status}`);

      const differentPath = await request(server)
        .post('/api/endpoints')
        .send({ name: 'other path', url: 'https://example.org/status/deep', interval: 60 });
      assert(differentPath.status === 201, `Expected a different path to be a new monitor, got ${differentPath.status}`);

      await prisma.monitoredEndpoint.deleteMany({ where: { id: { in: [first.body.data.id, differentPath.body.data.id] } } });
    });

    // A restarted worker used to treat every endpoint as never checked.
    await runTest('a restarted worker waits out the interval an endpoint already served', async () => {
      const checked: string[] = [];
      const repository = {
        findAll: async () => [
          fakeEndpoint({ id: 'recently-checked', interval: 300 }),
          fakeEndpoint({ id: 'long-overdue', interval: 300 }),
        ],
      } as any;
      const service = {
        checkEndpoint: async (endpoint: { id: string }) => {
          checked.push(endpoint.id);
          return { isSuccess: true };
        },
      } as any;
      const monRepository = {
        findLatestCheckTime: async (endpointId: string) =>
          endpointId === 'recently-checked'
            ? new Date(Date.now() - 10_000)
            : new Date(Date.now() - 20 * 60_000),
      } as any;

      const worker = new MonitoringWorker(repository, service, monRepository);
      await worker.tick();
      await new Promise((resolve) => setTimeout(resolve, 20));

      assert(
        checked.length === 1 && checked[0] === 'long-overdue',
        `Expected only the overdue endpoint to be checked, got: ${checked.join(', ') || 'nothing'}`
      );

      // The second tick asks the store again only for endpoints it has not seen.
      await worker.tick();
      await new Promise((resolve) => setTimeout(resolve, 20));
      assert(checked.length === 1, `Expected no second check yet, got: ${checked.join(', ')}`);
    });

    await runTest('a redirect into the private network is refused instead of followed', async () => {
      let privateHits = 0;
      const privateServer = http.createServer((_req, res) => {
        privateHits += 1;
        res.statusCode = 200;
        res.end('secret');
      });
      await new Promise<void>((resolve) => privateServer.listen(0, '127.0.0.1', () => resolve()));
      const privatePort = (privateServer.address() as { port: number }).port;

      const redirecting = http.createServer((_req, res) => {
        res.statusCode = 302;
        res.setHeader('Location', `http://127.0.0.1:${privatePort}/latest/meta-data/`);
        res.end();
      });
      await new Promise<void>((resolve) => redirecting.listen(0, '127.0.0.1', () => resolve()));
      const redirectPort = (redirecting.address() as { port: number }).port;

      try {
        // Straight through the repository: the API refuses a loopback URL on
        // purpose, and this test needs a local target that then redirects.
        const endpoint = await prisma.monitoredEndpoint.create({
          data: { name: 'Redirect Probe', url: `http://127.0.0.1:${redirectPort}/go`, interval: 60 },
        });

        const check = await monitoringService.checkEndpoint(endpoint);

        assert(privateHits === 0, `The redirect target was requested ${privateHits} time(s)`);
        assert(check.isSuccess === false, 'Expected the refused redirect to fail the check');
        assert(
          (check.errorMessage || '').toLowerCase().includes('redirect'),
          `Expected the error to name the refused redirect, got: ${check.errorMessage}`
        );
      } finally {
        await new Promise<void>((resolve) => redirecting.close(() => resolve()));
        await new Promise<void>((resolve) => privateServer.close(() => resolve()));
      }
    });

  } finally {
    if (server.listening) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await prisma.$disconnect();
  }

  // Print Summary
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;

  console.log('\n========================================');
  console.log(` TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch((err) => {
  console.error('Test Suite Failed to Run:', err);
  process.exit(1);
});
