#!/usr/bin/env python3
"""Build lightweight +Z-facing wildlife GLBs from the models/ originals.
Requires macOS sips. Preserve topology/UVs and generate file:// fallbacks.
Other wildlife uses rest meshes; the great white gets a new rig and swim clip.
"""
import base64
import importlib.util
import copy
import json
import struct
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPECS = {
    'grouper': ('Meshy_AI_RiggedLowPolyGagGrouper_20261226_animate.glb', 4.0, True),
    'hogfish': ('Meshy_AI_RiggedLowPolyHogfish_20261226_animate.glb', 2.0, True),
    'great-white': ('Meshy_AI_great_white_shark_lowpoly_500_20261227_texture_remesh_tri.glb', 20.0, False),
    'lobster': ('Meshy_AI_rigged_spiny_lobster_20261226_animate.glb', 2.1, False),
}

def prepare(id, filename, length, fish):
    if id == 'great-white':
        spec = importlib.util.spec_from_file_location('great_white_rig', ROOT / 'tools/great_white_rig.py')
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        module.prepare_great_white(ROOT, filename, length)
        return
    source = (ROOT / 'models' / filename).read_bytes()
    json_size = struct.unpack_from('<I', source, 12)[0]
    original = json.loads(source[20:20 + json_size])
    binary = source[28 + json_size:]
    assert not original.get('animations'), 'Do not discard authored animation clips.'
    assert len(original['meshes']) == 1
    mesh_nodes = [n for n in original['nodes'] if 'mesh' in n]
    assert len(mesh_nodes) == 1 and not any(k in mesh_nodes[0] for k in ['matrix', 'translation', 'rotation', 'scale'])
    doc = copy.deepcopy(original)
    doc['nodes'] = [{'name': id, 'mesh': 0}]
    doc['scenes'] = [{'nodes': [0]}]
    doc['scene'] = 0
    doc.pop('skins', None)
    doc.pop('animations', None)
    doc['accessors'] = []
    doc['bufferViews'] = []
    output = bytearray()
    views, accessors = {}, {}

    def append_view(data, target=None):
        output.extend(b'\0' * ((-len(output)) % 4))
        v = {'buffer': 0, 'byteOffset': len(output), 'byteLength': len(data)}
        if target: v['target'] = target
        doc['bufferViews'].append(v)
        output.extend(data)
        return len(doc['bufferViews']) - 1

    def copy_accessor(index, transform=None):
        cache_key = (index, transform)
        if cache_key in accessors: return accessors[cache_key]
        a = copy.deepcopy(original['accessors'][index])
        assert 'sparse' not in a
        view_id = a['bufferView']
        v = original['bufferViews'][view_id]
        raw = binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        if transform:
            assert a['type'] == 'VEC3' and a['componentType'] == 5126
            stride = v.get('byteStride', 12)
            start = a.get('byteOffset', 0)
            vectors = [struct.unpack_from('<fff', raw, start + i * stride) for i in range(a['count'])]
            vectors = [(z, y, -x) if fish else (x, y, z) for x, y, z in vectors]
            if transform == 'position':
                lo = [min(p[k] for p in vectors) for k in range(3)]
                hi = [max(p[k] for p in vectors) for k in range(3)]
                scale = length / (hi[2] - lo[2])
                center = [(lo[k] + hi[k]) / 2 for k in range(3)]
                if not fish: center[1] = lo[1]
                vectors = [tuple((p[k] - center[k]) * scale for k in range(3)) for p in vectors]
                a['min'] = [min(p[k] for p in vectors) for k in range(3)]
                a['max'] = [max(p[k] for p in vectors) for k in range(3)]
            raw = b''.join(struct.pack('<fff', *p) for p in vectors)
            a.pop('byteOffset', None)
            a['bufferView'] = append_view(raw, v.get('target'))
        else:
            if view_id not in views:
                views[view_id] = append_view(raw, v.get('target'))
                if 'byteStride' in v: doc['bufferViews'][views[view_id]]['byteStride'] = v['byteStride']
            a['bufferView'] = views[view_id]
        accessors[cache_key] = len(doc['accessors'])
        doc['accessors'].append(a)
        return len(doc['accessors']) - 1

    for mesh in doc['meshes']:
        for primitive in mesh['primitives']:
            assert not primitive.get('targets')
            primitive['attributes'] = {key: copy_accessor(value, 'position' if key == 'POSITION' else 'normal' if key == 'NORMAL' else None)
                for key, value in primitive['attributes'].items() if not key.startswith(('JOINTS_', 'WEIGHTS_'))}
            primitive['indices'] = copy_accessor(primitive['indices'])

    if id == 'lobster':
        # Retain lightweight appendage weights, rather than a full runtime skeleton.
        def values(index):
            a = original['accessors'][index]
            v = original['bufferViews'][a['bufferView']]
            dimensions = {'VEC4': 4, 'MAT4': 16}[a['type']]
            fmt = '<' + {5126: 'f', 5123: 'H', 5121: 'B'}[a['componentType']] * dimensions
            stride = v.get('byteStride', struct.calcsize(fmt))
            offset = v.get('byteOffset', 0) + a.get('byteOffset', 0)
            return [struct.unpack_from(fmt, binary, offset + i * stride) for i in range(a['count'])]
        source_primitive = original['meshes'][0]['primitives'][0]
        attrs = source_primitive['attributes']
        joints, weights = values(attrs['JOINTS_0']), values(attrs['WEIGHTS_0'])
        names = [original['nodes'][i]['name'] for i in original['skins'][0]['joints']]
        tail_names = {'Bone_001', 'Bone_002', 'Bone_003'}
        leg_names = {'Bone_004', 'Bone_005', 'Bone_006', 'Bone_007', 'Bone_008', 'Bone_009'}
        masks = [(sum(w for j, w in zip(js, ws) if names[j] in tail_names),
                  sum(w for j, w in zip(js, ws) if names[j] in leg_names)) for js, ws in zip(joints, weights)]
        view = append_view(b''.join(struct.pack('<ff', *mask) for mask in masks), 34962)
        index = len(doc['accessors'])
        doc['accessors'].append({'bufferView': view, 'componentType': 5126,
          'count': len(masks), 'type': 'VEC2'})
        doc['meshes'][0]['primitives'][0]['attributes']['_LOBSTER_PART'] = index

    base_images = {doc['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in doc['materials']}
    assert all(m.get('alphaMode', 'OPAQUE') == 'OPAQUE' for m in doc['materials'])
    with tempfile.TemporaryDirectory() as temp:
        for i, image in enumerate(doc.get('images', [])):
            v = original['bufferViews'][image['bufferView']]
            incoming = Path(temp) / ('source-' + str(i) + ('.png' if image['mimeType'] == 'image/png' else '.jpg'))
            outgoing = Path(temp) / ('texture-' + str(i) + '.jpg')
            incoming.write_bytes(binary[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
            edge = 1024 if i in base_images else 512
            subprocess.run(['sips', '-Z', str(edge), '-s', 'format', 'jpeg', '-s', 'formatOptions', '85', str(incoming), '--out', str(outgoing)], check=True, stdout=subprocess.DEVNULL)
            image['bufferView'] = append_view(outgoing.read_bytes())
            image['mimeType'] = 'image/jpeg'
    doc['buffers'] = [{'byteLength': len(output)}]
    doc['asset']['extras'] = {'source': 'models/' + filename, 'forward': '+Z', 'lengthFt': length, 'staticRestPose': True}
    encoded = json.dumps(doc, separators=(',', ':')).encode()
    encoded += b' ' * ((-len(encoded)) % 4)
    output.extend(b'\0' * ((-len(output)) % 4))
    glb = struct.pack('<III', 0x46546c67, 2, 28 + len(encoded) + len(output)) + struct.pack('<II', len(encoded), 0x4e4f534a) + encoded + struct.pack('<II', len(output), 0x004e4942) + output
    folder = ROOT / 'assets/models'
    (folder / (id + '.glb')).write_bytes(glb)
    key = id.upper().replace('-', '_')
    (folder / (id + '.js')).write_text('/* file:// compatibility; hosted pages use the optimized GLB. */\nwindow.MEG_' + key + '_G64="' + base64.b64encode(glb).decode() + '";\n')
    print(f'{id}: {len(source):,} → {len(glb):,} bytes; source preserved')

if __name__ == '__main__':
    for id, spec in SPECS.items(): prepare(id, *spec)
