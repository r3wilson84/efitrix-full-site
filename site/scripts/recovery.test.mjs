import test from 'node:test';
import assert from 'node:assert/strict';
import {rehearse,supported} from './recovery.mjs';

const options={skip:!supported&&'This isolated drill requires node:sqlite'};
test('SQLite fixture restore preserves signed history and file access without replaying mail or calendar work',options,async()=>{
  assert.deepEqual(await rehearse(),{visits:2,files:2,signedCopies:2,inquiries:1,
    accepted:1,heldMail:2,heldCalendar:1});
});

for(const [fault,message] of [
  ['orphan',/FOREIGN KEY constraint failed/],
  ['wrong-visit',/File unavailable/],
  ['damaged-file',/could not be verified/],
  ['lost-key',/could not be verified/],
  ['missing-queue',/Restore contents differ/]
]){
  test('SQLite fixture restore rolls back all tables on '+fault,options,async()=>{
    await assert.rejects(rehearse(fault),message);
  });
}
