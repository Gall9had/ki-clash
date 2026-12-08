// node tools/split_parts.mjs models/parts models/<costume_form>.glb ...  (needs @gltf-transform/core, extensions, functions)
// Splits a costume x form model into a shared headless body (body_<hash>.glb, deduped) and head_<file> (DonorHead under a node named after its bone).
// Then paste models/parts/map.json into PARTS in viewer.html and delete the full file.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { prune } from '@gltf-transform/functions';
import crypto from 'crypto'; import fs from 'fs'; import path from 'path';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [out, ...files] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const map = fs.existsSync(out + '/map.json') ? JSON.parse(fs.readFileSync(out + '/map.json')) : {};
for (const file of files) {
  const name = path.basename(file);
  // body
  let d = await io.read(file); let dh = d.getRoot().listNodes().find(n => n.getName() === 'DonorHead');
  const bone = dh.getParentNode().getName();
  dh.getMesh().dispose(); dh.dispose(); await d.transform(prune());
  const bb = Buffer.from(await io.writeBinary(d)); const h = crypto.createHash('md5').update(bb).digest('hex').slice(0, 10);
  const bodyName = 'body_' + h + '.glb'; if (!fs.existsSync(out + '/' + bodyName)) fs.writeFileSync(out + '/' + bodyName, bb);
  // head
  d = await io.read(file); const r = d.getRoot(); dh = r.listNodes().find(n => n.getName() === 'DonorHead');
  const root = d.createNode(bone); dh.getParentNode().removeChild(dh); root.addChild(dh);
  for (const sc of r.listScenes()) { for (const c of sc.listChildren()) sc.removeChild(c); }
  r.listScenes()[0].addChild(root);
  for (const n of r.listNodes()) if (n !== root && n !== dh) n.dispose();
  for (const s of r.listSkins()) s.dispose(); for (const a of r.listAnimations()) a.dispose();
  await d.transform(prune());
  const headName = 'head_' + name; fs.writeFileSync(out + '/' + headName, Buffer.from(await io.writeBinary(d)));
  map[name] = bodyName; console.log(name, bodyName, bone);
}
fs.writeFileSync(out + '/map.json', JSON.stringify(map, null, 1));
