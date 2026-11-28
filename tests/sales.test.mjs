import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {officeFrom} from '../public/kaufvertraege/config.mjs';
import {canCreateSale,saleAccess} from '../public/kaufvertraege/sale-access.mjs';
import worker from '../src/worker.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('local sales route stays in company and cannot impersonate another office',async()=>{
 assert.equal(officeFrom('government.pacificsights.net','?office=government'),'lsac');
 assert.match(read('public/index.html'),/href="\/kaufvertraege\/">Kaufverträge/);
 assert.doesNotMatch(read('public/index.html'),/government\.pacificsights\.net\/ecosystem\/\?office=lsac/);
 const r=await worker.fetch(new Request('https://lsac.pacificsights.net/kaufvertraege/'),{ASSETS:{fetch:async req=>{
  assert.equal(new URL(req.url).pathname,'/kaufvertraege/');
  return new Response(read('public/kaufvertraege/index.html'));
 }}});
 assert.equal(r.status,200);assert.equal(r.headers.get('Cache-Control'),'no-store');
});
test('company creates and signs offer, buyer is directed to Government',()=>{
 const app=read('public/kaufvertraege/app.mjs');
 assert.match(app,/canCreateSale\(office,ctx\.staff\)/);
 assert.match(app,/form\('sale_offer'/);
 assert.match(app,/Government Portal des Käufers zugestellt/);
 assert.match(app,/ecosystem\/\?office=government&tab=sales/);
 assert.match(app,/ps-company-session-/);
 assert.equal(canCreateSale('lsac',true),true);
 const sale={office:'lsac',seller_character:'seller',buyer_character:'buyer',status:'offered'};
 assert.equal(saleAccess('lsac','buyer',sale).sign,false);
 assert.equal(saleAccess('lsac','buyer',sale).visible,false);
 assert.equal(saleAccess('government','buyer',sale).sign,true);
 assert.equal(saleAccess('lsac','seller',sale).withdraw,true);
});
