import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'fs';
import { resolve } from 'path';

import { defineConfig, type OpenApiDocument } from 'orval';

// Class is a JS reserved word — rename to SchoolClass before orval processes it
const classTransformer = (spec: OpenApiDocument): OpenApiDocument => {
  const raw = JSON.stringify(spec);
  const renamed = raw.replace(/"#\/components\/schemas\/Class"/g, '"#/components/schemas/SchoolClass"');
  const newSpec = JSON.parse(renamed) as OpenApiDocument;
  if (newSpec.components?.schemas?.['Class']) {
    newSpec.components.schemas['SchoolClass'] = newSpec.components.schemas['Class'];
    delete newSpec.components.schemas['Class'];
  }
  return newSpec;
};

// Broken operation-level files that orval v8.13.0 emits with unresolved __REF_xxx__
// placeholders when generateReusableSchemas is true — correct versions live in index.ts
const bffBrokenFiles = [
  'createUserBody.zod.ts',
  'findActivity200.zod.ts',
  'findActivityParams.zod.ts',
  'findLetter200.zod.ts',
  'findLetterParams.zod.ts',
  'findNotice200.zod.ts',
  'findNoticeParams.zod.ts',
  'findParticipation200.zod.ts',
  'findParticipationParams.zod.ts',
  'findStudent200.zod.ts',
  'findStudentParams.zod.ts',
  'findUser200.zod.ts',
  'findUserParams.zod.ts',
  'updateActivityByIdBody.zod.ts',
  'updateLetterByIdBody.zod.ts',
  'updateNoticeByIdBody.zod.ts',
  'updateParticipationByIdBody.zod.ts',
  'updateUserByIdBody.zod.ts',
];

const makeCleanupHook = (schemasDir: string, brokenFiles: string[]) => ({
  afterAllFilesWrite: () => {
    const brokenSet = new Set(brokenFiles.map((f) => `./${f.replace('.ts', '')}`));
    for (const file of brokenFiles) {
      const filePath = resolve(schemasDir, file);
      if (existsSync(filePath)) unlinkSync(filePath);
    }
    const indexPath = resolve(schemasDir, 'index.ts');
    const lines = readFileSync(indexPath, 'utf8').split('\n');
    const clean = lines.filter((line: string) => {
      if (!line.startsWith('export')) return true;
      const match = line.match(/from '(.+)'/);
      return match ? !brokenSet.has(match[1] ?? '') : true;
    });
    writeFileSync(indexPath, clean.join('\n'), 'utf8');
  },
});

const clientFunctions = [
  'findUser', 'createUser', 'getUserById', 'updateUserById',
  'authenticateUser', 'authenticateGoogleUser',
  'findClass', 'findStudent',
  'findNotice', 'createNotice', 'getNoticeById', 'updateNoticeById', 'distributeNotice',
  'findLetter', 'getLetterById', 'updateLetterById',
  'findActivity', 'createActivity', 'getActivityById', 'updateActivityById',
  'getParticipationById', 'updateParticipationById', 'deleteParticipationById',
  'findParticipation', 'createActivityParticipation',
];

const makeClientApiHook = (clientDir: string) => ({
  afterAllFilesWrite: () => {
    const content = [
      '// Auto-generated wrapper — do not edit manually.',
      'export type * from \'./index.schemas\';',
      'import { getSampleAPI } from \'./index\';',
      `export const { ${clientFunctions.join(', ')} } = getSampleAPI();`,
      '',
    ].join('\n');
    writeFileSync(resolve(clientDir, 'api.ts'), content, 'utf8');
  },
});

export default defineConfig({
  openapi: {
    input: {
      target: './resources/openapi/api-spec.yaml',
      override: { transformer: classTransformer },
    },
    output: {
      mode: 'single',
      client: 'zod',
      target: './src/__generated__/openapi/index.ts',
      schemas: './src/__generated__/openapi/schemas',
      override: {
        zod: {
          coerce: { query: ['number', 'boolean'] },
          generateReusableSchemas: true,
        },
      },
    },
    hooks: makeCleanupHook(resolve('./src/__generated__/openapi/schemas'), bffBrokenFiles),
  },

  'openapi-client': {
    input: {
      target: 'https://raw.githubusercontent.com/kc2wong/jrventure-backend/refs/heads/main/openapi/api-spec.yaml',
      override: { transformer: classTransformer },
    },
    output: {
      mode: 'tags',
      client: 'axios',
      target: './src/__generated__/openapi-client/index.ts',
      override: {
        mutator: {
          path: './src/utils/backend-client.ts',
          name: 'backendMutator',
        },
      },
    },
    hooks: makeClientApiHook(resolve('./src/__generated__/openapi-client')),
  },
});
