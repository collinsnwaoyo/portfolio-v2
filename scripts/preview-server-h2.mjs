import http2 from 'node:http2';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { requestHandler } from './preview-server.mjs';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 4300;
const OUT = join(__dirname, '..', 'out');

export function createServer() {
  return http2.createSecureServer(
    {
      key: readFileSync(join(__dirname, 'localhost-key.pem')),
      cert: readFileSync(join(__dirname, 'localhost-cert.pem')),
      allowHTTP1: true,
    },
    requestHandler
  );
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!existsSync(OUT)) {
    console.error(`Build output not found at ${OUT}. Run "npm run build" first.`);
    process.exit(1);
  }
  const server = createServer();
  server.listen(PORT, () => {
    console.log(`Preview (HTTP/2) running at https://localhost:${PORT}/portfolio-v2/`);
  });
}
