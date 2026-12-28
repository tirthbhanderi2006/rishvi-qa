import type { AppInventory, DiscoveredRoute } from './intelligence.js';
import type { LearningStore } from './learning.js';
import type { FlowSpec, FlowStep, QaSpec } from './spec.js';

export interface PlannedFlowEntry {
  flow: FlowSpec;
  route: string;
  riskScore: number;
  rationale: string[];
  category: 'smoke' | 'validation' | 'auth' | 'api';
}

export interface TestPlan {
  schemaVersion: '1.0';
  generatedAt: string;
  baseUrl: string;
  spec: QaSpec;
  jsonSpec: {
    baseUrl: string;
    flows: Array<{
      name: string;
      critical: boolean;
      expectedResponses: FlowSpec['expectedResponses'];
      steps: Array<Record<string, unknown>>;
    }>;
  };
  entries: PlannedFlowEntry[];
  traceabilityGaps: string[];
}

export function serializeStep(step: FlowStep): Record<string, unknown> {
  switch (step.kind) {
    case 'goto':
      return { goto: step.target };
    case 'click':
      return { click: step.selector };
    case 'fill':
      return { fill: [step.selector, step.value] };
    case 'select':
      return { select: [step.selector, step.by === 'label' ? { label: step.value } : step.value] };
    case 'check':
      return { check: step.selector };
    case 'uncheck':
      return { uncheck: step.selector };
    case 'hover':
      return { hover: step.selector };
    case 'scroll':
      return { scroll: step.selector ? step.selector : { x: step.x ?? 0, y: step.y ?? 0 } };
    case 'upload':
      return { upload: [step.selector, step.filePath] };
    case 'goBack':
      return { goBack: true };
    case 'reload':
      return { reload: true };
    case 'press':
      return { press: step.key };
    case 'expectText':
      return { expectText: step.text };
    case 'expectNotText':
      return { expectNotText: step.text };
    case 'expectUrl':
      return { expectUrl: step.expected };
    case 'expectVisible':
      return { expectVisible: step.selector };
    case 'expectHidden':
      return { expectHidden: step.selector };
    case 'expectDisabled':
      return { expectDisabled: step.selector };
    case 'expectValue':
      return { expectValue: [step.selector, step.value] };
    case 'expectCount':
      return { expectCount: [step.selector, step.count] };
    case 'assertApi':
      return {
        assertApi: {
          method: step.method,
          url: step.url,
          status: step.status,
          ...(step.bodyContains ? { bodyContains: step.bodyContains } : {}),
        },
      };
  }
}

export function serializeSpec(spec: QaSpec): TestPlan['jsonSpec'] {
  return {
    baseUrl: spec.baseUrl,
    flows: spec.flows.map((f) => ({
      name: f.name,
      critical: f.critical,
      expectedResponses: f.expectedResponses,
      steps: f.steps.map(serializeStep),
    })),
  };
}

export interface PlannerOptions {
  baseUrl: string;
  maxFlows?: number;
  learning?: LearningStore;
  includeRoutes?: string[];
  requirementsText?: string;
}

function scoreRoute(route: DiscoveredRoute, learning?: LearningStore): { score: number; reasons: string[] } {
  let score = 10;
  const reasons: string[] = ['base discovery coverage (+10)'];

  if (route.changed) {
    score += 40;
    reasons.push(`changed in git diff: ${route.changedFiles.join(', ')} (+40)`);
  }
  if (route.hasAuthGuard) {
    score += 20;
    reasons.push('auth/protected route signal (+20)');
  }
  if (route.apiCalls.some((c) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.method))) {
    score += 15;
    reasons.push('performs state-mutating API calls (+15)');
  }
  if (route.fields.length > 0) {
    score += 10;
    reasons.push(`contains ${route.fields.length} interactive form field(s) (+10)`);
  }
  if (/payment|checkout|order|billing|login|register|admin/i.test(route.path)) {
    score += 20;
    reasons.push('critical business journey keyword (+20)');
  }

  if (learning) {
    const routeBoost = learning.getRouteRiskBoost(route.path);
    if (routeBoost.boost > 0) {
      score += routeBoost.boost;
      reasons.push(...routeBoost.reasons);
    }
  }

  return { score, reasons };
}

