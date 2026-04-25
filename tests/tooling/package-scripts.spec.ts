import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

type PackageJson = {
  scripts: Record<string, string>;
};

const PACKAGE_JSON_URL = new URL('../../package.json', import.meta.url);
const EXPECTED_SCRIPT_COMMANDS = {
  test: 'tsx --test tests/**/*.spec.ts',
  'test:file': 'tsx --test',
  'test:coverage': 'tsx --test --experimental-test-coverage tests/**/*.spec.ts',
  'test:coverage:file': 'tsx --test --experimental-test-coverage',
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parsePackageJson(raw: string): PackageJson {
  const parsed: unknown = JSON.parse(raw);

  assert.equal(isRecord(parsed), true);

  if (!isRecord(parsed)) {
    throw new Error('package.json must parse into an object.');
  }

  assert.ok('scripts' in parsed);

  const { scripts } = parsed;
  assert.equal(isRecord(scripts), true);

  if (!isRecord(scripts)) {
    throw new Error('package.json scripts must be an object.');
  }

  for (const [scriptName, command] of Object.entries(scripts)) {
    assert.equal(typeof scriptName, 'string');
    assert.equal(typeof command, 'string');
  }

  return {
    scripts: scripts as Record<string, string>,
  };
}

function loadPackageJson(): PackageJson {
  const raw = readFileSync(PACKAGE_JSON_URL, 'utf8');
  return parsePackageJson(raw);
}

function assertScriptCommand(scriptName: keyof typeof EXPECTED_SCRIPT_COMMANDS): void {
  const packageJson = loadPackageJson();
  assert.equal(packageJson.scripts[scriptName], EXPECTED_SCRIPT_COMMANDS[scriptName]);
}

test('package.json preserves canonical full-suite npm test command', () => {
  assertScriptCommand('test');
});

test('package.json defines focused single-file test command contract', () => {
  assertScriptCommand('test:file');
});

test('package.json defines full-suite coverage command contract', () => {
  assertScriptCommand('test:coverage');
});

test('package.json defines focused single-file coverage command contract', () => {
  assertScriptCommand('test:coverage:file');
});
