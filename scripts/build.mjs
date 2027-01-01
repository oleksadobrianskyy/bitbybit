import { build, context } from 'esbuild';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const port = Number(process.env.PORT ?? 5173);
const mode = process.argv.includes('--watch')
  ? 'watch'
  : process.argv.includes('--serve')
    ? 'serve'
    : 'build';

/** Copies the page and styles; the bundle is written by esbuild. */
function copyStatic() {
  mkdirSync(dist, { recursive: true });
  cpSync(join(root, 'index.html'), join(dist, 'index.html'));
  cpSync(join(root, 'css'), join(dist, 'css'), { recursive: true });
  writeFileSync(join(dist, '.nojekyll'), '');
}

const options = {
  absWorkingDir: root,
  entryPoints: ['src/main.tsx'],
  outfile: join(dist, 'assets/app.js'),
  bundle: true,
  format: 'iife',
  target: ['es2020'],
  charset: 'utf8',
  minify: mode === 'build',
  sourcemap: mode === 'watch',
  define: {
    'process.env.NODE_ENV': mode === 'build' ? '"production"' : '"development"',
  },
  plugins: [
    {
      name: 'static-files',
      setup(builder) {
        builder.onStart(copyStatic);
      },
    },
  ],
};

async function serve(ctx) {
  const { port: used } = await ctx.serve({
    servedir: dist,
    host: '127.0.0.1',
    port,
  });
  console.log(`BitByBit: http://127.0.0.1:${used}`);
  const stop = async () => {
    await ctx.dispose();
    process.exit(0);
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

if (mode === 'watch') {
  rmSync(dist, { recursive: true, force: true });
  const ctx = await context(options);
  await ctx.watch();
  await serve(ctx);
} else if (mode === 'serve') {
  if (!existsSync(join(dist, 'assets/app.js')))
    throw new Error('Немає dist/. Спочатку виконай npm run build.');
  await serve(await context({}));
} else {
  rmSync(dist, { recursive: true, force: true });
  await build(options);
}