export function buildTestPlan(inventory: AppInventory, opts: PlannerOptions): TestPlan {
  const maxFlows = opts.maxFlows ?? 25;
  const allowFilter = opts.includeRoutes ? new Set(opts.includeRoutes) : undefined;
  const entries: PlannedFlowEntry[] = [];
  const gaps: string[] = [];

  const ranked = inventory.routes
    .filter((r) => !allowFilter || allowFilter.has(r.path))
    .map((route) => ({ route, ...scoreRoute(route, opts.learning) }))
    .sort((a, b) => b.score - a.score || a.route.path.localeCompare(b.route.path));

  for (const { route, score, reasons } of ranked) {
    if (entries.length >= maxFlows) break;

    // 1. Smoke flow: route loads cleanly without uncaught exceptions / 5xx
    const smokeSteps: FlowStep[] = [{ kind: 'goto', target: route.path }];
    if (route.testIds[0]) {
      smokeSteps.push({ kind: 'expectVisible', selector: `[data-testid=${route.testIds[0]}]` });
    } else {
      smokeSteps.push({ kind: 'expectUrl', expected: route.path });
    }
    entries.push({
      flow: {
        name: `Smoke: ${route.path}`,
        critical: true,
        expectedResponses: [],
        steps: smokeSteps,
      },
      route: route.path,
      riskScore: score,
      rationale: reasons,
      category: 'smoke',
    });

    // 2. Negative form validation flow if required/email fields discovered
    const requiredOrEmail = route.fields.filter((f) => f.required || f.email);
    if (requiredOrEmail.length > 0 && entries.length < maxFlows) {
      const valSteps: FlowStep[] = [{ kind: 'goto', target: route.path }];
      for (const f of requiredOrEmail) {
        if (f.email) {
          valSteps.push({ kind: 'fill', selector: f.selector, value: 'not-an-email' });
        } else if (f.type === 'text') {
          valSteps.push({ kind: 'fill', selector: f.selector, value: 'QA Check' });
        }
      }
      valSteps.push({ kind: 'expectUrl', expected: route.path });
      entries.push({
        flow: {
          name: `Validation draft: ${route.path}`,
          critical: false,
          expectedResponses: [],
          steps: valSteps,
        },
        route: route.path,
        riskScore: Math.max(5, score - 5),
        rationale: [...reasons, 'generated from static required/email field hints — review expected error message before CI gating'],
        category: 'validation',
      });
      gaps.push(`Route ${route.path}: confirm expected validation error text & submit selector in generated validation draft.`);
    }

    // 3. Auth hint gap
    if (route.hasAuthGuard && route.path !== '/login') {
      gaps.push(`Route ${route.path}: configure a saved session ("session": "<role>") and unauthenticated redirect assertion.`);
    }
  }

  // Note discovered backend endpoints with no matched frontend route call
  const calledPaths = new Set(inventory.routes.flatMap((r) => r.apiCalls.map((a) => a.url)));
  for (const ep of inventory.endpoints) {
    if (!calledPaths.has(ep.path)) {
      gaps.push(`Endpoint ${ep.method} ${ep.path} (${ep.sourceFile}) has no statically matched frontend route call.`);
    }
  }

  if (entries.length === 0) {
    // Always emit a valid base smoke flow so output schema is usable
    entries.push({
      flow: {
        name: 'Smoke: /',
        critical: true,
        expectedResponses: [],
        steps: [{ kind: 'goto', target: '/' }, { kind: 'expectUrl', expected: '/' }],
      },
      route: '/',
      riskScore: 10,
      rationale: ['fallback smoke flow (no routes discovered statically)'],
      category: 'smoke',
    });
  }

  const spec: QaSpec = {
    baseUrl: opts.baseUrl,
    flows: entries.map((e) => e.flow),
  };

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    baseUrl: opts.baseUrl,
    spec,
    jsonSpec: serializeSpec(spec),
    entries,
    traceabilityGaps: gaps,
  };
}
