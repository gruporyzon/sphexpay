import {expect,it} from 'vitest'
import fs from 'node:fs'
it('a conta de demonstração só entra em builds de prévia',()=>{
 // Sem a comparação literal, o build do site oficial carrega o código da demonstração.
 expect(fs.readFileSync('src/preview/showcase.ts','utf8')).toContain('if (import.meta.env.VITE_SHOWCASE === "true" && isShowcase) installShowcase();')
})
