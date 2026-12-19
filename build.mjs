import { build } from 'esbuild'
import { mkdir, copyFile } from 'node:fs/promises'

await mkdir('dist', {recursive: true})
await build({entryPoints: ['src/app.jsx'], bundle: true, minify: true, outdir: 'dist', loader: {'.woff2':'file','.woff':'file'}, define: {'process.env.NODE_ENV':'"production"'}})
await copyFile('src/index.html','dist/index.html')
await copyFile('src/nva.svg','dist/nva.svg')
