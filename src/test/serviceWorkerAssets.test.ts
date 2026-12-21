import {expect,it} from 'vitest'
import fs from 'node:fs'
it('todos os arquivos que o service worker usa existem',()=>{
 const sw=fs.readFileSync('public/sw.js','utf8'),files=[...sw.matchAll(/'(\/[\w./-]+\.(?:png|html|webmanifest))'/g)].map(m=>m[1])
 expect(files.length).toBeGreaterThan(3)
 for(const file of files)expect(fs.existsSync(`public${file}`),file).toBe(true)
})
