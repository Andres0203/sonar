import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateIdentity,DEFAULT_IDENTITY} from '../src/identity/settings';
test('identity preferences validate name, length and theme',()=>{
  assert.deepEqual(validateIdentity(null),DEFAULT_IDENTITY);
  assert.deepEqual(validateIdentity({name:'  Luna  ',theme:'dark'}),{version:1,name:'Luna',theme:'dark'});
  assert.equal(validateIdentity({name:'',theme:'alien'}).theme,'system');
  assert.equal(validateIdentity({name:'x'.repeat(80)}).name.length,30);
});
